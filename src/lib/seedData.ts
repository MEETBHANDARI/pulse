import type { DailyLog, MicroHabit, PulseState, RecoveryBlock } from '../types/pulse';

export const DEFAULT_HABITS: MicroHabit[] = [
  {
    id: 'hydrate',
    label: 'Hydrate before first study block',
    category: 'recovery',
    targetNote: '500 ml water',
    weight: 1,
  },
  {
    id: 'eyes-20',
    label: '20-20-20 visual breaks',
    category: 'recovery',
    targetNote: 'Every 45 min',
    weight: 1,
  },
  {
    id: 'walk',
    label: '15-minute daylight walk',
    category: 'recovery',
    targetNote: 'Screen-free',
    weight: 2,
  },
  {
    id: 'deep-block',
    label: 'Single-task focus session',
    category: 'focus',
    targetNote: 'Notifications off',
    weight: 1,
  },
  {
    id: 'cutoff',
    label: 'Digital sunset 45m before bed',
    category: 'sleep',
    targetNote: 'Before 23:00',
    weight: 2,
  },
  {
    id: 'stretch',
    label: 'Neck & shoulder mobility reset',
    category: 'recovery',
    targetNote: '5 minutes',
    weight: 1,
  },
];

function formatDateOffset(daysAgo: number): { date: string; label: string } {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const weekday = d.toLocaleDateString('en-US', { weekday: 'short' });
  return {
    date: `${year}-${month}-${day}`,
    label: daysAgo === 0 ? 'Today' : weekday,
  };
}

export function createDemoState(): PulseState {
  const days = [6, 5, 4, 3, 2, 1, 0].map((offset) => formatDateOffset(offset));

  const logs: DailyLog[] = [
    {
      ...days[0],
      studyHours: 5.5,
      sleepHours: 7.8,
      breaksTaken: 4,
      moodScore: 4,
      lateNightStudy: false,
      completedHabitIds: ['hydrate', 'eyes-20', 'walk', 'deep-block', 'cutoff'],
    },
    {
      ...days[1],
      studyHours: 6.5,
      sleepHours: 7.4,
      breaksTaken: 4,
      moodScore: 4,
      lateNightStudy: false,
      completedHabitIds: ['hydrate', 'eyes-20', 'deep-block', 'stretch'],
    },
    {
      ...days[2],
      studyHours: 7.5,
      sleepHours: 6.8,
      breaksTaken: 3,
      moodScore: 3,
      lateNightStudy: false,
      completedHabitIds: ['hydrate', 'deep-block', 'walk'],
    },
    {
      ...days[3],
      studyHours: 8.2,
      sleepHours: 6.2,
      breaksTaken: 2,
      moodScore: 3,
      lateNightStudy: true,
      completedHabitIds: ['deep-block', 'hydrate'],
    },
    {
      ...days[4],
      studyHours: 7.8,
      sleepHours: 6.5,
      breaksTaken: 3,
      moodScore: 3,
      lateNightStudy: true,
      completedHabitIds: ['hydrate', 'eyes-20', 'deep-block'],
    },
    {
      ...days[5],
      studyHours: 6.0,
      sleepHours: 7.6,
      breaksTaken: 4,
      moodScore: 4,
      lateNightStudy: false,
      completedHabitIds: ['hydrate', 'eyes-20', 'walk', 'deep-block', 'cutoff'],
    },
    {
      ...days[6],
      studyHours: 5.8,
      sleepHours: 7.9,
      breaksTaken: 4,
      moodScore: 4,
      lateNightStudy: false,
      completedHabitIds: ['hydrate', 'eyes-20', 'walk', 'deep-block'],
    },
  ];

  const recoveryPlan: RecoveryBlock[] = [
    {
      id: 'demo-block-1',
      title: 'Deep focus — algorithms & problem sets',
      kind: 'focus',
      startTime: '09:00',
      durationMinutes: 60,
      completed: true,
      note: 'Morning peak window with notifications silenced.',
    },
    {
      id: 'demo-block-2',
      title: 'Hydration & daylight window break',
      kind: 'break',
      startTime: '10:00',
      durationMinutes: 15,
      completed: true,
      note: 'Step away from screens and relax eye focus.',
    },
    {
      id: 'demo-block-3',
      title: 'Active recall — lecture synthesis',
      kind: 'focus',
      startTime: '10:20',
      durationMinutes: 50,
      completed: false,
      note: 'Summarize key concepts without glancing at slides.',
    },
    {
      id: 'demo-block-4',
      title: 'Screen-free afternoon reset walk',
      kind: 'rest',
      startTime: '14:30',
      durationMinutes: 20,
      completed: false,
      note: 'Prevents late-day cognitive drag before evening review.',
    },
    {
      id: 'demo-block-5',
      title: 'Digital sunset & calm reading',
      kind: 'sleep',
      startTime: '22:45',
      durationMinutes: 30,
      completed: false,
      note: 'Protect tonight’s 8-hour sleep baseline.',
    },
  ];

  return {
    initialized: true,
    mode: 'demo',
    habits: DEFAULT_HABITS,
    logs,
    recoveryPlan,
    lastUpdated: new Date().toISOString(),
  };
}

export function createEmptyState(): PulseState {
  return {
    initialized: true,
    mode: 'empty',
    habits: DEFAULT_HABITS,
    logs: [],
    recoveryPlan: [],
    lastUpdated: new Date().toISOString(),
  };
}

export function getTodayMeta(): { date: string; label: string } {
  return formatDateOffset(0);
}
