import { useState, type FormEvent } from 'react';
import { Check, Pencil, Plus, Trash2, X } from 'lucide-react';
import {
  computeExpenseSummary,
  formatINR,
  getTodayISO,
  sortExpensesNewestFirst,
} from '../../lib/plannerHelpers';
import { getTodayMeta } from '../../lib/seedData';
import type {
  CounterHabit,
  ExpenseCategory,
  ExpenseItem,
  HabitIconName,
  PastelTone,
} from '../../types/planner';
import type { DailyLog } from '../../types/pulse';
import { PastelHabitCard } from './PastelHabitCard';

const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Food & Canteen',
  'Books & Stationery',
  'Transport',
  'Tech & Apps',
  'Wellness',
  'Other',
];

const CAT_BAR_COLOR: Record<ExpenseCategory, string> = {
  'Food & Canteen': 'bg-[#F3DFAD]',
  'Books & Stationery': 'bg-[#A7C99C]',
  Transport: 'bg-[#C3DDF5]',
  'Tech & Apps': 'bg-[#D6CCF5]',
  Wellness: 'bg-[#BFE7D3]',
  Other: 'bg-[#C8C4BA]',
};

interface ExpenseManagerViewProps {
  expenses: ExpenseItem[];
  monthlyBudget: number;
  onUpdateBudget: (budget: number) => void;
  onAddExpense: (item: Omit<ExpenseItem, 'id'>) => void;
  onUpdateExpense: (id: string, updates: Omit<ExpenseItem, 'id' | 'createdAt'>) => void;
  onDeleteExpense: (id: string) => void;
}

export function ExpenseManagerView({
  expenses,
  monthlyBudget,
  onUpdateBudget,
  onAddExpense,
  onUpdateExpense,
  onDeleteExpense,
}: ExpenseManagerViewProps) {
  const today = getTodayISO();
  const summary = computeExpenseSummary(expenses, monthlyBudget, today);
  const sortedExpenses = sortExpensesNewestFirst(expenses);

  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('Food & Canteen');
  const [date, setDate] = useState(today);
  const [error, setError] = useState('');

  const [editingBudget, setEditingBudget] = useState(false);
  const [budgetDraft, setBudgetDraft] = useState(String(monthlyBudget));

  // Inline edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editAmount, setEditAmount] = useState('');
  const [editCategory, setEditCategory] = useState<ExpenseCategory>('Food & Canteen');
  const [editDate, setEditDate] = useState(today);

  const handleAdd = (e: FormEvent) => {
    e.preventDefault();
    const numeric = Number(amount);
    if (!title.trim() || !Number.isFinite(numeric) || numeric <= 0) {
      setError('Enter a description and valid amount in ₹.');
      return;
    }
    setError('');
    onAddExpense({
      title: title.trim(),
      amount: Math.round(numeric),
      category,
      date,
      createdAt: Date.now(),
    });
    setTitle('');
    setAmount('');
  };

  const handleStartEdit = (item: ExpenseItem) => {
    setEditingId(item.id);
    setEditTitle(item.title);
    setEditAmount(String(item.amount));
    setEditCategory(item.category);
    setEditDate(item.date);
  };

  const handleSaveEdit = (id: string) => {
    const numeric = Number(editAmount);
    if (!editTitle.trim() || !Number.isFinite(numeric) || numeric <= 0) return;
    onUpdateExpense(id, {
      title: editTitle.trim(),
      amount: Math.round(numeric),
      category: editCategory,
      date: editDate,
    });
    setEditingId(null);
  };

  const handleSaveBudget = (e: FormEvent) => {
    e.preventDefault();
    const val = Number(budgetDraft);
    if (Number.isFinite(val) && val >= 100) {
      onUpdateBudget(Math.round(val));
      setEditingBudget(false);
    }
  };

  const totalSpendingAll = expenses.reduce((sum, item) => sum + item.amount, 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2
            className="text-xl font-medium text-[#F2EFE9]"
            style={{ fontFamily: 'var(--font-serif)' }}
          >
            Expense Manager
          </h2>
          <p className="text-xs text-[#9E9B93] mt-0.5 tabular-nums">
            Personal student spending in Indian Rupees (₹) · Total spending: {formatINR(totalSpendingAll)}
          </p>
        </div>
        {!editingBudget ? (
          <button
            type="button"
            onClick={() => {
              setBudgetDraft(String(monthlyBudget));
              setEditingBudget(true);
            }}
            className="px-3 py-1.5 rounded-lg notion-card text-xs text-[#A7C99C] hover:text-[#F2EFE9] cursor-pointer"
          >
            Edit monthly budget
          </button>
        ) : (
          <form onSubmit={handleSaveBudget} className="flex items-center gap-2">
            <input
              type="number"
              min={100}
              aria-label="Monthly budget in rupees"
              value={budgetDraft}
              onChange={(e) => setBudgetDraft(e.target.value)}
              className="w-28 px-2.5 py-1 rounded bg-[#191919] border border-white/[0.14] text-xs font-mono text-[#F2EFE9]"
            />
            <button
              type="submit"
              className="px-2.5 py-1 rounded bg-[#A7C99C] text-[#17221B] text-xs font-semibold cursor-pointer"
            >
              Save
            </button>
          </form>
        )}
      </div>

      {/* Colourful Pastel Summary Widgets */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-[#CFE3C6] border border-[#B6CFA9] rounded-xl p-4 text-[#182118]">
          <p className="text-[11px] font-semibold uppercase tracking-[0.06em] opacity-75">
            Today&apos;s Spend
          </p>
          <p className="text-2xl font-bold font-mono tabular-nums mt-1">
            {formatINR(summary.todayTotal)}
          </p>
        </div>
        <div className="bg-[#C7DFF5] border border-[#B1CEEA] rounded-xl p-4 text-[#162738]">
          <p className="text-[11px] font-semibold uppercase tracking-[0.06em] opacity-75">
            Monthly Spend
          </p>
          <p className="text-2xl font-bold font-mono tabular-nums mt-1">
            {formatINR(summary.monthlyTotal)}
          </p>
        </div>
        <div className="bg-[#D9D0F5] border border-[#C5BAE8] rounded-xl p-4 text-[#231B3B]">
          <p className="text-[11px] font-semibold uppercase tracking-[0.06em] opacity-75">
            Monthly Budget
          </p>
          <p className="text-2xl font-bold font-mono tabular-nums mt-1">
            {formatINR(monthlyBudget)}
          </p>
        </div>
        <div className="bg-[#F3E1B4] border border-[#E2CC96] rounded-xl p-4 text-[#36290C]">
          <p className="text-[11px] font-semibold uppercase tracking-[0.06em] opacity-75">
            Remaining
          </p>
          <p className="text-2xl font-bold font-mono tabular-nums mt-1">
            {formatINR(summary.remaining)}
          </p>
        </div>
      </div>

      {/* Category Breakdown + Add Form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-5 notion-card rounded-xl p-4 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#F2EFE9]">
              Category breakdown
            </h3>
            <span className="text-[11px] font-mono text-[#9E9B93] tabular-nums">
              {summary.budgetPct}% of budget
            </span>
          </div>

          {summary.byCategory.length === 0 ? (
            <p className="text-xs text-[#9E9B93] py-4">No expenses logged this month.</p>
          ) : (
            <div className="space-y-3">
              {summary.byCategory.map((cat) => (
                <div key={cat.category} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-[#E3DFD5]">{cat.category}</span>
                    <span className="font-mono text-[#B8B4AA] tabular-nums">
                      {formatINR(cat.total)} · {cat.pct}%
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-white/[0.08] overflow-hidden">
                    <div
                      style={{ width: `${cat.pct}%` }}
                      className={`h-full rounded-full ${CAT_BAR_COLOR[cat.category]} transition-all duration-300`}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Add Expense Form (2 clean rows, no truncation) */}
        <form
          onSubmit={handleAdd}
          className="lg:col-span-7 notion-card rounded-xl p-4 sm:p-5 flex flex-col justify-between gap-4"
        >
          <div className="space-y-3.5">
            <p className="text-sm font-semibold text-[#F2EFE9]">Log expense</p>
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <div className="sm:col-span-8 space-y-1">
                <label htmlFor="exp-desc" className="text-[11px] text-[#9E9B93]">
                  Expense name
                </label>
                <input
                  id="exp-desc"
                  type="text"
                  placeholder="e.g. Canteen lunch, textbook, metro pass"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#191919] border border-white/[0.1] text-xs text-[#F2EFE9]"
                />
              </div>
              <div className="sm:col-span-4 space-y-1">
                <label htmlFor="exp-amt" className="text-[11px] text-[#9E9B93]">
                  Amount (₹)
                </label>
                <input
                  id="exp-amt"
                  type="number"
                  min={1}
                  placeholder="250"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#191919] border border-white/[0.1] text-xs text-[#F2EFE9] font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
              <div className="sm:col-span-5 space-y-1">
                <label htmlFor="exp-cat" className="text-[11px] text-[#9E9B93]">
                  Category
                </label>
                <select
                  id="exp-cat"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
                  className="w-full px-2.5 py-2 rounded-lg bg-[#191919] border border-white/[0.1] text-xs text-[#F2EFE9]"
                >
                  {EXPENSE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-4 space-y-1">
                <label htmlFor="exp-date" className="text-[11px] text-[#9E9B93]">
                  Date
                </label>
                <input
                  id="exp-date"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-lg bg-[#191919] border border-white/[0.1] text-xs text-[#F2EFE9]"
                />
              </div>
              <div className="sm:col-span-3">
                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#A7C99C] hover:bg-[#B8D7AE] text-xs font-semibold text-[#17221B] cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Expense</span>
                </button>
              </div>
            </div>
          </div>

          {error && <p className="text-xs text-[#F4A6A6]">{error}</p>}
        </form>
      </div>

      {/* Full-Width Recent Expenses Log — Newest Date & Time First */}
      <div className="notion-card rounded-xl overflow-x-auto">
        <div className="px-4 py-3 border-b border-white/[0.07] flex items-center justify-between text-xs">
          <span className="font-semibold text-[#E8E4DA]">Expense Log (newest first)</span>
          <span className="font-mono text-[#F3DFAD] tabular-nums">
            Total spending: {formatINR(totalSpendingAll)}
          </span>
        </div>
        <table className="w-full text-left border-collapse min-w-[600px]">
          <thead>
            <tr className="border-b border-white/[0.08] text-[11px] text-[#9E9B93]">
              <th className="py-2.5 px-4 font-medium">Expense</th>
              <th className="py-2.5 px-3 font-medium">Category</th>
              <th className="py-2.5 px-3 font-medium whitespace-nowrap">Date</th>
              <th className="py-2.5 px-3 font-medium text-right whitespace-nowrap">Amount</th>
              <th className="py-2.5 px-4 font-medium text-right whitespace-nowrap">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.06] text-xs">
            {sortedExpenses.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-6 text-center text-[#9E9B93]">
                  No expenses recorded yet.
                </td>
              </tr>
            ) : (
              sortedExpenses.map((item) => {
                const isEditing = editingId === item.id;
                if (isEditing) {
                  return (
                    <tr key={item.id} className="bg-white/[0.03]">
                      <td className="py-2 px-3">
                        <input
                          type="text"
                          aria-label="Edit expense name"
                          value={editTitle}
                          onChange={(e) => setEditTitle(e.target.value)}
                          className="w-full px-2 py-1 rounded bg-[#191919] border border-white/[0.14] text-xs text-[#F2EFE9]"
                        />
                      </td>
                      <td className="py-2 px-2">
                        <select
                          aria-label="Edit expense category"
                          value={editCategory}
                          onChange={(e) => setEditCategory(e.target.value as ExpenseCategory)}
                          className="px-2 py-1 rounded bg-[#191919] border border-white/[0.14] text-xs text-[#F2EFE9]"
                        >
                          {EXPENSE_CATEGORIES.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-2 px-2 whitespace-nowrap">
                        <input
                          type="date"
                          aria-label="Edit expense date"
                          value={editDate}
                          onChange={(e) => setEditDate(e.target.value)}
                          className="px-2 py-1 rounded bg-[#191919] border border-white/[0.14] text-xs text-[#F2EFE9]"
                        />
                      </td>
                      <td className="py-2 px-2 text-right whitespace-nowrap">
                        <input
                          type="number"
                          min={1}
                          aria-label="Edit expense amount"
                          value={editAmount}
                          onChange={(e) => setEditAmount(e.target.value)}
                          className="w-24 px-2 py-1 rounded bg-[#191919] border border-white/[0.14] text-xs font-mono text-right text-[#F2EFE9]"
                        />
                      </td>
                      <td className="py-2 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            aria-label="Save expense changes"
                            onClick={() => handleSaveEdit(item.id)}
                            className="p-1 rounded bg-[#A7C99C] text-[#17221B] cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            aria-label="Cancel expense edit"
                            onClick={() => setEditingId(null)}
                            className="p-1 rounded text-[#9E9B93] hover:bg-white/[0.06] cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                }

                return (
                  <tr key={item.id} className="hover:bg-white/[0.02]">
                    <td className="py-2.5 px-4 text-[#F2EFE9] font-medium">
                      {item.title}
                    </td>
                    <td className="py-2.5 px-3 text-[#B8B4AA] whitespace-nowrap">{item.category}</td>
                    <td className="py-2.5 px-3 font-mono text-[#9E9B93] tabular-nums whitespace-nowrap">
                      {item.date}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-[#F3DFAD] tabular-nums whitespace-nowrap">
                      {formatINR(item.amount)}
                    </td>
                    <td className="py-2.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          aria-label={`Edit expense ${item.title}`}
                          onClick={() => handleStartEdit(item)}
                          className="p-1 rounded text-[#9E9B93] hover:text-[#F2EFE9] hover:bg-white/[0.06] cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete expense ${item.title}`}
                          onClick={() => onDeleteExpense(item.id)}
                          className="p-1 rounded text-[#7F7C75] hover:text-[#F4A6A6] hover:bg-white/[0.06] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

interface HabitTrackerFullViewProps {
  counterHabits: CounterHabit[];
  logs: DailyLog[];
  onIncrement: (id: string) => void;
  onDecrement: (id: string) => void;
  onDelete: (id: string) => void;
  onAdd: (habit: Omit<CounterHabit, 'id' | 'current'>) => void;
  onUpdateTarget: (id: string, target: number) => void;
  onSaveDailyLog: (entry: Omit<DailyLog, 'date' | 'label'>) => void;
}

export function HabitTrackerFullView({
  counterHabits,
  logs,
  onIncrement,
  onDecrement,
  onDelete,
  onAdd,
  onUpdateTarget,
  onSaveDailyLog,
}: HabitTrackerFullViewProps) {
  const todayMeta = getTodayMeta();
  const todayLog = logs.find((l) => l.date === todayMeta.date);

  const [label, setLabel] = useState('');
  const [target, setTarget] = useState(5);
  const [unit, setUnit] = useState('times');
  const [tone, setTone] = useState<PastelTone>('sage');
  const [icon, setIcon] = useState<HabitIconName>('book');

  const [studyHours, setStudyHours] = useState(todayLog?.studyHours ?? 5.5);
  const [sleepHours, setSleepHours] = useState(todayLog?.sleepHours ?? 7.5);
  const [breaksTaken, setBreaksTaken] = useState(todayLog?.breaksTaken ?? 3);
  const [moodScore, setMoodScore] = useState(todayLog?.moodScore ?? 4);
  const [lateNight, setLateNight] = useState(todayLog?.lateNightStudy ?? false);

  const handleAddHabit = (e: FormEvent) => {
    e.preventDefault();
    if (!label.trim()) return;
    onAdd({
      label: label.trim(),
      target: Math.max(1, target),
      unit: unit.trim() || 'times',
      tone,
      icon,
    });
    setLabel('');
  };

  const handleSaveCheckin = (e: FormEvent) => {
    e.preventDefault();
    onSaveDailyLog({
      studyHours,
      sleepHours,
      breaksTaken,
      moodScore,
      lateNightStudy: lateNight,
      completedHabitIds: todayLog?.completedHabitIds ?? [],
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h2
          className="text-xl font-medium text-[#F2EFE9]"
          style={{ fontFamily: 'var(--font-serif)' }}
        >
          Habit Tracker
        </h2>
        <p className="text-xs text-[#9E9B93] mt-0.5">
          Tap plus or minus to update today&apos;s colourful habit widgets and daily targets.
        </p>
      </div>

      {/* Horizontal Pastel Habit Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {counterHabits.map((habit) => (
          <div key={habit.id} className="space-y-1.5">
            <PastelHabitCard
              habit={habit}
              onIncrement={onIncrement}
              onDecrement={onDecrement}
              onDelete={onDelete}
              showDelete
            />
            <div className="flex items-center justify-end gap-2 px-1 text-[11px] text-[#9E9B93]">
              <label htmlFor={`target-${habit.id}`}>Daily target:</label>
              <input
                id={`target-${habit.id}`}
                type="number"
                min={1}
                max={100}
                value={habit.target}
                onChange={(e) =>
                  onUpdateTarget(habit.id, Math.max(1, Number(e.target.value) || 1))
                }
                className="w-14 px-1.5 py-0.5 rounded bg-[#222222] border border-white/[0.1] text-right font-mono text-[#F2EFE9]"
              />
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Add custom pastel habit */}
        <form
          onSubmit={handleAddHabit}
          className="lg:col-span-6 notion-card rounded-xl p-5 space-y-3"
        >
          <h3 className="text-sm font-semibold text-[#F2EFE9]">Add custom habit</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <input
              type="text"
              placeholder="e.g. Meditate 10 mins"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              className="sm:col-span-2 px-3 py-2 rounded-lg bg-[#191919] border border-white/[0.1] text-xs text-[#F2EFE9]"
            />
            <input
              type="number"
              min={1}
              max={100}
              aria-label="Target"
              value={target}
              onChange={(e) => setTarget(Number(e.target.value))}
              className="px-3 py-2 rounded-lg bg-[#191919] border border-white/[0.1] text-xs font-mono text-[#F2EFE9]"
            />
            <input
              type="text"
              placeholder="Unit (pages, mins)"
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              className="px-3 py-2 rounded-lg bg-[#191919] border border-white/[0.1] text-xs text-[#F2EFE9]"
            />
            <select
              aria-label="Pastel theme"
              value={tone}
              onChange={(e) => setTone(e.target.value as PastelTone)}
              className="px-2.5 py-2 rounded-lg bg-[#191919] border border-white/[0.1] text-xs text-[#F2EFE9]"
            >
              <option value="sage">Light sage green</option>
              <option value="lavender">Lavender</option>
              <option value="blue">Pale blue</option>
              <option value="amber">Warm yellow</option>
              <option value="mint">Soft mint</option>
            </select>
            <select
              aria-label="Habit icon"
              value={icon}
              onChange={(e) => setIcon(e.target.value as HabitIconName)}
              className="px-2.5 py-2 rounded-lg bg-[#191919] border border-white/[0.1] text-xs text-[#F2EFE9]"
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
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#A7C99C] hover:bg-[#B8D7AE] text-xs font-semibold text-[#17221B] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add habit widget</span>
          </button>
        </form>

        {/* Preserved PULSE daily wellness check-in (feeds Burnout Guard) */}
        <form
          onSubmit={handleSaveCheckin}
          className="lg:col-span-6 notion-forest-panel rounded-xl p-5 space-y-3"
        >
          <div>
            <h3 className="text-sm font-semibold text-[#F2EFE9]">
              Daily wellness check-in
            </h3>
            <p className="text-[11px] text-[#9BB496]">
              Feeds directly into your Burnout Guard risk score ({todayMeta.date})
            </p>
          </div>
          <div className="space-y-2.5 text-xs">
            <div className="space-y-1">
              <div className="flex justify-between">
                <label htmlFor="ht-study" className="text-[#C9DFC0]">Study hours</label>
                <span className="font-mono text-[#F2EFE9] tabular-nums">{studyHours.toFixed(1)}h</span>
              </div>
              <input
                id="ht-study"
                type="range"
                min={0}
                max={14}
                step={0.5}
                value={studyHours}
                onChange={(e) => setStudyHours(Number(e.target.value))}
                className="w-full pulse-slider"
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between">
                <label htmlFor="ht-sleep" className="text-[#C9DFC0]">Sleep hours</label>
                <span className="font-mono text-[#F2EFE9] tabular-nums">{sleepHours.toFixed(1)}h</span>
              </div>
              <input
                id="ht-sleep"
                type="range"
                min={3}
                max={10}
                step={0.2}
                value={sleepHours}
                onChange={(e) => setSleepHours(Number(e.target.value))}
                className="w-full pulse-slider"
              />
            </div>

            <div className="flex items-center justify-between gap-3">
              <label htmlFor="ht-breaks" className="text-[#C9DFC0]">Breaks taken</label>
              <input
                id="ht-breaks"
                type="number"
                min={0}
                max={10}
                value={breaksTaken}
                onChange={(e) => setBreaksTaken(Number(e.target.value))}
                className="w-16 px-2 py-1 rounded bg-[#191919] border border-[#A7C99C]/25 text-right font-mono text-[#F2EFE9]"
              />
            </div>

            <div className="flex items-center justify-between gap-3">
              <span className="text-[#C9DFC0]">Mood (1–5)</span>
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMoodScore(m)}
                    className={`w-7 h-7 rounded font-mono text-xs cursor-pointer ${
                      moodScore === m
                        ? 'bg-[#A7C99C] text-[#17221B] font-bold'
                        : 'bg-[#191919] text-[#B5C4B2] border border-white/[0.08]'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            <label className="flex items-center justify-between gap-2 cursor-pointer pt-1">
              <span className="text-[#C9DFC0]">Late-night study past midnight</span>
              <input
                type="checkbox"
                checked={lateNight}
                onChange={(e) => setLateNight(e.target.checked)}
                className="accent-[#A7C99C] w-4 h-4"
              />
            </label>
          </div>
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-[#A7C99C] hover:bg-[#B8D7AE] text-xs font-semibold text-[#17221B] cursor-pointer"
          >
            Update Burnout Guard log
          </button>
        </form>
      </div>
    </div>
  );
}
