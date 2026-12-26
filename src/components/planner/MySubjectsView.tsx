import { useMemo, useState, type FormEvent } from 'react';
import {
  BookMarked,
  Check,
  Lock,
  Pause,
  Pencil,
  Play,
  Plus,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import {
  computeSubjectAnalytics,
  formatDurationHuman,
  formatStopwatchHMS,
} from '../../lib/plannerHelpers';
import type {
  ActiveStopwatchState,
  CustomSubject,
  StudySession,
} from '../../types/planner';

interface MySubjectsViewProps {
  subjects: CustomSubject[];
  sessions: StudySession[];
  stopwatch: ActiveStopwatchState;
  elapsedMs: number;
  onAddSubject: (name: string) => void;
  onRenameSubject: (id: string, nextName: string) => void;
  onDeleteSubject: (id: string) => void;
  onStartSubjectStopwatch: (subject: CustomSubject) => void;
  onPauseStopwatch: () => void;
  onResumeStopwatch: () => void;
  onEndSession: () => void;
  onOpenLockIn: (subjectId: string) => void;
}

export function MySubjectsView({
  subjects,
  sessions,
  stopwatch,
  elapsedMs,
  onAddSubject,
  onRenameSubject,
  onDeleteSubject,
  onStartSubjectStopwatch,
  onPauseStopwatch,
  onResumeStopwatch,
  onEndSession,
  onOpenLockIn,
}: MySubjectsViewProps) {
  const [selectedId, setSelectedId] = useState<string | null>(subjects[0]?.id ?? null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [addError, setAddError] = useState('');

  // Inline rename state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState('');

  // In-app delete confirmation (never window.confirm)
  const [confirmDeleteSubject, setConfirmDeleteSubject] = useState<CustomSubject | null>(null);

  const selectedSubject = useMemo(() => {
    if (subjects.length === 0) return null;
    return subjects.find((s) => s.id === selectedId) ?? subjects[0];
  }, [subjects, selectedId]);

  const selectedAnalytics = useMemo(() => {
    if (!selectedSubject) return null;
    return computeSubjectAnalytics(sessions, selectedSubject.id);
  }, [sessions, selectedSubject]);

  const handleAddSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) {
      setAddError('Enter a subject name.');
      return;
    }
    if (subjects.some((s) => s.name.toLowerCase() === trimmed.toLowerCase())) {
      setAddError('You already have a subject with that name.');
      return;
    }
    setAddError('');
    onAddSubject(trimmed);
    setNewName('');
    setShowAddForm(false);
  };

  const handleRenameSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!editingId) return;
    const trimmed = editDraft.trim();
    if (!trimmed) return;
    onRenameSubject(editingId, trimmed);
    setEditingId(null);
    setEditDraft('');
  };

  const isCurrentActive =
    selectedSubject !== null && stopwatch.subjectId === selectedSubject.id;
  const isOtherActive =
    selectedSubject !== null &&
    stopwatch.subjectId !== selectedSubject.id &&
    (stopwatch.running || elapsedMs > 0);
  const showActiveTime = isCurrentActive ? elapsedMs : 0;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2
            className="text-xl font-medium text-[#F2EFE9]"
            style={{ fontFamily: 'var(--font-serif)' }}
          >
            My Subjects
          </h2>
          <p className="text-xs text-[#9E9B93] mt-0.5">
            Track study sessions separately per subject with individual stopwatches and Lock In mode.
          </p>
        </div>

        {subjects.length > 0 && (
          <button
            type="button"
            onClick={() => {
              setShowAddForm(true);
              setAddError('');
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#A7C99C] hover:bg-[#B8D7AE] text-xs font-semibold text-[#17221B] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Subject</span>
          </button>
        )}
      </div>

      {/* Add Subject Form */}
      {showAddForm && (
        <form
          onSubmit={handleAddSubmit}
          className="notion-card rounded-xl p-4 flex flex-col sm:flex-row sm:items-center gap-2.5"
        >
          <label htmlFor="custom-subject-input" className="sr-only">
            Subject name
          </label>
          <input
            id="custom-subject-input"
            type="text"
            autoFocus
            placeholder="Enter custom subject name (e.g. Organic Chemistry)"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            className="flex-1 px-3 py-2 rounded-lg bg-[#191919] border border-white/[0.12] text-sm text-[#F2EFE9] placeholder:text-[#6B6861]"
          />
          <div className="flex items-center gap-2">
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#A7C99C] hover:bg-[#B8D7AE] text-xs font-semibold text-[#17221B] cursor-pointer"
            >
              Save Subject
            </button>
            <button
              type="button"
              onClick={() => {
                setShowAddForm(false);
                setAddError('');
              }}
              className="px-3 py-2 rounded-lg text-xs text-[#9E9B93] hover:bg-white/[0.06] cursor-pointer"
            >
              Cancel
            </button>
          </div>
          {addError && <p className="text-xs text-[#F4A6A6] sm:w-full">{addError}</p>}
        </form>
      )}

      {/* Empty State when ZERO user-added subjects exist */}
      {subjects.length === 0 ? (
        <div className="notion-forest-panel rounded-2xl p-10 sm:p-14 flex flex-col items-center text-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-[#244D36] border border-[#A7C99C]/25 flex items-center justify-center">
            <BookMarked className="w-7 h-7 text-[#A7C99C]" />
          </div>
          <div className="space-y-1.5 max-w-md">
            <h3
              className="text-2xl font-medium text-[#F2EFE9]"
              style={{ fontFamily: 'var(--font-serif)' }}
            >
              No subjects added yet
            </h3>
            <p className="text-sm text-[#B5C4B2] leading-relaxed">
              Add the subjects you are actually studying this term. Each subject gets its
              own stopwatch, Lock In mode, and separate study analytics.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setShowAddForm(true);
              setAddError('');
            }}
            className="mt-1 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#A7C99C] hover:bg-[#B8D7AE] text-sm font-semibold text-[#17221B] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Your First Subject</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Subject List */}
          <div className="lg:col-span-5 space-y-2.5">
            {subjects.map((subj) => {
              const stats = computeSubjectAnalytics(sessions, subj.id);
              const isSelected = selectedSubject?.id === subj.id;
              const isRunningHere =
                stopwatch.subjectId === subj.id && stopwatch.running;
              const isEditing = editingId === subj.id;

              return (
                <div
                  key={subj.id}
                  className={`rounded-xl p-3.5 border transition-colors ${
                    isSelected
                      ? 'bg-[#1C2B22] border-[#A7C99C]/35'
                      : 'bg-[#222222] border-white/[0.07] hover:border-white/[0.14]'
                  }`}
                >
                  {isEditing ? (
                    <form onSubmit={handleRenameSubmit} className="flex items-center gap-2">
                      <input
                        type="text"
                        autoFocus
                        aria-label="Rename subject"
                        value={editDraft}
                        onChange={(e) => setEditDraft(e.target.value)}
                        className="flex-1 px-2.5 py-1.5 rounded bg-[#191919] border border-white/[0.14] text-sm text-[#F2EFE9]"
                      />
                      <button
                        type="submit"
                        aria-label="Save new subject name"
                        className="p-1.5 rounded bg-[#A7C99C] text-[#17221B] cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label="Cancel rename"
                        onClick={() => setEditingId(null)}
                        className="p-1.5 rounded text-[#9E9B93] hover:bg-white/[0.06] cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </form>
                  ) : (
                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedId(subj.id)}
                          className="text-left flex-1 min-w-0 cursor-pointer"
                        >
                          <h3 className="text-[15px] font-semibold text-[#F2EFE9] truncate">
                            {subj.name}
                          </h3>
                          <p className="text-[11px] font-mono text-[#9BB496] tabular-nums mt-0.5">
                            {formatDurationHuman(stats.totalSeconds)} total ·{' '}
                            {stats.sessionCount} session{stats.sessionCount === 1 ? '' : 's'}
                            {isRunningHere ? ' · Active' : ''}
                          </p>
                        </button>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            aria-label={`Rename ${subj.name}`}
                            onClick={() => {
                              setEditingId(subj.id);
                              setEditDraft(subj.name);
                            }}
                            className="p-1.5 rounded text-[#9E9B93] hover:text-[#F2EFE9] hover:bg-white/[0.06] cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            aria-label={`Delete ${subj.name}`}
                            onClick={() => setConfirmDeleteSubject(subj)}
                            className="p-1.5 rounded text-[#9E9B93] hover:text-[#F4A6A6] hover:bg-white/[0.06] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedId(subj.id);
                            onOpenLockIn(subj.id);
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#244D36] hover:bg-[#2F6346] border border-[#A7C99C]/30 text-[11px] font-semibold text-[#F2EFE9] cursor-pointer"
                        >
                          <Lock className="w-3 h-3 text-[#A7C99C]" />
                          <span>LOCK IN</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setSelectedId(subj.id)}
                          className="px-2.5 py-1.5 rounded-lg text-[11px] text-[#C9DFC0] hover:bg-white/[0.06] cursor-pointer"
                        >
                          Stopwatch &amp; stats
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Selected Subject Stopwatch + Analytics Panel */}
          {selectedSubject && selectedAnalytics && (
            <div className="lg:col-span-7 space-y-4">
              {/* Individual Subject Stopwatch */}
              <div className="notion-forest-panel rounded-xl p-5 sm:p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.12em] text-[#A7C99C]">
                      Subject Stopwatch
                    </p>
                    <h3
                      className="text-2xl font-medium text-[#F2EFE9] mt-0.5"
                      style={{ fontFamily: 'var(--font-serif)' }}
                    >
                      {selectedSubject.name}
                    </h3>
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenLockIn(selectedSubject.id)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#A7C99C] hover:bg-[#B8D7AE] text-xs font-semibold text-[#17221B] cursor-pointer"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>LOCK IN</span>
                  </button>
                </div>

                <div className="py-4 text-center rounded-xl bg-[#16211B] border border-[#A7C99C]/15">
                  <p
                    className="text-4xl sm:text-5xl font-semibold text-[#F2EFE9] tracking-[-0.02em] tabular-nums"
                    style={{ fontFamily: 'var(--font-mono)' }}
                  >
                    {formatStopwatchHMS(showActiveTime)}
                  </p>
                  <p className="text-[11px] text-[#9BB496] mt-1.5">
                    {isCurrentActive && stopwatch.running
                      ? 'Session running — elapsed time saved continuously'
                      : isCurrentActive && elapsedMs > 0
                        ? 'Session paused'
                        : isOtherActive
                          ? `Another session (${stopwatch.subjectName}) is currently active`
                          : 'Ready to begin a session'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-2.5">
                  {isCurrentActive && stopwatch.running ? (
                    <button
                      type="button"
                      onClick={onPauseStopwatch}
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-[#244D36] hover:bg-[#2F6346] border border-[#A7C99C]/35 text-xs font-semibold text-[#F2EFE9] cursor-pointer"
                    >
                      <Pause className="w-3.5 h-3.5" />
                      <span>Pause</span>
                    </button>
                  ) : isCurrentActive && elapsedMs > 0 ? (
                    <button
                      type="button"
                      onClick={onResumeStopwatch}
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-[#A7C99C] hover:bg-[#B8D7AE] text-xs font-semibold text-[#17221B] cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5" />
                      <span>Resume</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={isOtherActive}
                      onClick={() => onStartSubjectStopwatch(selectedSubject)}
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-[#A7C99C] hover:bg-[#B8D7AE] disabled:opacity-40 text-xs font-semibold text-[#17221B] cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5" />
                      <span>Start</span>
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={!isCurrentActive || (elapsedMs === 0 && !stopwatch.running)}
                    onClick={onEndSession}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-[#191919] hover:bg-[#2C2C2C] disabled:opacity-40 border border-white/[0.14] text-xs font-medium text-[#F2EFE9] cursor-pointer"
                  >
                    <Square className="w-3.5 h-3.5 text-[#F3DFAD]" />
                    <span>End Session</span>
                  </button>
                </div>
              </div>

              {/* Analytics Summary Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="notion-card rounded-xl p-3.5">
                  <p className="text-[11px] text-[#9E9B93]">Today</p>
                  <p className="text-lg font-mono font-semibold text-[#A7C99C] tabular-nums mt-0.5">
                    {formatDurationHuman(selectedAnalytics.todaySeconds)}
                  </p>
                </div>
                <div className="notion-card rounded-xl p-3.5">
                  <p className="text-[11px] text-[#9E9B93]">This week</p>
                  <p className="text-lg font-mono font-semibold text-[#C3DDF5] tabular-nums mt-0.5">
                    {formatDurationHuman(selectedAnalytics.weeklySeconds)}
                  </p>
                </div>
                <div className="notion-card rounded-xl p-3.5">
                  <p className="text-[11px] text-[#9E9B93]">Total</p>
                  <p className="text-lg font-mono font-semibold text-[#D6CCF5] tabular-nums mt-0.5">
                    {formatDurationHuman(selectedAnalytics.totalSeconds)}
                  </p>
                </div>
                <div className="notion-card rounded-xl p-3.5">
                  <p className="text-[11px] text-[#9E9B93]">Sessions</p>
                  <p className="text-lg font-mono font-semibold text-[#F3DFAD] tabular-nums mt-0.5">
                    {selectedAnalytics.sessionCount}
                  </p>
                </div>
              </div>

              {/* Study History */}
              <div className="notion-card rounded-xl p-4 space-y-3">
                <h4 className="text-sm font-semibold text-[#F2EFE9]">
                  Study history · {selectedSubject.name}
                </h4>
                {selectedAnalytics.history.length === 0 ? (
                  <p className="text-xs text-[#9E9B93] py-3">
                    No completed sessions yet for this subject. Start the stopwatch or Lock In to record your first session.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse min-w-[380px]">
                      <thead>
                        <tr className="border-b border-white/[0.08] text-[11px] text-[#9E9B93]">
                          <th className="py-2 font-medium">Date</th>
                          <th className="py-2 font-medium">Time</th>
                          <th className="py-2 font-medium text-right">Duration</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/[0.06] text-xs">
                        {selectedAnalytics.history.map((s) => {
                          const startTime = new Date(s.startedAt).toLocaleTimeString('en-US', {
                            hour: '2-digit',
                            minute: '2-digit',
                          });
                          const endTime = new Date(s.endedAt).toLocaleTimeString('en-US', {
                            hour: '2-digit',
                            minute: '2-digit',
                          });
                          return (
                            <tr key={s.id}>
                              <td className="py-2.5 font-mono text-[#E8E4DA] tabular-nums">
                                {s.date}
                              </td>
                              <td className="py-2.5 font-mono text-[#9E9B93] tabular-nums">
                                {startTime} – {endTime}
                              </td>
                              <td className="py-2.5 text-right font-mono text-[#A7C99C] tabular-nums">
                                {formatDurationHuman(s.durationSeconds)}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Confirmation Modal for Subject Deletion */}
      {confirmDeleteSubject && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-subject-title"
        >
          <div className="absolute inset-0" onClick={() => setConfirmDeleteSubject(null)} />
          <div className="relative w-full max-w-sm notion-card rounded-xl p-5 space-y-4 shadow-2xl">
            <h3
              id="delete-subject-title"
              className="text-lg font-medium text-[#F2EFE9]"
              style={{ fontFamily: 'var(--font-serif)' }}
            >
              Delete &ldquo;{confirmDeleteSubject.name}&rdquo;?
            </h3>
            <p className="text-xs text-[#B8B4AA] leading-relaxed">
              This will permanently remove the subject and its saved study session history
              ({sessions.filter((s) => s.subjectId === confirmDeleteSubject.id).length} session
              {sessions.filter((s) => s.subjectId === confirmDeleteSubject.id).length === 1 ? '' : 's'}).
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteSubject(null)}
                className="px-3.5 py-2 rounded-lg text-xs text-[#B8B4AA] hover:bg-white/[0.06] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteSubject(confirmDeleteSubject.id);
                  setConfirmDeleteSubject(null);
                }}
                className="px-3.5 py-2 rounded-lg bg-[#8F3A3A] hover:bg-[#A64545] text-xs font-semibold text-[#F2EFE9] cursor-pointer"
              >
                Delete subject
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
