import { useMemo, useState, type FormEvent } from 'react';
import { Check, Moon, Pencil, Plus, Trash2, X } from 'lucide-react';
import { getTodayISO } from '../../lib/plannerHelpers';
import {
  calculateSleepDurationHours,
  computeAverageSleepHours,
  formatHoursHM,
} from '../../lib/studyExtras';
import type { SleepRecord } from '../../types/planner';

interface SleepTrackerViewProps {
  records: SleepRecord[];
  todayISO: string;
  onAddRecord: (entry: Omit<SleepRecord, 'id' | 'createdAt' | 'durationHours'>) => void;
  onUpdateRecord: (
    id: string,
    updates: Omit<SleepRecord, 'id' | 'createdAt' | 'durationHours'>
  ) => void;
  onDeleteRecord: (id: string) => void;
}

export function SleepTrackerView({
  records,
  todayISO,
  onAddRecord,
  onUpdateRecord,
  onDeleteRecord,
}: SleepTrackerViewProps) {
  const [date, setDate] = useState(todayISO || getTodayISO());
  const [bedTime, setBedTime] = useState('23:00');
  const [wakeTime, setWakeTime] = useState('07:00');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDate, setEditDate] = useState('');
  const [editBed, setEditBed] = useState('');
  const [editWake, setEditWake] = useState('');

  const sorted = useMemo(
    () =>
      [...records].sort(
        (a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt
      ),
    [records]
  );

  const chartRecords = useMemo(() => [...sorted].slice(0, 7).reverse(), [sorted]);

  const todayRecord = sorted.find((r) => r.date === todayISO);
  const averageHours = useMemo(() => computeAverageSleepHours(sorted), [sorted]);
  const previewDuration = calculateSleepDurationHours(bedTime, wakeTime);
  const maxChartHours = Math.max(10, ...chartRecords.map((r) => r.durationHours));

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onAddRecord({ date, bedTime, wakeTime });
  };

  const startEdit = (rec: SleepRecord) => {
    setEditingId(rec.id);
    setEditDate(rec.date);
    setEditBed(rec.bedTime);
    setEditWake(rec.wakeTime);
  };

  const saveEdit = (id: string) => {
    onUpdateRecord(id, { date: editDate, bedTime: editBed, wakeTime: editWake });
    setEditingId(null);
  };

  return (
    <div className="space-y-5" data-testid="sleep-tracker-view">
      {/* Header */}
      <div>
        <h2
          className="text-2xl font-medium text-[#F2EFE9] tracking-[-0.015em]"
          style={{ fontFamily: 'var(--font-serif)' }}
        >
          Sleep Tracker
        </h2>
        <p className="text-xs text-[#9E9B93] mt-0.5">
          Record sleep &amp; wake-up times. Automatically updates your Burnout Guard and pauses hydration reminders during sleep.
        </p>
      </div>

      {/* Daily Sleep Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="notion-forest-panel rounded-xl p-4">
          <p className="text-[10.5px] uppercase tracking-[0.09em] text-[#A7C99C]">
            Today&apos;s Sleep
          </p>
          <p
            className="text-2xl font-semibold text-[#F2EFE9] mt-1 tabular-nums"
            style={{ fontFamily: 'var(--font-mono)' }}
          >
            {todayRecord ? formatHoursHM(todayRecord.durationHours) : '—'}
          </p>
          <p className="text-[11px] text-[#9BB496] mt-0.5">
            {todayRecord ? `${todayRecord.bedTime} – ${todayRecord.wakeTime}` : 'Not logged yet'}
          </p>
        </div>

        <div className="notion-card rounded-xl p-4">
          <p className="text-[10.5px] uppercase tracking-[0.09em] text-[#9E9B93]">
            Average Sleep
          </p>
          <p
            className="text-2xl font-semibold text-[#D6CCF5] mt-1 tabular-nums"
            style={{ fontFamily: 'var(--font-mono)' }}
          >
            {sorted.length > 0 ? formatHoursHM(averageHours) : '—'}
          </p>
          <p className="text-[11px] text-[#8E8A82] mt-0.5">
            Across {sorted.length} record{sorted.length === 1 ? '' : 's'}
          </p>
        </div>

        <div className="notion-card rounded-xl p-4">
          <p className="text-[10.5px] uppercase tracking-[0.09em] text-[#9E9B93]">
            8h Goal Progress
          </p>
          <p
            className="text-2xl font-semibold text-[#A7C99C] mt-1 tabular-nums"
            style={{ fontFamily: 'var(--font-mono)' }}
          >
            {todayRecord
              ? `${Math.min(100, Math.round((todayRecord.durationHours / 8) * 100))}%`
              : '0%'}
          </p>
          <p className="text-[11px] text-[#8E8A82] mt-0.5">Recommended 8h target</p>
        </div>

        <div className="notion-card rounded-xl p-4">
          <p className="text-[10.5px] uppercase tracking-[0.09em] text-[#9E9B93]">
            Nights Logged
          </p>
          <p
            className="text-2xl font-semibold text-[#F2EFE9] mt-1 tabular-nums"
            style={{ fontFamily: 'var(--font-mono)' }}
          >
            {sorted.length}
          </p>
          <p className="text-[11px] text-[#8E8A82] mt-0.5">Real recorded history</p>
        </div>
      </div>

      {/* Record Sleep Form */}
      <form onSubmit={handleSubmit} className="notion-card rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-medium text-[#F2EFE9] inline-flex items-center gap-2">
            <Moon className="w-4 h-4 text-[#D6CCF5]" />
            <span>Log Sleep Record</span>
          </p>
          <span className="text-xs font-mono text-[#A7C99C] tabular-nums">
            Duration: {formatHoursHM(previewDuration)} ({previewDuration}h)
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
          <div className="sm:col-span-3 space-y-1">
            <label htmlFor="sleep-date" className="text-[11px] text-[#9E9B93]">
              Wake-up date
            </label>
            <input
              id="sleep-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#191919] border border-white/[0.1] text-xs text-[#F2EFE9]"
            />
          </div>

          <div className="sm:col-span-3 space-y-1">
            <label htmlFor="sleep-bed" className="text-[11px] text-[#9E9B93]">
              Sleep time
            </label>
            <input
              id="sleep-bed"
              type="time"
              value={bedTime}
              onChange={(e) => setBedTime(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#191919] border border-white/[0.1] text-xs font-mono text-[#F2EFE9]"
            />
          </div>

          <div className="sm:col-span-3 space-y-1">
            <label htmlFor="sleep-wake" className="text-[11px] text-[#9E9B93]">
              Wake-up time
            </label>
            <input
              id="sleep-wake"
              type="time"
              value={wakeTime}
              onChange={(e) => setWakeTime(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#191919] border border-white/[0.1] text-xs font-mono text-[#F2EFE9]"
            />
          </div>

          <button
            type="submit"
            className="sm:col-span-3 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#A7C99C] hover:bg-[#B8D7AE] text-xs font-semibold text-[#17221B] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Save Sleep Record</span>
          </button>
        </div>
      </form>

      {/* Sleep Hours Graph */}
      <section className="notion-card rounded-xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-[15px] font-medium text-[#F2EFE9]">Sleep Hours Graph</h3>
          <span className="text-[11px] text-[#8E8A82]">8h target reference line</span>
        </div>

        {chartRecords.length === 0 ? (
          <p className="text-xs text-[#8E8A82] py-6 text-center">
            No sleep records yet. Log your sleep and wake-up times above to see your graph.
          </p>
        ) : (
          <div className="relative h-[150px] pt-5 pb-1 px-2">
            {/* 8h dashed goal line */}
            <div
              style={{ bottom: `${Math.min(82, (8 / maxChartHours) * 100)}%` }}
              className="absolute left-0 right-0 border-t border-dashed border-[#A7C99C]/35 pointer-events-none z-0"
            >
              <span className="absolute right-1 -top-4 text-[10px] font-mono text-[#A7C99C]">
                8h goal
              </span>
            </div>

            <div className="grid grid-flow-col auto-cols-fr gap-3 h-full items-end relative z-10 pr-12">
              {chartRecords.map((rec) => {
                const heightPct = Math.max(
                  8,
                  Math.min(88, (rec.durationHours / maxChartHours) * 100)
                );
                const metGoal = rec.durationHours >= 7.5;
                return (
                  <div
                    key={rec.id}
                    className="flex flex-col items-center justify-end gap-1.5 h-full"
                    title={`${rec.date}: ${formatHoursHM(rec.durationHours)} (${rec.bedTime} – ${rec.wakeTime})`}
                  >
                    <span className="text-[10px] font-mono text-[#F2EFE9] bg-[#222222]/85 px-1 rounded tabular-nums">
                      {rec.durationHours.toFixed(1).replace(/\.0$/, '')}h
                    </span>
                    <div className="w-full flex-1 flex items-end justify-center">
                      <div
                        style={{ height: `${heightPct}%` }}
                        className={`w-full max-w-[44px] rounded-t-md transition-all ${
                          metGoal ? 'bg-[#A7C99C]' : 'bg-[#D6CCF5]'
                        }`}
                      />
                    </div>
                    <span className="text-[10px] font-mono text-[#8E8A82]">
                      {rec.date.slice(5)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Sleep History Table with Inline Edit & Delete */}
      <section className="notion-card rounded-xl overflow-x-auto">
        <div className="px-4 py-3 border-b border-white/[0.07] flex items-center justify-between">
          <h3 className="text-[15px] font-medium text-[#F2EFE9]">Sleep History</h3>
          <span className="text-[11px] font-mono text-[#9E9B93] tabular-nums">
            {sorted.length} record{sorted.length === 1 ? '' : 's'}
          </span>
        </div>

        {sorted.length === 0 ? (
          <p className="px-4 py-6 text-xs text-[#8E8A82]">
            Your recorded nights will appear here.
          </p>
        ) : (
          <table className="w-full text-left border-collapse min-w-[540px]">
            <thead>
              <tr className="border-b border-white/[0.06] text-[11px] text-[#8E8A82]">
                <th className="py-2.5 px-4 font-medium">Date</th>
                <th className="py-2.5 px-3 font-medium">Bedtime</th>
                <th className="py-2.5 px-3 font-medium">Wake-up</th>
                <th className="py-2.5 px-3 font-medium">Duration</th>
                <th className="py-2.5 px-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06] text-xs">
              {sorted.map((rec) => {
                const isEditing = editingId === rec.id;
                return (
                  <tr key={rec.id} className="hover:bg-white/[0.02]">
                    <td className="py-2.5 px-4 font-mono whitespace-nowrap">
                      {isEditing ? (
                        <input
                          type="date"
                          value={editDate}
                          onChange={(e) => setEditDate(e.target.value)}
                          className="px-2 py-1 rounded bg-[#191919] border border-white/[0.12] text-xs text-[#F2EFE9]"
                        />
                      ) : (
                        rec.date
                      )}
                    </td>
                    <td className="py-2.5 px-3 font-mono whitespace-nowrap">
                      {isEditing ? (
                        <input
                          type="time"
                          value={editBed}
                          onChange={(e) => setEditBed(e.target.value)}
                          className="px-2 py-1 rounded bg-[#191919] border border-white/[0.12] text-xs text-[#F2EFE9]"
                        />
                      ) : (
                        rec.bedTime
                      )}
                    </td>
                    <td className="py-2.5 px-3 font-mono whitespace-nowrap">
                      {isEditing ? (
                        <input
                          type="time"
                          value={editWake}
                          onChange={(e) => setEditWake(e.target.value)}
                          className="px-2 py-1 rounded bg-[#191919] border border-white/[0.12] text-xs text-[#F2EFE9]"
                        />
                      ) : (
                        rec.wakeTime
                      )}
                    </td>
                    <td className="py-2.5 px-3 font-mono font-semibold text-[#A7C99C] whitespace-nowrap tabular-nums">
                      {isEditing
                        ? formatHoursHM(calculateSleepDurationHours(editBed, editWake))
                        : formatHoursHM(rec.durationHours)}
                    </td>
                    <td className="py-2.5 px-4 text-right whitespace-nowrap">
                      {isEditing ? (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            aria-label="Save sleep record edit"
                            onClick={() => saveEdit(rec.id)}
                            className="p-1.5 rounded text-[#A7C99C] hover:bg-white/[0.08] cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            aria-label="Cancel sleep record edit"
                            onClick={() => setEditingId(null)}
                            className="p-1.5 rounded text-[#9E9B93] hover:text-white cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            aria-label={`Edit sleep record ${rec.date}`}
                            onClick={() => startEdit(rec)}
                            className="p-1.5 rounded text-[#9E9B93] hover:text-[#F2EFE9] cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            aria-label={`Delete sleep record ${rec.date}`}
                            onClick={() => onDeleteRecord(rec.id)}
                            className="p-1.5 rounded text-[#9E9B93] hover:text-[#F4A6A6] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
