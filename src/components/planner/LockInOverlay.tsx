import { Minimize2, Pause, Play, Square } from 'lucide-react';
import { formatStopwatchHMS } from '../../lib/plannerHelpers';
import type { ActiveStopwatchState } from '../../types/planner';

interface LockInOverlayProps {
  stopwatch: ActiveStopwatchState;
  elapsedMs: number;
  todayTotalMs: number;
  onPause: () => void;
  onResume: () => void;
  onEndSession: () => void;
  onMinimize: () => void;
}

export function LockInOverlay({
  stopwatch,
  elapsedMs,
  todayTotalMs,
  onPause,
  onResume,
  onEndSession,
  onMinimize,
}: LockInOverlayProps) {
  if (!stopwatch.lockInOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#141715] text-[#F2EFE9] flex flex-col justify-between p-6 sm:p-10"
      role="dialog"
      aria-modal="true"
      aria-label={`Lock In study mode for ${stopwatch.subjectName}`}
    >
      {/* Subtle botanical ambient glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[520px] h-[520px] rounded-full bg-[#244D36]/25 blur-[130px]"
      />

      {/* Top bar */}
      <div className="relative flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5 text-xs tracking-[0.14em] uppercase text-[#A7C99C]">
          <span>Lock In Mode</span>
          <span aria-hidden="true">·</span>
          <span>{stopwatch.running ? 'Session active' : 'Paused'}</span>
        </div>

        <button
          type="button"
          onClick={onMinimize}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.1] border border-white/[0.1] text-xs text-[#D5D1C8] cursor-pointer"
        >
          <Minimize2 className="w-3.5 h-3.5" />
          <span>Back to planner</span>
        </button>
      </div>

      {/* Center distraction-free stage */}
      <div className="relative flex flex-col items-center text-center gap-6 my-auto py-8">
        <div className="space-y-2">
          <p className="text-xs uppercase tracking-[0.18em] text-[#9BB496]">
            Studying
          </p>
          <h1
            className="text-3xl sm:text-5xl font-medium tracking-[-0.02em] text-[#F2EFE9] max-w-2xl"
            style={{ fontFamily: 'var(--font-serif)' }}
          >
            {stopwatch.subjectName}
          </h1>
        </div>

        <div
          data-testid="lockin-stopwatch-display"
          className="text-[clamp(3.2rem,12vw,7rem)] font-semibold tracking-[-0.03em] text-[#C9DFC0] tabular-nums leading-none"
          style={{ fontFamily: 'var(--font-mono)' }}
        >
          {formatStopwatchHMS(elapsedMs > 0 || stopwatch.running ? elapsedMs : 0)}
        </div>

        <div className="space-y-1">
          <p className="text-xs font-mono text-[#A7C99C] tabular-nums">
            Total studied today: {formatStopwatchHMS(todayTotalMs)}
          </p>
          <p className="text-sm text-[#9E9B93] max-w-md">
            {stopwatch.running
              ? 'Time logs automatically on pause, end session, and midnight rollover.'
              : 'Your completed time is saved. Resume to continue or end session to exit.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-4">
          {stopwatch.running ? (
            <button
              type="button"
              onClick={onPause}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#244D36] hover:bg-[#2F6346] border border-[#A7C99C]/35 text-sm font-semibold text-[#F2EFE9] transition-colors cursor-pointer"
            >
              <Pause className="w-4 h-4" />
              <span>Pause</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onResume}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#A7C99C] hover:bg-[#B8D7AE] text-sm font-semibold text-[#17221B] transition-colors cursor-pointer"
            >
              <Play className="w-4 h-4" />
              <span>Resume</span>
            </button>
          )}

          <button
            type="button"
            onClick={onEndSession}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.14] text-sm font-medium text-[#F2EFE9] transition-colors cursor-pointer"
          >
            <Square className="w-4 h-4 text-[#F3DFAD]" />
            <span>End Session</span>
          </button>
        </div>
      </div>

      {/* Quiet bottom cue */}
      <div className="relative text-center text-xs text-[#7D8C7A]">
        Session automatically logs to {stopwatch.subjectName} when ended.
      </div>
    </div>
  );
}
