import test from 'node:test';
import assert from 'node:assert/strict';
import {
  assessBurnout,
  computeSingleDayRisk,
  generateAdaptivePlan,
  getWeatherReport,
  scoreToWeatherCondition,
  simulateBurnout,
} from './burnoutEngine';
import { createDemoState, DEFAULT_HABITS } from './seedData';

test('well-rested balanced day yields low burnout risk', () => {
  const score = computeSingleDayRisk(
    {
      date: '2026-12-21',
      label: 'Today',
      studyHours: 5,
      sleepHours: 8,
      breaksTaken: 4,
      moodScore: 5,
      lateNightStudy: false,
      completedHabitIds: DEFAULT_HABITS.map((h) => h.id),
    },
    DEFAULT_HABITS.length
  );

  assert.ok(score <= 20, `Expected low risk <= 20, got ${score}`);
  assert.equal(scoreToWeatherCondition(score), 'clear');
});

test('severe sleep deprivation and overwork yields high burnout risk and storm warning', () => {
  const score = computeSingleDayRisk(
    {
      date: '2026-12-21',
      label: 'Today',
      studyHours: 12,
      sleepHours: 4,
      breaksTaken: 0,
      moodScore: 1,
      lateNightStudy: true,
      completedHabitIds: [],
    },
    DEFAULT_HABITS.length
  );

  assert.ok(score >= 85, `Expected high risk >= 85, got ${score}`);
  assert.equal(scoreToWeatherCondition(score), 'storm');
  assert.equal(getWeatherReport(score).title, 'Storm Warning');
});

test('assessBurnout returns normalized balance summing to 100 and accurate streak', () => {
  const demo = createDemoState();
  const assessment = assessBurnout(demo.logs, demo.habits);

  assert.equal(assessment.streakDays, 7);
  assert.equal(
    assessment.balance.study + assessment.balance.sleep + assessment.balance.recovery,
    100
  );
  assert.equal(assessment.factors.length, 5);
  assert.ok(assessment.score >= 0 && assessment.score <= 100);
});

test('empty logs return ready-to-track low baseline assessment', () => {
  const assessment = assessBurnout([], DEFAULT_HABITS);
  assert.equal(assessment.streakDays, 0);
  assert.equal(assessment.level, 'low');
  assert.equal(assessment.levelLabel, 'Ready to track');
});

test('adaptive recovery plan shortens focus blocks when risk is high', () => {
  const highRisk = assessBurnout(
    [
      {
        date: '2026-12-21',
        label: 'Today',
        studyHours: 11,
        sleepHours: 4.5,
        breaksTaken: 0,
        moodScore: 1,
        lateNightStudy: true,
        completedHabitIds: [],
      },
    ],
    DEFAULT_HABITS
  );
  const plan = generateAdaptivePlan(highRisk);
  const firstFocus = plan.find((b) => b.kind === 'focus');
  assert.ok(firstFocus && firstFocus.durationMinutes <= 40);
});

test('simulateBurnout decreases risk when sleep and breaks improve', () => {
  const strained = simulateBurnout({
    studyHours: 10,
    sleepHours: 5,
    breaksTaken: 1,
    habitCompletionPct: 20,
    moodScore: 2,
    lateNightStudy: true,
  });
  const recovered = simulateBurnout({
    studyHours: 6,
    sleepHours: 8,
    breaksTaken: 5,
    habitCompletionPct: 90,
    moodScore: 4,
    lateNightStudy: false,
  });

  assert.ok(recovered.score < strained.score);
  assert.equal(recovered.weather, 'clear');
});
