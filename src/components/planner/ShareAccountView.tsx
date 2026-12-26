import { useEffect, useState, type FormEvent } from 'react';
import {
  Check,
  Copy,
  Link2,
  Loader2,
  LogOut,
  Search,
  Share2,
  Shield,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import type {
  FriendRequestRecord,
  FriendSummary,
  PublicProfile,
} from '../../types/friends';
import {
  formatCompactStudyTime,
  getInitials,
  getInviteLink,
} from '../../lib/friendsHelpers';

interface ShareAccountViewProps {
  authReady: boolean;
  signedIn: boolean;
  signingIn: boolean;
  loading: boolean;
  profile: PublicProfile | null;
  friends: FriendSummary[];
  incomingRequests: FriendRequestRecord[];
  outgoingRequests: FriendRequestRecord[];
  pendingInviteCode: string | null;
  error: string | null;
  onClearPendingInvite: () => void;
  onSignIn: () => void;
  onSignOut: () => void;
  onUpdateProfile: (updates: {
    displayName?: string;
    username?: string;
    shareTotalTime?: boolean;
    shareSubjects?: boolean;
    allowRequests?: boolean;
  }) => Promise<boolean>;
  onSearchFriend: (query: string) => Promise<PublicProfile | null>;
  onSendRequest: (target: PublicProfile) => Promise<boolean>;
  onAcceptRequest: (req: FriendRequestRecord) => Promise<void>;
  onRejectRequest: (reqId: string) => Promise<void>;
  onCancelRequest: (reqId: string) => Promise<void>;
  onRemoveFriend: (friendshipId: string) => Promise<void>;
  onToast: (text: string, tone?: 'sage' | 'amber' | 'neutral') => void;
}

function AvatarBadge({ name, photoURL }: { name: string; photoURL: string }) {
  const [failed, setFailed] = useState(false);
  if (photoURL && !failed) {
    return (
      <img
        src={photoURL}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-9 h-9 rounded-full object-cover border border-white/[0.12] shrink-0"
      />
    );
  }
  return (
    <div className="w-9 h-9 rounded-full bg-[#244D36] border border-[#A7C99C]/30 text-[#E8E4DA] text-xs font-semibold flex items-center justify-center shrink-0">
      {getInitials(name)}
    </div>
  );
}

export function ShareAccountView({
  authReady,
  signedIn,
  signingIn,
  loading,
  profile,
  friends,
  incomingRequests,
  outgoingRequests,
  pendingInviteCode,
  error,
  onClearPendingInvite,
  onSignIn,
  onSignOut,
  onUpdateProfile,
  onSearchFriend,
  onSendRequest,
  onAcceptRequest,
  onRejectRequest,
  onCancelRequest,
  onRemoveFriend,
  onToast,
}: ShareAccountViewProps) {
  const [displayNameDraft, setDisplayNameDraft] = useState('');
  const [usernameDraft, setUsernameDraft] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const [lookupInput, setLookupInput] = useState('');
  const [searching, setSearching] = useState(false);
  const [lookupResult, setLookupResult] = useState<PublicProfile | null | undefined>(
    undefined
  );
  const [sending, setSending] = useState(false);

  const [copiedKey, setCopiedKey] = useState<'code' | 'link' | null>(null);
  const [confirmRemoveId, setConfirmRemoveId] = useState<string | null>(null);

  useEffect(() => {
    if (profile) {
      setDisplayNameDraft(profile.displayName);
      setUsernameDraft(profile.username);
    }
  }, [profile]);

  // Pre-fill invite code when opened via ?invite=PULSE-XXXX link
  useEffect(() => {
    if (pendingInviteCode && signedIn) {
      setLookupInput(pendingInviteCode);
      void (async () => {
        setSearching(true);
        const found = await onSearchFriend(pendingInviteCode);
        setLookupResult(found);
        setSearching(false);
        onClearPendingInvite();
      })();
    }
  }, [pendingInviteCode, signedIn, onSearchFriend, onClearPendingInvite]);

  const inviteLink = profile ? getInviteLink(profile.friendCode) : '';

  const copyText = async (text: string, key: 'code' | 'link', label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      onToast(`${label} copied.`, 'sage');
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      onToast('Copy failed — please select and copy manually.', 'amber');
    }
  };

  const shareText = async (title: string, text: string, url?: string) => {
    if (navigator.share) {
      try {
        await navigator.share({ title, text, url });
        return;
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') return;
      }
    }
    await copyText(url ?? text, url ? 'link' : 'code', url ? 'Invite link' : 'Friend code');
  };

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    await onUpdateProfile({
      displayName: displayNameDraft,
      username: usernameDraft,
    });
    setSavingProfile(false);
  };

  const handleLookup = async (e: FormEvent) => {
    e.preventDefault();
    if (!lookupInput.trim()) return;
    setSearching(true);
    setLookupResult(undefined);
    const found = await onSearchFriend(lookupInput);
    setLookupResult(found);
    setSearching(false);
  };

  const handleSend = async (target: PublicProfile) => {
    setSending(true);
    const ok = await onSendRequest(target);
    setSending(false);
    if (ok) {
      setLookupResult(undefined);
      setLookupInput('');
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-medium text-[#F2EFE9] tracking-[-0.015em]">
            Share &amp; Friends
          </h2>
          <p className="text-[13px] text-[#9E9B93] mt-0.5">
            Share your friend code or invitation link, control what others see, and compare today&apos;s study hours.
          </p>
        </div>

        {signedIn && (
          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#222222] hover:bg-[#2A2A2A] border border-white/[0.08] text-xs text-[#C8C4BA] cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign out</span>
          </button>
        )}
      </div>

      {!authReady || loading ? (
        <div className="notion-card rounded-xl p-8 flex items-center justify-center gap-2.5 text-sm text-[#9E9B93]">
          <Loader2 className="w-4 h-4 animate-spin text-[#A7C99C]" />
          <span>Loading your study account...</span>
        </div>
      ) : !signedIn || !profile ? (
        <div className="notion-forest-panel rounded-xl p-6 space-y-4">
          <div className="space-y-1.5 max-w-xl">
            <h3 className="text-lg font-medium text-[#F2EFE9]">
              Connect to share &amp; add friends
            </h3>
            <p className="text-[13px] text-[#C9DFC0] leading-relaxed">
              Your planner, study timer, sleep hours, and expenses continue working locally without signing in. Sign in with Google only when you want a unique friend code, invite link, and live study comparison with friends.
            </p>
          </div>
          {pendingInviteCode && (
            <p className="text-xs text-[#F3E1B4] font-mono">
              Invitation detected: {pendingInviteCode} — sign in to send your friend request.
            </p>
          )}
          {error && <p className="text-xs text-[#F4A6A6]">{error}</p>}
          <button
            type="button"
            disabled={signingIn}
            onClick={onSignIn}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#244D36] hover:bg-[#2E6245] border border-[#A7C99C]/35 text-xs font-semibold text-[#F2EFE9] cursor-pointer disabled:opacity-60"
          >
            {signingIn && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>Sign in with Google</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* Left column: Share Account + Privacy */}
          <div className="xl:col-span-6 space-y-5">
            {/* Share Your Account */}
            <section className="notion-forest-panel rounded-xl p-4 space-y-4">
              <div className="flex items-center gap-2">
                <Share2 className="w-4 h-4 text-[#A7C99C]" />
                <h3 className="text-[15px] font-medium text-[#F2EFE9]">
                  Share Your Account
                </h3>
              </div>

              {/* Friend Code */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-medium uppercase tracking-[0.08em] text-[#A7C99C]">
                  Friend Code
                </label>
                <div className="flex items-center gap-2">
                  <div className="flex-1 px-3 py-2 rounded-lg bg-[#16211B] border border-[#A7C99C]/25 font-mono text-sm font-semibold text-[#F2EFE9] tracking-wider tabular-nums select-all">
                    {profile.friendCode}
                  </div>
                  <button
                    type="button"
                    onClick={() => copyText(profile.friendCode, 'code', 'Friend code')}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#244D36] hover:bg-[#2E6245] text-xs font-medium text-[#F2EFE9] cursor-pointer whitespace-nowrap"
                  >
                    {copiedKey === 'code' ? (
                      <Check className="w-3.5 h-3.5 text-[#A7C99C]" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>{copiedKey === 'code' ? 'Copied' : 'Copy'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      shareText(
                        'Add me on PULSE',
                        `Add my PULSE study account using friend code: ${profile.friendCode}`
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#222222] hover:bg-[#2A2A2A] border border-white/[0.1] text-xs text-[#E8E4DA] cursor-pointer whitespace-nowrap"
                  >
                    <Share2 className="w-3.5 h-3.5 text-[#A7C99C]" />
                    <span>Share</span>
                  </button>
                </div>
              </div>

              {/* Shareable Invitation Link */}
              <div className="space-y-1.5">
                <label className="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.08em] text-[#A7C99C]">
                  <Link2 className="w-3 h-3" />
                  <span>Shareable Link</span>
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={inviteLink}
                    aria-label="Shareable invite link"
                    className="flex-1 min-w-0 px-3 py-2 rounded-lg bg-[#16211B] border border-[#A7C99C]/25 font-mono text-[11.5px] text-[#D4E6CF] select-all"
                  />
                  <button
                    type="button"
                    onClick={() => copyText(inviteLink, 'link', 'Invite link')}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#244D36] hover:bg-[#2E6245] text-xs font-medium text-[#F2EFE9] cursor-pointer whitespace-nowrap"
                  >
                    {copiedKey === 'link' ? (
                      <Check className="w-3.5 h-3.5 text-[#A7C99C]" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>{copiedKey === 'link' ? 'Copied' : 'Copy'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      shareText(
                        'Study with me on PULSE',
                        'Add me as a friend on PULSE to compare our daily study hours.',
                        inviteLink
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#222222] hover:bg-[#2A2A2A] border border-white/[0.1] text-xs text-[#E8E4DA] cursor-pointer whitespace-nowrap"
                  >
                    <Share2 className="w-3.5 h-3.5 text-[#A7C99C]" />
                    <span>Share</span>
                  </button>
                </div>
              </div>
            </section>

            {/* Profile Identity */}
            <section className="notion-card rounded-xl p-4 space-y-3">
              <h3 className="text-[15px] font-medium text-[#F2EFE9]">Your Profile</h3>
              <form onSubmit={handleSaveProfile} className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label
                      htmlFor="friends-display-name"
                      className="text-[11px] text-[#9E9B93]"
                    >
                      Display Name
                    </label>
                    <input
                      id="friends-display-name"
                      type="text"
                      maxLength={60}
                      value={displayNameDraft}
                      onChange={(e) => setDisplayNameDraft(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-[#191919] border border-white/[0.09] text-xs text-[#F2EFE9]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label
                      htmlFor="friends-username"
                      className="text-[11px] text-[#9E9B93]"
                    >
                      Unique Username
                    </label>
                    <input
                      id="friends-username"
                      type="text"
                      maxLength={24}
                      value={usernameDraft}
                      onChange={(e) => setUsernameDraft(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-[#191919] border border-white/[0.09] text-xs font-mono text-[#F2EFE9]"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="px-3.5 py-1.5 rounded-lg bg-[#244D36] hover:bg-[#2E6245] text-xs font-medium text-[#F2EFE9] cursor-pointer disabled:opacity-60"
                >
                  {savingProfile ? 'Saving...' : 'Save profile'}
                </button>
              </form>
            </section>

            {/* Privacy & Permissions */}
            <section className="notion-card rounded-xl p-4 space-y-3">
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-[#A7C99C]" />
                <h3 className="text-[15px] font-medium text-[#F2EFE9]">
                  Privacy &amp; Permissions
                </h3>
              </div>

              <div className="divide-y divide-white/[0.06]">
                <label className="py-2.5 flex items-center justify-between gap-3 cursor-pointer">
                  <div>
                    <p className="text-xs font-medium text-[#F2EFE9]">
                      Share total study time today
                    </p>
                    <p className="text-[11px] text-[#8E8A82]">
                      Only today&apos;s hours are shared — never weekly or monthly history.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={profile.shareTotalTime}
                    onChange={(e) =>
                      void onUpdateProfile({ shareTotalTime: e.target.checked })
                    }
                    className="w-4 h-4 accent-[#A7C99C] cursor-pointer"
                  />
                </label>

                <label className="py-2.5 flex items-center justify-between gap-3 cursor-pointer">
                  <div>
                    <p className="text-xs font-medium text-[#F2EFE9]">
                      Share subject-wise breakdown
                    </p>
                    <p className="text-[11px] text-[#8E8A82]">
                      Let accepted friends view today&apos;s subject chart.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={profile.shareSubjects}
                    onChange={(e) =>
                      void onUpdateProfile({ shareSubjects: e.target.checked })
                    }
                    className="w-4 h-4 accent-[#A7C99C] cursor-pointer"
                  />
                </label>

                <label className="py-2.5 flex items-center justify-between gap-3 cursor-pointer">
                  <div>
                    <p className="text-xs font-medium text-[#F2EFE9]">
                      Allow friend requests
                    </p>
                    <p className="text-[11px] text-[#8E8A82]">
                      Turn off to pause incoming requests temporarily.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={profile.allowRequests}
                    onChange={(e) =>
                      void onUpdateProfile({ allowRequests: e.target.checked })
                    }
                    className="w-4 h-4 accent-[#A7C99C] cursor-pointer"
                  />
                </label>
              </div>

              <p className="text-[11px] text-[#8E8A82] pt-1">
                Your email address and account credentials are strictly private and never displayed to friends.
              </p>
            </section>
          </div>

          {/* Right column: Add Friends, Requests, Friends List */}
          <div className="xl:col-span-6 space-y-5">
            {/* Add Friends */}
            <section className="notion-card rounded-xl p-4 space-y-3">
              <div className="flex items-center gap-2">
                <UserPlus className="w-4 h-4 text-[#A7C99C]" />
                <h3 className="text-[15px] font-medium text-[#F2EFE9]">
                  Add Friends
                </h3>
              </div>

              <form onSubmit={handleLookup} className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Search className="w-3.5 h-3.5 text-[#7F7C75] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={lookupInput}
                    onChange={(e) => setLookupInput(e.target.value)}
                    placeholder="Username, friend code, or invite link"
                    className="w-full pl-8 pr-3 py-2 rounded-lg bg-[#191919] border border-white/[0.09] text-xs text-[#F2EFE9] placeholder:text-[#6B6861]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={searching}
                  className="px-3.5 py-2 rounded-lg bg-[#244D36] hover:bg-[#2E6245] text-xs font-medium text-[#F2EFE9] cursor-pointer disabled:opacity-60 inline-flex items-center gap-1.5"
                >
                  {searching && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Find</span>
                </button>
              </form>

              {error && <p className="text-xs text-[#F4A6A6]">{error}</p>}

              {lookupResult === null && (
                <p className="text-xs text-[#9E9B93]">
                  No student account matched that username, friend code, or invite link.
                </p>
              )}

              {lookupResult && (
                <div className="flex items-center justify-between gap-3 p-3 rounded-lg bg-[#191919] border border-white/[0.08]">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <AvatarBadge
                      name={lookupResult.displayName}
                      photoURL={lookupResult.photoURL}
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-[#F2EFE9] truncate">
                        {lookupResult.displayName}
                      </p>
                      <p className="text-[11px] text-[#9E9B93] truncate">
                        @{lookupResult.username} · {lookupResult.friendCode}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={sending}
                    onClick={() => handleSend(lookupResult)}
                    className="px-3 py-1.5 rounded-lg bg-[#244D36] hover:bg-[#2E6245] text-xs font-medium text-[#F2EFE9] cursor-pointer disabled:opacity-60 whitespace-nowrap"
                  >
                    {sending ? 'Sending...' : 'Send Request'}
                  </button>
                </div>
              )}
            </section>

            {/* Incoming Requests */}
            {incomingRequests.length > 0 && (
              <section className="notion-card rounded-xl p-4 space-y-2.5">
                <div className="flex items-center gap-2">
                  <UserCheck className="w-4 h-4 text-[#F3DFAD]" />
                  <h3 className="text-[15px] font-medium text-[#F2EFE9]">
                    Incoming Requests ({incomingRequests.length})
                  </h3>
                </div>
                <div className="space-y-2">
                  {incomingRequests.map((req) => (
                    <div
                      key={req.id}
                      className="flex items-center justify-between gap-3 p-2.5 rounded-lg bg-[#191919] border border-white/[0.07]"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <AvatarBadge
                          name={req.fromName}
                          photoURL={req.fromPhotoURL}
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-[#F2EFE9] truncate">
                            {req.fromName}
                          </p>
                          <p className="text-[11px] text-[#8E8A82] truncate">
                            @{req.fromUsername}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => void onAcceptRequest(req)}
                          className="px-2.5 py-1 rounded-lg bg-[#244D36] hover:bg-[#2E6245] text-[11.5px] font-medium text-[#F2EFE9] cursor-pointer"
                        >
                          Accept
                        </button>
                        <button
                          type="button"
                          onClick={() => void onRejectRequest(req.id)}
                          className="px-2.5 py-1 rounded-lg bg-[#2A2A2A] hover:bg-[#333333] text-[11.5px] text-[#C8C4BA] cursor-pointer"
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Outgoing Requests */}
            {outgoingRequests.length > 0 && (
              <section className="notion-card rounded-xl p-4 space-y-2.5">
                <h3 className="text-sm font-medium text-[#E8E4DA]">
                  Pending Sent Requests ({outgoingRequests.length})
                </h3>
                <div className="space-y-1.5">
                  {outgoingRequests.map((req) => (
                    <div
                      key={req.id}
                      className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#191919] border border-white/[0.06] text-xs"
                    >
                      <span className="text-[#EAE6DC] truncate">
                        {req.toName}{' '}
                        <span className="text-[#8E8A82]">@{req.toUsername}</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => void onCancelRequest(req.id)}
                        className="text-[11px] text-[#9E9B93] hover:text-[#F4A6A6] cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Current Friends List */}
            <section className="notion-card rounded-xl p-4 space-y-2.5">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-[#A7C99C]" />
                <h3 className="text-[15px] font-medium text-[#F2EFE9]">
                  Your Friends ({friends.length})
                </h3>
              </div>

              {friends.length === 0 ? (
                <p className="text-xs text-[#8E8A82]">
                  Once a friend accepts your request, they&apos;ll appear here and on your main dashboard.
                </p>
              ) : (
                <div className="space-y-2">
                  {friends.map((f) => {
                    const name = f.profile?.displayName ?? 'Friend';
                    return (
                      <div
                        key={f.friendshipId}
                        className="flex items-center justify-between gap-3 p-2.5 rounded-lg bg-[#191919] border border-white/[0.07]"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <AvatarBadge
                            name={name}
                            photoURL={f.profile?.photoURL ?? ''}
                          />
                          <div className="min-w-0">
                            <p className="text-xs font-medium text-[#F2EFE9] truncate">
                              {name}
                            </p>
                            <p className="text-[11px] text-[#8E8A82] truncate">
                              @{f.profile?.username ?? 'student'} ·{' '}
                              {f.stats.showTotal
                                ? `${formatCompactStudyTime(f.stats.totalSeconds)} today`
                                : 'Time private'}
                            </p>
                          </div>
                        </div>

                        {confirmRemoveId === f.friendshipId ? (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                void onRemoveFriend(f.friendshipId);
                                setConfirmRemoveId(null);
                              }}
                              className="px-2 py-1 rounded bg-[#F4A6A6]/15 text-[#F4A6A6] text-[11px] cursor-pointer"
                            >
                              Remove
                            </button>
                            <button
                              type="button"
                              aria-label="Cancel remove"
                              onClick={() => setConfirmRemoveId(null)}
                              className="p-1 text-[#8E8A82] hover:text-white cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            aria-label={`Remove ${name}`}
                            onClick={() => setConfirmRemoveId(f.friendshipId)}
                            className="p-1.5 rounded text-[#7F7C75] hover:text-[#F4A6A6] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
