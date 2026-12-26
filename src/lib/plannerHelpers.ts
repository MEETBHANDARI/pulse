import type {
  ActiveStopwatchState,
  CounterHabit,
  ExpenseCategory,
  ExpenseItem,
  FocusTimerState,
  StudySession,
  TimerMode,
  WeeklyStudyTask,
} from '../types/planner';

export function getTodayISO(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getOffsetISO(daysFromToday: number, base = new Date()): string {
  const d = new Date(base);
  d.setDate(d.getDate() + daysFromToday);
  return getTodayISO(d);
}

export function getGreeting(date = new Date()): string {
  const h = date.getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number.isFinite(amount) ? amount : 0);
}

export function formatClockMMSS(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function computeRemainingSeconds(
  timer: FocusTimerState,
  nowMs = Date.now()
): number {
  if (!timer.running || !timer.endTimestamp) {
    return Math.max(0, Math.floor(timer.remainingSeconds));
  }
  return Math.max(0, Math.ceil((timer.endTimestamp - nowMs) / 1000));
}

export function getTimerModeDurationSeconds(
  mode: TimerMode,
  customMinutes: number
): number {
  switch (mode) {
    case 'focus':
      return 25 * 60;
    case 'short-break':
      return 5 * 60;
    case 'long-break':
      return 15 * 60;
    case 'custom':
      return Math.max(1, Math.min(180, Math.round(customMinutes || 25))) * 60;
  }
}

export function formatCountdown(
  dateStr: string,
  timeStr = '23:59',
  nowMs = Date.now()
): { label: string; urgency: 'overdue' | 'today' | 'soon' | 'later' } {
  const safeTime = timeStr && timeStr.includes(':') ? timeStr : '23:59';
  const target = new Date(`${dateStr}T${safeTime}:00`).getTime();
  if (Number.isNaN(target)) {
    return { label: dateStr, urgency: 'later' };
  }
  const diffMs = target - nowMs;
  if (diffMs < 0) {
    const overdueDays = Math.max(1, Math.floor(Math.abs(diffMs) / 86400000));
    return {
      label: overdueDays === 1 ? 'Overdue' : `${overdueDays}d overdue`,
      urgency: 'overdue',
    };
  }
  const totalMinutes = Math.floor(diffMs / 60000);
  const days = Math.floor(totalMinutes / 1440);
  const hours = Math.floor((totalMinutes % 1440) / 60);
  const mins = totalMinutes % 60;

  if (days === 0 && hours === 0) {
    return { label: `${mins}m left`, urgency: 'today' };
  }
  if (days === 0) {
    return { label: `${hours}h ${mins}m left`, urgency: 'today' };
  }
  if (days === 1) {
    return { label: `1d ${hours}h left`, urgency: 'soon' };
  }
  if (days <= 3) {
    return { label: `${days}d ${hours}h left`, urgency: 'soon' };
  }
  return { label: `${days}d left`, urgency: 'later' };
}

export function computeHabitCompletionPct(habits: CounterHabit[]): number {
  if (habits.length === 0) return 0;
  const totalRatio = habits.reduce((sum, h) => {
    const target = Math.max(1, h.target);
    return sum + Math.min(1, Math.max(0, h.current / target));
  }, 0);
  return Math.round((totalRatio / habits.length) * 100);
}

export function computeExpenseSummary(
  expenses: ExpenseItem[],
  monthlyBudget: number,
  todayISO = getTodayISO()
): {
  todayTotal: number;
  monthlyTotal: number;
  remaining: number;
  budgetPct: number;
  byCategory: Array<{ category: ExpenseCategory; total: number; pct: number }>;
} {
  const monthPrefix = todayISO.slice(0, 7);
  let todayTotal = 0;
  let monthlyTotal = 0;
  const catMap = new Map<ExpenseCategory, number>();

  for (const item of expenses) {
    if (item.date === todayISO) {
      todayTotal += item.amount;
    }
    if (item.date.startsWith(monthPrefix)) {
      monthlyTotal += item.amount;
      catMap.set(item.category, (catMap.get(item.category) ?? 0) + item.amount);
    }
  }

  const byCategory = Array.from(catMap.entries())
    .map(([category, total]) => ({
      category,
      total,
      pct: monthlyTotal > 0 ? Math.round((total / monthlyTotal) * 100) : 0,
    }))
    .sort((a, b) => b.total - a.total);

  const safeBudget = Math.max(1, monthlyBudget);
  return {
    todayTotal,
    monthlyTotal,
    remaining: monthlyBudget - monthlyTotal,
    budgetPct: Math.min(100, Math.round((monthlyTotal / safeBudget) * 100)),
    byCategory,
  };
}

export function computeWeeklyStudyStats(tasks: WeeklyStudyTask[]): {
  completed: number;
  total: number;
  pct: number;
  minutesDone: number;
  minutesTotal: number;
} {
  const total = tasks.length;
  const completed = tasks.filter((t) => t.completed).length;
  const minutesTotal = tasks.reduce((s, t) => s + t.durationMinutes, 0);
  const minutesDone = tasks
    .filter((t) => t.completed)
    .reduce((s, t) => s + t.durationMinutes, 0);
  return {
    completed,
    total,
    pct: total > 0 ? Math.round((completed / total) * 100) : 0,
    minutesDone,
    minutesTotal,
  };
}

export function computeElapsedMs(
  sw: ActiveStopwatchState,
  nowMs = Date.now()
): number {
  const base = Math.max(0, sw.accumulatedMs);
  if (!sw.running || sw.segmentStartedAt === null) {
    return base;
  }
  return base + Math.max(0, nowMs - sw.segmentStartedAt);
}

export function formatStopwatchHMS(totalMs: number): string {
  const totalSeconds = Math.max(0, Math.floor(totalMs / 1000));
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatDurationHuman(totalSeconds: number): string {
  const sec = Math.max(0, Math.round(totalSeconds));
  if (sec < 60) return `${sec}s`;
  const hrs = Math.floor(sec / 3600);
  const mins = Math.floor((sec % 3600) / 60);
  if (hrs === 0) return `${mins}m`;
  if (mins === 0) return `${hrs}h`;
  return `${hrs}h ${mins}m`;
}

export function computeSubjectAnalytics(
  sessions: StudySession[],
  subjectId: string | null,
  todayISO = getTodayISO()
): {
  totalSeconds: number;
  todaySeconds: number;
  weeklySeconds: number;
  sessionCount: number;
  history: StudySession[];
} {
  const weekCutoff = getOffsetISO(-6, new Date(`${todayISO}T12:00:00`));
  const matching = sessions
    .filter((s) => s.subjectId === subjectId)
    .sort((a, b) => b.endedAt - a.endedAt);

  let totalSeconds = 0;
  let todaySeconds = 0;
  let weeklySeconds = 0;

  for (const s of matching) {
    totalSeconds += s.durationSeconds;
    if (s.date === todayISO) {
      todaySeconds += s.durationSeconds;
    }
    if (s.date >= weekCutoff && s.date <= todayISO) {
      weeklySeconds += s.durationSeconds;
    }
  }

  return {
    totalSeconds,
    todaySeconds,
    weeklySeconds,
    sessionCount: matching.length,
    history: matching,
  };
}

export function computeTotalStudySecondsToday(
  sessions: StudySession[],
  todayISO = getTodayISO()
): number {
  return sessions
    .filter((s) => s.date === todayISO)
    .reduce((sum, s) => sum + s.durationSeconds, 0);
}

export function sortExpensesNewestFirst(expenses: ExpenseItem[]): ExpenseItem[] {
  return [...expenses].sort((a, b) => {
    const dateDiff = b.date.localeCompare(a.date);
    if (dateDiff !== 0) return dateDiff;
    return (b.createdAt ?? 0) - (a.createdAt ?? 0);
  });
}

export function getTodayMidnightMs(nowMs = Date.now()): number {
  const d = new Date(nowMs);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

export function getNextMidnightDelayMs(nowMs = Date.now()): number {
  const next = new Date(nowMs);
  next.setHours(24, 0, 0, 50);
  return Math.max(500, next.getTime() - nowMs);
}

/**
 * Safely splits/closes any unsaved active or paused session that started before
 * today's 12:00 AM midnight so previous days' records stay preserved in history
 * and today's Study Timer starts fresh at 00:00:00 without carrying over.
 */
export function splitActiveSessionAcrossMidnight(
  sw: ActiveStopwatchState,
  nowMs = Date.now()
): {
  sessionsToSave: StudySession[];
  nextStopwatch: ActiveStopwatchState;
  rolledOver: boolean;
} {
  const hasUnsaved =
    sw.running || sw.accumulatedMs > 0 || sw.sessionStartedAt !== null;
  if (!hasUnsaved) {
    return { sessionsToSave: [], nextStopwatch: sw, rolledOver: false };
  }

  const todayISO = getTodayISO(new Date(nowMs));
  const todayMidnightMs = getTodayMidnightMs(nowMs);
  const anchorStartMs = sw.sessionStartedAt ?? sw.segmentStartedAt ?? nowMs;
  const anchorDateISO = getTodayISO(new Date(anchorStartMs));

  if (anchorDateISO >= todayISO) {
    return { sessionsToSave: [], nextStopwatch: sw, rolledOver: false };
  }

  const sessionsToSave: StudySession[] = [];

  // Paused session left over from a prior day: save accumulated time to that day and reset.
  if (!sw.running || sw.segmentStartedAt === null) {
    if (sw.accumulatedMs >= 1000) {
      const durationSeconds = Math.max(1, Math.round(sw.accumulatedMs / 1000));
      const priorDayEnd = getTodayMidnightMs(anchorStartMs) + 86_400_000 - 1;
      sessionsToSave.push({
        id: `sess-roll-${anchorStartMs}-${Math.random().toString(36).slice(2, 6)}`,
        subjectId: sw.subjectId,
        subjectName: sw.subjectName,
        startedAt: anchorStartMs,
        endedAt: Math.min(priorDayEnd, anchorStartMs + sw.accumulatedMs),
        durationSeconds,
        date: anchorDateISO,
      });
    }
    return {
      sessionsToSave,
      nextStopwatch: {
        subjectId: sw.subjectId,
        subjectName: sw.subjectName,
        running: false,
        sessionStartedAt: null,
        segmentStartedAt: null,
        accumulatedMs: 0,
        lockInOpen: false,
      },
      rolledOver: true,
    };
  }

  // Running session crossed midnight (possibly multiple midnights if tab was closed).
  let cursorStartMs = sw.segmentStartedAt;
  let remainingPriorAccumMs = Math.max(0, sw.accumulatedMs);
  let safetyCounter = 0;

  // Attribute any paused accumulation to anchorDateISO if segment started on a later day.
  if (remainingPriorAccumMs > 0 && getTodayISO(new Date(cursorStartMs)) > anchorDateISO) {
    const durationSeconds = Math.max(1, Math.round(remainingPriorAccumMs / 1000));
    const anchorDayEnd = getTodayMidnightMs(anchorStartMs) + 86_400_000 - 1;
    sessionsToSave.push({
      id: `sess-roll-${anchorStartMs}-${safetyCounter++}`,
      subjectId: sw.subjectId,
      subjectName: sw.subjectName,
      startedAt: anchorStartMs,
      endedAt: Math.min(anchorDayEnd, anchorStartMs + remainingPriorAccumMs),
      durationSeconds,
      date: anchorDateISO,
    });
    remainingPriorAccumMs = 0;
  }

  while (cursorStartMs < todayMidnightMs && safetyCounter < 31) {
    const sliceDateISO = getTodayISO(new Date(cursorStartMs));
    const sliceDayStart = new Date(cursorStartMs);
    sliceDayStart.setHours(0, 0, 0, 0);
    const nextDayMidnight = new Date(sliceDayStart);
    nextDayMidnight.setDate(nextDayMidnight.getDate() + 1);
    const sliceEndMs = Math.min(todayMidnightMs, nextDayMidnight.getTime());

    const sliceMs = remainingPriorAccumMs + Math.max(0, sliceEndMs - cursorStartMs);
    remainingPriorAccumMs = 0;

    if (sliceMs >= 1000) {
      sessionsToSave.push({
        id: `sess-roll-${cursorStartMs}-${safetyCounter++}`,
        subjectId: sw.subjectId,
        subjectName: sw.subjectName,
        startedAt: cursorStartMs,
        endedAt: sliceEndMs - 1,
        durationSeconds: Math.max(1, Math.round(sliceMs / 1000)),
        date: sliceDateISO,
      });
    }

    cursorStartMs = sliceEndMs;
  }

  return {
    sessionsToSave,
    nextStopwatch: {
      ...sw,
      running: true,
      sessionStartedAt: todayMidnightMs,
      segmentStartedAt: todayMidnightMs,
      accumulatedMs: 0,
    },
    rolledOver: true,
  };
}

