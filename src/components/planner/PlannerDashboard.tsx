import { useState, type FormEvent } from 'react';
import {
  ArrowRight,
  CalendarClock,
  Check,
  Minus,
  Moon,
  Plus,
  Square,
} from 'lucide-react';
import {
  computeHabitCompletionPct,
  computeWeeklyStudyStats,
  formatCountdown,
  formatStopwatchHMS,
} from '../../lib/plannerHelpers';
import type {
  AssignmentStatus,
  FocusCheckItem,
  PlannerState,
  PlannerView,
  PriorityLevel,
} from '../../types/planner';
import { DigitalFlipClock } from './DigitalFlipClock';
import { PastelHabitCard } from './PastelHabitCard';
import { StopwatchWidget } from './StopwatchWidget';

const DESK_BOTANICAL_PHOTO =
  '/src/assets/images/botanical_desk_accent_1797922016334.jpg';

interface PlannerDashboardProps {
  state: PlannerState;
  todayISO: string;
  burnoutScore: number;
  burnoutLabel: string;
  todaySleepHours: number;
  elapsedMs: number;
  todayTotalMs: number;
  todaySessionsCount: number;
  onNavigate: (view: PlannerView) => void;
  onToggleCheck: (id: string) => void;
  onAddCheck: (label: string, scope: FocusCheckItem['scope']) => void;
  onIncrementHabit: (id: string) => void;
  onDecrementHabit: (id: string) => void;
  onCycleAssignmentStatus: (id: string) => void;
  onUpdateSleepHours: (hours: number) => void;
  onSelectStopwatchSubject: (subjectId: string | null) => void;
  onStartOrResumeStopwatch: () => void;
  onPauseStopwatch: () => void;
  onLockInCommit: () => void;
  renderSidebarWidgets: () => React.ReactNode;
  weeklyGraphSection?: React.ReactNode;
  hydrationCard?: React.ReactNode;
  friendsSection?: React.ReactNode;
}

interface DeadlineRow {
  id: string;
  kind: 'Assignment' | 'Exam' | 'Event';
  title: string;
  date: string;
  time: string;
  status: string;
  priority: PriorityLevel;
  rawAssignmentId?: string;
}

const PRIORITY_STYLE: Record<PriorityLevel, string> = {
  high: 'text-[#F4A6A6]',
  medium: 'text-[#F3E1B4]',
  low: 'text-[#A7C99C]',
};

const STATUS_LABEL: Record<AssignmentStatus, string> = {
  'not-started': 'Not started',
  'in-progress': 'In progress',
  submitted: 'Submitted',
};

export function PlannerDashboard({
  state,
  todayISO,
  burnoutScore,
  burnoutLabel,
  todaySleepHours,
  elapsedMs,
  todayTotalMs,
  todaySessionsCount,
  onNavigate,
  onToggleCheck,
  onAddCheck,
  onIncrementHabit,
  onDecrementHabit,
  onCycleAssignmentStatus,
  onUpdateSleepHours,
  onSelectStopwatchSubject,
  onStartOrResumeStopwatch,
  onPauseStopwatch,
  onLockInCommit,
  renderSidebarWidgets,
  weeklyGraphSection,
  hydrationCard,
  friendsSection,
}: PlannerDashboardProps) {
  const [newWeekItem, setNewWeekItem] = useState('');
  const [deskImgFailed, setDeskImgFailed] = useState(false);

  const todayFocusItems = state.focusChecklist.filter((i) => i.scope === 'today');
  const weekFocusItems = state.focusChecklist.filter((i) => i.scope === 'week');

  // Combine deadlines cleanly (assignments + exams + personal events)
  const deadlineRows: DeadlineRow[] = [
    ...state.assignments
      .filter((a) => a.status !== 'submitted')
      .map((a) => ({
        id: `a-${a.id}`,
        kind: 'Assignment' as const,
        title: a.title,
        date: a.dueDate,
        time: a.dueTime,
        status: STATUS_LABEL[a.status],
        priority: a.priority,
        rawAssignmentId: a.id,
      })),
    ...state.exams.slice(0, 2).map((ex) => ({
      id: `e-${ex.id}`,
      kind: 'Exam' as const,
      title: `${ex.subject} Exam`,
      date: ex.date,
      time: ex.time,
      status: `${ex.prepProgress}% prepped`,
      priority: 'high' as PriorityLevel,
    })),
    ...state.personalEvents.map((ev) => ({
      id: `p-${ev.id}`,
      kind: 'Event' as const,
      title: ev.title,
      date: ev.date,
      time: ev.time,
      status: ev.date === todayISO ? 'Today' : 'Scheduled',
      priority: ev.priority,
    })),
  ]
    .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`))
    .slice(0, 6);

  // Progress bar calculations (100% live from real state!)
  const dailyFocusPct = Math.min(100, Math.round((todayTotalMs / 7_200_000) * 100));
  const sleepGoalPct = Math.min(100, Math.round((todaySleepHours / 8) * 100));
  const weeklyStats = computeWeeklyStudyStats(state.weeklyTasks);
  const monthlyHabitsPct = computeHabitCompletionPct(state.counterHabits);

  const handleAddWeekItem = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = newWeekItem.trim();
    if (!trimmed) return;
    onAddCheck(trimmed, 'week');
    setNewWeekItem('');
  };

  return (
    <div className="space-y-5">
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* LEFT COLUMN — Quick Actions & Navigation */}
      <div className="lg:col-span-3 space-y-5 order-2 lg:order-1">
        {renderSidebarWidgets()}
      </div>

      {/* CENTER COLUMN — Clock, Today's Deadlines (Green DB Panel), Habits, This Week's Focus */}
      <div className="lg:col-span-6 space-y-5 order-1 lg:order-2">
        {/* Row 1: Large Digital Flip Clock + Prominent Total Studied Today */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-stretch">
          <div className="sm:col-span-7">
            <DigitalFlipClock />
          </div>
          <div className="sm:col-span-5 notion-forest-panel rounded-xl p-4 flex flex-col justify-between gap-2">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-[0.09em] text-[#A7C99C]">
                Studied Today
              </p>
              <p
                data-testid="today-total-display"
                className="text-[28px] font-semibold text-[#F2EFE9] tabular-nums tracking-[-0.02em] leading-tight mt-1.5"
                style={{ fontFamily: 'var(--font-mono)' }}
              >
                {formatStopwatchHMS(todayTotalMs)}
              </p>
              <p className="text-[11.5px] text-[#C9DFC0] mt-1 tabular-nums">
                {todaySessionsCount} session{todaySessionsCount === 1 ? '' : 's'} logged · Resets 12 AM
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('subjects')}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-[#A7C99C] hover:text-[#F2EFE9] transition-colors cursor-pointer w-fit"
            >
              <span>View study history</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* Row 2: Burnout Guard + Sleep Hours right next to each other */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-stretch">
          <div className="notion-forest-panel rounded-xl p-4 flex flex-col justify-between gap-2.5">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-[0.09em] text-[#A7C99C]">
                Burnout Guard
              </p>
              <div className="flex items-baseline gap-1.5 mt-1">
                <span
                  className="text-3xl font-semibold text-[#F2EFE9] tabular-nums"
                  style={{ fontFamily: 'var(--font-mono)' }}
                >
                  {burnoutScore}
                </span>
                <span className="text-xs text-[#9E9B93]">/ 100</span>
              </div>
              <p className="text-xs text-[#C9DFC0] mt-0.5">{burnoutLabel}</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('burnout')}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-[#A7C99C] hover:text-[#F2EFE9] transition-colors cursor-pointer w-fit"
            >
              <span>Inspect wellness</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>

          <section
            aria-label="Daily sleep hours tracker"
            className="notion-forest-panel rounded-xl p-4 flex flex-col justify-between gap-2.5"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.09em] text-[#A7C99C]">
                  <Moon className="w-3 h-3" />
                  <span>Sleep Hours</span>
                </p>
                <div className="flex items-baseline gap-1.5 mt-1">
                  <span
                    data-testid="sleep-hours-value"
                    className="text-3xl font-semibold text-[#F2EFE9] tabular-nums"
                    style={{ fontFamily: 'var(--font-mono)' }}
                  >
                    {todaySleepHours.toFixed(1).replace(/\.0$/, '')}
                  </span>
                  <span className="text-xs text-[#9E9B93]">/ 8h goal</span>
                </div>
              </div>

              <div className="flex items-center gap-1 pt-0.5">
                <button
                  type="button"
                  aria-label="Decrease sleep hours"
                  onClick={() => onUpdateSleepHours(Math.max(0, todaySleepHours - 0.5))}
                  className="w-7 h-7 rounded-lg bg-[#16211B] hover:bg-[#244D36] border border-[#A7C99C]/25 text-[#E8E4DA] flex items-center justify-center cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  aria-label="Increase sleep hours"
                  onClick={() => onUpdateSleepHours(Math.min(14, todaySleepHours + 0.5))}
                  className="w-7 h-7 rounded-lg bg-[#16211B] hover:bg-[#244D36] border border-[#A7C99C]/25 text-[#E8E4DA] flex items-center justify-center cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="h-1.5 rounded-full bg-white/[0.1] overflow-hidden">
                <div
                  style={{ width: `${sleepGoalPct}%` }}
                  className="h-full rounded-full bg-[#A7C99C] transition-all duration-300"
                />
              </div>
              <div className="flex items-center justify-between text-[11px] text-[#C9DFC0]">
                <span>
                  {todaySleepHours >= 7.5
                    ? 'Well rested'
                    : todaySleepHours >= 6
                      ? 'Slightly short'
                      : 'Needs recovery'}
                </span>
                <span className="font-mono tabular-nums text-[#9BB496]">
                  {sleepGoalPct}%
                </span>
              </div>
            </div>
          </section>
        </div>

        {/* Row 3: Compact Weekly Study Graph (Monday–Sunday) */}
        {weeklyGraphSection}

        {/* Today's Deadlines — Forest Green Database Panel */}
        <section className="notion-forest-panel rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-[#A7C99C]/15 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <CalendarClock className="w-4 h-4 text-[#A7C99C]" />
              <h2 className="text-[15px] font-medium text-[#F2EFE9]">
                Today&apos;s Deadlines
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('assignments')}
              className="text-[11px] text-[#A7C99C] hover:text-[#F2EFE9] transition-colors cursor-pointer"
            >
              View database
            </button>
          </div>

          {deadlineRows.length === 0 ? (
            <p className="px-4 py-6 text-xs text-[#B5C4B2]">
              No pending deadlines. Enjoy the clear horizon.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[420px]">
                <thead>
                  <tr className="border-b border-[#A7C99C]/12 text-[11px] text-[#9BB496]">
                    <th className="py-2 px-4 font-medium">Task</th>
                    <th className="py-2 px-3 font-medium">Due</th>
                    <th className="py-2 px-3 font-medium">Status</th>
                    <th className="py-2 px-4 font-medium text-right">Priority</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#A7C99C]/10 text-[12.5px]">
                  {deadlineRows.map((row) => {
                    const countdown = formatCountdown(row.date, row.time);
                    return (
                      <tr
                        key={row.id}
                        className="hover:bg-white/[0.03] transition-colors"
                      >
                        <td className="py-2.5 px-4">
                          <div className="flex flex-col">
                            <span className="text-[#F2EFE9] font-medium leading-snug">
                              {row.title}
                            </span>
                            <span className="text-[10.5px] text-[#9BB496]">
                              {row.kind}
                            </span>
                          </div>
                        </td>
                        <td className="py-2.5 px-3 font-mono text-[11px] whitespace-nowrap tabular-nums">
                          <span
                            className={
                              countdown.urgency === 'overdue'
                                ? 'text-[#F4A6A6]'
                                : countdown.urgency === 'today'
                                  ? 'text-[#F3E1B4]'
                                  : 'text-[#C9DFC0]'
                            }
                          >
                            {countdown.label}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-[11.5px] whitespace-nowrap">
                          {row.rawAssignmentId ? (
                            <button
                              type="button"
                              onClick={() => onCycleAssignmentStatus(row.rawAssignmentId!)}
                              title="Click to cycle status"
                              className="text-[#D4E6CF] hover:text-white underline decoration-dotted underline-offset-2 cursor-pointer"
                            >
                              {row.status}
                            </button>
                          ) : (
                            <span className="text-[#C7D3C5]">{row.status}</span>
                          )}
                        </td>
                        <td
                          className={`py-2.5 px-4 text-right text-[11.5px] font-medium capitalize whitespace-nowrap ${PRIORITY_STYLE[row.priority]}`}
                        >
                          {row.priority}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Colourful Horizontal Habit Tracker Widgets */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-between px-0.5">
            <h2 className="text-[15px] font-medium text-[#F2EFE9]">
              Daily Habit Tracker
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('habits')}
              className="text-[11px] text-[#A7C99C] hover:text-[#F2EFE9] cursor-pointer"
            >
              Manage habits
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {state.counterHabits.map((habit) => (
              <PastelHabitCard
                key={habit.id}
                habit={habit}
                onIncrement={onIncrementHabit}
                onDecrement={onDecrementHabit}
              />
            ))}
          </div>
        </section>

        {/* This Week's Focus Checklist */}
        <section className="notion-card rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-[15px] font-medium text-[#F2EFE9]">
              This Week&apos;s Focus
            </h2>
            <span className="text-[11px] font-mono text-[#9E9B93] tabular-nums">
              {weekFocusItems.filter((i) => i.completed).length}/{weekFocusItems.length}
            </span>
          </div>

          <div className="divide-y divide-white/[0.06]">
            {weekFocusItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onToggleCheck(item.id)}
                className="w-full py-2 flex items-center gap-2.5 text-left text-[13px] hover:bg-white/[0.02] transition-colors cursor-pointer"
              >
                {item.completed ? (
                  <span className="w-4 h-4 rounded bg-[#244D36] border border-[#A7C99C]/50 text-[#A7C99C] flex items-center justify-center shrink-0">
                    <Check className="w-3 h-3" />
                  </span>
                ) : (
                  <Square className="w-4 h-4 text-[#6B6861] shrink-0" />
                )}
                <span
                  className={
                    item.completed
                      ? 'text-[#7F7C75] line-through'
                      : 'text-[#EAE6DC]'
                  }
                >
                  {item.label}
                </span>
              </button>
            ))}
          </div>

          <form onSubmit={handleAddWeekItem} className="flex items-center gap-2 pt-1">
            <label htmlFor="new-week-focus" className="sr-only">
              Add weekly focus item
            </label>
            <input
              id="new-week-focus"
              type="text"
              placeholder="Add weekly goal..."
              value={newWeekItem}
              onChange={(e) => setNewWeekItem(e.target.value)}
              className="flex-1 px-2.5 py-1.5 rounded-lg bg-[#191919] border border-white/[0.09] text-xs text-[#F2EFE9] placeholder:text-[#6B6861]"
            />
            <button
              type="submit"
              aria-label="Add weekly focus goal"
              className="p-1.5 rounded-lg bg-[#244D36] hover:bg-[#2E6245] text-[#F2EFE9] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </form>
        </section>
      </div>

      {/* RIGHT COLUMN — Study Timer, Today's Focus, Weekly Progress Bars, Small Botanical Photo */}
      <div className="lg:col-span-3 space-y-5 order-3">
        <StopwatchWidget
          stopwatch={state.activeStopwatch}
          elapsedMs={elapsedMs}
          todayTotalMs={todayTotalMs}
          todaySessionsCount={todaySessionsCount}
          customSubjects={state.customSubjects}
          onSelectSubject={onSelectStopwatchSubject}
          onStartOrResume={onStartOrResumeStopwatch}
          onPause={onPauseStopwatch}
          onLockInCommit={onLockInCommit}
          onOpenSubjects={() => onNavigate('subjects')}
        />

        {/* Customisable Hydration Reminder Card */}
        {hydrationCard}

        {/* Today's Focus checklist */}
        <section className="notion-card rounded-xl p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#F2EFE9]">
              Today&apos;s Focus
            </h3>
            <span className="text-[11px] font-mono text-[#A7C99C] tabular-nums">
              {todayFocusItems.filter((i) => i.completed).length}/{todayFocusItems.length}
            </span>
          </div>
          <div className="space-y-1.5">
            {todayFocusItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onToggleCheck(item.id)}
                className="w-full py-1 flex items-center gap-2.5 text-left text-[12.5px] cursor-pointer"
              >
                {item.completed ? (
                  <span className="w-4 h-4 rounded bg-[#244D36] border border-[#A7C99C]/50 text-[#A7C99C] flex items-center justify-center shrink-0">
                    <Check className="w-3 h-3" />
                  </span>
                ) : (
                  <Square className="w-4 h-4 text-[#6B6861] shrink-0" />
                )}
                <span
                  className={
                    item.completed
                      ? 'text-[#7F7C75] line-through'
                      : 'text-[#E3DFD5]'
                  }
                >
                  {item.label}
                </span>
              </button>
            ))}
          </div>
        </section>

        {/* Compact Weekly Progress Bars */}
        <section className="notion-card rounded-xl p-4 space-y-3">
          <h3 className="text-sm font-semibold text-[#F2EFE9]">Progress</h3>

          <div className="space-y-1">
            <div className="flex justify-between text-[11.5px]">
              <span className="text-[#C8C4BA]">Daily focus</span>
              <span className="font-mono text-[#A7C99C] tabular-nums">
                {dailyFocusPct}%
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-white/[0.08] overflow-hidden">
              <div
                style={{ width: `${dailyFocusPct}%` }}
                className="h-full rounded-full bg-[#A7C99C] transition-all duration-300"
              />
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex justify-between text-[11.5px]">
              <span className="text-[#C8C4BA]">Weekly study</span>
              <span className="font-mono text-[#C3DDF5] tabular-nums">
                {weeklyStats.pct}%
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-white/[0.08] overflow-hidden">
              <div
                style={{ width: `${weeklyStats.pct}%` }}
                className="h-full rounded-full bg-[#C3DDF5] transition-all duration-300"
              />
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex justify-between text-[11.5px]">
              <span className="text-[#C8C4BA]">Monthly habits</span>
              <span className="font-mono text-[#D6CCF5] tabular-nums">
                {monthlyHabitsPct}%
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-white/[0.08] overflow-hidden">
              <div
                style={{ width: `${monthlyHabitsPct}%` }}
                className="h-full rounded-full bg-[#D6CCF5] transition-all duration-300"
              />
            </div>
          </div>
        </section>

        {/* Small Botanical Photograph + Calm Note */}
        <div className="notion-card rounded-xl overflow-hidden">
          {!deskImgFailed ? (
            <img
              src={DESK_BOTANICAL_PHOTO}
              alt="Sunlit potted plants and notebook on a quiet study desk"
              referrerPolicy="no-referrer"
              onError={() => setDeskImgFailed(true)}
              className="w-full h-36 object-cover"
            />
          ) : (
            <div className="w-full h-36 bg-[#1C2B22]" />
          )}
          <div className="p-3.5 border-t border-white/[0.06]">
            <p
              className="text-[12.5px] italic text-[#D5D1C8] leading-relaxed"
              style={{ fontFamily: 'var(--font-serif)' }}
            >
              &ldquo;Steady effort paired with honest rest outlasts every all-nighter.&rdquo;
            </p>
          </div>
        </div>
      </div>
    </div>
    {friendsSection}
    </div>
  );
}
