import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  calculateSleepDurationHours,
  computeAverageSleepHours,
  computeCurrentWeekStudyDays,
  computeTodaySubjectBreakdown,
  getStudyDurationColor,
  getUniqueSubjectNames,
  isTimeWithinWindow,
  resetHydrationIfNewDay,
} from './studyExtras';
import type { ActiveStopwatchState, CustomSubject, HydrationSettings, StudySession } from '../types/planner';

const IDLE_SW: ActiveStopwatchState = {
  subjectId: null,
  subjectName: 'General Study',
  running: false,
  sessionStartedAt: null,
  segmentStartedAt: null,
  accumulatedMs: 0,
  lockInOpen: false,
};

describe('studyExtras', () => {
  it('applies exact colour coding bands for subject study time', () => {
    assert.equal(getStudyDurationColor(0).band, 'grey');
    assert.equal(getStudyDurationColor(3600).band, 'grey'); // exactly 1h
    assert.equal(getStudyDurationColor(3601).band, 'green');
    assert.equal(getStudyDurationColor(18000).band, 'green'); // exactly 5h
    assert.equal(getStudyDurationColor(18001).band, 'yellow');
    assert.equal(getStudyDurationColor(36000).band, 'yellow'); // exactly 10h
    assert.equal(getStudyDurationColor(36001).band, 'red');
  });

  it('aggregates today subject breakdown including live elapsed time', () => {
    const subjects: CustomSubject[] = [
      { id: 's1', name: 'Maths', createdAt: 1 },
      { id: 's2', name: 'Physics', createdAt: 2 },
    ];
    const sessions: StudySession[] = [
      { id: '1', subjectId: 's1', subjectName: 'Maths', startedAt: 0, endedAt: 0, durationSeconds: 7200, date: '2026-12-22' },
      { id: '2', subjectId: 's2', subjectName: 'Physics', startedAt: 0, endedAt: 0, durationSeconds: 1800, date: '2026-12-22' },
      { id: '3', subjectId: 's2', subjectName: 'Physics', startedAt: 0, endedAt: 0, durationSeconds: 9000, date: '2026-12-21' },
    ];
    const active: ActiveStopwatchState = { ...IDLE_SW, subjectId: 's2', subjectName: 'Physics', running: true };
    const bars = computeTodaySubjectBreakdown(subjects, sessions, active, 2000 * 1000, '2026-12-22');
    assert.equal(bars[0].subjectName, 'Maths');
    assert.equal(bars[0].totalSeconds, 7200);
    assert.equal(bars[0].color.band, 'green');
    assert.equal(bars[1].subjectName, 'Physics');
    assert.equal(bars[1].totalSeconds, 3800);
    assert.equal(bars[1].color.band, 'green');
  });

  it('computes Monday-Sunday current week study days with live today elapsed', () => {
    // 2026-12-22 is Tuesday
    const sessions: StudySession[] = [
      { id: '1', subjectId: 's1', subjectName: 'Maths', startedAt: 0, endedAt: 0, durationSeconds: 3600, date: '2026-12-21' }, // Mon
      { id: '2', subjectId: 's1', subjectName: 'Maths', startedAt: 0, endedAt: 0, durationSeconds: 1800, date: '2026-12-22' }, // Tue
    ];
    const week = computeCurrentWeekStudyDays(sessions, '2026-12-22', 1800 * 1000);
    assert.equal(week.days.length, 7);
    assert.equal(week.days[0].shortLabel, 'Mon');
    assert.equal(week.days[0].totalSeconds, 3600);
    assert.equal(week.days[1].shortLabel, 'Tue');
    assert.equal(week.days[1].isToday, true);
    assert.equal(week.days[1].totalSeconds, 3600);
    assert.equal(week.totalSeconds, 7200);
    assert.equal(week.totalHours, 2);
  });

  it('calculates overnight and daytime sleep durations accurately', () => {
    assert.equal(calculateSleepDurationHours('23:30', '07:00'), 7.5);
    assert.equal(calculateSleepDurationHours('01:00', '08:00'), 7);
    assert.equal(calculateSleepDurationHours('13:00', '14:30'), 1.5);
    assert.equal(
      computeAverageSleepHours([
        { id: 'a', date: '2026-12-21', bedTime: '23:00', wakeTime: '07:00', durationHours: 8, createdAt: 1 },
        { id: 'b', date: '2026-12-22', bedTime: '00:00', wakeTime: '07:00', durationHours: 7, createdAt: 2 },
      ]),
      7.5
    );
  });

  it('checks daytime and overnight time windows correctly', () => {
    const morning = new Date(2026, 11, 22, 9, 30);
    const lateNight = new Date(2026, 11, 22, 23, 45);
    assert.equal(isTimeWithinWindow(morning, '08:00', '22:00'), true);
    assert.equal(isTimeWithinWindow(lateNight, '08:00', '22:00'), false);
    assert.equal(isTimeWithinWindow(lateNight, '23:00', '07:00'), true);
    assert.equal(isTimeWithinWindow(morning, '23:00', '07:00'), false);
  });

  it('resets daily hydration count at midnight while preserving history', () => {
    const prev: HydrationSettings = {
      enabled: true,
      intervalPreset: 60,
      customIntervalMinutes: 45,
      startTime: '08:00',
      endTime: '22:00',
      dailyGoalGlasses: 8,
      glassSizeMl: 250,
      pausedUntil: null,
      nextReminderAt: null,
      autoPauseDuringSleep: true,
      sleepStartTime: '23:00',
      sleepEndTime: '07:00',
      todayDate: '2026-12-21',
      todayCount: 6,
      history: [{ id: 'h1', date: '2026-12-21', timestamp: 123, amountMl: 250 }],
    };
    const next = resetHydrationIfNewDay(prev, '2026-12-22');
    assert.equal(next.todayCount, 0);
    assert.equal(next.todayDate, '2026-12-22');
    assert.equal(next.history.length, 1);
  });

  it('deduplicates added subject names case-insensitively', () => {
    const list = getUniqueSubjectNames([
      { id: '1', name: 'Maths', createdAt: 1 },
      { id: '2', name: 'maths ', createdAt: 2 },
      { id: '3', name: 'Physics', createdAt: 3 },
    ]);
    assert.deepEqual(list, ['Maths', 'Physics']);
  });
});
