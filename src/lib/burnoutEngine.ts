import type {
  BurnoutAssessment,
  DailyLog,
  MicroHabit,
  RecoveryBlock,
  RiskFactor,
  RiskLevel,
  WeatherCondition,
  WeatherReport,
} from '../types/pulse';

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function getRiskLevel(score: number): { level: RiskLevel; label: string } {
  if (score <= 28) {
    return { level: 'low', label: 'Low risk' };
  }
  if (score <= 52) {
    return { level: 'moderate', label: 'Moderate load' };
  }
  if (score <= 74) {
    return { level: 'elevated', label: 'Elevated risk' };
  }
  return { level: 'high', label: 'High burnout risk' };
}

export function computeSingleDayRisk(
  log: DailyLog,
  totalHabitsCount: number
): number {
  // 1. Sleep debt (max 30 points): ideal >= 7.5 hrs
  const sleepDeficit = Math.max(0, 8 - log.sleepHours);
  const sleepPoints = clamp((sleepDeficit / 4) * 30, 0, 30);

  // 2. Study overload (max 25 points): strain rises steeply past 7 hrs
  const overloadHours = Math.max(0, log.studyHours - 5.5);
  const overloadPoints = clamp((overloadHours / 6) * 25, 0, 25);

  // 3. Recovery break deficit (max 20 points): expect ~1 break per 1.5h of study
  const recommendedBreaks = Math.max(2, Math.ceil(log.studyHours / 1.5));
  const breakRatio = clamp(log.breaksTaken / recommendedBreaks, 0, 1);
  const breakPoints = (1 - breakRatio) * 20;

  // 4. Micro-habit consistency (max 15 points)
  const habitRatio =
    totalHabitsCount > 0
      ? clamp(log.completedHabitIds.length / totalHabitsCount, 0, 1)
      : 0.5;
  const habitPoints = (1 - habitRatio) * 15;

  // 5. Mood & late-night circadian penalty (max 10 points)
  const moodPenalty = clamp(((5 - log.moodScore) / 4) * 6, 0, 6);
  const latePenalty = log.lateNightStudy ? 4 : 0;

  return Math.round(
    clamp(sleepPoints + overloadPoints + breakPoints + habitPoints + moodPenalty + latePenalty, 0, 100)
  );
}

export function assessBurnout(
  logs: DailyLog[],
  habits: MicroHabit[]
): BurnoutAssessment {
  if (logs.length === 0) {
    return {
      score: 18,
      level: 'low',
      levelLabel: 'Ready to track',
      headline: 'Log your first study day to calibrate your risk profile.',
      guidance:
        'Start with sleep hours, focused study duration, and two small recovery habits.',
      streakDays: 0,
      sustainableStreak: true,
      factors: [
        {
          id: 'sleep',
          label: 'Sleep debt',
          impact: 0,
          rawContribution: 0,
          maxPoints: 30,
          status: 'healthy',
          summary: 'No sleep entries recorded yet.',
        },
        {
          id: 'study',
          label: 'Cognitive load',
          impact: 0,
          rawContribution: 0,
          maxPoints: 25,
          status: 'healthy',
          summary: 'Log focused study blocks to measure daily intensity.',
        },
        {
          id: 'breaks',
          label: 'Recovery gap',
          impact: 0,
          rawContribution: 0,
          maxPoints: 20,
          status: 'healthy',
          summary: 'Short breaks keep focus sharp across long sessions.',
        },
        {
          id: 'habits',
          label: 'Micro-habit anchor',
          impact: 0,
          rawContribution: 0,
          maxPoints: 15,
          status: 'healthy',
          summary: 'Complete hydration, movement, and wind-down habits.',
        },
        {
          id: 'circadian',
          label: 'Mood & rhythm',
          impact: 0,
          rawContribution: 0,
          maxPoints: 10,
          status: 'healthy',
          summary: 'Late-night sessions amplify next-day fatigue.',
        },
      ],
      balance: { study: 34, sleep: 36, recovery: 30 },
    };
  }

  // Weight recent days more heavily (exponential recency weighting)
  const windowLogs = logs.slice(-7);
  let weightedSleep = 0;
  let weightedStudy = 0;
  let weightedBreaks = 0;
  let weightedHabitRatio = 0;
  let weightedMood = 0;
  let lateNightCount = 0;
  let weightSum = 0;

  windowLogs.forEach((log, idx) => {
    const recencyWeight = idx + 1;
    weightSum += recencyWeight;
    weightedSleep += log.sleepHours * recencyWeight;
    weightedStudy += log.studyHours * recencyWeight;
    weightedBreaks += log.breaksTaken * recencyWeight;
    weightedMood += log.moodScore * recencyWeight;
    const habitRatio =
      habits.length > 0 ? clamp(log.completedHabitIds.length / habits.length, 0, 1) : 0.5;
    weightedHabitRatio += habitRatio * recencyWeight;
    if (log.lateNightStudy) lateNightCount += 1;
  });

  const avgSleep = weightedSleep / weightSum;
  const avgStudy = weightedStudy / weightSum;
  const avgBreaks = weightedBreaks / weightSum;
  const avgHabitRatio = weightedHabitRatio / weightSum;
  const avgMood = weightedMood / weightSum;

  const sleepDeficit = Math.max(0, 8 - avgSleep);
  const sleepPoints = clamp((sleepDeficit / 4) * 30, 0, 30);

  const overloadHours = Math.max(0, avgStudy - 5.5);
  const overloadPoints = clamp((overloadHours / 6) * 25, 0, 25);

  const recommendedBreaks = Math.max(2, avgStudy / 1.5);
  const breakRatio = clamp(avgBreaks / recommendedBreaks, 0, 1);
  const breakPoints = (1 - breakRatio) * 20;

  const habitPoints = (1 - avgHabitRatio) * 15;

  const moodPenalty = clamp(((5 - avgMood) / 4) * 6, 0, 6);
  const latePenalty = clamp((lateNightCount / Math.max(1, windowLogs.length)) * 4, 0, 4);
  const circadianPoints = moodPenalty + latePenalty;

  const score = Math.round(
    clamp(sleepPoints + overloadPoints + breakPoints + habitPoints + circadianPoints, 0, 100)
  );

  const { level, label } = getRiskLevel(score);

  const factors: RiskFactor[] = [
    {
      id: 'sleep',
      label: 'Sleep debt',
      impact: Math.round((sleepPoints / 30) * 100),
      rawContribution: Math.round(sleepPoints * 10) / 10,
      maxPoints: 30,
      status: sleepPoints <= 8 ? 'healthy' : sleepPoints <= 18 ? 'watch' : 'strain',
      summary: `Averaging ${avgSleep.toFixed(1)} hrs/night against an 8.0 hr restoration baseline.`,
    },
    {
      id: 'study',
      label: 'Cognitive load',
      impact: Math.round((overloadPoints / 25) * 100),
      rawContribution: Math.round(overloadPoints * 10) / 10,
      maxPoints: 25,
      status: overloadPoints <= 8 ? 'healthy' : overloadPoints <= 16 ? 'watch' : 'strain',
      summary: `Averaging ${avgStudy.toFixed(1)} hrs/day of study (strain climbs past 5.5 hrs).`,
    },
    {
      id: 'breaks',
      label: 'Recovery gap',
      impact: Math.round((breakPoints / 20) * 100),
      rawContribution: Math.round(breakPoints * 10) / 10,
      maxPoints: 20,
      status: breakPoints <= 6 ? 'healthy' : breakPoints <= 12 ? 'watch' : 'strain',
      summary: `${avgBreaks.toFixed(1)} structured breaks/day vs. ${recommendedBreaks.toFixed(1)} recommended.`,
    },
    {
      id: 'habits',
      label: 'Micro-habit anchor',
      impact: Math.round((habitPoints / 15) * 100),
      rawContribution: Math.round(habitPoints * 10) / 10,
      maxPoints: 15,
      status: habitPoints <= 5 ? 'healthy' : habitPoints <= 10 ? 'watch' : 'strain',
      summary: `${Math.round(avgHabitRatio * 100)}% weighted completion of daily micro-habits.`,
    },
    {
      id: 'circadian',
      label: 'Mood & rhythm',
      impact: Math.round((circadianPoints / 10) * 100),
      rawContribution: Math.round(circadianPoints * 10) / 10,
      maxPoints: 10,
      status: circadianPoints <= 3 ? 'healthy' : circadianPoints <= 6.5 ? 'watch' : 'strain',
      summary:
        lateNightCount > 0
          ? `${lateNightCount} late-night session${lateNightCount > 1 ? 's' : ''} logged this week; mood avg ${avgMood.toFixed(1)}/5.`
          : `Consistent evening cutoff with ${avgMood.toFixed(1)}/5 average mood.`,
    },
  ];

  // Calculate normalized balance shares for Energy visualization
  const studyLoad = clamp((avgStudy / 10) * 100, 12, 100);
  const sleepScore = clamp((avgSleep / 9) * 100, 12, 100);
  const recoveryScore = clamp(breakRatio * 60 + avgHabitRatio * 40, 12, 100);
  const totalBalance = studyLoad + sleepScore + recoveryScore;

  const balance = {
    study: Math.round((studyLoad / totalBalance) * 100),
    sleep: Math.round((sleepScore / totalBalance) * 100),
    recovery: 0,
  };
  balance.recovery = Math.max(0, 100 - balance.study - balance.sleep);

  // Count consecutive study streak days from most recent backwards
  let streakDays = 0;
  for (let i = logs.length - 1; i >= 0; i -= 1) {
    if (logs[i].studyHours >= 1) {
      streakDays += 1;
    } else {
      break;
    }
  }

  let headline = 'Your study pace and recovery rhythm are aligned.';
  let guidance =
    'Maintain 90-minute focus cycles with a 15-minute screen-free reset between blocks.';

  if (level === 'moderate') {
    headline = 'Steady output, with mild recovery drift starting to build.';
    guidance =
      'Add one extra afternoon walk and protect your sleep cutoff tonight to stay clear-headed.';
  } else if (level === 'elevated') {
    headline = 'Fatigue signals are rising faster than your recovery habits.';
    guidance =
      'Trim tonight’s late study block by 60 minutes and prioritize 8+ hours of uninterrupted sleep.';
  } else if (level === 'high') {
    headline = 'Burnout threshold reached — shift to restorative pacing today.';
    guidance =
      'Pause streak pressure. Limit study to essential review blocks with mandatory 25-minute resets.';
  }

  return {
    score,
    level,
    levelLabel: label,
    headline,
    guidance,
    streakDays,
    sustainableStreak: score <= 55,
    factors,
    balance,
  };
}

export function simulateBurnout(params: {
  studyHours: number;
  sleepHours: number;
  breaksTaken: number;
  habitCompletionPct: number;
  moodScore: number;
  lateNightStudy: boolean;
}): { score: number; level: RiskLevel; levelLabel: string; weather: WeatherCondition } {
  const habitCount = 10;
  const completedCount = Math.round((clamp(params.habitCompletionPct, 0, 100) / 100) * habitCount);
  const fakeLog: DailyLog = {
    date: 'sim',
    label: 'Sim',
    studyHours: params.studyHours,
    sleepHours: params.sleepHours,
    breaksTaken: params.breaksTaken,
    moodScore: params.moodScore,
    lateNightStudy: params.lateNightStudy,
    completedHabitIds: Array.from({ length: completedCount }, (_, i) => `h-${i}`),
  };
  const score = computeSingleDayRisk(fakeLog, habitCount);
  const { level, label } = getRiskLevel(score);
  return {
    score,
    level,
    levelLabel: label,
    weather: scoreToWeatherCondition(score),
  };
}

export function scoreToWeatherCondition(score: number): WeatherCondition {
  if (score <= 28) return 'clear';
  if (score <= 52) return 'partly-cloudy';
  if (score <= 74) return 'overcast';
  return 'storm';
}

export function getWeatherReport(score: number): WeatherReport {
  const condition = scoreToWeatherCondition(score);
  switch (condition) {
    case 'clear':
      return {
        condition,
        title: 'Clear Sky',
        subtitle: 'High cognitive clarity',
        description:
          'Study load, sleep depth, and micro-breaks are moving in sync. Ideal conditions for deep problem solving.',
        temperatureC: 22,
        windLabel: 'Calm breeze',
        visibilityLabel: 'Sharp focus',
        recommendedAction: 'Tackle your hardest conceptual work in the next 60–90 minutes.',
      };
    case 'partly-cloudy':
      return {
        condition,
        title: 'Partly Cloudy',
        subtitle: 'Sustainable with light drift',
        description:
          'Energy remains steady, though subtle sleep or break gaps are beginning to pass overhead.',
        temperatureC: 19,
        windLabel: 'Light crosswind',
        visibilityLabel: 'Good clarity',
        recommendedAction: 'Protect a 15-minute daylight break after your next study block.',
      };
    case 'overcast':
      return {
        condition,
        title: 'Overcast Front',
        subtitle: 'Recovery deficit building',
        description:
          'Heavy study hours are crowding out rest. Retention drops sharply without deliberate downshifts.',
        temperatureC: 15,
        windLabel: 'Rising pressure',
        visibilityLabel: 'Moderate haze',
        recommendedAction: 'Switch to 45/15 cycles and close screens 45 minutes before bed.',
      };
    case 'storm':
      return {
        condition,
        title: 'Storm Warning',
        subtitle: 'Acute burnout risk',
        description:
          'Prolonged strain and short sleep have depleted your reserve. Pushing harder now risks a multi-day crash.',
        temperatureC: 11,
        windLabel: 'High strain gusts',
        visibilityLabel: 'Low reserve',
        recommendedAction: 'Activate Recovery Day pacing: review only, hydrate, and sleep early.',
      };
  }
}

export function generateAdaptivePlan(assessment: BurnoutAssessment): RecoveryBlock[] {
  if (assessment.level === 'high') {
    return [
      {
        id: 'rec-auto-1',
        title: 'Gentle concept review (no timed drills)',
        kind: 'focus',
        startTime: '09:30',
        durationMinutes: 35,
        completed: false,
        note: 'Light consolidation keeps momentum without worsening fatigue.',
      },
      {
        id: 'rec-auto-2',
        title: 'Outdoor sunlight walk + hydration',
        kind: 'rest',
        startTime: '10:15',
        durationMinutes: 25,
        completed: false,
        note: 'Zero screens. Reset visual fatigue and lower cortisol.',
      },
      {
        id: 'rec-auto-3',
        title: 'Short priority wrap-up',
        kind: 'focus',
        startTime: '11:00',
        durationMinutes: 35,
        completed: false,
        note: 'Pick the single most important deliverable for tomorrow.',
      },
      {
        id: 'rec-auto-4',
        title: 'Non-sleep deep rest (NSDR) audio session',
        kind: 'rest',
        startTime: '14:00',
        durationMinutes: 20,
        completed: false,
        note: 'Proven 20-minute reset to recover working memory.',
      },
      {
        id: 'rec-auto-5',
        title: 'Hard digital sunset & early sleep window',
        kind: 'sleep',
        startTime: '22:00',
        durationMinutes: 45,
        completed: false,
        note: 'Target 8.5 hours tonight to clear accumulated sleep debt.',
      },
    ];
  }

  if (assessment.level === 'elevated') {
    return [
      {
        id: 'rec-auto-1',
        title: 'Focused deep block — primary course',
        kind: 'focus',
        startTime: '09:00',
        durationMinutes: 45,
        completed: false,
        note: 'Shortened from 90m to match today’s elevated strain index.',
      },
      {
        id: 'rec-auto-2',
        title: 'Eye-distance reset & shoulder mobility',
        kind: 'break',
        startTime: '09:45',
        durationMinutes: 15,
        completed: false,
        note: 'Look 20 feet away, stretch, and drink a full glass of water.',
      },
      {
        id: 'rec-auto-3',
        title: 'Practice problems & spaced recall',
        kind: 'focus',
        startTime: '10:00',
        durationMinutes: 45,
        completed: false,
        note: 'Active recall uses energy efficiently while keeping time capped.',
      },
      {
        id: 'rec-auto-4',
        title: 'Screen-free afternoon reset walk',
        kind: 'rest',
        startTime: '15:00',
        durationMinutes: 25,
        completed: false,
        note: 'Restores attention baseline before evening review.',
      },
      {
        id: 'rec-auto-5',
        title: 'Wind-down routine & dim lighting',
        kind: 'sleep',
        startTime: '22:30',
        durationMinutes: 35,
        completed: false,
        note: 'No new problem sets inside the final hour before bed.',
      },
    ];
  }

  if (assessment.level === 'moderate') {
    return [
      {
        id: 'rec-auto-1',
        title: 'Deep focus block — highest leverage topic',
        kind: 'focus',
        startTime: '09:00',
        durationMinutes: 60,
        completed: false,
        note: 'Use your freshest morning window for complex synthesis.',
      },
      {
        id: 'rec-auto-2',
        title: 'Active movement & hydration pause',
        kind: 'break',
        startTime: '10:00',
        durationMinutes: 12,
        completed: false,
        note: 'Step away from your desk to prevent mid-day drift.',
      },
      {
        id: 'rec-auto-3',
        title: 'Structured study block — problem sets',
        kind: 'focus',
        startTime: '10:15',
        durationMinutes: 55,
        completed: false,
        note: 'Batch similar tasks to reduce context-switching fatigue.',
      },
      {
        id: 'rec-auto-4',
        title: 'Quiet lunch & daylight pause',
        kind: 'rest',
        startTime: '12:30',
        durationMinutes: 30,
        completed: false,
        note: 'Separate meals from lecture slides or messaging.',
      },
      {
        id: 'rec-auto-5',
        title: 'Evening wrap-up & sleep anchor',
        kind: 'sleep',
        startTime: '22:45',
        durationMinutes: 30,
        completed: false,
        note: 'Prepare tomorrow’s top two priorities and close the laptop.',
      },
    ];
  }

  return [
    {
      id: 'rec-auto-1',
      title: 'Deep work sprint — conceptual mastery',
      kind: 'focus',
      startTime: '09:00',
      durationMinutes: 75,
      completed: false,
      note: 'Optimal clarity window for challenging proofs or systems design.',
    },
    {
      id: 'rec-auto-2',
      title: 'Box breathing & hydration reset',
      kind: 'break',
      startTime: '10:15',
      durationMinutes: 15,
      completed: false,
      note: 'Keep your nervous system calm between high-output sprints.',
    },
    {
      id: 'rec-auto-3',
      title: 'Applied practice & synthesis',
      kind: 'focus',
      startTime: '10:30',
      durationMinutes: 60,
      completed: false,
      note: 'Solidify understanding through active recall and notes.',
    },
    {
      id: 'rec-auto-4',
      title: 'Midday outdoor walk',
      kind: 'rest',
      startTime: '13:00',
      durationMinutes: 20,
      completed: false,
      note: 'Maintains your Clear Sky balance through the afternoon.',
    },
    {
      id: 'rec-auto-5',
      title: 'Consistent wind-down ritual',
      kind: 'sleep',
      startTime: '23:00',
      durationMinutes: 30,
      completed: false,
      note: 'Protect your 8-hour sleep rhythm to sustain this streak.',
    },
  ];
}
