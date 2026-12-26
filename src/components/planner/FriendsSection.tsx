import { useState, type FormEvent } from 'react';
import {
  Check,
  Loader2,
  Search,
  Share2,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import type { FriendSummary, PublicProfile } from '../../types/friends';
import {
  formatCompactStudyTime,
  getInitials,
} from '../../lib/friendsHelpers';

const BAR_COLORS = [
  '#A7C99C', // sage
  '#C3DDF5', // pastel blue
  '#D6CCF5', // pastel lavender
  '#F3DFAE', // pastel amber
  '#BFE7D3', // pastel mint
];

interface FriendsSectionProps {
  signedIn: boolean;
  signingIn: boolean;
  friends: FriendSummary[];
  incomingCount: number;
  myFriendCode: string | null;
  error: string | null;
  onSignIn: () => void;
  onOpenShareView: () => void;
  onSearchFriend: (query: string) => Promise<PublicProfile | null>;
  onSendRequest: (target: PublicProfile) => Promise<boolean>;
  onRemoveFriend: (friendshipId: string) => Promise<void>;
}

function FriendAvatar({ name, photoURL }: { name: string; photoURL: string }) {
  const [imgFailed, setImgFailed] = useState(false);

  if (photoURL && !imgFailed) {
    return (
      <img
        src={photoURL}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className="w-8 h-8 rounded-full object-cover border border-white/[0.12] shrink-0"
      />
    );
  }

  return (
    <div className="w-8 h-8 rounded-full bg-[#244D36] border border-[#A7C99C]/30 text-[#E8E4DA] text-[11px] font-semibold flex items-center justify-center shrink-0">
      {getInitials(name)}
    </div>
  );
}

export function FriendsSection({
  signedIn,
  signingIn,
  friends,
  incomingCount,
  myFriendCode,
  error,
  onSignIn,
  onOpenShareView,
  onSearchFriend,
  onSendRequest,
  onRemoveFriend,
}: FriendsSectionProps) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchResult, setSearchResult] = useState<PublicProfile | null | undefined>(
    undefined
  );
  const [sending, setSending] = useState(false);
  const [confirmRemoveId, setConfirmRemoveId] = useState<string | null>(null);

  const handleSearch = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    setSearching(true);
    setSearchResult(undefined);
    const found = await onSearchFriend(trimmed);
    setSearchResult(found);
    setSearching(false);
  };

  const handleAdd = async (target: PublicProfile) => {
    setSending(true);
    const ok = await onSendRequest(target);
    setSending(false);
    if (ok) {
      setSearchResult(undefined);
      setQuery('');
      setSearchOpen(false);
    }
  };

  return (
    <section
      aria-label="Friends study comparison"
      data-testid="friends-section"
      className="mt-5 notion-card rounded-xl p-4 space-y-3.5"
    >
      {/* Compact Header */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2">
          <Users className="w-4 h-4 text-[#A7C99C]" />
          <h2 className="text-[15px] font-medium text-[#F2EFE9]">Friends</h2>
          {signedIn && (
            <span className="text-[11px] font-mono text-[#9E9B93] tabular-nums">
              {friends.length}
            </span>
          )}
          {incomingCount > 0 && (
            <button
              type="button"
              onClick={onOpenShareView}
              className="text-[11px] font-medium text-[#F3E1B4] underline decoration-dotted underline-offset-2 hover:text-white cursor-pointer"
            >
              {incomingCount} request{incomingCount === 1 ? '' : 's'}
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          {signedIn ? (
            <>
              <button
                type="button"
                onClick={() => {
                  setSearchOpen((prev) => !prev);
                  setSearchResult(undefined);
                }}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#2A2A2A] hover:bg-[#333333] border border-white/[0.08] text-[11.5px] text-[#E8E4DA] cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5 text-[#A7C99C]" />
                <span>Add Friend</span>
              </button>
              <button
                type="button"
                onClick={onOpenShareView}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#1C2B22] hover:bg-[#244D36] border border-[#A7C99C]/25 text-[11.5px] text-[#D4E6CF] cursor-pointer"
              >
                <Share2 className="w-3.5 h-3.5 text-[#A7C99C]" />
                <span>{myFriendCode ?? 'Share'}</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onOpenShareView}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#1C2B22] hover:bg-[#244D36] border border-[#A7C99C]/25 text-[11.5px] text-[#D4E6CF] cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5 text-[#A7C99C]" />
              <span>Share &amp; Friends</span>
            </button>
          )}
        </div>
      </div>

      {/* Inline Search / Add Bar */}
      {signedIn && searchOpen && (
        <div className="p-3 rounded-lg bg-[#191919] border border-white/[0.08] space-y-2.5">
          <form onSubmit={handleSearch} className="flex flex-wrap sm:flex-nowrap items-center gap-2">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-3.5 h-3.5 text-[#7F7C75] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Username, friend code (PULSE-...), or invite link"
                className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-[#222222] border border-white/[0.09] text-xs text-[#F2EFE9] placeholder:text-[#6B6861]"
              />
            </div>
            <button
              type="submit"
              disabled={searching}
              className="px-3 py-1.5 rounded-lg bg-[#244D36] hover:bg-[#2E6245] text-xs font-medium text-[#F2EFE9] cursor-pointer disabled:opacity-60 inline-flex items-center gap-1.5"
            >
              {searching && <Loader2 className="w-3 h-3 animate-spin" />}
              <span>Search</span>
            </button>
            <button
              type="button"
              aria-label="Close friend search"
              onClick={() => {
                setSearchOpen(false);
                setSearchResult(undefined);
              }}
              className="p-1.5 rounded-lg text-[#8E8A82] hover:text-[#F2EFE9] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </form>

          {error && <p className="text-[11.5px] text-[#F4A6A6]">{error}</p>}

          {searchResult === null && (
            <p className="text-[11.5px] text-[#9E9B93]">
              No account matched that username, code, or invite link.
            </p>
          )}

          {searchResult && (
            <div className="flex items-center justify-between gap-3 p-2.5 rounded-lg bg-[#222222] border border-white/[0.08]">
              <div className="flex items-center gap-2.5 min-w-0">
                <FriendAvatar name={searchResult.displayName} photoURL={searchResult.photoURL} />
                <div className="min-w-0">
                  <p className="text-xs font-medium text-[#F2EFE9] truncate">
                    {searchResult.displayName}
                  </p>
                  <p className="text-[11px] text-[#9E9B93] truncate">
                    @{searchResult.username} · {searchResult.friendCode}
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={sending}
                onClick={() => handleAdd(searchResult)}
                className="px-2.5 py-1.5 rounded-lg bg-[#244D36] hover:bg-[#2E6245] text-[11.5px] font-medium text-[#F2EFE9] cursor-pointer disabled:opacity-60 whitespace-nowrap"
              >
                {sending ? 'Sending...' : 'Send Request'}
              </button>
            </div>
          )}
        </div>
      )}

      {/* Body */}
      {!signedIn ? (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-2 px-3 rounded-lg bg-[#191919]/80 border border-white/[0.06]">
          <p className="text-xs text-[#A8A49B]">
            Sign in with Google to add friends, compare today&apos;s study hours, and share your invite code.
          </p>
          <button
            type="button"
            disabled={signingIn}
            onClick={onSignIn}
            className="shrink-0 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#244D36] hover:bg-[#2E6245] border border-[#A7C99C]/30 text-xs font-medium text-[#F2EFE9] cursor-pointer disabled:opacity-60"
          >
            {signingIn && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>Connect Google</span>
          </button>
        </div>
      ) : friends.length === 0 ? (
        <div className="py-3 px-3 rounded-lg bg-[#191919]/70 border border-dashed border-white/[0.1] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <p className="text-xs text-[#9E9B93]">
            No friends added yet. Search by username, friend code, or invite link to see their study hours for today.
          </p>
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="shrink-0 text-xs font-medium text-[#A7C99C] hover:text-[#F2EFE9] cursor-pointer whitespace-nowrap"
          >
            Add your first friend
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {friends.map((friend) => {
            const name = friend.profile?.displayName ?? 'Friend';
            const username = friend.profile?.username ?? 'student';
            const photoURL = friend.profile?.photoURL ?? '';
            const { totalSeconds, subjects, isStaleDay, showTotal, showSubjects } =
              friend.stats;
            const maxSubjectSeconds = Math.max(
              1,
              ...subjects.map((s) => s.seconds)
            );
            const totalForBar = Math.max(
              1,
              subjects.reduce((acc, s) => acc + s.seconds, 0)
            );

            return (
              <article
                key={friend.friendshipId}
                className="rounded-lg bg-[#191919] border border-white/[0.07] p-3 flex flex-col gap-2.5"
              >
                {/* Top row: Avatar, Name, Today's total, Remove */}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <FriendAvatar name={name} photoURL={photoURL} />
                    <div className="min-w-0">
                      <p className="text-[13px] font-medium text-[#F2EFE9] truncate leading-tight">
                        {name}
                      </p>
                      <p className="text-[10.5px] text-[#8E8A82] truncate">
                        @{username}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-1.5 shrink-0">
                    <div className="text-right">
                      <p
                        className="text-[14px] font-semibold text-[#A7C99C] tabular-nums leading-tight"
                        style={{ fontFamily: 'var(--font-mono)' }}
                      >
                        {showTotal ? formatCompactStudyTime(totalSeconds) : 'Private'}
                      </p>
                      <p className="text-[10px] text-[#8E8A82]">today</p>
                    </div>

                    {confirmRemoveId === friend.friendshipId ? (
                      <div className="flex items-center gap-0.5 pl-1">
                        <button
                          type="button"
                          aria-label={`Confirm remove ${name}`}
                          onClick={() => {
                            void onRemoveFriend(friend.friendshipId);
                            setConfirmRemoveId(null);
                          }}
                          className="p-1 rounded text-[#F4A6A6] hover:bg-[#F4A6A6]/15 cursor-pointer"
                        >
                          <Check className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          aria-label="Cancel remove"
                          onClick={() => setConfirmRemoveId(null)}
                          className="p-1 rounded text-[#8E8A82] hover:text-white cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        aria-label={`Remove ${name}`}
                        title="Remove friend"
                        onClick={() => setConfirmRemoveId(friend.friendshipId)}
                        className="p-1 rounded text-[#6B6861] hover:text-[#F4A6A6] transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Subject-wise today breakdown + small bar graph */}
                {!showSubjects ? (
                  <p className="text-[11px] text-[#7F7C75] italic">
                    Subject breakdown hidden by friend.
                  </p>
                ) : isStaleDay || subjects.length === 0 ? (
                  <p className="text-[11px] text-[#7F7C75]">
                    No subjects logged today yet.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {/* Stacked mini distribution bar */}
                    <div
                      aria-label={`${name} today subject distribution`}
                      className="h-2 rounded-full bg-white/[0.06] overflow-hidden flex gap-px"
                    >
                      {subjects.slice(0, 5).map((sub, idx) => (
                        <div
                          key={sub.name}
                          title={`${sub.name}: ${formatCompactStudyTime(sub.seconds)}`}
                          style={{
                            width: `${Math.max(4, (sub.seconds / totalForBar) * 100)}%`,
                            backgroundColor: BAR_COLORS[idx % BAR_COLORS.length],
                          }}
                          className="h-full first:rounded-l-full last:rounded-r-full"
                        />
                      ))}
                    </div>

                    {/* Subject-wise times + mini bars */}
                    <div className="space-y-1">
                      {subjects.slice(0, 4).map((sub, idx) => {
                        const color = BAR_COLORS[idx % BAR_COLORS.length];
                        const widthPct = Math.max(
                          6,
                          Math.round((sub.seconds / maxSubjectSeconds) * 100)
                        );
                        return (
                          <div
                            key={sub.name}
                            className="flex items-center gap-2 text-[11px]"
                          >
                            <span
                              className="w-1.5 h-1.5 rounded-full shrink-0"
                              style={{ backgroundColor: color }}
                            />
                            <span className="text-[#D8D4CA] truncate min-w-0 flex-1">
                              {sub.name} –{' '}
                              <span className="text-[#F2EFE9] font-mono tabular-nums">
                                {formatCompactStudyTime(sub.seconds)}
                              </span>
                            </span>
                            <div className="w-12 h-1 rounded-full bg-white/[0.07] overflow-hidden shrink-0">
                              <div
                                style={{
                                  width: `${widthPct}%`,
                                  backgroundColor: color,
                                }}
                                className="h-full rounded-full"
                              />
                            </div>
                          </div>
                        );
                      })}
                      {subjects.length > 4 && (
                        <p className="text-[10px] text-[#7F7C75] pl-3.5">
                          +{subjects.length - 4} more subject{subjects.length - 4 === 1 ? '' : 's'}
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
