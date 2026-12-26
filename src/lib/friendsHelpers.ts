import type { StudySession } from '../types/planner';
import type {
  FriendDisplayStats,
  PublicProfile,
  SharedSubjectStat,
} from '../types/friends';

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const FRIEND_CODE_RE = /^PULSE-[A-Z0-9]{4,10}$/;
const USERNAME_RE = /^[a-z0-9_]{3,24}$/;

export function generateFriendCode(seedUid?: string): string {
  let code = '';
  if (seedUid && seedUid.length > 0) {
    // Deterministic 6-char hash from UID so repeated calls in one session stay consistent
    let hash = 2166136261;
    for (let i = 0; i < seedUid.length; i += 1) {
      hash ^= seedUid.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    let num = Math.abs(hash >>> 0);
    for (let i = 0; i < 6; i += 1) {
      code += CODE_ALPHABET[num % CODE_ALPHABET.length];
      num = Math.floor(num / CODE_ALPHABET.length) + ((hash >>> (i * 3)) & 31);
    }
    return `PULSE-${code}`;
  }

  for (let i = 0; i < 6; i += 1) {
    code += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
  }
  return `PULSE-${code}`;
}

export function normalizeUsername(raw: string, fallbackSeed = 'student'): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/^@+/, '')
    .replace(/[^a-z0-9_]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .replace(/_{2,}/g, '_')
    .slice(0, 24);

  if (cleaned.length >= 3) {
    return cleaned;
  }

  const seed = fallbackSeed
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .slice(0, 8) || 'user';
  return `${cleaned || 'pulse'}_${seed}`.slice(0, 24);
}

export function isValidUsername(name: string): boolean {
  return USERNAME_RE.test(name);
}

export function isValidFriendCode(code: string): boolean {
  return FRIEND_CODE_RE.test(code);
}

export function sanitizeDisplayName(raw: string | null | undefined): string {
  const cleaned = (raw ?? '').trim().replace(/\s+/g, ' ').slice(0, 60);
  return cleaned.length > 0 ? cleaned : 'Student';
}

export function sanitizePhotoURL(raw: string | null | undefined): string {
  const trimmed = (raw ?? '').trim();
  if (!trimmed || trimmed.length > 400) return '';
  if (trimmed.startsWith('https://') || trimmed.startsWith('http://')) {
    return trimmed;
  }
  return '';
}

export function parseFriendLookupInput(
  raw: string
): { kind: 'code' | 'username'; value: string } | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // Full or partial invitation URL containing ?invite=...
  if (trimmed.includes('invite=')) {
    try {
      const url = trimmed.startsWith('http')
        ? new URL(trimmed)
        : new URL(trimmed, 'https://pulse.local');
      const inviteParam = url.searchParams.get('invite')?.trim().toUpperCase();
      if (inviteParam && isValidFriendCode(inviteParam)) {
        return { kind: 'code', value: inviteParam };
      }
    } catch {
      const match = trimmed.match(/invite=([A-Za-z0-9-]+)/);
      if (match) {
        const candidate = match[1].toUpperCase();
        if (isValidFriendCode(candidate)) {
          return { kind: 'code', value: candidate };
        }
      }
    }
    return null;
  }

  // Raw friend code (case-insensitive)
  const upper = trimmed.toUpperCase();
  if (isValidFriendCode(upper)) {
    return { kind: 'code', value: upper };
  }

  // Username (with or without leading @)
  const usernameCandidate = trimmed.replace(/^@+/, '').toLowerCase();
  if (isValidUsername(usernameCandidate)) {
    return { kind: 'username', value: usernameCandidate };
  }

  return null;
}

export function computeTodaySharedSubjects(
  sessions: StudySession[],
  todayISO: string
): SharedSubjectStat[] {
  const totals = new Map<string, number>();

  for (const session of sessions) {
    if (session.date !== todayISO) continue;
    const rawName = (session.subjectName || 'General Study').trim().slice(0, 60);
    if (!rawName) continue;
    const secs = Math.max(0, Math.round(session.durationSeconds || 0));
    if (secs <= 0) continue;
    totals.set(rawName, (totals.get(rawName) ?? 0) + secs);
  }

  return Array.from(totals.entries())
    .map(([name, seconds]) => ({
      name,
      seconds: Math.min(86400, seconds),
    }))
    .sort((a, b) => b.seconds - a.seconds || a.name.localeCompare(b.name))
    .slice(0, 12);
}

export function getSortedFriendshipId(uidA: string, uidB: string): string {
  return uidA < uidB ? `${uidA}_${uidB}` : `${uidB}_${uidA}`;
}

export function formatFriendDisplayStats(
  profile: PublicProfile | null,
  todayISO: string
): FriendDisplayStats {
  if (!profile) {
    return {
      totalSeconds: 0,
      subjects: [],
      isStaleDay: true,
      showTotal: false,
      showSubjects: false,
    };
  }

  const isStaleDay = profile.todayDate !== todayISO;
  const showTotal = profile.shareTotalTime;
  const showSubjects = profile.shareSubjects;

  if (isStaleDay) {
    return {
      totalSeconds: 0,
      subjects: [],
      isStaleDay: true,
      showTotal,
      showSubjects,
    };
  }

  return {
    totalSeconds: showTotal
      ? Math.max(0, Math.min(86400, Math.round(profile.todayTotalSeconds || 0)))
      : 0,
    subjects: showSubjects
      ? [...(profile.todaySubjects ?? [])]
          .filter((s) => s.seconds > 0 && s.name.trim().length > 0)
          .sort((a, b) => b.seconds - a.seconds)
          .slice(0, 12)
      : [],
    isStaleDay: false,
    showTotal,
    showSubjects,
  };
}

export function formatCompactStudyTime(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  if (safe === 0) return '0m';
  const hours = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  if (hours > 0 && mins > 0) return `${hours}h ${mins}m`;
  if (hours > 0) return `${hours}h`;
  if (mins > 0) return `${mins}m`;
  return '<1m';
}

export function getInviteLink(friendCode: string, origin?: string): string {
  const base =
    origin ?? (typeof window !== 'undefined' ? window.location.origin : 'https://pulse.app');
  return `${base}/?invite=${encodeURIComponent(friendCode)}`;
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'S';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}
