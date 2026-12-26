import { useMemo } from 'react';
import { BarChart3, Clock } from 'lucide-react';
import { formatDurationHuman, formatStopwatchHMS } from '../../lib/plannerHelpers';
import { computeTodaySubjectBreakdown } from '../../lib/studyExtras';
import type { ActiveStopwatchState, CustomSubject, StudySession } from '../../types/planner';
import { StopwatchWidget } from './StopwatchWidget';

interface TodayStudyAnalyticsViewProps {
  customSubjects: CustomSubject[];
  sessions: StudySession[];
  stopwatch: ActiveStopwatchState;
  elapsedMs: number;
  todayTotalMs: number;
  todayISO: string;
  onSelectSubject: (subjectId: string | null) => void;
  onStartOrResume: () => void;
  onPause: () => void;
  onLockInCommit: () => void;
  onOpenSubjects: () => void;
}

const COLOR_LEGEND = [
  { label: 'Up to 1 hr', hex: '#8E8A82' },
  { label: '1 – 5 hrs', hex: '#A7C99C' },
  { label: '5 – 10 hrs', hex: '#E6C667' },
  { label: '10+ hrs', hex: '#E57A7A' },
];

export function TodayStudyAnalyticsView({
  customSubjects,
  sessions,
  stopwatch,
  elapsedMs,
  todayTotalMs,
  todayISO,
  onSelectSubject,
  onStartOrResume,
  onPause,
  onLockInCommit,
  onOpenSubjects,
}: TodayStudyAnalyticsViewProps) {
  const todaySessions = useMemo(
    () =>
      sessions
        .filter((s) => s.date === todayISO)
        .sort((a, b) => b.endedAt - a.endedAt),
    [sessions, todayISO]
  );

  const breakdown = useMemo(
    () =>
      computeTodaySubjectBreakdown(
        customSubjects,
        sessions,
        stopwatch,
        elapsedMs,
        todayISO
      ),
    [customSubjects, sessions, stopwatch, elapsedMs, todayISO]
  );

  const maxSeconds = useMemo(
    () => Math.max(3600, ...breakdown.map((b) => b.totalSeconds)),
    [breakdown]
  );

  const todayTotalSeconds = Math.floor(todayTotalMs / 1000);

  return (
    <div className="space-y-5" data-testid="today-analytics-view">
      {/* Header + Today's Total */}
      <div className="notion-forest-panel rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-[#A7C99C]" />
            <p className="text-[11px] font-medium uppercase tracking-[0.09em] text-[#A7C99C]">
              Today&apos;s Study Analytics
            </p>
          </div>
          <h2
            className="text-2xl font-medium text-[#F2EFE9]"
            style={{ fontFamily: 'var(--font-serif)' }}
          >
            Subject-wise Study Breakdown
          </h2>
          <p className="text-xs text-[#C7D3C5]">
            Updates live as you start, pause, or lock in each subject. Resets at 12:00 AM.
          </p>
        </div>

        <div className="sm:text-right shrink-0">
          <p className="text-[10.5px] uppercase tracking-[0.09em] text-[#9BB496]">
            Total Studied Today
          </p>
          <p
            data-testid="analytics-today-total"
            className="text-3xl font-semibold text-[#F2EFE9] tabular-nums tracking-[-0.02em]"
            style={{ fontFamily: 'var(--font-mono)' }}
          >
            {formatStopwatchHMS(todayTotalMs)}
          </p>
          <p className="text-xs text-[#A7C99C] tabular-nums">
            {formatDurationHuman(todayTotalSeconds)} · {todaySessions.length} session
            {todaySessions.length === 1 ? '' : 's'}
          </p>
        </div>
      </div>

      {/* Main grid: Live Graph + Study Timer */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <section className="xl:col-span-8 notion-card rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-[15px] font-medium text-[#F2EFE9]">
              Time per Subject (Today)
            </h3>

            {/* Colour legend */}
            <div className="flex flex-wrap items-center gap-3 text-[10.5px] text-[#B8B4AA]">
              {COLOR_LEGEND.map((item) => (
                <span key={item.label} className="inline-flex items-center gap-1.5">
                  <span
                    className="w-2.5 h-2.5 rounded-sm shrink-0"
                    style={{ backgroundColor: item.hex }}
                  />
                  <span>{item.label}</span>
                </span>
              ))}
            </div>
          </div>

          {breakdown.length === 0 ? (
            <div className="py-10 px-4 text-center rounded-lg bg-[#191919] border border-dashed border-white/[0.1] space-y-2.5">
              <p className="text-sm text-[#C8C4BA]">No subjects added yet.</p>
              <p className="text-xs text-[#8E8A82]">
                Add your subjects to track individual study time and see colour-coded bars here.
              </p>
              <button
                type="button"
                onClick={onOpenSubjects}
                className="inline-flex items-center px-3.5 py-1.5 rounded-lg bg-[#244D36] hover:bg-[#2E6245] border border-[#A7C99C]/30 text-xs font-medium text-[#F2EFE9] cursor-pointer"
              >
                Add Your First Subject
              </button>
            </div>
          ) : (
            <div className="space-y-3.5" data-testid="subject-analytics-bars">
              {breakdown.map((item) => {
                const widthPct =
                  item.totalSeconds === 0
                    ? 0
                    : Math.max(4, Math.min(100, (item.totalSeconds / maxSeconds) * 100));
                const isLive = item.liveSeconds > 0 || (stopwatch.running && stopwatch.subjectId === item.subjectId);
                return (
                  <div
                    key={item.subjectId ?? item.subjectName}
                    className="space-y-1.5"
                    data-band={item.color.band}
                  >
                    <div className="flex items-baseline justify-between gap-3 text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: item.color.hex }}
                        />
                        <span className="font-medium text-[#F2EFE9] truncate">
                          {item.subjectName}
                        </span>
                        {isLive && (
                          <span className="text-[10px] font-mono uppercase tracking-wider text-[#A7C99C]">
                            live
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2 shrink-0 tabular-nums">
                        <span className={`font-mono font-semibold ${item.color.textClass}`}>
                          {item.totalSeconds === 0
                            ? '0m'
                            : formatDurationHuman(item.totalSeconds)}
                        </span>
                        <span className="text-[10px] text-[#7F7C75] w-10 text-right">
                          {item.color.label}
                        </span>
                      </div>
                    </div>

                    <div className="h-3.5 rounded-md bg-[#191919] border border-white/[0.06] overflow-hidden">
                      <div
                        style={{
                          width: `${widthPct}%`,
                          backgroundColor: item.color.hex,
                        }}
                        className="h-full rounded-md transition-all duration-300"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Live Study Timer synced with graph */}
        <div className="xl:col-span-4">
          <StopwatchWidget
            stopwatch={stopwatch}
            elapsedMs={elapsedMs}
            todayTotalMs={todayTotalMs}
            todaySessionsCount={todaySessions.length}
            customSubjects={customSubjects}
            onSelectSubject={onSelectSubject}
            onStartOrResume={onStartOrResume}
            onPause={onPause}
            onLockInCommit={onLockInCommit}
            onOpenSubjects={onOpenSubjects}
          />
        </div>
      </div>

      {/* Today's Session Log */}
      <section className="notion-card rounded-xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-medium text-[#F2EFE9] inline-flex items-center gap-2">
            <Clock className="w-3.5 h-3.5 text-[#A7C99C]" />
            <span>Today&apos;s Logged Sessions</span>
          </h3>
          <span className="text-[11px] font-mono text-[#9E9B93] tabular-nums">
            {todaySessions.length}
          </span>
        </div>

        {todaySessions.length === 0 ? (
          <p className="text-xs text-[#8E8A82]">
            No sessions locked in today yet. Start the timer and click LOCK IN to save a session.
          </p>
        ) : (
          <div className="divide-y divide-white/[0.06]">
            {todaySessions.map((sess) => {
              const startLabel = new Date(sess.startedAt).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
              });
              const endLabel = new Date(sess.endedAt).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
              });
              return (
                <div
                  key={sess.id}
                  className="py-2 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <span className="text-[#F2EFE9] font-medium truncate block">
                      {sess.subjectName}
                    </span>
                    <span className="text-[10.5px] text-[#8E8A82] font-mono tabular-nums">
                      {startLabel} – {endLabel}
                    </span>
                  </div>
                  <span className="font-mono font-semibold text-[#A7C99C] tabular-nums shrink-0">
                    {formatDurationHuman(sess.durationSeconds)}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
