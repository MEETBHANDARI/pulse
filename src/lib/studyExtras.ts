import type {
  ActiveStopwatchState,
  CustomSubject,
  HydrationSettings,
  SleepRecord,
  StudySession,
} from '../types/planner';
import { getTodayISO } from './plannerHelpers';

export type StudyBand = 'grey' | 'green' | 'yellow' | 'red';

export interface StudyColorInfo {
  band: StudyBand;
  label: string;
  hex: string;
  textClass: string;
}

/**
 * Colour coding based on study time per subject:
 * - Up to 1 hour (<= 3600s): Grey
 * - More than 1–5 hours (> 3600s && <= 18000s): Green
 * - More than 5–10 hours (> 18000s && <= 36000s): Yellow
 * - More than 10 hours (> 36000s): Red
 */
export function getStudyDurationColor(seconds: number): StudyColorInfo {
  const safe = Math.max(0, seconds);
  if (safe <= 3600) {
    return {
      band: 'grey',
      label: '≤ 1h',
      hex: '#8E8A82',
      textClass: 'text-[#B8B4AA]',
    };
  }
  if (safe <= 18000) {
    return {
      band: 'green',
      label: '1–5h',
      hex: '#A7C99C',
      textClass: 'text-[#A7C99C]',
    };
  }
  if (safe <= 36000) {
    return {
      band: 'yellow',
      label: '5–10h',
      hex: '#E6C667',
      textClass: 'text-[#F3DFAD]',
    };
  }
  return {
    band: 'red',
    label: '> 10h',
    hex: '#E57A7A',
    textClass: 'text-[#F4A6A6]',
  };
}

export interface TodaySubjectBarItem {
  subjectId: string | null;
  subjectName: string;
  savedSeconds: number;
  liveSeconds: number;
  totalSeconds: number;
  color: StudyColorInfo;
}

/**
 * Aggregates today's saved sessions + active live timer per subject.
 * Includes all user-added subjects so every subject stays visible and synced.
 */
export function computeTodaySubjectBreakdown(
  customSubjects: CustomSubject[],
  sessions: StudySession[],
  activeStopwatch: ActiveStopwatchState,
  elapsedMs: number,
  todayISO = getTodayISO()
): TodaySubjectBarItem[] {
  const byKey = new Map<string, { subjectId: string | null; subjectName: string; savedSeconds: number; liveSeconds: number }>();

  for (const sub of customSubjects) {
    byKey.set(sub.id, {
      subjectId: sub.id,
      subjectName: sub.name,
      savedSeconds: 0,
      liveSeconds: 0,
    });
  }

  for (const sess of sessions) {
    if (sess.date !== todayISO) continue;
    const key = sess.subjectId ?? `name:${sess.subjectName.toLowerCase()}`;
    const existing = byKey.get(key);
    if (existing) {
      existing.savedSeconds += Math.max(0, sess.durationSeconds);
    } else if (sess.subjectId === null && sess.durationSeconds > 0) {
      byKey.set(key, {
        subjectId: null,
        subjectName: sess.subjectName || 'General Study',
        savedSeconds: Math.max(0, sess.durationSeconds),
        liveSeconds: 0,
      });
    }
  }

  const liveSeconds = Math.floor(Math.max(0, elapsedMs) / 1000);
  if (liveSeconds > 0 || activeStopwatch.running) {
    const activeKey =
      activeStopwatch.subjectId ??
      `name:${(activeStopwatch.subjectName || 'General Study').toLowerCase()}`;
    const existing = byKey.get(activeKey);
    if (existing) {
      existing.liveSeconds += liveSeconds;
    } else if (liveSeconds > 0) {
      byKey.set(activeKey, {
        subjectId: activeStopwatch.subjectId,
        subjectName: activeStopwatch.subjectName || 'General Study',
        savedSeconds: 0,
        liveSeconds,
      });
    }
  }

  return Array.from(byKey.values())
    .map((item) => {
      const totalSeconds = item.savedSeconds + item.liveSeconds;
      return {
        ...item,
        totalSeconds,
        color: getStudyDurationColor(totalSeconds),
      };
    })
    .sort((a, b) => b.totalSeconds - a.totalSeconds || a.subjectName.localeCompare(b.subjectName));
}

export interface WeekStudyDay {
  date: string; // YYYY-MM-DD
  shortLabel: string; // Mon..Sun
  fullLabel: string; // Monday..Sunday
  totalSeconds: number;
  hours: number;
  isToday: boolean;
}

const WEEK_DAY_LABELS = [
  { short: 'Mon', full: 'Monday' },
  { short: 'Tue', full: 'Tuesday' },
  { short: 'Wed', full: 'Wednesday' },
  { short: 'Thu', full: 'Thursday' },
  { short: 'Fri', full: 'Friday' },
  { short: 'Sat', full: 'Saturday' },
  { short: 'Sun', full: 'Sunday' },
];

/**
 * Computes Monday–Sunday study totals for the current week containing todayISO.
 * Automatically folds in liveElapsedMs for today's active session.
 */
export function computeCurrentWeekStudyDays(
  sessions: StudySession[],
  todayISO = getTodayISO(),
  liveElapsedMs = 0
): { days: WeekStudyDay[]; totalSeconds: number; totalHours: number } {
  const anchor = new Date(`${todayISO}T12:00:00`);
  const jsDay = anchor.getDay(); // 0=Sun, 1=Mon..6=Sat
  const daysFromMonday = jsDay === 0 ? 6 : jsDay - 1;
  const monday = new Date(anchor);
  monday.setDate(anchor.getDate() - daysFromMonday);

  const dailyTotals = new Map<string, number>();
  for (const sess of sessions) {
    dailyTotals.set(sess.date, (dailyTotals.get(sess.date) ?? 0) + Math.max(0, sess.durationSeconds));
  }

  const liveSeconds = Math.floor(Math.max(0, liveElapsedMs) / 1000);
  const days: WeekStudyDay[] = [];
  let totalSeconds = 0;

  for (let i = 0; i < 7; i += 1) {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    const iso = getTodayISO(d);
    const isToday = iso === todayISO;
    const secs = (dailyTotals.get(iso) ?? 0) + (isToday ? liveSeconds : 0);
    totalSeconds += secs;
    days.push({
      date: iso,
      shortLabel: WEEK_DAY_LABELS[i].short,
      fullLabel: WEEK_DAY_LABELS[i].full,
      totalSeconds: secs,
      hours: Number((secs / 3600).toFixed(2)),
      isToday,
    });
  }

  return {
    days,
    totalSeconds,
    totalHours: Number((totalSeconds / 3600).toFixed(2)),
  };
}

/**
 * Calculates sleep duration in hours between bedTime ("HH:MM") and wakeTime ("HH:MM").
 * Automatically handles overnight sleep crossing midnight (e.g. 23:30 -> 07:00 = 7.5h).
 */
export function calculateSleepDurationHours(bedTime: string, wakeTime: string): number {
  const [bh, bm] = bedTime.split(':').map(Number);
  const [wh, wm] = wakeTime.split(':').map(Number);
  if (
    !Number.isFinite(bh) ||
    !Number.isFinite(bm) ||
    !Number.isFinite(wh) ||
    !Number.isFinite(wm)
  ) {
    return 0;
  }
  const bedMin = bh * 60 + bm;
  const wakeMin = wh * 60 + wm;
  let diffMin = wakeMin - bedMin;
  if (diffMin <= 0) diffMin += 1440;
  return Number((diffMin / 60).toFixed(2));
}

export function computeAverageSleepHours(records: SleepRecord[]): number {
  if (records.length === 0) return 0;
  const sum = records.reduce((acc, r) => acc + Math.max(0, r.durationHours), 0);
  return Number((sum / records.length).toFixed(2));
}

export function formatHoursHM(hours: number): string {
  const totalMin = Math.max(0, Math.round(hours * 60));
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

function parseMinutesOfDay(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return 0;
  return Math.max(0, Math.min(1439, h * 60 + m));
}

export function isTimeWithinWindow(
  nowDate: Date,
  startHHMM: string,
  endHHMM: string
): boolean {
  const nowMin = nowDate.getHours() * 60 + nowDate.getMinutes();
  const startMin = parseMinutesOfDay(startHHMM);
  const endMin = parseMinutesOfDay(endHHMM);

  if (startMin === endMin) return true;
  if (startMin < endMin) {
    return nowMin >= startMin && nowMin < endMin;
  }
  // Overnight window (e.g. 23:00 to 07:00)
  return nowMin >= startMin || nowMin < endMin;
}

export function getEffectiveHydrationIntervalMinutes(settings: HydrationSettings): number {
  if (settings.intervalPreset === 'custom') {
    return Math.max(5, Math.min(240, Math.round(settings.customIntervalMinutes || 45)));
  }
  return settings.intervalPreset;
}

export function getHydrationStatus(
  settings: HydrationSettings,
  nowMs = Date.now()
): 'off' | 'paused' | 'sleep-paused' | 'outside-hours' | 'active' {
  if (!settings.enabled) return 'off';
  if (settings.pausedUntil && settings.pausedUntil > nowMs) return 'paused';
  const nowDate = new Date(nowMs);
  if (
    settings.autoPauseDuringSleep &&
    isTimeWithinWindow(nowDate, settings.sleepStartTime, settings.sleepEndTime)
  ) {
    return 'sleep-paused';
  }
  if (!isTimeWithinWindow(nowDate, settings.startTime, settings.endTime)) {
    return 'outside-hours';
  }
  return 'active';
}

export function computeNextHydrationReminderMs(
  settings: HydrationSettings,
  nowMs = Date.now()
): number | null {
  if (!settings.enabled) return null;
  const intervalMs = getEffectiveHydrationIntervalMinutes(settings) * 60_000;
  return nowMs + intervalMs;
}

export function resetHydrationIfNewDay(
  settings: HydrationSettings,
  todayISO = getTodayISO()
): HydrationSettings {
  if (settings.todayDate === todayISO) return settings;
  return {
    ...settings,
    todayDate: todayISO,
    todayCount: 0,
  };
}

export function formatTimeRemainingShort(targetMs: number | null, nowMs = Date.now()): string {
  if (!targetMs) return '—';
  const diffSec = Math.max(0, Math.ceil((targetMs - nowMs) / 1000));
  if (diffSec === 0) return 'Now';
  const hrs = Math.floor(diffSec / 3600);
  const mins = Math.floor((diffSec % 3600) / 60);
  const secs = diffSec % 60;
  if (hrs > 0) return `${hrs}h ${mins}m`;
  if (mins > 0) return `${mins}m ${String(secs).padStart(2, '0')}s`;
  return `${secs}s`;
}

export function getUniqueSubjectNames(customSubjects: CustomSubject[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const s of customSubjects) {
    const trimmed = s.name.trim();
    const key = trimmed.toLowerCase();
    if (!trimmed || seen.has(key)) continue;
    seen.add(key);
    result.push(trimmed);
  }
  return result;
}
