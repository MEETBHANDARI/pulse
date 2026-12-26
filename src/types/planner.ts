import type { DailyLog, MicroHabit, RecoveryBlock } from './pulse';

export type PlannerView =
  | 'dashboard'
  | 'subjects'
  | 'analytics'
  | 'assignments'
  | 'exams'
  | 'study-planner'
  | 'todos'
  | 'expenses'
  | 'habits'
  | 'sleep'
  | 'burnout'
  | 'recovery'
  | 'friends';

export type PriorityLevel = 'low' | 'medium' | 'high';

export type AssignmentStatus = 'not-started' | 'in-progress' | 'submitted';

export type PastelTone = 'sage' | 'lavender' | 'blue' | 'amber' | 'mint';

export type HabitIconName =
  | 'book'
  | 'droplets'
  | 'dumbbell'
  | 'moon'
  | 'brain'
  | 'coffee'
  | 'leaf'
  | 'pen';

export interface Course {
  id: string;
  code: string;
  name: string;
  instructor: string;
  credits: number;
  tone: PastelTone;
  notes: string;
}

export interface AssignmentItem {
  id: string;
  title: string;
  subject: string;
  dueDate: string; // YYYY-MM-DD
  dueTime: string; // HH:MM
  status: AssignmentStatus;
  priority: PriorityLevel;
}

export interface ExamItem {
  id: string;
  subject: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  location: string;
  prepProgress: number; // 0-100
}

export interface PersonalEvent {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  priority: PriorityLevel;
}

export type Weekday =
  | 'Monday'
  | 'Tuesday'
  | 'Wednesday'
  | 'Thursday'
  | 'Friday'
  | 'Saturday'
  | 'Sunday';

export interface WeeklyStudyTask {
  id: string;
  day: Weekday;
  title: string;
  subject: string;
  durationMinutes: number;
  completed: boolean;
}

export interface FocusCheckItem {
  id: string;
  label: string;
  completed: boolean;
  priority?: PriorityLevel;
  scope: 'today' | 'week' | 'todo';
}

export type ExpenseCategory =
  | 'Food & Canteen'
  | 'Books & Stationery'
  | 'Transport'
  | 'Tech & Apps'
  | 'Wellness'
  | 'Other';

export interface ExpenseItem {
  id: string;
  title: string;
  amount: number; // INR
  category: ExpenseCategory;
  date: string; // YYYY-MM-DD
  createdAt?: number; // ms epoch for newest-first tie-breaking
}

export interface CustomSubject {
  id: string;
  name: string;
  createdAt: number;
}

export interface StudySession {
  id: string;
  subjectId: string | null; // null = general stopwatch session
  subjectName: string;
  startedAt: number; // ms epoch
  endedAt: number; // ms epoch
  durationSeconds: number;
  date: string; // YYYY-MM-DD
}

export interface ActiveStopwatchState {
  subjectId: string | null; // null = general dashboard stopwatch
  subjectName: string;
  running: boolean;
  sessionStartedAt: number | null; // first start timestamp of current session
  segmentStartedAt: number | null; // timestamp when current running segment began
  accumulatedMs: number; // elapsed ms from previous paused segments
  lockInOpen: boolean;
}

export interface CounterHabit {
  id: string;
  label: string;
  current: number;
  target: number;
  unit: string;
  tone: PastelTone;
  icon: HabitIconName;
}

export interface SleepRecord {
  id: string;
  date: string; // YYYY-MM-DD (wake date)
  bedTime: string; // HH:MM
  wakeTime: string; // HH:MM
  durationHours: number;
  createdAt: number;
}

export type HydrationIntervalOption = 15 | 30 | 45 | 60 | 90 | 'custom';

export interface HydrationLogEntry {
  id: string;
  date: string; // YYYY-MM-DD
  timestamp: number; // ms epoch
  amountMl: number;
}

export interface HydrationSettings {
  enabled: boolean;
  intervalPreset: HydrationIntervalOption;
  customIntervalMinutes: number;
  startTime: string; // HH:MM
  endTime: string; // HH:MM
  dailyGoalGlasses: number;
  glassSizeMl: number;
  pausedUntil: number | null; // ms epoch
  nextReminderAt: number | null; // ms epoch
  autoPauseDuringSleep: boolean;
  sleepStartTime: string; // HH:MM
  sleepEndTime: string; // HH:MM
  todayDate: string; // YYYY-MM-DD
  todayCount: number;
  history: HydrationLogEntry[];
}

export type TimerMode = 'focus' | 'short-break' | 'long-break' | 'custom';

export interface FocusTimerState {
  mode: TimerMode;
  durationSeconds: number;
  remainingSeconds: number;
  running: boolean;
  endTimestamp: number | null; // ms epoch when running
  selectedSubject: string;
  customMinutes: number;
  completedSessions: number;
  totalFocusedMinutes: number;
  todayDate: string; // YYYY-MM-DD
  todayFocusedMinutes: number;
}

export interface PlannerState {
  courses: Course[];
  assignments: AssignmentItem[];
  exams: ExamItem[];
  personalEvents: PersonalEvent[];
  weeklyTasks: WeeklyStudyTask[];
  focusChecklist: FocusCheckItem[];
  expenses: ExpenseItem[];
  monthlyBudget: number;
  counterHabits: CounterHabit[];
  customSubjects: CustomSubject[];
  studySessions: StudySession[];
  activeStopwatch: ActiveStopwatchState;
  sleepRecords: SleepRecord[];
  hydration: HydrationSettings;
  // Preserved PULSE Burnout & Recovery data
  habits: MicroHabit[];
  logs: DailyLog[];
  recoveryPlan: RecoveryBlock[];
  lastUpdated: string;
}

export interface ToastMessage {
  id: string;
  text: string;
  tone?: 'sage' | 'amber' | 'neutral';
}
