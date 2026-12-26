import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { getTodayISO } from '../../lib/plannerHelpers';
import { getUniqueSubjectNames } from '../../lib/studyExtras';
import type {
  AssignmentItem,
  CounterHabit,
  CustomSubject,
  ExamItem,
  ExpenseCategory,
  ExpenseItem,
  HabitIconName,
  PastelTone,
  PriorityLevel,
} from '../../types/planner';

export type QuickCreateKind = 'assignment' | 'exam' | 'habit' | 'expense' | null;

interface QuickCreateModalProps {
  kind: QuickCreateKind;
  customSubjects: CustomSubject[];
  onClose: () => void;
  onAddAssignment: (item: Omit<AssignmentItem, 'id'>) => void;
  onAddExam: (item: Omit<ExamItem, 'id'>) => void;
  onAddCounterHabit: (item: Omit<CounterHabit, 'id' | 'current'>) => void;
  onAddExpense: (item: Omit<ExpenseItem, 'id'>) => void;
}

const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Food & Canteen',
  'Books & Stationery',
  'Transport',
  'Tech & Apps',
  'Wellness',
  'Other',
];

export function QuickCreateModal({
  kind,
  customSubjects,
  onClose,
  onAddAssignment,
  onAddExam,
  onAddCounterHabit,
  onAddExpense,
}: QuickCreateModalProps) {
  const today = getTodayISO();
  const subjectNames = useMemo(
    () => getUniqueSubjectNames(customSubjects),
    [customSubjects]
  );

  // Shared fields
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState(subjectNames[0] ?? '');
  const [date, setDate] = useState(today);
  const [time, setTime] = useState('18:00');
  const [priority, setPriority] = useState<PriorityLevel>('medium');
  const [location, setLocation] = useState('Main Hall');
  const [target, setTarget] = useState(5);
  const [unit, setUnit] = useState('times');
  const [tone, setTone] = useState<PastelTone>('sage');
  const [icon, setIcon] = useState<HabitIconName>('book');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('Food & Canteen');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!subjectNames.includes(subject)) {
      setSubject(subjectNames[0] ?? '');
    }
  }, [subjectNames, subject]);

  if (!kind) return null;

  const heading =
    kind === 'assignment'
      ? 'New Assignment'
      : kind === 'exam'
        ? 'New Exam'
        : kind === 'habit'
          ? 'New Habit'
          : 'New Expense';

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (kind === 'assignment') {
      if (subjectNames.length === 0 || !subject) {
        setError('Add a subject in My Subjects first.');
        return;
      }
      if (!title.trim()) {
        setError('Enter an assignment title.');
        return;
      }
      onAddAssignment({
        title: title.trim(),
        subject,
        dueDate: date,
        dueTime: time,
        status: 'not-started',
        priority,
      });
    } else if (kind === 'exam') {
      if (subjectNames.length === 0 || !subject.trim()) {
        setError('Add a subject in My Subjects first.');
        return;
      }
      onAddExam({
        subject,
        date,
        time,
        location: location.trim() || 'TBA',
        prepProgress: 20,
      });
    } else if (kind === 'habit') {
      if (!title.trim()) {
        setError('Enter a habit name.');
        return;
      }
      onAddCounterHabit({
        label: title.trim(),
        target: Math.max(1, target),
        unit: unit.trim() || 'times',
        tone,
        icon,
      });
    } else if (kind === 'expense') {
      const numeric = Number(amount);
      if (!title.trim() || !Number.isFinite(numeric) || numeric <= 0) {
        setError('Enter a description and valid amount in ₹.');
        return;
      }
      onAddExpense({
        title: title.trim(),
        amount: Math.round(numeric),
        category,
        date,
      });
    }

    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-create-heading"
    >
      <div className="absolute inset-0" onClick={onClose} />
      <form
        onSubmit={handleSubmit}
        className="relative w-full max-w-md notion-card rounded-xl p-6 space-y-4 shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
          <h2
            id="quick-create-heading"
            className="text-xl font-medium text-[#F2EFE9]"
            style={{ fontFamily: 'var(--font-serif)' }}
          >
            {heading}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-[#9E9B93] hover:text-[#F2EFE9] hover:bg-white/[0.06] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {(kind === 'assignment' || kind === 'habit' || kind === 'expense') && (
          <div className="space-y-1">
            <label htmlFor="qc-title" className="text-xs text-[#9E9B93]">
              {kind === 'habit' ? 'Habit name' : 'Title'}
            </label>
            <input
              id="qc-title"
              type="text"
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                kind === 'assignment'
                  ? 'e.g. Algorithms Homework 4'
                  : kind === 'habit'
                    ? 'e.g. Stretch 10 mins'
                    : 'e.g. Mess snacks & coffee'
              }
              className="w-full px-3 py-2 rounded-lg bg-[#191919] border border-white/[0.12] text-sm text-[#F2EFE9] placeholder:text-[#6B6861]"
            />
          </div>
        )}

        {(kind === 'assignment' || kind === 'exam') && (
          <div className="space-y-1">
            <label htmlFor="qc-subject" className="text-xs text-[#9E9B93]">
              Subject
            </label>
            <select
              id="qc-subject"
              disabled={subjectNames.length === 0}
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#191919] border border-white/[0.12] text-sm text-[#F2EFE9] disabled:opacity-60"
            >
              {subjectNames.length === 0 ? (
                <option value="">No subjects added yet</option>
              ) : (
                subjectNames.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))
              )}
            </select>
          </div>
        )}

        {kind !== 'habit' && (
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label htmlFor="qc-date" className="text-xs text-[#9E9B93]">
                Date
              </label>
              <input
                id="qc-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#191919] border border-white/[0.12] text-sm text-[#F2EFE9]"
              />
            </div>

            {kind === 'expense' ? (
              <div className="space-y-1">
                <label htmlFor="qc-amount" className="text-xs text-[#9E9B93]">
                  Amount (₹)
                </label>
                <input
                  id="qc-amount"
                  type="number"
                  min={1}
                  placeholder="250"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#191919] border border-white/[0.12] text-sm text-[#F2EFE9] font-mono"
                />
              </div>
            ) : (
              <div className="space-y-1">
                <label htmlFor="qc-time" className="text-xs text-[#9E9B93]">
                  Time
                </label>
                <input
                  id="qc-time"
                  type="time"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#191919] border border-white/[0.12] text-sm text-[#F2EFE9] font-mono"
                />
              </div>
            )}
          </div>
        )}

        {kind === 'assignment' && (
          <div className="space-y-1">
            <label htmlFor="qc-priority" className="text-xs text-[#9E9B93]">
              Priority
            </label>
            <select
              id="qc-priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value as PriorityLevel)}
              className="w-full px-3 py-2 rounded-lg bg-[#191919] border border-white/[0.12] text-sm text-[#F2EFE9]"
            >
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </div>
        )}

        {kind === 'exam' && (
          <div className="space-y-1">
            <label htmlFor="qc-location" className="text-xs text-[#9E9B93]">
              Location
            </label>
            <input
              id="qc-location"
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#191919] border border-white/[0.12] text-sm text-[#F2EFE9]"
            />
          </div>
        )}

        {kind === 'expense' && (
          <div className="space-y-1">
            <label htmlFor="qc-category" className="text-xs text-[#9E9B93]">
              Category
            </label>
            <select
              id="qc-category"
              value={category}
              onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
              className="w-full px-3 py-2 rounded-lg bg-[#191919] border border-white/[0.12] text-sm text-[#F2EFE9]"
            >
              {EXPENSE_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        )}

        {kind === 'habit' && (
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label htmlFor="qc-target" className="text-xs text-[#9E9B93]">
                Daily target
              </label>
              <input
                id="qc-target"
                type="number"
                min={1}
                max={100}
                value={target}
                onChange={(e) => setTarget(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg bg-[#191919] border border-white/[0.12] text-sm text-[#F2EFE9] font-mono"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="qc-unit" className="text-xs text-[#9E9B93]">
                Unit
              </label>
              <input
                id="qc-unit"
                type="text"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                placeholder="pages, glasses"
                className="w-full px-3 py-2 rounded-lg bg-[#191919] border border-white/[0.12] text-sm text-[#F2EFE9]"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="qc-tone" className="text-xs text-[#9E9B93]">
                Pastel card color
              </label>
              <select
                id="qc-tone"
                value={tone}
                onChange={(e) => setTone(e.target.value as PastelTone)}
                className="w-full px-3 py-2 rounded-lg bg-[#191919] border border-white/[0.12] text-sm text-[#F2EFE9]"
              >
                <option value="sage">Light sage green</option>
                <option value="lavender">Lavender</option>
                <option value="blue">Pale blue</option>
                <option value="amber">Warm yellow</option>
                <option value="mint">Soft mint</option>
              </select>
            </div>
            <div className="space-y-1">
              <label htmlFor="qc-icon" className="text-xs text-[#9E9B93]">
                Icon
              </label>
              <select
                id="qc-icon"
                value={icon}
                onChange={(e) => setIcon(e.target.value as HabitIconName)}
                className="w-full px-3 py-2 rounded-lg bg-[#191919] border border-white/[0.12] text-sm text-[#F2EFE9]"
              >
                <option value="book">Book</option>
                <option value="droplets">Water</option>
                <option value="dumbbell">Exercise</option>
                <option value="brain">Study</option>
                <option value="moon">Sleep</option>
                <option value="leaf">Recovery</option>
                <option value="coffee">Break</option>
                <option value="pen">Journal</option>
              </select>
            </div>
          </div>
        )}

        {error && <p className="text-xs text-[#F4A6A6]">{error}</p>}

        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-xs font-medium text-[#B8B4AA] hover:bg-white/[0.06] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-[#A7C99C] hover:bg-[#B8D7AE] text-xs font-semibold text-[#17221B] cursor-pointer"
          >
            Save
          </button>
        </div>
      </form>
    </div>
  );
}
