import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  query,
  where,
} from 'firebase/firestore';
import type {
  FriendRequestRecord,
  FriendSummary,
  FriendshipRecord,
  PublicProfile,
} from '../types/friends';
import type { StudySession } from '../types/planner';
import { OperationType, auth, db, googleProvider, handleFirestoreError } from '../lib/firebase';
import {
  computeTodaySharedSubjects,
  formatFriendDisplayStats,
  isValidFriendCode,
} from '../lib/friendsHelpers';
import {
  acceptFriendRequest,
  cancelFriendRequest,
  ensureUserProfile,
  lookupUserByQuery,
  rejectFriendRequest,
  removeFriendship,
  sendFriendRequest,
  syncTodayStudyStats,
  updateProfileSettings,
} from '../lib/friendsService';

interface UseFriendsSyncParams {
  studySessions: StudySession[];
  todayISO: string;
  todayTotalSeconds: number;
  onToast: (text: string, tone?: 'sage' | 'amber' | 'neutral') => void;
}

export interface UseFriendsSyncResult {
  authReady: boolean;
  user: User | null;
  profile: PublicProfile | null;
  loading: boolean;
  signingIn: boolean;
  friends: FriendSummary[];
  incomingRequests: FriendRequestRecord[];
  outgoingRequests: FriendRequestRecord[];
  pendingInviteCode: string | null;
  error: string | null;
  clearPendingInvite: () => void;
  signInWithGoogle: () => Promise<void>;
  signOutAccount: () => Promise<void>;
  updateProfile: (updates: {
    displayName?: string;
    username?: string;
    shareTotalTime?: boolean;
    shareSubjects?: boolean;
    allowRequests?: boolean;
  }) => Promise<boolean>;
  searchFriend: (rawQuery: string) => Promise<PublicProfile | null>;
  sendRequestTo: (target: PublicProfile) => Promise<boolean>;
  acceptRequest: (req: FriendRequestRecord) => Promise<void>;
  rejectRequest: (reqId: string) => Promise<void>;
  cancelRequest: (reqId: string) => Promise<void>;
  removeFriend: (friendshipId: string) => Promise<void>;
}

export function useFriendsSync({
  studySessions,
  todayISO,
  todayTotalSeconds,
  onToast,
}: UseFriendsSyncParams): UseFriendsSyncResult {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<PublicProfile | null>(null);
  const [loading, setLoading] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [incomingRequests, setIncomingRequests] = useState<FriendRequestRecord[]>([]);
  const [outgoingRequests, setOutgoingRequests] = useState<FriendRequestRecord[]>([]);
  const [friendshipsA, setFriendshipsA] = useState<FriendshipRecord[]>([]);
  const [friendshipsB, setFriendshipsB] = useState<FriendshipRecord[]>([]);
  const [friendProfiles, setFriendProfiles] = useState<Record<string, PublicProfile | null>>({});
  const [pendingInviteCode, setPendingInviteCode] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    const raw = new URLSearchParams(window.location.search).get('invite');
    if (!raw) return null;
    const upper = raw.trim().toUpperCase();
    return isValidFriendCode(upper) ? upper : null;
  });

  const lastSyncDigestRef = useRef<string>('');
  const syncTimerRef = useRef<number | null>(null);

  const todaySubjects = useMemo(
    () => computeTodaySharedSubjects(studySessions, todayISO),
    [studySessions, todayISO]
  );

  // Merge live session total with saved subject totals safely
  const effectiveTodayTotal = useMemo(() => {
    const clamped = Math.max(0, Math.min(86400, Math.round(todayTotalSeconds)));
    return clamped;
  }, [todayTotalSeconds]);

  const clearPendingInvite = useCallback(() => {
    setPendingInviteCode(null);
    if (typeof window !== 'undefined' && window.location.search.includes('invite=')) {
      const url = new URL(window.location.href);
      url.searchParams.delete('invite');
      window.history.replaceState({}, '', url.toString());
    }
  }, []);

  // Auth listener + initial profile bootstrap
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      setError(null);

      if (!nextUser) {
        setProfile(null);
        setIncomingRequests([]);
        setOutgoingRequests([]);
        setFriendshipsA([]);
        setFriendshipsB([]);
        setFriendProfiles({});
        lastSyncDigestRef.current = '';
        return;
      }

      setLoading(true);
      try {
        const ensured = await ensureUserProfile(nextUser, {
          todayDate: todayISO,
          todayTotalSeconds: effectiveTodayTotal,
          todaySubjects,
        });
        setProfile(ensured);
        lastSyncDigestRef.current = '';
      } catch (err) {
        console.error(err);
        setError('Could not load your study sharing profile.');
      } finally {
        setLoading(false);
      }
    });

    return () => unsubscribe();
    // Only subscribe once on mount; live stats sync runs in the debounced effect below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Live listener on own public profile so privacy/edits reflect immediately
  useEffect(() => {
    if (!user) return;
    const unsub = onSnapshot(
      doc(db, 'publicProfiles', user.uid),
      (snap) => {
        if (snap.exists()) {
          setProfile(snap.data() as PublicProfile);
        }
      },
      (err) => {
        handleFirestoreError(err, OperationType.GET, `publicProfiles/${user.uid}`);
      }
    );
    return () => unsub();
  }, [user]);

  // Scoped listeners on friendRequests (incoming & outgoing, bounded)
  useEffect(() => {
    if (!user) return;

    const incomingQ = query(
      collection(db, 'friendRequests'),
      where('toUid', '==', user.uid),
      limit(50)
    );
    const outgoingQ = query(
      collection(db, 'friendRequests'),
      where('fromUid', '==', user.uid),
      limit(50)
    );

    const unsubIn = onSnapshot(
      incomingQ,
      (snap) => {
        const items = snap.docs
          .map((d) => d.data() as FriendRequestRecord)
          .filter((r) => r.status === 'pending');
        setIncomingRequests(items);
      },
      (err) => {
        console.error('Incoming requests error:', err);
        setError('Could not load incoming friend requests.');
      }
    );

    const unsubOut = onSnapshot(
      outgoingQ,
      (snap) => {
        const items = snap.docs
          .map((d) => d.data() as FriendRequestRecord)
          .filter((r) => r.status === 'pending');
        setOutgoingRequests(items);
      },
      (err) => {
        console.error('Outgoing requests error:', err);
        setError('Could not load outgoing friend requests.');
      }
    );

    return () => {
      unsubIn();
      unsubOut();
    };
  }, [user]);

  // Scoped listeners on friendships (memberA & memberB, bounded)
  useEffect(() => {
    if (!user) return;

    const qA = query(
      collection(db, 'friendships'),
      where('memberA', '==', user.uid),
      limit(50)
    );
    const qB = query(
      collection(db, 'friendships'),
      where('memberB', '==', user.uid),
      limit(50)
    );

    const unsubA = onSnapshot(
      qA,
      (snap) => {
        setFriendshipsA(snap.docs.map((d) => d.data() as FriendshipRecord));
      },
      (err) => {
        console.error('Friendships A error:', err);
      }
    );

    const unsubB = onSnapshot(
      qB,
      (snap) => {
        setFriendshipsB(snap.docs.map((d) => d.data() as FriendshipRecord));
      },
      (err) => {
        console.error('Friendships B error:', err);
      }
    );

    return () => {
      unsubA();
      unsubB();
    };
  }, [user]);

  const mergedFriendships = useMemo(() => {
    const map = new Map<string, FriendshipRecord>();
    for (const f of [...friendshipsA, ...friendshipsB]) {
      map.set(f.id, f);
    }
    return Array.from(map.values());
  }, [friendshipsA, friendshipsB]);

  const friendUidKey = useMemo(() => {
    if (!user) return '';
    return mergedFriendships
      .map((f) => (f.memberA === user.uid ? f.memberB : f.memberA))
      .sort()
      .join(',');
  }, [mergedFriendships, user]);

  // Subscribe to each accepted friend's public profile for real-time study updates
  useEffect(() => {
    if (!user || !friendUidKey) {
      setFriendProfiles({});
      return;
    }

    const uids = friendUidKey.split(',').filter(Boolean);
    const unsubs = uids.map((friendUid) =>
      onSnapshot(
        doc(db, 'publicProfiles', friendUid),
        (snap) => {
          setFriendProfiles((prev) => ({
            ...prev,
            [friendUid]: snap.exists() ? (snap.data() as PublicProfile) : null,
          }));
        },
        (err) => {
          console.error(`Friend profile listener error (${friendUid}):`, err);
        }
      )
    );

    return () => {
      unsubs.forEach((fn) => fn());
    };
  }, [user, friendUidKey]);

  // Debounced auto-sync of today's study total & subject breakdown (>= 2.5s)
  useEffect(() => {
    if (!user || !profile) return;

    // Bucket running total to 15s increments so active ticking doesn't spam writes
    const bucketedTotal = Math.floor(effectiveTodayTotal / 15) * 15;
    const subjectsForDigest = profile.shareSubjects ? todaySubjects : [];
    const totalForDigest = profile.shareTotalTime ? bucketedTotal : 0;
    const digest = JSON.stringify({
      d: todayISO,
      t: totalForDigest,
      s: subjectsForDigest,
      st: profile.shareTotalTime,
      ss: profile.shareSubjects,
    });

    if (digest === lastSyncDigestRef.current) return;

    if (syncTimerRef.current !== null) {
      window.clearTimeout(syncTimerRef.current);
    }

    syncTimerRef.current = window.setTimeout(() => {
      lastSyncDigestRef.current = digest;
      void syncTodayStudyStats(user.uid, profile, {
        todayDate: todayISO,
        todayTotalSeconds: profile.shareTotalTime ? effectiveTodayTotal : 0,
        todaySubjects: profile.shareSubjects ? todaySubjects : [],
      }).catch((err) => {
        console.error('Failed to sync today stats:', err);
      });
    }, 2500);

    return () => {
      if (syncTimerRef.current !== null) {
        window.clearTimeout(syncTimerRef.current);
      }
    };
  }, [user, profile, todayISO, effectiveTodayTotal, todaySubjects]);

  const friends: FriendSummary[] = useMemo(() => {
    if (!user) return [];
    return mergedFriendships
      .map((f) => {
        const friendUid = f.memberA === user.uid ? f.memberB : f.memberA;
        const friendProfile = friendProfiles[friendUid] ?? null;
        return {
          friendshipId: f.id,
          friendUid,
          profile: friendProfile,
          stats: formatFriendDisplayStats(friendProfile, todayISO),
        };
      })
      .sort((a, b) => {
        if (b.stats.totalSeconds !== a.stats.totalSeconds) {
          return b.stats.totalSeconds - a.stats.totalSeconds;
        }
        return (a.profile?.displayName ?? '').localeCompare(
          b.profile?.displayName ?? ''
        );
      });
  }, [mergedFriendships, friendProfiles, user, todayISO]);

  const signInWithGoogle = useCallback(async () => {
    setSigningIn(true);
    setError(null);
    try {
      await signInWithPopup(auth, googleProvider);
      onToast('Signed in to sync with friends.', 'sage');
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (!msg.includes('popup-closed-by-user') && !msg.includes('cancelled-popup-request')) {
        setError('Google sign-in could not be completed. Please try again.');
      }
    } finally {
      setSigningIn(false);
    }
  }, [onToast]);

  const signOutAccount = useCallback(async () => {
    try {
      await signOut(auth);
      onToast('Signed out of Friends sync.', 'neutral');
    } catch (err) {
      console.error(err);
    }
  }, [onToast]);

  const updateProfile = useCallback(
    async (updates: {
      displayName?: string;
      username?: string;
      shareTotalTime?: boolean;
      shareSubjects?: boolean;
      allowRequests?: boolean;
    }): Promise<boolean> => {
      if (!profile) return false;
      setError(null);
      try {
        const next = await updateProfileSettings(profile, updates, {
          todayDate: todayISO,
          todayTotalSeconds: effectiveTodayTotal,
          todaySubjects,
        });
        setProfile(next);
        lastSyncDigestRef.current = '';
        onToast('Profile & privacy settings saved.', 'sage');
        return true;
      } catch (err) {
        if (err instanceof Error && err.message === 'USERNAME_TAKEN') {
          setError('That username is already taken. Try another one.');
          return false;
        }
        setError('Could not save profile settings.');
        return false;
      }
    },
    [profile, todayISO, effectiveTodayTotal, todaySubjects, onToast]
  );

  const searchFriend = useCallback(
    async (rawQuery: string): Promise<PublicProfile | null> => {
      setError(null);
      try {
        return await lookupUserByQuery(rawQuery);
      } catch (err) {
        console.error(err);
        setError('Could not search right now. Please check your input.');
        return null;
      }
    },
    []
  );

  const sendRequestTo = useCallback(
    async (target: PublicProfile): Promise<boolean> => {
      if (!profile) return false;
      const alreadyFriend = mergedFriendships.some(
        (f) => f.memberA === target.uid || f.memberB === target.uid
      );
      if (alreadyFriend) {
        onToast(`${target.displayName} is already your friend.`, 'neutral');
        return false;
      }

      setError(null);
      try {
        await sendFriendRequest(profile, target);
        onToast(`Friend request sent to ${target.displayName}.`, 'sage');
        return true;
      } catch (err) {
        if (err instanceof Error) {
          if (err.message === 'SELF_REQUEST') {
            setError('You cannot add your own account.');
            return false;
          }
          if (err.message === 'REQUESTS_DISABLED') {
            setError('This account is not accepting friend requests right now.');
            return false;
          }
          if (err.message === 'ALREADY_PENDING') {
            setError('A friend request is already pending for this account.');
            return false;
          }
        }
        setError('Could not send friend request.');
        return false;
      }
    },
    [profile, mergedFriendships, onToast]
  );

  const acceptRequest = useCallback(
    async (req: FriendRequestRecord) => {
      try {
        await acceptFriendRequest(req);
        onToast(`You and ${req.fromName} are now friends.`, 'sage');
      } catch (err) {
        console.error(err);
        setError('Could not accept friend request.');
      }
    },
    [onToast]
  );

  const rejectRequest = useCallback(
    async (reqId: string) => {
      try {
        await rejectFriendRequest(reqId);
        onToast('Friend request declined.', 'neutral');
      } catch (err) {
        console.error(err);
        setError('Could not decline friend request.');
      }
    },
    [onToast]
  );

  const cancelRequest = useCallback(
    async (reqId: string) => {
      try {
        await cancelFriendRequest(reqId);
        onToast('Friend request cancelled.', 'neutral');
      } catch (err) {
        console.error(err);
        setError('Could not cancel friend request.');
      }
    },
    [onToast]
  );

  const removeFriend = useCallback(
    async (friendshipId: string) => {
      try {
        await removeFriendship(friendshipId);
        onToast('Friend removed.', 'neutral');
      } catch (err) {
        console.error(err);
        setError('Could not remove friend.');
      }
    },
    [onToast]
  );

  return {
    authReady,
    user,
    profile,
    loading,
    signingIn,
    friends,
    incomingRequests,
    outgoingRequests,
    pendingInviteCode,
    error,
    clearPendingInvite,
    signInWithGoogle,
    signOutAccount,
    updateProfile,
    searchFriend,
    sendRequestTo,
    acceptRequest,
    rejectRequest,
    cancelRequest,
    removeFriend,
  };
}
