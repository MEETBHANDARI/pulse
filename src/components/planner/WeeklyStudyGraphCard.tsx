import { useMemo, useState } from 'react';
import { ArrowRight, BarChart3 } from 'lucide-react';
import { formatDurationHuman } from '../../lib/plannerHelpers';
import { computeCurrentWeekStudyDays } from '../../lib/studyExtras';
import type { StudySession } from '../../types/planner';

interface WeeklyStudyGraphCardProps {
  sessions: StudySession[];
  todayISO: string;
  liveElapsedMs: number;
  onOpenAnalytics: () => void;
}

export function WeeklyStudyGraphCard({
  sessions,
  todayISO,
  liveElapsedMs,
  onOpenAnalytics,
}: WeeklyStudyGraphCardProps) {
  const week = useMemo(
    () => computeCurrentWeekStudyDays(sessions, todayISO, liveElapsedMs),
    [sessions, todayISO, liveElapsedMs]
  );

  const [selectedDate, setSelectedDate] = useState<string>(todayISO);
  const selectedDay =
    week.days.find((d) => d.date === selectedDate) ??
    week.days.find((d) => d.isToday) ??
    week.days[0];

  const maxSeconds = Math.max(3600, ...week.days.map((d) => d.totalSeconds));

  return (
    <section
      aria-label="Weekly study graph"
      data-testid="weekly-study-graph"
      className="notion-card rounded-xl p-4 space-y-3"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.09em] text-[#A7C99C]">
            <BarChart3 className="w-3.5 h-3.5" />
            <span>Weekly Study Graph</span>
          </p>
          <div className="flex items-baseline gap-2 mt-1">
            <span
              data-testid="weekly-total-display"
              className="text-xl font-semibold text-[#F2EFE9] tabular-nums"
              style={{ fontFamily: 'var(--font-mono)' }}
            >
              {week.totalSeconds === 0 ? '0h' : formatDurationHuman(week.totalSeconds)}
            </span>
            <span className="text-[11px] text-[#8E8A82]">this week (Mon–Sun)</span>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenAnalytics}
          className="inline-flex items-center gap-1 text-[11px] font-medium text-[#A7C99C] hover:text-[#F2EFE9] cursor-pointer whitespace-nowrap"
        >
          <span>Today&apos;s graph</span>
          <ArrowRight className="w-3 h-3" />
        </button>
      </div>

      {/* Interactive Mon–Sun Bar Chart */}
      <div className="grid grid-cols-7 gap-2 items-end h-[112px] pt-3 px-1">
        {week.days.map((day) => {
          const heightPct =
            day.totalSeconds === 0
              ? 4
              : Math.max(10, Math.round((day.totalSeconds / maxSeconds) * 100));
          const isSelected = selectedDay.date === day.date;
          return (
            <button
              key={day.date}
              type="button"
              onClick={() => setSelectedDate(day.date)}
              aria-label={`${day.fullLabel}: ${formatDurationHuman(day.totalSeconds)}`}
              className="flex flex-col items-center justify-end gap-1.5 h-full group cursor-pointer"
            >
              <span className="text-[9.5px] font-mono text-[#9E9B93] tabular-nums h-3 leading-none">
                {day.totalSeconds > 0
                  ? day.hours >= 1
                    ? `${day.hours.toFixed(day.hours % 1 === 0 ? 0 : 1)}h`
                    : `${Math.max(1, Math.round(day.totalSeconds / 60))}m`
                  : ''}
              </span>

              <div className="w-full flex-1 flex items-end justify-center">
                <div
                  style={{ height: `${heightPct}%` }}
                  className={`w-full max-w-[30px] rounded-t-md transition-all duration-200 ${
                    isSelected
                      ? 'bg-[#A7C99C]'
                      : day.isToday
                        ? 'bg-[#6F9B66]'
                        : day.totalSeconds > 0
                          ? 'bg-[#2E6245] group-hover:bg-[#5E8D57]'
                          : 'bg-white/[0.08] group-hover:bg-white/[0.15]'
                  }`}
                />
              </div>

              <span
                className={`text-[10.5px] font-mono ${
                  isSelected
                    ? 'text-[#F2EFE9] font-semibold'
                    : day.isToday
                      ? 'text-[#A7C99C]'
                      : 'text-[#8E8A82]'
                }`}
              >
                {day.shortLabel}
              </span>
            </button>
          );
        })}
      </div>

      {/* Selected Day Detail Readout */}
      <div
        data-testid="weekly-selected-day"
        className="pt-2 border-t border-white/[0.07] flex items-center justify-between text-xs"
      >
        <span className="text-[#C8C4BA]">
          {selectedDay.fullLabel}
          {selectedDay.isToday ? ' (Today)' : ''} ·{' '}
          <span className="font-mono text-[#9E9B93]">{selectedDay.date}</span>
        </span>
        <span className="font-mono font-semibold text-[#A7C99C] tabular-nums">
          {selectedDay.totalSeconds === 0
            ? '0m studied'
            : `${formatDurationHuman(selectedDay.totalSeconds)} studied`}
        </span>
      </div>
    </section>
  );
}
