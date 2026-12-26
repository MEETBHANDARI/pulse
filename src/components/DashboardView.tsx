import { ArrowRight, Check, Circle, Sparkles } from 'lucide-react';
import type {
  BurnoutAssessment,
  DailyLog,
  MicroHabit,
  RecoveryBlock,
  WeatherReport,
  WorkspaceTab,
} from '../types/pulse';
import { HeroEnergyCanvas } from './HeroEnergyCanvas';
import { WeatherCanvas } from './WeatherCanvas';

interface DashboardViewProps {
  logs: DailyLog[];
  habits: MicroHabit[];
  recoveryPlan: RecoveryBlock[];
  assessment: BurnoutAssessment;
  weather: WeatherReport;
  onToggleTodayHabit: (habitId: string) => void;
  onToggleBlock: (blockId: string) => void;
  onNavigateTab: (tab: WorkspaceTab) => void;
  onLoadDemo: () => void;
  onStartFirstLog: () => void;
}

export function DashboardView({
  logs,
  habits,
  recoveryPlan,
  assessment,
  weather,
  onToggleTodayHabit,
  onToggleBlock,
  onNavigateTab,
  onLoadDemo,
  onStartFirstLog,
}: DashboardViewProps) {
  const isEmpty = logs.length === 0;
  const todayLog = logs.length > 0 ? logs[logs.length - 1] : null;
  const completedToday = todayLog?.completedHabitIds ?? [];
  const nextBlock = recoveryPlan.find((b) => !b.completed) ?? recoveryPlan[0] ?? null;

  const riskColorClass =
    assessment.level === 'low'
      ? 'text-[#6EE7B7]'
      : assessment.level === 'moderate'
        ? 'text-[#B8A9FF]'
        : assessment.level === 'elevated'
          ? 'text-[#FBBF24]'
          : 'text-[#F87171]';

  if (isEmpty) {
    return (
      <div className="space-y-8">
        <div className="glass-surface rounded-2xl p-8 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-5">
            <p className="text-xs font-medium tracking-[0.12em] uppercase text-[#B8A9FF]">
              Welcome to your quiet workspace
            </p>
            <h2
              className="text-3xl sm:text-4xl font-semibold tracking-[-0.025em] text-[#F7F9FF]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Let&apos;s map your first study and recovery day.
            </h2>
            <p className="text-[15px] leading-relaxed text-[#A8B4CF] max-w-[54ch]">
              Log today&apos;s study hours, sleep, and breaks in under a minute to unlock
              your personalized burnout score, adaptive schedule, and Energy Weather—or
              load a realistic 7-day sample week to explore immediately.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={onStartFirstLog}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#5CA2FF] text-[#071020] text-sm font-semibold hover:bg-[#77B2FF] transition-colors cursor-pointer"
              >
                Log my first day
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onLoadDemo}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-white/[0.14] bg-white/[0.03] text-[#F1F5FF] text-sm font-medium hover:bg-white/[0.07] transition-colors cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-[#B8A9FF]" />
                Load sample week
              </button>
            </div>
          </div>
          <div className="lg:col-span-5 h-64 sm:h-72 rounded-xl overflow-hidden border border-white/[0.07] bg-[#0D1326]/70">
            <HeroEnergyCanvas focusMode="balanced" />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="py-5 border-t border-white/[0.1] space-y-2">
            <p className="text-xs font-mono text-[#5CA2FF]">01</p>
            <h3 className="text-base font-semibold text-[#F4F7FF]">Private local storage</h3>
            <p className="text-sm text-[#8F9DBB] leading-relaxed">
              Your entries never leave this browser. Zero accounts or cloud tracking.
            </p>
          </div>
          <div className="py-5 border-t border-white/[0.1] space-y-2">
            <p className="text-xs font-mono text-[#B8A9FF]">02</p>
            <h3 className="text-base font-semibold text-[#F4F7FF]">Transparent risk math</h3>
            <p className="text-sm text-[#8F9DBB] leading-relaxed">
              See exact points added by sleep debt, overload, and skipped recovery breaks.
            </p>
          </div>
          <div className="py-5 border-t border-white/[0.1] space-y-2">
            <p className="text-xs font-mono text-[#6EE7B7]">03</p>
            <h3 className="text-base font-semibold text-[#F4F7FF]">Built-in live focus timer</h3>
            <p className="text-sm text-[#8F9DBB] leading-relaxed">
              Run adaptive focus and break blocks directly from your recovery plan.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Top KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="glass-surface rounded-2xl p-5 space-y-2">
          <p className="text-xs text-[#8F9DBB]">Burnout risk</p>
          <div className="flex items-baseline gap-2">
            <span
              className="text-3xl font-semibold text-[#F7F9FF] tabular-nums"
              style={{ fontFamily: 'var(--font-mono)' }}
            >
              {assessment.score}
            </span>
            <span className="text-xs text-[#6F7E9D]">/ 100</span>
          </div>
          <p className={`text-xs font-medium ${riskColorClass}`}>
            {assessment.levelLabel}
          </p>
        </div>

        <div className="glass-surface rounded-2xl p-5 space-y-2">
          <p className="text-xs text-[#8F9DBB]">Active streak</p>
          <div className="flex items-baseline gap-2">
            <span
              className="text-3xl font-semibold text-[#F7F9FF] tabular-nums"
              style={{ fontFamily: 'var(--font-mono)' }}
            >
              {assessment.streakDays}
            </span>
            <span className="text-xs text-[#6F7E9D]">
              day{assessment.streakDays === 1 ? '' : 's'}
            </span>
          </div>
          <p className="text-xs text-[#9AA8C7]">
            {assessment.sustainableStreak ? 'Sustainable pace' : 'Slow down recommended'}
          </p>
        </div>

        <div className="glass-surface rounded-2xl p-5 space-y-2">
          <p className="text-xs text-[#8F9DBB]">Latest sleep</p>
          <div className="flex items-baseline gap-2">
            <span
              className="text-3xl font-semibold text-[#B8A9FF] tabular-nums"
              style={{ fontFamily: 'var(--font-mono)' }}
            >
              {todayLog ? todayLog.sleepHours.toFixed(1) : '—'}
            </span>
            <span className="text-xs text-[#6F7E9D]">hrs</span>
          </div>
          <p className="text-xs text-[#9AA8C7]">Target 7.5–8.5 hrs</p>
        </div>

        <div className="glass-surface rounded-2xl p-5 space-y-2">
          <p className="text-xs text-[#8F9DBB]">Today&apos;s habits</p>
          <div className="flex items-baseline gap-2">
            <span
              className="text-3xl font-semibold text-[#6EE7B7] tabular-nums"
              style={{ fontFamily: 'var(--font-mono)' }}
            >
              {completedToday.length}
            </span>
            <span className="text-xs text-[#6F7E9D]">/ {habits.length}</span>
          </div>
          <p className="text-xs text-[#9AA8C7]">
            {habits.length > 0
              ? `${Math.round((completedToday.length / habits.length) * 100)}% complete`
              : 'No habits set'}
          </p>
        </div>
      </div>

      {/* Main Split: Energy Weather + Today's Micro-Habits */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Energy Weather Live Panel */}
        <div className="lg:col-span-7 relative rounded-2xl overflow-hidden border border-white/[0.09] min-h-[290px] flex flex-col justify-end">
          <div className="absolute inset-0">
            <WeatherCanvas condition={weather.condition} />
          </div>
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B1020]/95 via-[#0B1020]/35 to-transparent" />
          <div className="relative p-6 sm:p-7 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#B8A9FF]">
                Current Energy Weather · {weather.subtitle}
              </span>
              <button
                type="button"
                onClick={() => onNavigateTab('weather')}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#F4F7FF] hover:text-[#6EE7B7] transition-colors cursor-pointer"
              >
                Explore weather
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <h2
              className="text-2xl sm:text-3xl font-semibold text-[#F7F9FF]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {weather.title}
            </h2>
            <p className="text-sm text-[#C7D2EC] leading-relaxed max-w-xl">
              {assessment.headline} {weather.recommendedAction}
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#A8B4CF]">
              <span>
                Study <strong className="font-mono text-[#5CA2FF] tabular-nums">{assessment.balance.study}%</strong>
              </span>
              <span>
                Sleep <strong className="font-mono text-[#B8A9FF] tabular-nums">{assessment.balance.sleep}%</strong>
              </span>
              <span>
                Recovery <strong className="font-mono text-[#6EE7B7] tabular-nums">{assessment.balance.recovery}%</strong>
              </span>
            </div>
          </div>
        </div>

        {/* Today's Habit Checklist */}
        <div className="lg:col-span-5 glass-surface rounded-2xl p-6 flex flex-col justify-between gap-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-semibold text-[#F4F7FF]">
                Today&apos;s micro-habits
              </h3>
              <button
                type="button"
                onClick={() => onNavigateTab('habits')}
                className="text-xs font-medium text-[#5CA2FF] hover:text-[#86BCFF] cursor-pointer"
              >
                Edit log
              </button>
            </div>

            <div className="divide-y divide-white/[0.06]">
              {habits.slice(0, 5).map((habit) => {
                const done = completedToday.includes(habit.id);
                return (
                  <button
                    key={habit.id}
                    type="button"
                    onClick={() => onToggleTodayHabit(habit.id)}
                    className="w-full py-2.5 flex items-center justify-between gap-3 text-left hover:bg-white/[0.02] transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {done ? (
                        <span className="w-5 h-5 rounded-md bg-[#6EE7B7]/20 text-[#6EE7B7] flex items-center justify-center shrink-0">
                          <Check className="w-3.5 h-3.5" />
                        </span>
                      ) : (
                        <Circle className="w-5 h-5 text-[#52607D] shrink-0" />
                      )}
                      <span
                        className={`text-sm truncate ${
                          done ? 'text-[#8F9DBB] line-through' : 'text-[#ECF1FF]'
                        }`}
                      >
                        {habit.label}
                      </span>
                    </div>
                    <span className="text-[11px] text-[#7D8CAA] shrink-0">
                      {habit.targetNote}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {nextBlock && (
            <div className="pt-3 border-t border-white/[0.08] flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] text-[#8492B2]">Next scheduled block</p>
                <p className="text-sm text-[#F4F7FF] truncate">
                  <span className="font-mono text-xs text-[#5CA2FF] mr-2 tabular-nums">
                    {nextBlock.startTime}
                  </span>
                  {nextBlock.title}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onToggleBlock(nextBlock.id)}
                className="px-3 py-1.5 rounded-lg border border-white/[0.12] text-xs font-medium text-[#E5ECFA] hover:bg-white/[0.07] whitespace-nowrap shrink-0 cursor-pointer"
              >
                {nextBlock.completed ? 'Done' : 'Mark done'}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Row: 7-Day Rhythm Bars + Adaptive Guidance */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 glass-surface rounded-2xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold text-[#F4F7FF]">
                Study &amp; sleep rhythm
              </h3>
              <p className="text-xs text-[#8492B2] mt-0.5">
                Last {logs.slice(-7).length} logged days
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-[#9AA8C7]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2 rounded-xs bg-[#5CA2FF]" />
                Study
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2 rounded-xs bg-[#B8A9FF]" />
                Sleep
              </span>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-2 sm:gap-4 items-end h-44 pt-4">
            {logs.slice(-7).map((entry) => {
              const studyH = Math.max(10, Math.min(100, (entry.studyHours / 10) * 100));
              const sleepH = Math.max(10, Math.min(100, (entry.sleepHours / 10) * 100));
              return (
                <div key={entry.date} className="flex flex-col items-center gap-2 h-full justify-end">
                  <div className="flex items-end justify-center gap-1.5 w-full flex-1">
                    <div
                      title={`Study: ${entry.studyHours}h`}
                      style={{ height: `${studyH}%` }}
                      className="w-2.5 sm:w-3.5 rounded-t bg-[#5CA2FF]/85 transition-all"
                    />
                    <div
                      title={`Sleep: ${entry.sleepHours}h`}
                      style={{ height: `${sleepH}%` }}
                      className="w-2.5 sm:w-3.5 rounded-t bg-[#B8A9FF]/85 transition-all"
                    />
                  </div>
                  <span className="text-[11px] font-mono text-[#8492B2] whitespace-nowrap">
                    {entry.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-4 glass-surface rounded-2xl p-6 flex flex-col justify-between gap-5">
          <div className="space-y-3">
            <h3 className="text-base font-semibold text-[#F4F7FF]">
              Recommended next step
            </h3>
            <p className="text-sm leading-relaxed text-[#A8B4CF]">
              {assessment.guidance}
            </p>
          </div>
          <div className="flex flex-col gap-2.5 pt-4 border-t border-white/[0.08]">
            <button
              type="button"
              onClick={() => onNavigateTab('recovery')}
              className="w-full inline-flex items-center justify-between px-4 py-2.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.1] text-sm font-medium text-[#F4F7FF] transition-colors cursor-pointer"
            >
              <span>Open recovery plan</span>
              <ArrowRight className="w-4 h-4 text-[#6EE7B7]" />
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('burnout')}
              className="w-full inline-flex items-center justify-between px-4 py-2.5 rounded-lg border border-white/[0.09] hover:bg-white/[0.05] text-sm font-medium text-[#C7D2EC] transition-colors cursor-pointer"
            >
              <span>Inspect risk factors</span>
              <ArrowRight className="w-4 h-4 text-[#5CA2FF]" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
