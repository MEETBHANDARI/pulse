import type { User } from 'firebase/auth';
import {
  deleteDoc,
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import type {
  FriendRequestRecord,
  PublicProfile,
  SharedSubjectStat,
} from '../types/friends';
import { OperationType, db, handleFirestoreError } from './firebase';
import {
  generateFriendCode,
  getSortedFriendshipId,
  normalizeUsername,
  parseFriendLookupInput,
  sanitizeDisplayName,
  sanitizePhotoURL,
} from './friendsHelpers';

export interface TodayStatsPayload {
  todayDate: string;
  todayTotalSeconds: number;
  todaySubjects: SharedSubjectStat[];
}

export async function ensureUserProfile(
  user: User,
  initialStats: TodayStatsPayload
): Promise<PublicProfile> {
  const profileRef = doc(db, 'publicProfiles', user.uid);
  const privateRef = doc(db, 'users', user.uid, 'private', 'account');

  let existingSnap;
  try {
    existingSnap = await getDoc(profileRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `publicProfiles/${user.uid}`);
  }

  // Always keep private account email isolated in /users/{uid}/private/account
  try {
    await setDoc(privateRef, {
      uid: user.uid,
      email: (user.email ?? '').slice(0, 160),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}/private/account`);
  }

  if (existingSnap.exists()) {
    return existingSnap.data() as PublicProfile;
  }

  const displayName = sanitizeDisplayName(user.displayName);
  const photoURL = sanitizePhotoURL(user.photoURL);
  const friendCode = generateFriendCode(user.uid);
  const baseUsername = normalizeUsername(displayName, user.uid);

  // Pick a unique available username
  let chosenUsername = baseUsername;
  for (let attempt = 0; attempt < 6; attempt += 1) {
    const candidate =
      attempt === 0
        ? baseUsername
        : `${baseUsername.slice(0, 18)}_${user.uid.slice(attempt, attempt + 4).toLowerCase().replace(/[^a-z0-9]/g, 'x')}`;
    const uSnap = await getDoc(doc(db, 'usernames', candidate));
    if (!uSnap.exists() || uSnap.data()?.uid === user.uid) {
      chosenUsername = candidate;
      break;
    }
  }

  const profileData = {
    uid: user.uid,
    displayName,
    username: chosenUsername,
    photoURL,
    friendCode,
    shareTotalTime: true,
    shareSubjects: true,
    allowRequests: true,
    todayDate: initialStats.todayDate,
    todayTotalSeconds: Math.max(0, Math.min(86400, Math.round(initialStats.todayTotalSeconds))),
    todaySubjects: initialStats.todaySubjects.slice(0, 12),
    updatedAt: serverTimestamp(),
  };

  try {
    const batch = writeBatch(db);
    batch.set(profileRef, profileData);
    batch.set(doc(db, 'friendCodes', friendCode), {
      code: friendCode,
      uid: user.uid,
      username: chosenUsername,
      displayName,
      createdAt: serverTimestamp(),
    });
    batch.set(doc(db, 'usernames', chosenUsername), {
      username: chosenUsername,
      uid: user.uid,
      friendCode,
      displayName,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `publicProfiles/${user.uid}`);
  }

  const createdSnap = await getDoc(profileRef);
  return createdSnap.data() as PublicProfile;
}

export async function syncTodayStudyStats(
  uid: string,
  profile: PublicProfile,
  stats: TodayStatsPayload
): Promise<void> {
  const safeTotal = profile.shareTotalTime
    ? Math.max(0, Math.min(86400, Math.round(stats.todayTotalSeconds)))
    : 0;
  const safeSubjects = profile.shareSubjects
    ? stats.todaySubjects
        .filter((s) => s.seconds > 0 && s.name.trim().length > 0)
        .slice(0, 12)
        .map((s) => ({
          name: s.name.trim().slice(0, 60),
          seconds: Math.max(0, Math.min(86400, Math.round(s.seconds))),
        }))
    : [];

  try {
    await updateDoc(doc(db, 'publicProfiles', uid), {
      todayDate: stats.todayDate,
      todayTotalSeconds: safeTotal,
      todaySubjects: safeSubjects,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `publicProfiles/${uid}`);
  }
}

export async function updateProfileSettings(
  prevProfile: PublicProfile,
  updates: {
    displayName?: string;
    username?: string;
    shareTotalTime?: boolean;
    shareSubjects?: boolean;
    allowRequests?: boolean;
  },
  todayStats: TodayStatsPayload
): Promise<PublicProfile> {
  const uid = prevProfile.uid;
  const nextDisplayName = sanitizeDisplayName(updates.displayName ?? prevProfile.displayName);
  const nextUsername = updates.username
    ? normalizeUsername(updates.username, uid)
    : prevProfile.username;
  const nextShareTotal = updates.shareTotalTime ?? prevProfile.shareTotalTime;
  const nextShareSubjects = updates.shareSubjects ?? prevProfile.shareSubjects;
  const nextAllowRequests = updates.allowRequests ?? prevProfile.allowRequests;

  const usernameChanged = nextUsername !== prevProfile.username;
  if (usernameChanged) {
    let targetSnap;
    try {
      targetSnap = await getDoc(doc(db, 'usernames', nextUsername));
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `usernames/${nextUsername}`);
    }
    if (targetSnap.exists() && targetSnap.data()?.uid !== uid) {
      throw new Error('USERNAME_TAKEN');
    }
  }

  const safeTotal = nextShareTotal
    ? Math.max(0, Math.min(86400, Math.round(todayStats.todayTotalSeconds)))
    : 0;
  const safeSubjects = nextShareSubjects
    ? todayStats.todaySubjects
        .filter((s) => s.seconds > 0 && s.name.trim().length > 0)
        .slice(0, 12)
        .map((s) => ({
          name: s.name.trim().slice(0, 60),
          seconds: Math.max(0, Math.min(86400, Math.round(s.seconds))),
        }))
    : [];

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'publicProfiles', uid), {
      displayName: nextDisplayName,
      username: nextUsername,
      shareTotalTime: nextShareTotal,
      shareSubjects: nextShareSubjects,
      allowRequests: nextAllowRequests,
      todayDate: todayStats.todayDate,
      todayTotalSeconds: safeTotal,
      todaySubjects: safeSubjects,
      updatedAt: serverTimestamp(),
    });

    if (usernameChanged || nextDisplayName !== prevProfile.displayName) {
      batch.update(doc(db, 'friendCodes', prevProfile.friendCode), {
        username: nextUsername,
        displayName: nextDisplayName,
      });
    }

    if (usernameChanged) {
      batch.delete(doc(db, 'usernames', prevProfile.username));
      batch.set(doc(db, 'usernames', nextUsername), {
        username: nextUsername,
        uid,
        friendCode: prevProfile.friendCode,
        displayName: nextDisplayName,
        createdAt: serverTimestamp(),
      });
    } else if (nextDisplayName !== prevProfile.displayName) {
      batch.update(doc(db, 'usernames', prevProfile.username), {
        displayName: nextDisplayName,
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `publicProfiles/${uid}`);
  }

  const updatedSnap = await getDoc(doc(db, 'publicProfiles', uid));
  return updatedSnap.data() as PublicProfile;
}

export async function lookupUserByQuery(rawQuery: string): Promise<PublicProfile | null> {
  const parsed = parseFriendLookupInput(rawQuery);
  if (!parsed) return null;

  const indexCollection = parsed.kind === 'code' ? 'friendCodes' : 'usernames';
  let indexSnap;
  try {
    indexSnap = await getDoc(doc(db, indexCollection, parsed.value));
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `${indexCollection}/${parsed.value}`);
  }
  if (!indexSnap.exists()) return null;

  const targetUid = indexSnap.data()?.uid as string | undefined;
  if (!targetUid) return null;

  let profileSnap;
  try {
    profileSnap = await getDoc(doc(db, 'publicProfiles', targetUid));
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `publicProfiles/${targetUid}`);
  }
  if (!profileSnap.exists()) return null;
  return profileSnap.data() as PublicProfile;
}

export async function sendFriendRequest(
  sender: PublicProfile,
  target: PublicProfile
): Promise<void> {
  if (sender.uid === target.uid) {
    throw new Error('SELF_REQUEST');
  }
  if (!target.allowRequests) {
    throw new Error('REQUESTS_DISABLED');
  }

  const requestId = `${sender.uid}_${target.uid}`;
  const reqRef = doc(db, 'friendRequests', requestId);

  try {
    const existing = await getDoc(reqRef);
    if (existing.exists()) {
      const status = existing.data()?.status;
      if (status === 'pending') {
        throw new Error('ALREADY_PENDING');
      }
      // Clear stale accepted/rejected doc before creating a fresh pending request
      await deleteDoc(reqRef);
    }

    await setDoc(reqRef, {
      id: requestId,
      fromUid: sender.uid,
      fromName: sanitizeDisplayName(sender.displayName),
      fromUsername: sender.username,
      fromPhotoURL: sanitizePhotoURL(sender.photoURL),
      toUid: target.uid,
      toName: sanitizeDisplayName(target.displayName),
      toUsername: target.username,
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    if (error instanceof Error && ['ALREADY_PENDING', 'SELF_REQUEST', 'REQUESTS_DISABLED'].includes(error.message)) {
      throw error;
    }
    handleFirestoreError(error, OperationType.CREATE, `friendRequests/${requestId}`);
  }
}

export async function acceptFriendRequest(req: FriendRequestRecord): Promise<void> {
  const friendshipId = getSortedFriendshipId(req.fromUid, req.toUid);
  const memberA = req.fromUid < req.toUid ? req.fromUid : req.toUid;
  const memberB = req.fromUid < req.toUid ? req.toUid : req.fromUid;

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'friendRequests', req.id), {
      status: 'accepted',
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'friendships', friendshipId), {
      id: friendshipId,
      memberA,
      memberB,
      requestId: req.id,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `friendships/${friendshipId}`);
  }
}

export async function rejectFriendRequest(requestId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'friendRequests', requestId), {
      status: 'rejected',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `friendRequests/${requestId}`);
  }
}

export async function cancelFriendRequest(requestId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'friendRequests', requestId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `friendRequests/${requestId}`);
  }
}

export async function removeFriendship(friendshipId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'friendships', friendshipId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `friendships/${friendshipId}`);
  }
}
