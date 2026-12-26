import { Lock, Pause, Play } from 'lucide-react';
import { formatDurationHuman, formatStopwatchHMS } from '../../lib/plannerHelpers';
import type { ActiveStopwatchState, CustomSubject } from '../../types/planner';

interface StopwatchWidgetProps {
  stopwatch: ActiveStopwatchState;
  elapsedMs: number;
  todayTotalMs: number;
  todaySessionsCount: number;
  customSubjects: CustomSubject[];
  onSelectSubject: (subjectId: string | null) => void;
  onStartOrResume: () => void;
  onPause: () => void;
  onLockInCommit: () => void;
  onOpenSubjects: () => void;
}

export function StopwatchWidget({
  stopwatch,
  elapsedMs,
  todayTotalMs,
  todaySessionsCount,
  customSubjects,
  onSelectSubject,
  onStartOrResume,
  onPause,
  onLockInCommit,
  onOpenSubjects,
}: StopwatchWidgetProps) {
  const isRunning = stopwatch.running;
  const hasElapsed = elapsedMs > 0;
  const isPausedMidway = !isRunning && hasElapsed;
  const canChangeSubject = !isRunning && !hasElapsed;

  return (
    <div
      id="stopwatch-widget"
      className="notion-card rounded-xl p-4 flex flex-col gap-3.5"
    >
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-[#F2EFE9]">Study Timer</h3>
        <span className="text-[10.5px] font-mono text-[#A7C99C] tabular-nums">
          Today: {formatDurationHuman(Math.floor(todayTotalMs / 1000))}
        </span>
      </div>

      {/* Live Subject Session Timer Display (resets to 00:00:00 when LOCK IN logs it) */}
      <div className="notion-forest-panel rounded-xl py-5 px-3 flex flex-col items-center justify-center gap-1.5">
        <span
          data-testid="study-timer-display"
          className="text-[32px] font-semibold text-[#F2EFE9] tracking-[-0.02em] tabular-nums leading-none"
          style={{ fontFamily: 'var(--font-mono)' }}
        >
          {formatStopwatchHMS(elapsedMs)}
        </span>
        <span className="text-[10.5px] uppercase tracking-[0.12em] text-[#9BB496]">
          {isRunning
            ? `Running · ${stopwatch.subjectName}`
            : isPausedMidway
              ? `Paused · ${stopwatch.subjectName}`
              : 'Ready to start'}
        </span>
      </div>

      {/* Subject Selector (only shows student-added subjects + General Study) */}
      <div className="space-y-1">
        <div className="flex items-center justify-between text-[11px]">
          <label htmlFor="sw-subject" className="text-[#9E9B93]">
            Subject
          </label>
          {customSubjects.length === 0 && (
            <button
              type="button"
              onClick={onOpenSubjects}
              className="text-[#A7C99C] hover:text-[#F2EFE9] cursor-pointer"
            >
              Add subjects
            </button>
          )}
        </div>
        <select
          id="sw-subject"
          disabled={!canChangeSubject || customSubjects.length === 0}
          value={stopwatch.subjectId ?? ''}
          onChange={(e) => onSelectSubject(e.target.value ? e.target.value : null)}
          className="w-full px-2.5 py-1.5 rounded-lg bg-[#191919] border border-white/[0.1] text-xs text-[#F2EFE9] disabled:opacity-60"
        >
          {customSubjects.length === 0 ? (
            <option value="">Add a subject first</option>
          ) : (
            customSubjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))
          )}
        </select>
      </div>

      {/* Start / Resume primary button + LOCK IN & Pause side by side */}
      <div className="space-y-2">
        <button
          type="button"
          disabled={isRunning}
          onClick={onStartOrResume}
          className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg bg-[#A7C99C] hover:bg-[#B8D7AE] disabled:opacity-45 disabled:cursor-not-allowed text-xs font-semibold text-[#17221B] transition-colors cursor-pointer whitespace-nowrap"
        >
          <Play className="w-3.5 h-3.5" />
          <span>{isPausedMidway ? 'Resume Timer' : 'Start Timer'}</span>
        </button>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={!isRunning && !hasElapsed}
            onClick={onLockInCommit}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg bg-[#244D36] hover:bg-[#2F6346] disabled:opacity-45 disabled:cursor-not-allowed border border-[#A7C99C]/35 text-xs font-semibold text-[#F2EFE9] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Lock className="w-3.5 h-3.5 text-[#A7C99C]" />
            <span>LOCK IN</span>
          </button>

          <button
            type="button"
            disabled={!isRunning}
            onClick={onPause}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg bg-[#191919] hover:bg-[#2B2B2B] disabled:opacity-45 disabled:cursor-not-allowed border border-white/[0.12] text-xs font-semibold text-[#EAE6DC] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Pause className="w-3.5 h-3.5 text-[#C9DFC0]" />
            <span>Pause</span>
          </button>
        </div>
      </div>

      <div className="pt-2 border-t border-white/[0.07] flex items-center justify-between text-[11px] text-[#9E9B93] tabular-nums">
        <span>
          {todaySessionsCount} session{todaySessionsCount === 1 ? '' : 's'} today
        </span>
        <span>Resets 12:00 AM</span>
      </div>
    </div>
  );
}



