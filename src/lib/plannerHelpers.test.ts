import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeElapsedMs,
  computeExpenseSummary,
  computeHabitCompletionPct,
  computeRemainingSeconds,
  computeSubjectAnalytics,
  computeWeeklyStudyStats,
  formatCountdown,
  formatDurationHuman,
  formatINR,
  formatStopwatchHMS,
  getNextMidnightDelayMs,
  getTimerModeDurationSeconds,
  sortExpensesNewestFirst,
  splitActiveSessionAcrossMidnight,
} from './plannerHelpers';
import type { ActiveStopwatchState, FocusTimerState } from '../types/planner';

test('computeRemainingSeconds derives exact remaining time from endTimestamp', () => {
  const baseMs = 1_700_000_000_000;
  const runningTimer: FocusTimerState = {
    mode: 'focus',
    durationSeconds: 1500,
    remainingSeconds: 1500,
    running: true,
    endTimestamp: baseMs + 120_000,
    selectedSubject: 'CS 201',
    customMinutes: 30,
    completedSessions: 0,
    totalFocusedMinutes: 0,
    todayDate: '2026-12-22',
    todayFocusedMinutes: 0,
  };

  assert.equal(computeRemainingSeconds(runningTimer, baseMs + 30_000), 90);
  assert.equal(computeRemainingSeconds(runningTimer, baseMs + 150_000), 0);
});

test('computeRemainingSeconds preserves paused time when not running', () => {
  const paused: FocusTimerState = {
    mode: 'short-break',
    durationSeconds: 300,
    remainingSeconds: 185,
    running: false,
    endTimestamp: null,
    selectedSubject: 'Math',
    customMinutes: 25,
    completedSessions: 1,
    totalFocusedMinutes: 25,
    todayDate: '2026-12-22',
    todayFocusedMinutes: 25,
  };

  assert.equal(computeRemainingSeconds(paused, Date.now() + 999_999), 185);
  assert.equal(getTimerModeDurationSeconds('long-break', 40), 900);
  assert.equal(getTimerModeDurationSeconds('custom', 40), 2400);
});

test('formatCountdown returns accurate days, hours, and overdue states', () => {
  const now = new Date('2026-12-22T10:00:00').getTime();
  assert.equal(formatCountdown('2026-12-22', '12:30', now).urgency, 'today');
  assert.equal(formatCountdown('2026-12-24', '10:00', now).label, '2d 0h left');
  assert.equal(formatCountdown('2026-12-20', '10:00', now).urgency, 'overdue');
});

test('computeHabitCompletionPct caps individual habits at 100%', () => {
  const pct = computeHabitCompletionPct([
    {
      id: '1',
      label: 'Read',
      current: 12,
      target: 10,
      unit: 'pages',
      tone: 'sage',
      icon: 'book',
    },
    {
      id: '2',
      label: 'Water',
      current: 4,
      target: 8,
      unit: 'glasses',
      tone: 'blue',
      icon: 'droplets',
    },
  ]);

  assert.equal(pct, 75);
});

test('computeExpenseSummary calculates today, monthly, remaining, and INR formatting', () => {
  const summary = computeExpenseSummary(
    [
      { id: '1', title: 'Lunch', amount: 180, category: 'Food & Canteen', date: '2026-12-22' },
      { id: '2', title: 'Notebooks', amount: 320, category: 'Books & Stationery', date: '2026-12-10' },
      { id: '3', title: 'Old Month', amount: 900, category: 'Other', date: '2026-11-29' },
    ],
    5000,
    '2026-12-22'
  );

  assert.equal(summary.todayTotal, 180);
  assert.equal(summary.monthlyTotal, 500);
  assert.equal(summary.remaining, 4500);
  assert.equal(summary.byCategory[0].category, 'Books & Stationery');
  assert.ok(formatINR(4500).includes('4,500'));
});

test('computeWeeklyStudyStats computes completed counts and minutes', () => {
  const stats = computeWeeklyStudyStats([
    { id: 'a', day: 'Monday', title: 'Notes', subject: 'Physics', durationMinutes: 60, completed: true },
    { id: 'b', day: 'Tuesday', title: 'Drills', subject: 'Math', durationMinutes: 45, completed: false },
  ]);

  assert.equal(stats.completed, 1);
  assert.equal(stats.total, 2);
  assert.equal(stats.pct, 50);
  assert.equal(stats.minutesDone, 60);
  assert.equal(stats.minutesTotal, 105);
});

test('computeElapsedMs survives reload using segmentStartedAt and accumulatedMs', () => {
  const start = 1_700_000_000_000;
  const sw: ActiveStopwatchState = {
    subjectId: 'sub-1',
    subjectName: 'Physics',
    running: true,
    sessionStartedAt: start - 10_000,
    segmentStartedAt: start,
    accumulatedMs: 120_000, // 2 min from prior segment
    lockInOpen: false,
  };

  assert.equal(computeElapsedMs(sw, start + 65_000), 185_000);
  assert.equal(formatStopwatchHMS(185_000), '00:03:05');
  assert.equal(formatStopwatchHMS(3_661_000), '01:01:01');
  assert.equal(formatDurationHuman(3720), '1h 2m');
});

test('computeSubjectAnalytics keeps study durations strictly isolated per subject', () => {
  const analytics = computeSubjectAnalytics(
    [
      {
        id: 's1',
        subjectId: 'math',
        subjectName: 'Math',
        startedAt: 1000,
        endedAt: 2000,
        durationSeconds: 1800,
        date: '2026-12-22',
      },
      {
        id: 's2',
        subjectId: 'bio',
        subjectName: 'Biology',
        startedAt: 3000,
        endedAt: 4000,
        durationSeconds: 3600,
        date: '2026-12-22',
      },
      {
        id: 's3',
        subjectId: 'math',
        subjectName: 'Math',
        startedAt: 5000,
        endedAt: 6000,
        durationSeconds: 1200,
        date: '2026-12-18',
      },
      {
        id: 's4',
        subjectId: 'math',
        subjectName: 'Math',
        startedAt: 500,
        endedAt: 900,
        durationSeconds: 600,
        date: '2026-12-01',
      },
    ],
    'math',
    '2026-12-22'
  );

  assert.equal(analytics.totalSeconds, 3600);
  assert.equal(analytics.todaySeconds, 1800);
  assert.equal(analytics.weeklySeconds, 3000);
  assert.equal(analytics.sessionCount, 3);
  assert.equal(analytics.history[0].id, 's3');
});

test('sortExpensesNewestFirst sorts by date desc then createdAt desc', () => {
  const sorted = sortExpensesNewestFirst([
    { id: '1', title: 'Morning Tea', amount: 20, category: 'Food & Canteen', date: '2026-12-22', createdAt: 100 },
    { id: '2', title: 'Evening Snack', amount: 50, category: 'Food & Canteen', date: '2026-12-22', createdAt: 500 },
    { id: '3', title: 'Older Book', amount: 200, category: 'Books & Stationery', date: '2026-12-20', createdAt: 999 },
  ]);

  assert.deepEqual(
    sorted.map((e) => e.id),
    ['2', '1', '3']
  );
});

test('splitActiveSessionAcrossMidnight saves prior day slice and starts fresh at 00:00 AM', () => {
  const yesterday2355 = new Date(2026, 11, 21, 23, 55, 0, 0).getTime();
  const today0002 = new Date(2026, 11, 22, 0, 2, 0, 0).getTime();
  const todayMidnight = new Date(2026, 11, 22, 0, 0, 0, 0).getTime();

  const running: ActiveStopwatchState = {
    subjectId: 'math',
    subjectName: 'Linear Algebra',
    running: true,
    sessionStartedAt: yesterday2355,
    segmentStartedAt: yesterday2355,
    accumulatedMs: 0,
    lockInOpen: true,
  };

  const result = splitActiveSessionAcrossMidnight(running, today0002);
  assert.equal(result.rolledOver, true);
  assert.equal(result.sessionsToSave.length, 1);
  assert.equal(result.sessionsToSave[0].date, '2026-12-21');
  assert.equal(result.sessionsToSave[0].durationSeconds, 300); // exactly 5 minutes yesterday
  assert.equal(result.nextStopwatch.sessionStartedAt, todayMidnight);
  assert.equal(result.nextStopwatch.segmentStartedAt, todayMidnight);
  assert.equal(result.nextStopwatch.running, true);
  assert.equal(computeElapsedMs(result.nextStopwatch, today0002), 120_000); // exactly 2 min today
});

test('splitActiveSessionAcrossMidnight closes paused prior-day session and resets today cleanly', () => {
  const yesterday2000 = new Date(2026, 11, 21, 20, 0, 0, 0).getTime();
  const today0800 = new Date(2026, 11, 22, 8, 0, 0, 0).getTime();

  const paused: ActiveStopwatchState = {
    subjectId: null,
    subjectName: 'General Study',
    running: false,
    sessionStartedAt: yesterday2000,
    segmentStartedAt: null,
    accumulatedMs: 600_000, // 10 min
    lockInOpen: false,
  };

  const result = splitActiveSessionAcrossMidnight(paused, today0800);
  assert.equal(result.rolledOver, true);
  assert.equal(result.sessionsToSave.length, 1);
  assert.equal(result.sessionsToSave[0].date, '2026-12-21');
  assert.equal(result.sessionsToSave[0].durationSeconds, 600);
  assert.equal(result.nextStopwatch.accumulatedMs, 0);
  assert.equal(result.nextStopwatch.running, false);
  assert.equal(result.nextStopwatch.sessionStartedAt, null);
});

test('splitActiveSessionAcrossMidnight is a no-op on the same calendar day', () => {
  const start = new Date(2026, 11, 22, 10, 0, 0, 0).getTime();
  const later = new Date(2026, 11, 22, 11, 0, 0, 0).getTime();
  const sw: ActiveStopwatchState = {
    subjectId: null,
    subjectName: 'General Study',
    running: true,
    sessionStartedAt: start,
    segmentStartedAt: start,
    accumulatedMs: 0,
    lockInOpen: false,
  };
  const result = splitActiveSessionAcrossMidnight(sw, later);
  assert.equal(result.rolledOver, false);
  assert.equal(result.sessionsToSave.length, 0);

  const delay = getNextMidnightDelayMs(new Date(2026, 11, 22, 23, 59, 50, 0).getTime());
  assert.ok(delay >= 9_000 && delay <= 12_000);
});

