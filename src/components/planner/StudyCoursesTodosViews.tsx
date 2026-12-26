import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { BookOpen, Check, Plus, Square, Trash2 } from 'lucide-react';
import { computeWeeklyStudyStats } from '../../lib/plannerHelpers';
import { getUniqueSubjectNames } from '../../lib/studyExtras';
import type {
  AssignmentItem,
  Course,
  CustomSubject,
  ExamItem,
  FocusCheckItem,
  PastelTone,
  PriorityLevel,
  Weekday,
  WeeklyStudyTask,
} from '../../types/planner';

const WEEKDAYS: Weekday[] = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

const DOT_COLOR: Record<PastelTone, string> = {
  sage: 'bg-[#A7C99C]',
  lavender: 'bg-[#D6CCF5]',
  blue: 'bg-[#C3DDF5]',
  amber: 'bg-[#F3DFAD]',
  mint: 'bg-[#BFE7D3]',
};

interface WeeklyStudyPlannerViewProps {
  tasks: WeeklyStudyTask[];
  customSubjects: CustomSubject[];
  onAddTask: (task: Omit<WeeklyStudyTask, 'id' | 'completed'>) => void;
  onToggleTask: (id: string) => void;
  onDeleteTask: (id: string) => void;
  onOpenSubjects: () => void;
}

export function WeeklyStudyPlannerView({
  tasks,
  customSubjects,
  onAddTask,
  onToggleTask,
  onDeleteTask,
  onOpenSubjects,
}: WeeklyStudyPlannerViewProps) {
  const subjectNames = useMemo(
    () => getUniqueSubjectNames(customSubjects),
    [customSubjects]
  );
  const allowedSet = useMemo(
    () => new Set(subjectNames.map((n) => n.toLowerCase())),
    [subjectNames]
  );
  const syncedTasks = useMemo(
    () => tasks.filter((t) => allowedSet.has(t.subject.trim().toLowerCase())),
    [tasks, allowedSet]
  );

  const stats = computeWeeklyStudyStats(syncedTasks);
  const [day, setDay] = useState<Weekday>('Tuesday');
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState(subjectNames[0] ?? '');
  const [duration, setDuration] = useState(45);
  const [plannerError, setPlannerError] = useState('');

  useEffect(() => {
    if (!subjectNames.includes(subject)) {
      setSubject(subjectNames[0] ?? '');
    }
  }, [subjectNames, subject]);

  const handleAdd = (e: FormEvent) => {
    e.preventDefault();
    if (subjectNames.length === 0 || !subject) {
      setPlannerError('Add a subject in My Subjects first.');
      return;
    }
    if (!title.trim()) return;
    setPlannerError('');
    onAddTask({
      day,
      title: title.trim(),
      subject,
      durationMinutes: Math.max(10, Math.min(240, duration)),
    });
    setTitle('');
  };

  return (
    <div className="space-y-5">
      {/* Weekly progress summary */}
      <div className="notion-card rounded-xl p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2
              className="text-xl font-medium text-[#F2EFE9]"
              style={{ fontFamily: 'var(--font-serif)' }}
            >
              Weekly Study Planner
            </h2>
            <p className="text-xs text-[#9E9B93] mt-0.5 tabular-nums">
              {stats.completed} of {stats.total} sessions complete · {stats.minutesDone}/
              {stats.minutesTotal} min
            </p>
          </div>
          <span className="font-mono text-lg font-semibold text-[#A7C99C] tabular-nums">
            {stats.pct}%
          </span>
        </div>
        <div className="h-2 rounded-full bg-white/[0.08] overflow-hidden">
          <div
            style={{ width: `${stats.pct}%` }}
            className="h-full rounded-full bg-[#A7C99C] transition-all duration-300"
          />
        </div>
      </div>

      {/* Add study task */}
      <form onSubmit={handleAdd} className="notion-card rounded-xl p-4">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
          <select
            aria-label="Study day"
            value={day}
            onChange={(e) => setDay(e.target.value as Weekday)}
            className="sm:col-span-2 px-2.5 py-2 rounded-lg bg-[#191919] border border-white/[0.1] text-xs text-[#F2EFE9]"
          >
            {WEEKDAYS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
          <input
            type="text"
            placeholder="Study session topic..."
            aria-label="Study session topic"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="sm:col-span-4 px-3 py-2 rounded-lg bg-[#191919] border border-white/[0.1] text-xs text-[#F2EFE9]"
          />
          <select
            aria-label="Study subject"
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
            type="number"
            min={10}
            max={240}
            step={5}
            aria-label="Duration minutes"
            value={duration}
            onChange={(e) => setDuration(Number(e.target.value))}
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
          <p className="text-xs text-[#C9DFC0] mt-2.5">
            Add your subjects first to plan study sessions.{' '}
            <button
              type="button"
              onClick={onOpenSubjects}
              className="text-[#A7C99C] underline underline-offset-2 hover:text-white cursor-pointer"
            >
              Go to My Subjects
            </button>
          </p>
        )}
        {plannerError && <p className="text-xs text-[#F4A6A6] mt-2">{plannerError}</p>}
      </form>

      {/* Mon–Sun Forest Green Cards inspired by Reference #2 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {WEEKDAYS.map((wd) => {
          const dayTasks = syncedTasks.filter((t) => t.day === wd);
          const dayDone = dayTasks.filter((t) => t.completed).length;
          return (
            <div
              key={wd}
              className="notion-forest-panel rounded-xl p-4 flex flex-col gap-2.5 min-h-[140px]"
            >
              <div className="flex items-center justify-between border-b border-[#A7C99C]/15 pb-2">
                <h3 className="text-xs font-mono uppercase tracking-[0.1em] text-[#A7C99C]">
                  {wd}
                </h3>
                <span className="text-[11px] font-mono text-[#9BB496] tabular-nums">
                  {dayDone}/{dayTasks.length}
                </span>
              </div>
              {dayTasks.length === 0 ? (
                <p className="text-xs text-[#8BA387] py-2">No study tasks scheduled.</p>
              ) : (
                <div className="space-y-2">
                  {dayTasks.map((task) => (
                    <div
                      key={task.id}
                      className="flex items-start justify-between gap-2 group"
                    >
                      <button
                        type="button"
                        onClick={() => onToggleTask(task.id)}
                        className="flex items-start gap-2 text-left flex-1 min-w-0 cursor-pointer"
                      >
                        {task.completed ? (
                          <span className="mt-0.5 w-3.5 h-3.5 rounded bg-[#A7C99C]/25 text-[#A7C99C] flex items-center justify-center shrink-0">
                            <Check className="w-2.5 h-2.5" />
                          </span>
                        ) : (
                          <Square className="mt-0.5 w-3.5 h-3.5 text-[#8BA387] shrink-0" />
                        )}
                        <div className="min-w-0">
                          <p
                            className={`text-[12.5px] leading-snug ${
                              task.completed
                                ? 'text-[#8BA387] line-through'
                                : 'text-[#F2EFE9]'
                            }`}
                          >
                            {task.title}
                          </p>
                          <p className="text-[10.5px] text-[#9BB496] font-mono tabular-nums">
                            {task.durationMinutes}m · {task.subject}
                          </p>
                        </div>
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete task ${task.title}`}
                        onClick={() => onDeleteTask(task.id)}
                        className="opacity-60 hover:opacity-100 text-[#9BB496] hover:text-[#F4A6A6] p-0.5 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

interface CoursesViewProps {
  courses: Course[];
  assignments: AssignmentItem[];
  exams: ExamItem[];
  onAddCourse: (course: Omit<Course, 'id'>) => void;
  onDeleteCourse: (id: string) => void;
}

export function CoursesView({
  courses,
  assignments,
  exams,
  onAddCourse,
  onDeleteCourse,
}: CoursesViewProps) {
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [instructor, setInstructor] = useState('');
  const [credits, setCredits] = useState(3);
  const [tone, setTone] = useState<PastelTone>('sage');

  const handleAdd = (e: FormEvent) => {
    e.preventDefault();
    if (!code.trim() || !name.trim()) return;
    onAddCourse({
      code: code.trim().toUpperCase(),
      name: name.trim(),
      instructor: instructor.trim() || 'Faculty',
      credits: Math.max(1, Math.min(8, credits)),
      tone,
      notes: 'Add lecture summaries and revision milestones here.',
    });
    setCode('');
    setName('');
    setInstructor('');
  };

  return (
    <div className="space-y-5">
      <div>
        <h2
          className="text-xl font-medium text-[#F2EFE9]"
          style={{ fontFamily: 'var(--font-serif)' }}
        >
          Courses
        </h2>
        <p className="text-xs text-[#9E9B93] mt-0.5">
          {courses.length} enrolled · {courses.reduce((s, c) => s + c.credits, 0)} total credits
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {courses.map((course) => {
          const openAsg = assignments.filter(
            (a) => a.subject === course.name && a.status !== 'submitted'
          ).length;
          const nextExams = exams.filter((ex) => ex.subject === course.name).length;
          return (
            <div
              key={course.id}
              className="notion-card rounded-xl p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-2.5 h-2.5 rounded-full shrink-0 ${DOT_COLOR[course.tone]}`}
                    />
                    <span className="font-mono text-xs text-[#A7C99C]">
                      {course.code}
                    </span>
                    <span className="text-xs text-[#7F7C75]">· {course.credits} cr</span>
                  </div>
                  <button
                    type="button"
                    aria-label={`Remove course ${course.name}`}
                    onClick={() => onDeleteCourse(course.id)}
                    className="p-1 text-[#7F7C75] hover:text-[#F4A6A6] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <h3 className="text-base font-semibold text-[#F2EFE9] flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-[#A7C99C] shrink-0" />
                  <span>{course.name}</span>
                </h3>
                <p className="text-xs text-[#9E9B93]">{course.instructor}</p>
                <p className="text-xs text-[#C8C4BA] leading-relaxed">{course.notes}</p>
              </div>
              <div className="pt-3 border-t border-white/[0.07] flex items-center justify-between text-[11.5px] text-[#9E9B93] tabular-nums">
                <span>{openAsg} pending assignment{openAsg === 1 ? '' : 's'}</span>
                <span>{nextExams} scheduled exam{nextExams === 1 ? '' : 's'}</span>
              </div>
            </div>
          );
        })}
      </div>

      <form onSubmit={handleAdd} className="notion-card rounded-xl p-4 space-y-3">
        <p className="text-xs font-semibold text-[#E8E4DA]">Add course</p>
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
          <input
            type="text"
            placeholder="Code (e.g. CS 301)"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            className="sm:col-span-2 px-3 py-2 rounded-lg bg-[#191919] border border-white/[0.1] text-xs text-[#F2EFE9]"
          />
          <input
            type="text"
            placeholder="Course name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="sm:col-span-4 px-3 py-2 rounded-lg bg-[#191919] border border-white/[0.1] text-xs text-[#F2EFE9]"
          />
          <input
            type="text"
            placeholder="Instructor"
            value={instructor}
            onChange={(e) => setInstructor(e.target.value)}
            className="sm:col-span-2 px-3 py-2 rounded-lg bg-[#191919] border border-white/[0.1] text-xs text-[#F2EFE9]"
          />
          <input
            type="number"
            min={1}
            max={8}
            aria-label="Credits"
            value={credits}
            onChange={(e) => setCredits(Number(e.target.value))}
            className="sm:col-span-1 px-2 py-2 rounded-lg bg-[#191919] border border-white/[0.1] text-xs text-[#F2EFE9] font-mono"
          />
          <select
            aria-label="Accent color"
            value={tone}
            onChange={(e) => setTone(e.target.value as PastelTone)}
            className="sm:col-span-2 px-2 py-2 rounded-lg bg-[#191919] border border-white/[0.1] text-xs text-[#F2EFE9]"
          >
            <option value="sage">Sage</option>
            <option value="lavender">Lavender</option>
            <option value="blue">Blue</option>
            <option value="amber">Amber</option>
            <option value="mint">Mint</option>
          </select>
          <button
            type="submit"
            className="sm:col-span-1 inline-flex items-center justify-center px-3 py-2 rounded-lg bg-[#A7C99C] hover:bg-[#B8D7AE] text-xs font-semibold text-[#17221B] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>
      </form>
    </div>
  );
}

interface TodoListViewProps {
  items: FocusCheckItem[];
  onToggle: (id: string) => void;
  onAdd: (label: string, scope: FocusCheckItem['scope'], priority: PriorityLevel) => void;
  onDelete: (id: string) => void;
}

export function TodoListView({
  items,
  onToggle,
  onAdd,
  onDelete,
}: TodoListViewProps) {
  const todos = items.filter((i) => i.scope === 'todo' || i.scope === 'today' || i.scope === 'week');
  const [label, setLabel] = useState('');
  const [priority, setPriority] = useState<PriorityLevel>('medium');
  const [scope, setScope] = useState<FocusCheckItem['scope']>('todo');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!label.trim()) return;
    onAdd(label.trim(), scope, priority);
    setLabel('');
  };

  const priorityText = (p?: PriorityLevel) =>
    p === 'high' ? 'text-[#F4A6A6]' : p === 'low' ? 'text-[#A7C99C]' : 'text-[#F3E1B4]';

  return (
    <div className="space-y-5">
      <div>
        <h2
          className="text-xl font-medium text-[#F2EFE9]"
          style={{ fontFamily: 'var(--font-serif)' }}
        >
          To-do List
        </h2>
        <p className="text-xs text-[#9E9B93] mt-0.5 tabular-nums">
          {todos.filter((t) => !t.completed).length} remaining ·{' '}
          {todos.filter((t) => t.completed).length} completed
        </p>
      </div>

      <form onSubmit={handleSubmit} className="notion-card rounded-xl p-4 flex flex-col sm:flex-row gap-2.5">
        <input
          type="text"
          placeholder="Add a task to your list..."
          aria-label="New to-do item"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          className="flex-1 px-3 py-2 rounded-lg bg-[#191919] border border-white/[0.1] text-xs text-[#F2EFE9]"
        />
        <select
          aria-label="Task list group"
          value={scope}
          onChange={(e) => setScope(e.target.value as FocusCheckItem['scope'])}
          className="px-2.5 py-2 rounded-lg bg-[#191919] border border-white/[0.1] text-xs text-[#F2EFE9]"
        >
          <option value="todo">Inbox</option>
          <option value="today">Today&apos;s Focus</option>
          <option value="week">This Week&apos;s Focus</option>
        </select>
        <select
          aria-label="Task priority"
          value={priority}
          onChange={(e) => setPriority(e.target.value as PriorityLevel)}
          className="px-2.5 py-2 rounded-lg bg-[#191919] border border-white/[0.1] text-xs text-[#F2EFE9]"
        >
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#A7C99C] hover:bg-[#B8D7AE] text-xs font-semibold text-[#17221B] cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add</span>
        </button>
      </form>

      <div className="notion-card rounded-xl divide-y divide-white/[0.06]">
        {todos.map((item) => (
          <div
            key={item.id}
            className="px-4 py-3 flex items-center justify-between gap-3 hover:bg-white/[0.02]"
          >
            <button
              type="button"
              onClick={() => onToggle(item.id)}
              className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer"
            >
              {item.completed ? (
                <span className="w-4 h-4 rounded bg-[#244D36] border border-[#A7C99C]/50 text-[#A7C99C] flex items-center justify-center shrink-0">
                  <Check className="w-3 h-3" />
                </span>
              ) : (
                <Square className="w-4 h-4 text-[#6B6861] shrink-0" />
              )}
              <span
                className={`text-sm truncate ${
                  item.completed ? 'text-[#7F7C75] line-through' : 'text-[#F2EFE9]'
                }`}
              >
                {item.label}
              </span>
            </button>
            <div className="flex items-center gap-3 shrink-0 text-[11px]">
              <span className="text-[#8E8A82] capitalize">
                {item.scope === 'today' ? 'Today' : item.scope === 'week' ? 'Week' : 'Inbox'}
              </span>
              {item.priority && (
                <span className={`font-medium capitalize ${priorityText(item.priority)}`}>
                  {item.priority}
                </span>
              )}
              <button
                type="button"
                aria-label={`Delete task ${item.label}`}
                onClick={() => onDelete(item.id)}
                className="text-[#7F7C75] hover:text-[#F4A6A6] cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
