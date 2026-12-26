import { useEffect, useState, type FormEvent } from 'react';
import { Check, Circle, Plus, Trash2 } from 'lucide-react';
import { computeSingleDayRisk, getRiskLevel } from '../lib/burnoutEngine';
import { getTodayMeta } from '../lib/seedData';
import type { DailyLog, HabitCategory, MicroHabit } from '../types/pulse';

interface HabitTrackerViewProps {
  logs: DailyLog[];
  habits: MicroHabit[];
  onSaveTodayLog: (entry: Omit<DailyLog, 'date' | 'label'>) => void;
  onToggleTodayHabit: (habitId: string) => void;
  onAddHabit: (label: string, category: HabitCategory, targetNote: string) => void;
  onRemoveHabit: (habitId: string) => void;
}

export function HabitTrackerView({
  logs,
  habits,
  onSaveTodayLog,
  onToggleTodayHabit,
  onAddHabit,
  onRemoveHabit,
}: HabitTrackerViewProps) {
  const todayMeta = getTodayMeta();
  const existingToday = logs.find((l) => l.date === todayMeta.date);

  const [studyHours, setStudyHours] = useState(existingToday?.studyHours ?? 5.5);
  const [sleepHours, setSleepHours] = useState(existingToday?.sleepHours ?? 7.5);
  const [breaksTaken, setBreaksTaken] = useState(existingToday?.breaksTaken ?? 3);
  const [moodScore, setMoodScore] = useState(existingToday?.moodScore ?? 4);
  const [lateNightStudy, setLateNightStudy] = useState(existingToday?.lateNightStudy ?? false);
  const [savedNotice, setSavedNotice] = useState(false);

  // New custom habit form
  const [newLabel, setNewLabel] = useState('');
  const [newCategory, setNewCategory] = useState<HabitCategory>('recovery');
  const [newTarget, setNewTarget] = useState('5 minutes');
  const [habitError, setHabitError] = useState('');

  useEffect(() => {
    if (existingToday) {
      setStudyHours(existingToday.studyHours);
      setSleepHours(existingToday.sleepHours);
      setBreaksTaken(existingToday.breaksTaken);
      setMoodScore(existingToday.moodScore);
      setLateNightStudy(existingToday.lateNightStudy);
    }
  }, [existingToday]);

  const completedIds = existingToday?.completedHabitIds ?? [];

  const handleSaveMetrics = (e: FormEvent) => {
    e.preventDefault();
    onSaveTodayLog({
      studyHours,
      sleepHours,
      breaksTaken,
      moodScore,
      lateNightStudy,
      completedHabitIds: completedIds,
    });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2400);
  };

  const handleCreateHabit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = newLabel.trim();
    if (!trimmed) {
      setHabitError('Enter a short habit name first.');
      return;
    }
    setHabitError('');
    onAddHabit(trimmed, newCategory, newTarget.trim() || 'Daily');
    setNewLabel('');
  };

  const categoryLabel: Record<HabitCategory, string> = {
    focus: 'Focus',
    sleep: 'Sleep',
    recovery: 'Recovery',
  };

  const categoryTextColor: Record<HabitCategory, string> = {
    focus: 'text-[#5CA2FF]',
    sleep: 'text-[#B8A9FF]',
    recovery: 'text-[#6EE7B7]',
  };

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Today's metrics logger */}
        <form
          onSubmit={handleSaveMetrics}
          className="lg:col-span-5 glass-surface rounded-2xl p-6 space-y-6"
        >
          <div className="space-y-1">
            <h2 className="text-lg font-semibold text-[#F4F7FF]">
              Log today&apos;s balance
            </h2>
            <p className="text-xs text-[#8492B2]">
              {todayMeta.date} · Updates burnout risk and weather immediately
            </p>
          </div>

          <div className="space-y-5">
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <label htmlFor="log-study" className="text-[#C7D2EC]">
                  Focused study hours
                </label>
                <span className="font-mono text-[#5CA2FF] tabular-nums">
                  {studyHours.toFixed(1)}h
                </span>
              </div>
              <input
                id="log-study"
                type="range"
                min={0}
                max={14}
                step={0.5}
                value={studyHours}
                onChange={(e) => setStudyHours(Number(e.target.value))}
                className="w-full pulse-slider"
              />
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <label htmlFor="log-sleep" className="text-[#C7D2EC]">
                  Sleep last night
                </label>
                <span className="font-mono text-[#B8A9FF] tabular-nums">
                  {sleepHours.toFixed(1)}h
                </span>
              </div>
              <input
                id="log-sleep"
                type="range"
                min={3}
                max={10}
                step={0.2}
                value={sleepHours}
                onChange={(e) => setSleepHours(Number(e.target.value))}
                className="w-full pulse-slider"
              />
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <label htmlFor="log-breaks" className="text-[#C7D2EC]">
                  Structured recovery breaks
                </label>
                <span className="font-mono text-[#6EE7B7] tabular-nums">
                  {breaksTaken}
                </span>
              </div>
              <input
                id="log-breaks"
                type="range"
                min={0}
                max={8}
                step={1}
                value={breaksTaken}
                onChange={(e) => setBreaksTaken(Number(e.target.value))}
                className="w-full pulse-slider"
              />
            </div>

            <div className="space-y-2">
              <span className="block text-sm text-[#C7D2EC]">Energy &amp; mood</span>
              <div className="grid grid-cols-5 gap-1.5">
                {[1, 2, 3, 4, 5].map((score) => (
                  <button
                    key={score}
                    type="button"
                    aria-label={`Mood score ${score} out of 5`}
                    onClick={() => setMoodScore(score)}
                    className={`py-2 rounded-lg text-sm font-mono tabular-nums border transition-colors cursor-pointer ${
                      moodScore === score
                        ? 'bg-white/[0.12] border-[#5CA2FF] text-[#F7F9FF]'
                        : 'bg-white/[0.02] border-white/[0.08] text-[#8F9DBB] hover:text-white'
                    }`}
                  >
                    {score}
                  </button>
                ))}
              </div>
            </div>

            <label className="flex items-center justify-between gap-3 pt-1 cursor-pointer">
              <span className="text-sm text-[#C7D2EC]">
                Studied past midnight / late night
              </span>
              <input
                type="checkbox"
                checked={lateNightStudy}
                onChange={(e) => setLateNightStudy(e.target.checked)}
                className="w-4 h-4 accent-[#5CA2FF]"
              />
            </label>
          </div>

          <div className="flex items-center justify-between gap-3 pt-2">
            <button
              type="submit"
              className="px-5 py-2.5 rounded-lg bg-[#5CA2FF] text-[#071020] text-sm font-semibold hover:bg-[#77B2FF] transition-colors cursor-pointer"
            >
              Save today&apos;s log
            </button>
            {savedNotice && (
              <span className="text-xs font-medium text-[#6EE7B7]">
                Saved to local storage
              </span>
            )}
          </div>
        </form>

        {/* Micro-habit checklist + add custom habit */}
        <div className="lg:col-span-7 glass-surface rounded-2xl p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-semibold text-[#F4F7FF]">
                Micro-habit checklist
              </h2>
              <p className="text-xs text-[#8492B2] mt-0.5 tabular-nums">
                {completedIds.length} of {habits.length} completed today
              </p>
            </div>
          </div>

          <div className="divide-y divide-white/[0.06]">
            {habits.map((habit) => {
              const done = completedIds.includes(habit.id);
              return (
                <div
                  key={habit.id}
                  className="py-3 flex items-center justify-between gap-3"
                >
                  <button
                    type="button"
                    onClick={() => onToggleTodayHabit(habit.id)}
                    className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer"
                  >
                    {done ? (
                      <span className="w-5 h-5 rounded-md bg-[#6EE7B7]/20 text-[#6EE7B7] flex items-center justify-center shrink-0">
                        <Check className="w-3.5 h-3.5" />
                      </span>
                    ) : (
                      <Circle className="w-5 h-5 text-[#52607D] shrink-0" />
                    )}
                    <div className="min-w-0">
                      <p
                        className={`text-sm truncate ${
                          done ? 'text-[#8F9DBB] line-through' : 'text-[#ECF1FF]'
                        }`}
                      >
                        {habit.label}
                      </p>
                      <p className="text-xs text-[#7D8CAA]">
                        <span className={categoryTextColor[habit.category]}>
                          {categoryLabel[habit.category]}
                        </span>
                        <span aria-hidden="true" className="mx-1.5">·</span>
                        <span>{habit.targetNote}</span>
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    aria-label={`Remove habit ${habit.label}`}
                    onClick={() => onRemoveHabit(habit.id)}
                    className="p-2 rounded-lg text-[#6F7E9D] hover:text-[#F87171] hover:bg-white/[0.05] transition-colors cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>

          <form
            onSubmit={handleCreateHabit}
            className="pt-5 border-t border-white/[0.08] space-y-3"
          >
            <p className="text-sm font-medium text-[#E5ECFA]">Add a custom micro-habit</p>
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <div className="sm:col-span-5">
                <label htmlFor="new-habit-label" className="sr-only">
                  Habit name
                </label>
                <input
                  id="new-habit-label"
                  type="text"
                  placeholder="e.g. 5 min box breathing"
                  value={newLabel}
                  onChange={(e) => setNewLabel(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-lg bg-[#0D1426] border border-white/[0.1] text-sm text-[#F4F7FF] placeholder:text-[#667694]"
                />
              </div>
              <div className="sm:col-span-3">
                <label htmlFor="new-habit-cat" className="sr-only">
                  Category
                </label>
                <select
                  id="new-habit-cat"
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value as HabitCategory)}
                  className="w-full px-3 py-2 rounded-lg bg-[#0D1426] border border-white/[0.1] text-sm text-[#F4F7FF]"
                >
                  <option value="recovery">Recovery</option>
                  <option value="focus">Focus</option>
                  <option value="sleep">Sleep</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="new-habit-target" className="sr-only">
                  Target note
                </label>
                <input
                  id="new-habit-target"
                  type="text"
                  placeholder="Target"
                  value={newTarget}
                  onChange={(e) => setNewTarget(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#0D1426] border border-white/[0.1] text-sm text-[#F4F7FF] placeholder:text-[#667694]"
                />
              </div>
              <div className="sm:col-span-2">
                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-white/[0.1] hover:bg-white/[0.16] text-sm font-medium text-[#F7F9FF] transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add</span>
                </button>
              </div>
            </div>
            {habitError && <p className="text-xs text-[#F87171]">{habitError}</p>}
          </form>
        </div>
      </div>

      {/* 7-Day History Table */}
      <div className="glass-surface rounded-2xl p-6 space-y-4 overflow-x-auto">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-[#F4F7FF]">Recent daily log</h2>
          <span className="text-xs text-[#8492B2] tabular-nums">
            {logs.length} entr{logs.length === 1 ? 'y' : 'ies'}
          </span>
        </div>

        {logs.length === 0 ? (
          <p className="text-sm text-[#8F9DBB] py-4">
            No entries recorded yet. Save today&apos;s balance above to start your history.
          </p>
        ) : (
          <table className="w-full text-left border-collapse min-w-[600px]">
            <thead>
              <tr className="border-b border-white/[0.08] text-xs text-[#8492B2]">
                <th className="py-2.5 font-medium">Day</th>
                <th className="py-2.5 font-medium text-right">Study</th>
                <th className="py-2.5 font-medium text-right">Sleep</th>
                <th className="py-2.5 font-medium text-right">Breaks</th>
                <th className="py-2.5 font-medium text-right">Habits</th>
                <th className="py-2.5 font-medium text-right">Day risk</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05] text-sm">
              {[...logs].reverse().map((entry) => {
                const dayRisk = computeSingleDayRisk(entry, habits.length);
                const { level, label } = getRiskLevel(dayRisk);
                const riskColor =
                  level === 'low'
                    ? 'text-[#6EE7B7]'
                    : level === 'moderate'
                      ? 'text-[#B8A9FF]'
                      : level === 'elevated'
                        ? 'text-[#FBBF24]'
                        : 'text-[#F87171]';
                return (
                  <tr key={entry.date} className="hover:bg-white/[0.02] transition-colors">
                    <td className="py-3 text-[#ECF1FF]">
                      <span className="font-medium">{entry.label}</span>
                      <span className="text-xs text-[#7D8CAA] ml-2 font-mono">{entry.date}</span>
                    </td>
                    <td className="py-3 text-right font-mono text-[#5CA2FF] tabular-nums">
                      {entry.studyHours.toFixed(1)}h
                    </td>
                    <td className="py-3 text-right font-mono text-[#B8A9FF] tabular-nums">
                      {entry.sleepHours.toFixed(1)}h
                    </td>
                    <td className="py-3 text-right font-mono text-[#C7D2EC] tabular-nums">
                      {entry.breaksTaken}
                    </td>
                    <td className="py-3 text-right font-mono text-[#6EE7B7] tabular-nums">
                      {entry.completedHabitIds.length}/{habits.length}
                    </td>
                    <td className={`py-3 text-right font-mono tabular-nums ${riskColor}`}>
                      {dayRisk} · {label}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
