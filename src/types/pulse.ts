export type AppScreen = 'landing' | 'workspace';

export type WorkspaceTab =
  | 'overview'
  | 'habits'
  | 'burnout'
  | 'recovery'
  | 'weather';

export type HabitCategory = 'focus' | 'sleep' | 'recovery';

export interface MicroHabit {
  id: string;
  label: string;
  category: HabitCategory;
  targetNote: string;
  weight: number;
}

export interface DailyLog {
  date: string; // YYYY-MM-DD
  label: string; // e.g. Mon, Tue
  studyHours: number;
  sleepHours: number;
  breaksTaken: number;
  moodScore: number; // 1-5
  lateNightStudy: boolean;
  completedHabitIds: string[];
}

export interface RecoveryBlock {
  id: string;
  title: string;
  kind: 'focus' | 'break' | 'rest' | 'sleep';
  startTime: string; // HH:MM
  durationMinutes: number;
  completed: boolean;
  note: string;
}

export type RiskLevel = 'low' | 'moderate' | 'elevated' | 'high';

export interface RiskFactor {
  id: string;
  label: string;
  impact: number; // 0-100 contribution weight
  rawContribution: number; // points added to 0-100 score
  maxPoints: number;
  status: 'healthy' | 'watch' | 'strain';
  summary: string;
}

export interface BurnoutAssessment {
  score: number; // 0-100 (higher = higher burnout risk)
  level: RiskLevel;
  levelLabel: string;
  headline: string;
  guidance: string;
  streakDays: number;
  sustainableStreak: boolean;
  factors: RiskFactor[];
  balance: {
    study: number; // 0-100 normalized share
    sleep: number; // 0-100 normalized share
    recovery: number; // 0-100 normalized share
  };
}

export type WeatherCondition = 'clear' | 'partly-cloudy' | 'overcast' | 'storm';

export interface WeatherReport {
  condition: WeatherCondition;
  title: string;
  subtitle: string;
  description: string;
  temperatureC: number; // calm index represented cleanly
  windLabel: string;
  visibilityLabel: string;
  recommendedAction: string;
}

export interface PulseState {
  initialized: boolean;
  mode: 'empty' | 'demo' | 'custom';
  habits: MicroHabit[];
  logs: DailyLog[];
  recoveryPlan: RecoveryBlock[];
  lastUpdated: string;
}
