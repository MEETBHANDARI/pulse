import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { ArrowUpDown, Calendar, MapPin, Plus, Search, Trash2 } from 'lucide-react';
import { formatCountdown, getTodayISO } from '../../lib/plannerHelpers';
import { getUniqueSubjectNames } from '../../lib/studyExtras';
import type {
  AssignmentItem,
  AssignmentStatus,
  CustomSubject,
  ExamItem,
  PriorityLevel,
} from '../../types/planner';

interface AssignmentTrackerViewProps {
  assignments: AssignmentItem[];
  customSubjects: CustomSubject[];
  onAdd: (item: Omit<AssignmentItem, 'id'>) => void;
  onCycleStatus: (id: string) => void;
  onDelete: (id: string) => void;
  onOpenSubjects: () => void;
}

const PRIORITY_RANK: Record<PriorityLevel, number> = {
  high: 3,
  medium: 2,
  low: 1,
};

const PRIORITY_COLOR: Record<PriorityLevel, string> = {
  high: 'text-[#F4A6A6]',
  medium: 'text-[#F3E1B4]',
  low: 'text-[#A7C99C]',
};

const STATUS_LABEL: Record<AssignmentStatus, string> = {
  'not-started': 'Not started',
  'in-progress': 'In progress',
  submitted: 'Submitted',
};

export function AssignmentTrackerView({
  assignments,
  customSubjects,
  onAdd,
  onCycleStatus,
  onDelete,
  onOpenSubjects,
}: AssignmentTrackerViewProps) {
  const subjectNames = useMemo(
    () => getUniqueSubjectNames(customSubjects),
    [customSubjects]
  );
  const allowedSet = useMemo(
    () => new Set(subjectNames.map((n) => n.toLowerCase())),
    [subjectNames]
  );
  const syncedAssignments = useMemo(
    () => assignments.filter((a) => allowedSet.has(a.subject.trim().toLowerCase())),
    [assignments, allowedSet]
  );

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | AssignmentStatus>('all');
  const [priorityFilter, setPriorityFilter] = useState<'all' | PriorityLevel>('all');
  const [sortBy, setSortBy] = useState<'due' | 'priority'>('due');

  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState(subjectNames[0] ?? '');
  const [dueDate, setDueDate] = useState(getTodayISO());
  const [dueTime] = useState('23:59');
  const [priority, setPriority] = useState<PriorityLevel>('medium');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!subjectNames.includes(subject)) {
      setSubject(subjectNames[0] ?? '');
    }
  }, [subjectNames, subject]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...syncedAssignments]
      .filter((a) => (statusFilter === 'all' ? true : a.status === statusFilter))
      .filter((a) => (priorityFilter === 'all' ? true : a.priority === priorityFilter))
      .filter((a) =>
        q
          ? a.title.toLowerCase().includes(q) || a.subject.toLowerCase().includes(q)
          : true
      )
      .sort((a, b) => {
        if (sortBy === 'priority') {
          return PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority];
        }
        return `${a.dueDate} ${a.dueTime}`.localeCompare(`${b.dueDate} ${b.dueTime}`);
      });
  }, [syncedAssignments, query, statusFilter, priorityFilter, sortBy]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (subjectNames.length === 0 || !subject) {
      setError('Add a subject in My Subjects first.');
      return;
    }
    if (!title.trim()) {
      setError('Enter an assignment name.');
      return;
    }
    setError('');
    onAdd({
      title: title.trim(),
      subject,
      dueDate,
      dueTime,
      status: 'not-started',
      priority,
    });
    setTitle('');
  };

  return (
    <div className="space-y-5">
      {/* Header & filters */}
      <div className="notion-card rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-medium text-[#F2EFE9]" style={{ fontFamily: 'var(--font-serif)' }}>
            Assignment Tracker
          </h2>
          <p className="text-xs text-[#9E9B93] mt-0.5 tabular-nums">
            {syncedAssignments.filter((a) => a.status !== 'submitted').length} active ·{' '}
            {syncedAssignments.filter((a) => a.status === 'submitted').length} submitted
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#7F7C75] absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search assignments..."
              aria-label="Search assignments"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="pl-8 pr-3 py-1.5 rounded-lg bg-[#191919] border border-white/[0.1] text-xs text-[#F2EFE9] placeholder:text-[#6B6861] w-44"
            />
          </div>

          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | AssignmentStatus)}
            className="px-2.5 py-1.5 rounded-lg bg-[#191919] border border-white/[0.1] text-xs text-[#F2EFE9]"
          >
            <option value="all">All statuses</option>
            <option value="not-started">Not started</option>
            <option value="in-progress">In progress</option>
            <option value="submitted">Submitted</option>
          </select>

          <select
            aria-label="Filter by priority"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value as 'all' | PriorityLevel)}
            className="px-2.5 py-1.5 rounded-lg bg-[#191919] border border-white/[0.1] text-xs text-[#F2EFE9]"
          >
            <option value="all">All priorities</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>

          <button
            type="button"
            onClick={() => setSortBy((s) => (s === 'due' ? 'priority' : 'due'))}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#191919] border border-white/[0.1] text-xs text-[#D5D1C8] hover:text-white cursor-pointer"
          >
            <ArrowUpDown className="w-3.5 h-3.5" />
            <span>Sort: {sortBy === 'due' ? 'Due date' : 'Priority'}</span>
          </button>
        </div>
      </div>

      {/* Database Table */}
      <div className="notion-forest-panel rounded-xl overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[680px]">
          <thead>
            <tr className="border-b border-[#A7C99C]/15 text-[11px] uppercase tracking-[0.06em] text-[#9BB496]">
              <th className="py-3 px-4 font-medium">Assignment</th>
              <th className="py-3 px-3 font-medium">Subject</th>
              <th className="py-3 px-3 font-medium">Due date</th>
              <th className="py-3 px-3 font-medium">Status</th>
              <th className="py-3 px-3 font-medium">Priority</th>
              <th className="py-3 px-4 font-medium text-right">Remove</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#A7C99C]/10 text-[13px]">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-8 px-4 text-center text-xs text-[#A3B69F]">
                  No assignments match the current filter.
                </td>
              </tr>
            ) : (
              filtered.map((item) => {
                const cd = formatCountdown(item.dueDate, item.dueTime);
                return (
                  <tr key={item.id} className="hover:bg-white/[0.03] transition-colors">
                    <td className="py-3 px-4 font-medium text-[#F2EFE9]">
                      {item.title}
                    </td>
                    <td className="py-3 px-3 text-xs text-[#C7D3C5]">{item.subject}</td>
                    <td className="py-3 px-3 font-mono text-xs tabular-nums">
                      <div className="text-[#E3DFD5]">{item.dueDate}</div>
                      <div
                        className={`text-[10.5px] ${
                          item.status === 'submitted'
                            ? 'text-[#A7C99C]'
                            : cd.urgency === 'overdue'
                              ? 'text-[#F4A6A6]'
                              : cd.urgency === 'today'
                                ? 'text-[#F3E1B4]'
                                : 'text-[#9BB496]'
                        }`}
                      >
                        {item.status === 'submitted' ? 'Completed' : cd.label}
                      </div>
                    </td>
                    <td className="py-3 px-3">
                      <button
                        type="button"
                        onClick={() => onCycleStatus(item.id)}
                        className={`text-xs font-medium underline decoration-dotted underline-offset-2 cursor-pointer ${
                          item.status === 'submitted'
                            ? 'text-[#A7C99C]'
                            : item.status === 'in-progress'
                              ? 'text-[#C3DDF5]'
                              : 'text-[#C8C4BA]'
                        }`}
                      >
                        {STATUS_LABEL[item.status]}
                      </button>
                    </td>
                    <td
                      className={`py-3 px-3 text-xs font-medium capitalize ${PRIORITY_COLOR[item.priority]}`}
                    >
                      {item.priority}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        aria-label={`Delete ${item.title}`}
                        onClick={() => onDelete(item.id)}
                        className="p-1.5 rounded hover:bg-white/[0.08] text-[#9BB496] hover:text-[#F4A6A6] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Add Assignment Inline Row */}
      <form onSubmit={handleSubmit} className="notion-card rounded-xl p-4 space-y-3">
        <p className="text-xs font-semibold text-[#E8E4DA]">Add new assignment</p>
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
          <input
            type="text"
            placeholder="Assignment title"
            aria-label="Assignment title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="sm:col-span-4 px-3 py-2 rounded-lg bg-[#191919] border border-white/[0.1] text-xs text-[#F2EFE9]"
          />
          <select
            aria-label="Assignment subject"
            disabled={subjectNames.length === 0}
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className="sm:col-span-3 px-2.5 py-2 rounded-lg bg-[#191919] border border-white/[0.1] text-xs text-[#F2EFE9] disabled:opacity-60"
          >
            {subjectNames.length === 0 ? (
              <option value="">No subjects added</option>
            ) : (
              subjectNames.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))
            )}
          </select>
          <input
            type="date"
            aria-label="Due date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            className="sm:col-span-2 px-2 py-2 rounded-lg bg-[#191919] border border-white/[0.1] text-xs text-[#F2EFE9]"
          />
          <select
            aria-label="Assignment priority"
            value={priority}
            onChange={(e) => setPriority(e.target.value as PriorityLevel)}
            className="sm:col-span-2 px-2 py-2 rounded-lg bg-[#191919] border border-white/[0.1] text-xs text-[#F2EFE9]"
          >
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
          <button
            type="submit"
            className="sm:col-span-1 inline-flex items-center justify-center gap-1 px-3 py-2 rounded-lg bg-[#A7C99C] hover:bg-[#B8D7AE] text-xs font-semibold text-[#17221B] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span className="sm:hidden">Add</span>
          </button>
        </div>
        {subjectNames.length === 0 && (
          <p className="text-xs text-[#C9DFC0]">
            Add a subject first so assignments stay synced.{' '}
            <button
              type="button"
              onClick={onOpenSubjects}
              className="text-[#A7C99C] underline underline-offset-2 hover:text-white cursor-pointer"
            >
              Go to My Subjects
            </button>
          </p>
        )}
        {error && <p className="text-xs text-[#F4A6A6]">{error}</p>}
      </form>
    </div>
  );
}

interface ExamTrackerViewProps {
  exams: ExamItem[];
  customSubjects: CustomSubject[];
  onAdd: (item: Omit<ExamItem, 'id'>) => void;
  onUpdatePrep: (id: string, prep: number) => void;
  onDelete: (id: string) => void;
  onOpenSubjects: () => void;
}

export function ExamTrackerView({
  exams,
  customSubjects,
  onAdd,
  onUpdatePrep,
  onDelete,
  onOpenSubjects,
}: ExamTrackerViewProps) {
  const subjectNames = useMemo(
    () => getUniqueSubjectNames(customSubjects),
    [customSubjects]
  );
  const allowedSet = useMemo(
    () => new Set(subjectNames.map((n) => n.toLowerCase())),
    [subjectNames]
  );
  const sorted = useMemo(
    () =>
      exams
        .filter((e) => allowedSet.has(e.subject.trim().toLowerCase()))
        .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`)),
    [exams, allowedSet]
  );

  const nextExam =
    sorted.find((e) => formatCountdown(e.date, e.time).urgency !== 'overdue') ??
    sorted[0] ??
    null;
  const nextCountdown = nextExam ? formatCountdown(nextExam.date, nextExam.time) : null;

  const [subject, setSubject] = useState(subjectNames[0] ?? '');
  const [date, setDate] = useState(getTodayISO());
  const [time, setTime] = useState('09:30');
  const [location, setLocation] = useState('Hall 201');
  const [prep, setPrep] = useState(25);
  const [examError, setExamError] = useState('');

  useEffect(() => {
    if (!subjectNames.includes(subject)) {
      setSubject(subjectNames[0] ?? '');
    }
  }, [subjectNames, subject]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (subjectNames.length === 0 || !subject) {
      setExamError('Add a subject in My Subjects first.');
      return;
    }
    setExamError('');
    onAdd({
      subject,
      date,
      time,
      location: location.trim() || 'TBA',
      prepProgress: prep,
    });
    setLocation('Hall 201');
  };

  return (
    <div className="space-y-5">
      {/* Prominent Next Exam Countdown */}
      {nextExam && nextCountdown && (
        <div className="notion-forest-panel rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-[11px] uppercase tracking-[0.1em] text-[#A7C99C]">
              Next examination
            </p>
            <h2
              className="text-2xl font-medium text-[#F2EFE9]"
              style={{ fontFamily: 'var(--font-serif)' }}
            >
              {nextExam.subject}
            </h2>
            <p className="text-xs text-[#C7D3C5] flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="inline-flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" />
                {nextExam.date} · {nextExam.time}
              </span>
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5" />
                {nextExam.location}
              </span>
            </p>
          </div>
          <div className="sm:text-right">
            <p
              className="text-3xl font-semibold text-[#F3E1B4] tabular-nums"
              style={{ fontFamily: 'var(--font-mono)' }}
            >
              {nextCountdown.label}
            </p>
            <p className="text-xs text-[#9BB496] mt-0.5 tabular-nums">
              Preparation: {nextExam.prepProgress}%
            </p>
          </div>
        </div>
      )}

      {/* Chronological Timetable */}
      <div className="space-y-3">
        {sorted.map((exam) => {
          const cd = formatCountdown(exam.date, exam.time);
          return (
            <div
              key={exam.id}
              className="notion-card rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h3 className="text-[15px] font-semibold text-[#F2EFE9]">
                    {exam.subject}
                  </h3>
                  <span
                    className={`text-[11px] font-mono tabular-nums ${
                      cd.urgency === 'overdue'
                        ? 'text-[#F4A6A6]'
                        : cd.urgency === 'today'
                          ? 'text-[#F3E1B4]'
                          : 'text-[#A7C99C]'
                    }`}
                  >
                    {cd.label}
                  </span>
                </div>
                <p className="text-xs text-[#9E9B93]">
                  {exam.date} · {exam.time} · {exam.location}
                </p>
              </div>

              <div className="flex items-center gap-4 shrink-0">
                <div className="w-44 space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-[#9E9B93]">Prepared</span>
                    <span className="font-mono text-[#A7C99C] tabular-nums">
                      {exam.prepProgress}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    aria-label={`Preparation progress for ${exam.subject}`}
                    value={exam.prepProgress}
                    onChange={(e) => onUpdatePrep(exam.id, Number(e.target.value))}
                    className="w-full pulse-slider"
                  />
                </div>
                <button
                  type="button"
                  aria-label={`Delete exam ${exam.subject}`}
                  onClick={() => onDelete(exam.id)}
                  className="p-2 rounded-lg text-[#7F7C75] hover:text-[#F4A6A6] hover:bg-white/[0.06] cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add Exam */}
      <form onSubmit={handleSubmit} className="notion-card rounded-xl p-4 space-y-3">
        <p className="text-xs font-semibold text-[#E8E4DA]">Add examination</p>
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
          <select
            aria-label="Exam subject"
            disabled={subjectNames.length === 0}
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className="sm:col-span-3 px-2.5 py-2 rounded-lg bg-[#191919] border border-white/[0.1] text-xs text-[#F2EFE9] disabled:opacity-60"
          >
            {subjectNames.length === 0 ? (
              <option value="">No subjects added</option>
            ) : (
              subjectNames.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))
            )}
          </select>
          <input
            type="date"
            aria-label="Exam date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="sm:col-span-2 px-2 py-2 rounded-lg bg-[#191919] border border-white/[0.1] text-xs text-[#F2EFE9]"
          />
          <input
            type="time"
            aria-label="Exam time"
            value={time}
            onChange={(e) => setTime(e.target.value)}
            className="sm:col-span-2 px-2 py-2 rounded-lg bg-[#191919] border border-white/[0.1] text-xs text-[#F2EFE9] font-mono"
          />
          <input
            type="text"
            aria-label="Exam location"
            placeholder="Location"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            className="sm:col-span-2 px-2.5 py-2 rounded-lg bg-[#191919] border border-white/[0.1] text-xs text-[#F2EFE9]"
          />
          <input
            type="number"
            min={0}
            max={100}
            aria-label="Initial preparation percentage"
            value={prep}
            onChange={(e) => setPrep(Math.max(0, Math.min(100, Number(e.target.value))))}
            className="sm:col-span-2 px-2.5 py-2 rounded-lg bg-[#191919] border border-white/[0.1] text-xs text-[#F2EFE9] font-mono"
          />
          <button
            type="submit"
            className="sm:col-span-1 inline-flex items-center justify-center px-3 py-2 rounded-lg bg-[#A7C99C] hover:bg-[#B8D7AE] text-xs font-semibold text-[#17221B] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>
        {subjectNames.length === 0 && (
          <p className="text-xs text-[#C9DFC0]">
            Add your subjects first to schedule exams.{' '}
            <button
              type="button"
              onClick={onOpenSubjects}
              className="text-[#A7C99C] underline underline-offset-2 hover:text-white cursor-pointer"
            >
              Go to My Subjects
            </button>
          </p>
        )}
        {examError && <p className="text-xs text-[#F4A6A6]">{examError}</p>}
      </form>
    </div>
  );
}
