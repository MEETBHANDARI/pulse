import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  BarChart3,
  BookMarked,
  CalendarDays,
  CheckSquare,
  ClipboardList,
  GraduationCap,
  HeartPulse,
  LayoutDashboard,
  Leaf,
  Menu,
  Moon,
  Plus,
  RotateCcw,
  Target,
  Timer,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { assessBurnout, generateAdaptivePlan } from './lib/burnoutEngine';
import {
  computeElapsedMs,
  computeTotalStudySecondsToday,
  formatDurationHuman,
  formatStopwatchHMS,
  getGreeting,
  getNextMidnightDelayMs,
  getTodayISO,
  splitActiveSessionAcrossMidnight,
} from './lib/plannerHelpers';
import { loadPlannerState, resetPlannerState, savePlannerState } from './lib/plannerStorage';
import { getTodayMeta } from './lib/seedData';
import { useFriendsSync } from './hooks/useFriendsSync';
import {
  calculateSleepDurationHours,
  computeNextHydrationReminderMs,
  getHydrationStatus,
  resetHydrationIfNewDay,
} from './lib/studyExtras';
import type {
  AssignmentItem,
  AssignmentStatus,
  CounterHabit,
  CustomSubject,
  ExamItem,
  ExpenseItem,
  FocusCheckItem,
  HydrationSettings,
  PlannerState,
  PlannerView,
  PriorityLevel,
  SleepRecord,
  StudySession,
  ToastMessage,
  WeeklyStudyTask,
} from './types/planner';
import type { DailyLog } from './types/pulse';
import {
  AssignmentTrackerView,
  ExamTrackerView,
} from './components/planner/AssignmentsExamsViews';
import {
  BurnoutGuardNotionView,
  RecoveryPlannerNotionView,
} from './components/planner/BurnoutRecoveryViews';
import {
  ExpenseManagerView,
  HabitTrackerFullView,
} from './components/planner/ExpensesHabitsViews';
import { FriendsSection } from './components/planner/FriendsSection';
import { HydrationDashboardCard } from './components/planner/HydrationDashboardCard';
import { LockInOverlay } from './components/planner/LockInOverlay';
import { MySubjectsView } from './components/planner/MySubjectsView';
import { PlannerDashboard } from './components/planner/PlannerDashboard';
import {
  QuickCreateModal,
  type QuickCreateKind,
} from './components/planner/QuickCreateModal';
import { ShareAccountView } from './components/planner/ShareAccountView';
import { SleepTrackerView } from './components/planner/SleepTrackerView';
import {
  TodoListView,
  WeeklyStudyPlannerView,
} from './components/planner/StudyCoursesTodosViews';
import { ToastHost } from './components/planner/ToastHost';
import { TodayStudyAnalyticsView } from './components/planner/TodayStudyAnalyticsView';
import { WeeklyStudyGraphCard } from './components/planner/WeeklyStudyGraphCard';

const COVER_PHOTO = '/src/assets/images/botanical_cover_banner_1797922017890.jpg';

const NAV_ITEMS: Array<{
  id: PlannerView;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'subjects', label: 'My Subjects', icon: BookMarked },
  { id: 'analytics', label: "Today's Analytics", icon: BarChart3 },
  { id: 'assignments', label: 'Assignment Tracker', icon: ClipboardList },
  { id: 'exams', label: 'Exam Tracker', icon: GraduationCap },
  { id: 'study-planner', label: 'Study Planner', icon: CalendarDays },
  { id: 'todos', label: 'To-do List', icon: CheckSquare },
  { id: 'expenses', label: 'Expense Manager', icon: Wallet },
  { id: 'habits', label: 'Habit Tracker', icon: Target },
  { id: 'sleep', label: 'Sleep Tracker', icon: Moon },
  { id: 'burnout', label: 'Burnout Guard', icon: Activity },
  { id: 'recovery', label: 'Recovery Planner', icon: HeartPulse },
  { id: 'friends', label: 'Share & Friends', icon: Users },
];

export default function App() {
  const [state, setState] = useState<PlannerState>(() => {
    const loaded = loadPlannerState();
    const rollover = splitActiveSessionAcrossMidnight(loaded.activeStopwatch, Date.now());
    if (!rollover.rolledOver) return loaded;
    return {
      ...loaded,
      studySessions: [...rollover.sessionsToSave, ...loaded.studySessions],
      activeStopwatch: rollover.nextStopwatch,
    };
  });
  const [todayISO, setTodayISO] = useState(() => getTodayISO());
  const [activeView, setActiveView] = useState<PlannerView>('dashboard');
  const [quickCreate, setQuickCreate] = useState<QuickCreateKind>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [coverFailed, setCoverFailed] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [tickNow, setTickNow] = useState(() => Date.now());
  const [hydrationNowMs, setHydrationNowMs] = useState(() => Date.now());
  const [notificationPermission, setNotificationPermission] = useState<
    NotificationPermission | 'unsupported'
  >(() =>
    typeof window !== 'undefined' && 'Notification' in window
      ? Notification.permission
      : 'unsupported'
  );

  // Persist every state change to LocalStorage
  useEffect(() => {
    savePlannerState(state);
  }, [state]);

  const pushToast = useCallback((text: string, tone: ToastMessage['tone'] = 'sage') => {
    const id = `t-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-2), { id, text, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3200);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  // Safely roll over study timer & daily hydration counter at 12:00 AM midnight while preserving history
  const runMidnightRollover = useCallback(
    (now = Date.now()) => {
      const nextDateISO = getTodayISO(new Date(now));
      setTodayISO((prev) => (prev === nextDateISO ? prev : nextDateISO));
      setTickNow(now);
      setHydrationNowMs(now);
      setState((prev) => {
        const rollover = splitActiveSessionAcrossMidnight(prev.activeStopwatch, now);
        const nextHydration = resetHydrationIfNewDay(prev.hydration, nextDateISO);
        const hydrationReset = nextHydration !== prev.hydration;

        if (!rollover.rolledOver && !hydrationReset) return prev;
        if (rollover.rolledOver || hydrationReset) {
          pushToast(
            'New day started at 12:00 AM — daily study & hydration counters reset safely.',
            'sage'
          );
        }
        return {
          ...prev,
          studySessions: rollover.rolledOver
            ? [...rollover.sessionsToSave, ...prev.studySessions]
            : prev.studySessions,
          activeStopwatch: rollover.rolledOver
            ? rollover.nextStopwatch
            : prev.activeStopwatch,
          hydration: nextHydration,
          counterHabits: hydrationReset
            ? prev.counterHabits.map((h) =>
                h.icon === 'droplets' ? { ...h, current: 0 } : h
              )
            : prev.counterHabits,
        };
      });
    },
    [pushToast]
  );

  // Schedule exact 12:00 AM midnight auto-reset + handle laptop wake/tab focus
  useEffect(() => {
    let timerId: number | undefined;
    const scheduleNext = () => {
      const delay = getNextMidnightDelayMs(Date.now());
      timerId = window.setTimeout(() => {
        runMidnightRollover(Date.now());
        scheduleNext();
      }, delay);
    };
    scheduleNext();

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        runMidnightRollover(Date.now());
      }
    };
    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);

    return () => {
      if (timerId !== undefined) window.clearTimeout(timerId);
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
    };
  }, [runMidnightRollover]);

  // Timestamp-accurate Study Timer tick (survives reloads & checks midnight continuously)
  useEffect(() => {
    if (!state.activeStopwatch.running) return;
    const id = window.setInterval(() => {
      const now = Date.now();
      setTickNow(now);
      if (getTodayISO(new Date(now)) !== todayISO) {
        runMidnightRollover(now);
      }
    }, 250);
    return () => window.clearInterval(id);
  }, [state.activeStopwatch.running, todayISO, runMidnightRollover]);

  // Hydration reminder scheduler & countdown tick (pauses automatically during sleep hours)
  useEffect(() => {
    if (!state.hydration.enabled) return;
    const id = window.setInterval(() => {
      const now = Date.now();
      setHydrationNowMs(now);

      const status = getHydrationStatus(state.hydration, now);
      if (status !== 'active') return;
      if (!state.hydration.nextReminderAt || now < state.hydration.nextReminderAt) return;

      // Fire browser background notification when permitted + in-app toast
      if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
        try {
          new Notification('PULSE · Hydration Reminder', {
            body: `Time to drink a glass of water (${state.hydration.todayCount}/${state.hydration.dailyGoalGlasses} today).`,
            tag: 'pulse-hydration-reminder',
          });
        } catch {
          // Ignore Notification constructor errors in restricted environments
        }
      }
      pushToast('Time to drink a glass of water.', 'sage');

      setState((prev) => ({
        ...prev,
        hydration: {
          ...prev.hydration,
          nextReminderAt: computeNextHydrationReminderMs(prev.hydration, now),
        },
      }));
    }, 1000);
    return () => window.clearInterval(id);
  }, [state.hydration, pushToast]);

  const elapsedMs = useMemo(
    () => computeElapsedMs(state.activeStopwatch, tickNow),
    [state.activeStopwatch, tickNow]
  );

  const todaySavedSeconds = useMemo(
    () => computeTotalStudySecondsToday(state.studySessions, todayISO),
    [state.studySessions, todayISO]
  );

  const todaySessionsCount = useMemo(
    () => state.studySessions.filter((s) => s.date === todayISO).length,
    [state.studySessions, todayISO]
  );

  const todayTotalMs = todaySavedSeconds * 1000 + elapsedMs;
  const todayTotalSeconds = Math.floor(todayTotalMs / 1000);

  const friendsSync = useFriendsSync({
    studySessions: state.studySessions,
    todayISO,
    todayTotalSeconds,
    onToast: pushToast,
  });

  // Auto-open Share & Friends when opened via an ?invite= link
  useEffect(() => {
    if (friendsSync.pendingInviteCode) {
      setActiveView('friends');
    }
  }, [friendsSync.pendingInviteCode]);

  const todaySleepHours = useMemo(() => {
    const entry = state.logs.find((l) => l.date === todayISO);
    return entry ? entry.sleepHours : 7;
  }, [state.logs, todayISO]);

  const assessment = useMemo(
    () => assessBurnout(state.logs, state.habits),
    [state.logs, state.habits]
  );

  const IDLE_STOPWATCH = {
    subjectId: null,
    subjectName: 'General Study',
    running: false,
    sessionStartedAt: null,
    segmentStartedAt: null,
    accumulatedMs: 0,
    lockInOpen: false,
  };

  // Custom Subjects Actions — fully synchronised across every tracker & planner
  const handleAddSubject = (rawName: string) => {
    const name = rawName.trim();
    if (!name) return;
    const exists = state.customSubjects.some(
      (s) => s.name.trim().toLowerCase() === name.toLowerCase()
    );
    if (exists) {
      pushToast(`"${name}" is already in your subjects.`, 'amber');
      return;
    }
    const newSubject: CustomSubject = {
      id: `sub-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name,
      createdAt: Date.now(),
    };
    setState((prev) => {
      const shouldSelectInTimer =
        !prev.activeStopwatch.running &&
        prev.activeStopwatch.accumulatedMs === 0 &&
        prev.activeStopwatch.subjectId === null;
      return {
        ...prev,
        customSubjects: [...prev.customSubjects, newSubject],
        activeStopwatch: shouldSelectInTimer
          ? {
              ...prev.activeStopwatch,
              subjectId: newSubject.id,
              subjectName: newSubject.name,
            }
          : prev.activeStopwatch,
      };
    });
    pushToast(`Added subject "${name}" across all trackers.`, 'sage');
  };

  const handleRenameSubject = (id: string, rawNextName: string) => {
    const nextName = rawNextName.trim();
    if (!nextName) return;
    const duplicate = state.customSubjects.some(
      (s) => s.id !== id && s.name.trim().toLowerCase() === nextName.toLowerCase()
    );
    if (duplicate) {
      pushToast(`"${nextName}" already exists.`, 'amber');
      return;
    }
    setState((prev) => {
      const prevSub = prev.customSubjects.find((s) => s.id === id);
      const oldLower = (prevSub?.name ?? '').trim().toLowerCase();
      return {
        ...prev,
        customSubjects: prev.customSubjects.map((s) =>
          s.id === id ? { ...s, name: nextName } : s
        ),
        assignments: prev.assignments.map((a) =>
          a.subject.trim().toLowerCase() === oldLower ? { ...a, subject: nextName } : a
        ),
        exams: prev.exams.map((ex) =>
          ex.subject.trim().toLowerCase() === oldLower ? { ...ex, subject: nextName } : ex
        ),
        weeklyTasks: prev.weeklyTasks.map((t) =>
          t.subject.trim().toLowerCase() === oldLower ? { ...t, subject: nextName } : t
        ),
        studySessions: prev.studySessions.map((sess) =>
          sess.subjectId === id ? { ...sess, subjectName: nextName } : sess
        ),
        activeStopwatch:
          prev.activeStopwatch.subjectId === id
            ? { ...prev.activeStopwatch, subjectName: nextName }
            : prev.activeStopwatch,
      };
    });
    pushToast(`Renamed subject to "${nextName}" everywhere.`, 'sage');
  };

  const handleDeleteSubject = (id: string) => {
    setState((prev) => {
      const target = prev.customSubjects.find((s) => s.id === id);
      const oldLower = (target?.name ?? '').trim().toLowerCase();
      const remaining = prev.customSubjects.filter((s) => s.id !== id);
      const isDeletingActive = prev.activeStopwatch.subjectId === id;
      if (target) {
        pushToast(`Deleted "${target.name}" from all sections.`, 'neutral');
      }
      return {
        ...prev,
        customSubjects: remaining,
        assignments: prev.assignments.filter(
          (a) => a.subject.trim().toLowerCase() !== oldLower
        ),
        exams: prev.exams.filter(
          (ex) => ex.subject.trim().toLowerCase() !== oldLower
        ),
        weeklyTasks: prev.weeklyTasks.filter(
          (t) => t.subject.trim().toLowerCase() !== oldLower
        ),
        studySessions: prev.studySessions.filter((sess) => sess.subjectId !== id),
        activeStopwatch: isDeletingActive
          ? {
              ...IDLE_STOPWATCH,
              subjectId: remaining[0]?.id ?? null,
              subjectName: remaining[0]?.name ?? 'General Study',
            }
          : prev.activeStopwatch,
      };
    });
  };

  // Stopwatch & LOCK IN Actions (single active session enforced)
  const handleSelectStopwatchSubject = (subjectId: string | null) => {
    setState((prev) => {
      const currentElapsed = computeElapsedMs(prev.activeStopwatch, Date.now());
      if (prev.activeStopwatch.running || currentElapsed > 0) {
        return prev;
      }
      const match = subjectId
        ? prev.customSubjects.find((s) => s.id === subjectId)
        : undefined;
      return {
        ...prev,
        activeStopwatch: {
          ...prev.activeStopwatch,
          subjectId: match ? match.id : null,
          subjectName: match ? match.name : 'General Study',
        },
      };
    });
  };

  const handleStartStopwatch = () => {
    const now = Date.now();
    setTickNow(now);
    setState((prev) => {
      if (prev.activeStopwatch.running) return prev;
      return {
        ...prev,
        activeStopwatch: {
          ...prev.activeStopwatch,
          running: true,
          sessionStartedAt: prev.activeStopwatch.sessionStartedAt ?? now,
          segmentStartedAt: now,
        },
      };
    });
  };

  const handleStartSubjectStopwatch = (subject: CustomSubject) => {
    const now = Date.now();
    const currentElapsed = computeElapsedMs(state.activeStopwatch, now);
    const anotherActive =
      (state.activeStopwatch.running || currentElapsed > 0) &&
      state.activeStopwatch.subjectId !== subject.id;
    if (anotherActive) {
      pushToast(
        `Finish or end "${state.activeStopwatch.subjectName}" before starting another subject.`,
        'neutral'
      );
      return;
    }
    setTickNow(now);
    setState((prev) => {
      const isSame = prev.activeStopwatch.subjectId === subject.id;
      return {
        ...prev,
        activeStopwatch: {
          subjectId: subject.id,
          subjectName: subject.name,
          running: true,
          sessionStartedAt: isSame
            ? (prev.activeStopwatch.sessionStartedAt ?? now)
            : now,
          segmentStartedAt: now,
          accumulatedMs: isSame ? prev.activeStopwatch.accumulatedMs : 0,
          lockInOpen: prev.activeStopwatch.lockInOpen,
        },
      };
    });
  };

  // Automatically commits the elapsed segment into studySessions (no Stop & Save button needed)
  const commitActiveSegment = useCallback(
    (closeLockIn: boolean) => {
      const now = Date.now();
      const nextDateISO = getTodayISO(new Date(now));
      setTodayISO((prev) => (prev === nextDateISO ? prev : nextDateISO));
      setTickNow(now);

      setState((prev) => {
        const rollover = splitActiveSessionAcrossMidnight(prev.activeStopwatch, now);
        const workingStopwatch = rollover.nextStopwatch;
        const activeMs = computeElapsedMs(workingStopwatch, now);
        const sessionsToAdd: StudySession[] = [...rollover.sessionsToSave];

        if (activeMs >= 1000) {
          const durationSeconds = Math.max(1, Math.round(activeMs / 1000));
          const startedAt = workingStopwatch.sessionStartedAt ?? now - activeMs;
          const savedSession: StudySession = {
            id: `sess-${now}-${Math.random().toString(36).slice(2, 6)}`,
            subjectId: workingStopwatch.subjectId,
            subjectName: workingStopwatch.subjectName,
            startedAt,
            endedAt: now,
            durationSeconds,
            date: nextDateISO,
          };
          sessionsToAdd.unshift(savedSession);
          pushToast(
            `Logged ${formatDurationHuman(durationSeconds)} for ${savedSession.subjectName}.`,
            'sage'
          );
        }

        return {
          ...prev,
          studySessions:
            sessionsToAdd.length > 0
              ? [...sessionsToAdd, ...prev.studySessions]
              : prev.studySessions,
          activeStopwatch: {
            subjectId: workingStopwatch.subjectId,
            subjectName: workingStopwatch.subjectName,
            running: false,
            sessionStartedAt: null,
            segmentStartedAt: null,
            accumulatedMs: 0,
            lockInOpen: closeLockIn ? false : workingStopwatch.lockInOpen,
          },
        };
      });
    },
    [pushToast]
  );

  const handlePauseStopwatch = () => {
    const now = Date.now();
    setTickNow(now);
    setState((prev) => {
      if (!prev.activeStopwatch.running) return prev;
      return {
        ...prev,
        activeStopwatch: {
          ...prev.activeStopwatch,
          running: false,
          segmentStartedAt: null,
          accumulatedMs: computeElapsedMs(prev.activeStopwatch, now),
        },
      };
    });
  };

  const handleResumeStopwatch = () => {
    const now = Date.now();
    setTickNow(now);
    setState((prev) => {
      if (prev.activeStopwatch.running) return prev;
      return {
        ...prev,
        activeStopwatch: {
          ...prev.activeStopwatch,
          running: true,
          sessionStartedAt: prev.activeStopwatch.sessionStartedAt ?? now,
          segmentStartedAt: now,
        },
      };
    });
  };

  const handleStopAndSaveSession = () => {
    commitActiveSegment(true);
  };

  // Study Timer LOCK IN: directly logs elapsed time to history/data and resets THAT subject's timer to 00:00:00
  const handleLockInCommit = useCallback(() => {
    const now = Date.now();
    const nextDateISO = getTodayISO(new Date(now));
    setTodayISO((prev) => (prev === nextDateISO ? prev : nextDateISO));
    setTickNow(now);

    setState((prev) => {
      const rollover = splitActiveSessionAcrossMidnight(prev.activeStopwatch, now);
      const workingStopwatch = rollover.nextStopwatch;
      const activeMs = computeElapsedMs(workingStopwatch, now);
      const sessionsToAdd: StudySession[] = [...rollover.sessionsToSave];

      if (activeMs >= 1000) {
        const durationSeconds = Math.max(1, Math.round(activeMs / 1000));
        const startedAt = workingStopwatch.sessionStartedAt ?? now - activeMs;
        const savedSession: StudySession = {
          id: `sess-${now}-${Math.random().toString(36).slice(2, 6)}`,
          subjectId: workingStopwatch.subjectId,
          subjectName: workingStopwatch.subjectName,
          startedAt,
          endedAt: now,
          durationSeconds,
          date: nextDateISO,
        };
        sessionsToAdd.unshift(savedSession);
        pushToast(
          `Locked in ${formatDurationHuman(durationSeconds)} for ${savedSession.subjectName}. Timer reset to 00:00:00.`,
          'sage'
        );
      } else {
        pushToast('Timer reset to 00:00:00.', 'neutral');
      }

      return {
        ...prev,
        studySessions:
          sessionsToAdd.length > 0
            ? [...sessionsToAdd, ...prev.studySessions]
            : prev.studySessions,
        activeStopwatch: {
          subjectId: workingStopwatch.subjectId,
          subjectName: workingStopwatch.subjectName,
          running: false,
          sessionStartedAt: null,
          segmentStartedAt: null,
          accumulatedMs: 0,
          lockInOpen: false,
        },
      };
    });
  }, [pushToast]);

  const handleOpenLockIn = (subjectId: string | null) => {
    const now = Date.now();
    const currentElapsed = computeElapsedMs(state.activeStopwatch, now);
    const hasActive = state.activeStopwatch.running || currentElapsed > 0;
    const sameTarget = state.activeStopwatch.subjectId === subjectId;

    if (hasActive && !sameTarget) {
      pushToast(
        `End "${state.activeStopwatch.subjectName}" before locking into another subject.`,
        'neutral'
      );
      return;
    }

    const matchedSubject = subjectId
      ? state.customSubjects.find((s) => s.id === subjectId)
      : undefined;
    const targetId = matchedSubject ? matchedSubject.id : null;
    const targetName = matchedSubject ? matchedSubject.name : 'General Study';

    setTickNow(now);
    setState((prev) => ({
      ...prev,
      activeStopwatch: {
        subjectId: targetId,
        subjectName: targetName,
        running: true,
        sessionStartedAt:
          hasActive && sameTarget
            ? (prev.activeStopwatch.sessionStartedAt ?? now)
            : now,
        segmentStartedAt: prev.activeStopwatch.running
          ? prev.activeStopwatch.segmentStartedAt ?? now
          : now,
        accumulatedMs:
          hasActive && sameTarget ? prev.activeStopwatch.accumulatedMs : 0,
        lockInOpen: true,
      },
    }));
  };

  const handleMinimizeLockIn = () => {
    setState((prev) => ({
      ...prev,
      activeStopwatch: {
        ...prev.activeStopwatch,
        lockInOpen: false,
      },
    }));
  };

  const handleQuickStartStopwatch = () => {
    const hasActive = state.activeStopwatch.running || elapsedMs > 0;
    if (hasActive) {
      setState((prev) => ({
        ...prev,
        activeStopwatch: { ...prev.activeStopwatch, lockInOpen: true },
      }));
      return;
    }
    setActiveView('dashboard');
    handleStartStopwatch();
    pushToast('Stopwatch started.', 'sage');
    window.setTimeout(() => {
      document
        .getElementById('stopwatch-widget')
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 80);
  };

  // Habit Counters
  const handleIncrementHabit = (id: string) => {
    setState((prev) => {
      const nextHabits = prev.counterHabits.map((h) => {
        if (h.id !== id) return h;
        const nextVal = h.current + 1;
        if (h.current < h.target && nextVal >= h.target) {
          pushToast(`${h.label} goal reached!`, 'sage');
        }
        return { ...h, current: nextVal };
      });
      return { ...prev, counterHabits: nextHabits };
    });
  };

  const handleDecrementHabit = (id: string) => {
    setState((prev) => ({
      ...prev,
      counterHabits: prev.counterHabits.map((h) =>
        h.id === id ? { ...h, current: Math.max(0, h.current - 1) } : h
      ),
    }));
  };

  const handleAddCounterHabit = (item: Omit<CounterHabit, 'id' | 'current'>) => {
    setState((prev) => ({
      ...prev,
      counterHabits: [
        ...prev.counterHabits,
        { ...item, id: `ch-${Date.now()}`, current: 0 },
      ],
    }));
    pushToast(`Added habit "${item.label}".`, 'sage');
  };

  const handleDeleteCounterHabit = (id: string) => {
    setState((prev) => ({
      ...prev,
      counterHabits: prev.counterHabits.filter((h) => h.id !== id),
    }));
    pushToast('Habit removed.', 'neutral');
  };

  const handleUpdateHabitTarget = (id: string, target: number) => {
    setState((prev) => ({
      ...prev,
      counterHabits: prev.counterHabits.map((h) =>
        h.id === id ? { ...h, target } : h
      ),
    }));
  };

  // Assignments
  const handleAddAssignment = (item: Omit<AssignmentItem, 'id'>) => {
    setState((prev) => ({
      ...prev,
      assignments: [...prev.assignments, { ...item, id: `asg-${Date.now()}` }],
    }));
    pushToast(`Added assignment "${item.title}".`, 'sage');
  };

  const handleCycleAssignmentStatus = (id: string) => {
    const order: AssignmentStatus[] = ['not-started', 'in-progress', 'submitted'];
    setState((prev) => ({
      ...prev,
      assignments: prev.assignments.map((a) => {
        if (a.id !== id) return a;
        const next = order[(order.indexOf(a.status) + 1) % order.length];
        return { ...a, status: next };
      }),
    }));
  };

  const handleDeleteAssignment = (id: string) => {
    setState((prev) => ({
      ...prev,
      assignments: prev.assignments.filter((a) => a.id !== id),
    }));
    pushToast('Assignment removed.', 'neutral');
  };

  // Exams
  const handleAddExam = (item: Omit<ExamItem, 'id'>) => {
    setState((prev) => ({
      ...prev,
      exams: [...prev.exams, { ...item, id: `exam-${Date.now()}` }],
    }));
    pushToast(`Scheduled ${item.subject} exam.`, 'sage');
  };

  const handleUpdateExamPrep = (id: string, prepProgress: number) => {
    setState((prev) => ({
      ...prev,
      exams: prev.exams.map((ex) =>
        ex.id === id ? { ...ex, prepProgress } : ex
      ),
    }));
  };

  const handleDeleteExam = (id: string) => {
    setState((prev) => ({
      ...prev,
      exams: prev.exams.filter((ex) => ex.id !== id),
    }));
    pushToast('Exam removed.', 'neutral');
  };

  // Expenses
  const handleAddExpense = (item: Omit<ExpenseItem, 'id'>) => {
    setState((prev) => ({
      ...prev,
      expenses: [
        { ...item, id: `exp-${Date.now()}`, createdAt: item.createdAt ?? Date.now() },
        ...prev.expenses,
      ],
    }));
    pushToast(`Logged ₹${item.amount} expense.`, 'sage');
  };

  const handleUpdateExpense = (
    id: string,
    updates: Omit<ExpenseItem, 'id' | 'createdAt'>
  ) => {
    setState((prev) => ({
      ...prev,
      expenses: prev.expenses.map((e) =>
        e.id === id ? { ...e, ...updates } : e
      ),
    }));
    pushToast('Expense updated.', 'sage');
  };

  const handleDeleteExpense = (id: string) => {
    setState((prev) => ({
      ...prev,
      expenses: prev.expenses.filter((e) => e.id !== id),
    }));
    pushToast('Expense removed.', 'neutral');
  };

  // Weekly Planner Tasks
  const handleAddWeeklyTask = (task: Omit<WeeklyStudyTask, 'id' | 'completed'>) => {
    setState((prev) => ({
      ...prev,
      weeklyTasks: [
        ...prev.weeklyTasks,
        { ...task, id: `wt-${Date.now()}`, completed: false },
      ],
    }));
    pushToast(`Added "${task.title}" to ${task.day}.`, 'sage');
  };

  const handleToggleWeeklyTask = (id: string) => {
    setState((prev) => ({
      ...prev,
      weeklyTasks: prev.weeklyTasks.map((t) =>
        t.id === id ? { ...t, completed: !t.completed } : t
      ),
    }));
  };

  const handleDeleteWeeklyTask = (id: string) => {
    setState((prev) => ({
      ...prev,
      weeklyTasks: prev.weeklyTasks.filter((t) => t.id !== id),
    }));
  };

  // Checklists & Todos
  const handleToggleCheck = (id: string) => {
    setState((prev) => ({
      ...prev,
      focusChecklist: prev.focusChecklist.map((item) =>
        item.id === id ? { ...item, completed: !item.completed } : item
      ),
    }));
  };

  const handleAddCheck = (
    label: string,
    scope: FocusCheckItem['scope'],
    priority?: PriorityLevel
  ) => {
    setState((prev) => ({
      ...prev,
      focusChecklist: [
        ...prev.focusChecklist,
        { id: `fc-${Date.now()}`, label, completed: false, scope, priority },
      ],
    }));
    pushToast('Added task.', 'sage');
  };

  const handleDeleteCheck = (id: string) => {
    setState((prev) => ({
      ...prev,
      focusChecklist: prev.focusChecklist.filter((i) => i.id !== id),
    }));
  };

  // Sleep Record CRUD (auto-syncs with Burnout Guard logs & hydration sleep window)
  const handleAddSleepRecord = (
    entry: Omit<SleepRecord, 'id' | 'createdAt' | 'durationHours'>
  ) => {
    const durationHours = calculateSleepDurationHours(entry.bedTime, entry.wakeTime);
    const record: SleepRecord = {
      id: `slp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      date: entry.date,
      bedTime: entry.bedTime,
      wakeTime: entry.wakeTime,
      durationHours,
      createdAt: Date.now(),
    };
    setState((prev) => {
      const idx = prev.logs.findIndex((l) => l.date === entry.date);
      const nextLogs =
        idx >= 0
          ? prev.logs.map((l, i) => (i === idx ? { ...l, sleepHours: durationHours } : l))
          : [
              ...prev.logs,
              {
                date: entry.date,
                label: entry.date === todayISO ? 'Today' : entry.date.slice(5),
                studyHours: Number((todayTotalSeconds / 3600).toFixed(1)),
                sleepHours: durationHours,
                breaksTaken: 2,
                moodScore: 3,
                lateNightStudy: false,
                completedHabitIds: [],
              },
            ];
      return {
        ...prev,
        sleepRecords: [record, ...prev.sleepRecords],
        logs: nextLogs,
        hydration: {
          ...prev.hydration,
          sleepStartTime: entry.bedTime,
          sleepEndTime: entry.wakeTime,
        },
      };
    });
    pushToast(`Logged ${durationHours}h sleep record.`, 'sage');
  };

  const handleUpdateSleepRecord = (
    id: string,
    updates: Omit<SleepRecord, 'id' | 'createdAt' | 'durationHours'>
  ) => {
    const durationHours = calculateSleepDurationHours(updates.bedTime, updates.wakeTime);
    setState((prev) => {
      const nextRecords = prev.sleepRecords.map((r) =>
        r.id === id ? { ...r, ...updates, durationHours } : r
      );
      const nextLogs = prev.logs.map((l) =>
        l.date === updates.date ? { ...l, sleepHours: durationHours } : l
      );
      return {
        ...prev,
        sleepRecords: nextRecords,
        logs: nextLogs,
        hydration:
          updates.date === todayISO
            ? {
                ...prev.hydration,
                sleepStartTime: updates.bedTime,
                sleepEndTime: updates.wakeTime,
              }
            : prev.hydration,
      };
    });
    pushToast('Sleep record updated.', 'sage');
  };

  const handleDeleteSleepRecord = (id: string) => {
    setState((prev) => ({
      ...prev,
      sleepRecords: prev.sleepRecords.filter((r) => r.id !== id),
    }));
    pushToast('Sleep record deleted.', 'neutral');
  };

  // Hydration Reminder Actions
  const handleDrinkWater = () => {
    const now = Date.now();
    setHydrationNowMs(now);
    setState((prev) => {
      const baseHydration = resetHydrationIfNewDay(prev.hydration, todayISO);
      const nextCount = baseHydration.todayCount + 1;
      const entry = {
        id: `hyd-${now}-${Math.random().toString(36).slice(2, 5)}`,
        date: todayISO,
        timestamp: now,
        amountMl: baseHydration.glassSizeMl,
      };
      return {
        ...prev,
        hydration: {
          ...baseHydration,
          todayCount: nextCount,
          pausedUntil: null,
          nextReminderAt: baseHydration.enabled
            ? computeNextHydrationReminderMs(baseHydration, now)
            : null,
          history: [entry, ...baseHydration.history].slice(0, 200),
        },
        counterHabits: prev.counterHabits.map((h) =>
          h.icon === 'droplets'
            ? { ...h, current: nextCount, target: baseHydration.dailyGoalGlasses }
            : h
        ),
      };
    });
    pushToast('Water logged — stay hydrated.', 'sage');
  };

  const handleUpdateHydrationSettings = (updates: Partial<HydrationSettings>) => {
    const now = Date.now();
    setHydrationNowMs(now);
    setState((prev) => {
      const merged: HydrationSettings = {
        ...prev.hydration,
        ...updates,
      };
      const needsReschedule =
        updates.enabled !== undefined ||
        updates.intervalPreset !== undefined ||
        updates.customIntervalMinutes !== undefined;
      return {
        ...prev,
        hydration: {
          ...merged,
          nextReminderAt: merged.enabled
            ? needsReschedule || !merged.nextReminderAt
              ? computeNextHydrationReminderMs(merged, now)
              : merged.nextReminderAt
            : null,
        },
        counterHabits:
          updates.dailyGoalGlasses !== undefined
            ? prev.counterHabits.map((h) =>
                h.icon === 'droplets'
                  ? { ...h, target: merged.dailyGoalGlasses }
                  : h
              )
            : prev.counterHabits,
      };
    });
  };

  const handleToggleHydrationPause = () => {
    const now = Date.now();
    setHydrationNowMs(now);
    setState((prev) => {
      const isPaused = Boolean(prev.hydration.pausedUntil && prev.hydration.pausedUntil > now);
      return {
        ...prev,
        hydration: {
          ...prev.hydration,
          pausedUntil: isPaused ? null : now + 60 * 60_000,
          nextReminderAt: isPaused
            ? computeNextHydrationReminderMs(prev.hydration, now)
            : prev.hydration.nextReminderAt,
        },
      };
    });
  };

  const handleRequestNotificationPermission = () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      pushToast('Notifications are not supported in this browser.', 'neutral');
      return;
    }
    void Notification.requestPermission().then((perm) => {
      setNotificationPermission(perm);
      pushToast(
        perm === 'granted'
          ? 'Background water reminders enabled.'
          : 'Notifications blocked — in-app reminders will still show.',
        perm === 'granted' ? 'sage' : 'amber'
      );
    });
  };

  const handleUpdateSleepHours = (rawHours: number) => {
    const clamped = Math.max(0, Math.min(14, Math.round(rawHours * 2) / 2));
    const todayMeta = getTodayMeta();
    setState((prev) => {
      const idx = prev.logs.findIndex((l) => l.date === todayMeta.date);
      if (idx >= 0) {
        return {
          ...prev,
          logs: prev.logs.map((l, i) =>
            i === idx ? { ...l, sleepHours: clamped } : l
          ),
        };
      }
      return {
        ...prev,
        logs: [
          ...prev.logs,
          {
            date: todayMeta.date,
            label: todayMeta.label,
            studyHours: Number((todayTotalSeconds / 3600).toFixed(1)),
            sleepHours: clamped,
            breaksTaken: 2,
            moodScore: 3,
            lateNightStudy: false,
            completedHabitIds: [],
          },
        ],
      };
    });
  };

  // Wellness logs & Recovery Plan
  const handleSaveDailyLog = (entry: Omit<DailyLog, 'date' | 'label'>) => {
    const todayMeta = getTodayMeta();
    setState((prev) => {
      const idx = prev.logs.findIndex((l) => l.date === todayMeta.date);
      const nextLog: DailyLog = { date: todayMeta.date, label: todayMeta.label, ...entry };
      const nextLogs =
        idx >= 0
          ? prev.logs.map((l, i) => (i === idx ? nextLog : l))
          : [...prev.logs, nextLog];
      return { ...prev, logs: nextLogs };
    });
    pushToast('Burnout Guard check-in updated.', 'sage');
  };

  const handleToggleRecoveryBlock = (id: string) => {
    setState((prev) => ({
      ...prev,
      recoveryPlan: prev.recoveryPlan.map((b) =>
        b.id === id ? { ...b, completed: !b.completed } : b
      ),
    }));
  };

  const handleRegenerateRecovery = () => {
    const nextPlan = generateAdaptivePlan(assessment);
    setState((prev) => ({ ...prev, recoveryPlan: nextPlan }));
    pushToast('Recovery plan re-adapted to your burnout score.', 'sage');
  };

  const handleResetDemoData = () => {
    const fresh = resetPlannerState();
    setState(fresh);
    pushToast('Workspace restored to default sample planner.', 'neutral');
  };

  // Date & Greeting Header Info
  const nowDate = new Date();
  const greeting = getGreeting(nowDate);
  const fullDateLabel = nowDate.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  // Shared Left-Column Notion Quick Actions + Navigation Panel
  const renderSidebarWidgets = () => (
    <div className="space-y-4">
      {/* Quick Actions */}
      <section className="notion-card rounded-xl p-3.5 space-y-2">
        <p className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[#9E9B93] px-1">
          Quick Actions
        </p>
        <div className="flex flex-col gap-1">
          <button
            type="button"
            onClick={() => setQuickCreate('assignment')}
            className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs text-[#E8E4DA] hover:bg-[#2A2A2A] transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-[#A7C99C]" />
            <span>New Assignment</span>
          </button>
          <button
            type="button"
            onClick={() => setQuickCreate('exam')}
            className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs text-[#E8E4DA] hover:bg-[#2A2A2A] transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-[#F3DFAD]" />
            <span>New Exam</span>
          </button>
          <button
            type="button"
            onClick={() => setQuickCreate('habit')}
            className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs text-[#E8E4DA] hover:bg-[#2A2A2A] transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-[#D6CCF5]" />
            <span>New Habit</span>
          </button>
          <button
            type="button"
            onClick={() => setQuickCreate('expense')}
            className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs text-[#E8E4DA] hover:bg-[#2A2A2A] transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-[#C3DDF5]" />
            <span>New Expense</span>
          </button>
          <button
            type="button"
            onClick={handleQuickStartStopwatch}
            className="w-full mt-1 flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs font-semibold bg-[#244D36] hover:bg-[#2E6245] text-[#F2EFE9] border border-[#A7C99C]/25 transition-colors cursor-pointer"
          >
            <Timer className="w-3.5 h-3.5 text-[#A7C99C]" />
            <span>
              {state.activeStopwatch.running ? 'Open Active Session' : 'Start Study Timer'}
            </span>
          </button>
        </div>
      </section>

      {/* Navigation */}
      <nav
        aria-label="Student planner navigation"
        className="notion-card rounded-xl p-3 space-y-1.5"
      >
        <p className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[#9E9B93] px-1.5 pb-0.5">
          Navigation
        </p>
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveView(item.id);
                setMobileMenuOpen(false);
              }}
              className={`w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-[12.5px] transition-colors cursor-pointer ${
                active
                  ? 'bg-[#2E2E2E] text-[#F2EFE9] font-medium'
                  : 'text-[#B5B1A7] hover:bg-[#2A2A2A] hover:text-[#F2EFE9]'
              }`}
            >
              <Icon
                className={`w-3.5 h-3.5 shrink-0 ${
                  active ? 'text-[#A7C99C]' : 'text-[#8E8A82]'
                }`}
              />
              <span className="truncate flex-1 text-left">{item.label}</span>
              {item.id === 'friends' && friendsSync.incomingRequests.length > 0 && (
                <span className="px-1.5 py-0.5 rounded bg-[#244D36] text-[#A7C99C] text-[10px] font-mono tabular-nums">
                  {friendsSync.incomingRequests.length}
                </span>
              )}
            </button>
          );
        })}

        <div className="pt-2 mt-2 border-t border-white/[0.07]">
          <button
            type="button"
            onClick={handleResetDemoData}
            className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[11.5px] text-[#8E8A82] hover:text-[#E8E4DA] hover:bg-[#2A2A2A] cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset sample data</span>
          </button>
        </div>
      </nav>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#191919] text-[#F2EFE9]">
      {/* Compact Notion Top Breadcrumb Bar */}
      <header className="sticky top-0 z-30 h-11 bg-[#191919]/92 backdrop-blur-md border-b border-white/[0.06] px-4 sm:px-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            aria-label="Open planner navigation menu"
            onClick={() => setMobileMenuOpen(true)}
            className="lg:hidden p-1.5 -ml-1.5 rounded text-[#C8C4BA] hover:bg-white/[0.06] cursor-pointer"
          >
            <Menu className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setActiveView('dashboard')}
            className="inline-flex items-center gap-2 text-xs text-[#E8E4DA] hover:text-white cursor-pointer whitespace-nowrap"
          >
            <Leaf className="w-3.5 h-3.5 text-[#A7C99C]" />
            <span className="font-medium">PULSE</span>
          </button>
          <span aria-hidden="true" className="text-[#5C5A54] text-xs">/</span>
          <span className="text-xs text-[#9E9B93] truncate">
            {NAV_ITEMS.find((n) => n.id === activeView)?.label}
          </span>
        </div>

        <div className="flex items-center gap-3 text-[11.5px] text-[#9E9B93] shrink-0">
          <span className="hidden sm:inline font-mono tabular-nums">
            {fullDateLabel}
          </span>
          <button
            type="button"
            onClick={handleQuickStartStopwatch}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#244D36] hover:bg-[#2E6245] text-[#F2EFE9] text-[11px] font-medium cursor-pointer whitespace-nowrap tabular-nums"
          >
            <Timer className="w-3 h-3 text-[#A7C99C]" />
            <span>
              {state.activeStopwatch.running || todayTotalMs > 0
                ? formatStopwatchHMS(todayTotalMs)
                : 'Study Timer'}
            </span>
          </button>
        </div>
      </header>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="absolute inset-0 bg-black/70"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[84vw] bg-[#1C1C1C] border-r border-white/[0.1] p-4 overflow-y-auto h-full space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-white/[0.08]">
              <span className="inline-flex items-center gap-2 text-sm font-semibold text-[#F2EFE9]">
                <Leaf className="w-4 h-4 text-[#A7C99C]" />
                PULSE Planner
              </span>
              <button
                type="button"
                aria-label="Close navigation menu"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 rounded text-[#9E9B93] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {renderSidebarWidgets()}
          </aside>
        </div>
      )}

      {/* Wide Botanical Cover Image */}
      <div className="relative w-full h-[160px] sm:h-[205px] overflow-hidden border-b border-white/[0.07]">
        {!coverFailed ? (
          <img
            src={COVER_PHOTO}
            alt="Dense tropical green monstera and fern leaves"
            referrerPolicy="no-referrer"
            onError={() => setCoverFailed(true)}
            className="w-full h-full object-cover object-center"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-[#1C2E24] via-[#244D36] to-[#19241D]" />
        )}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#191919] via-[#191919]/18 to-transparent"
        />
      </div>

      {/* Main Container */}
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 pb-16">
        {/* Notion Page Icon + Title Header */}
        <div className="-mt-8 relative z-10 mb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <div className="w-14 h-14 rounded-xl bg-[#222222] border border-white/[0.12] flex items-center justify-center shadow-lg">
              <Leaf className="w-7 h-7 text-[#A7C99C]" />
            </div>
            <h1
              className="text-2xl sm:text-[32px] font-medium tracking-[-0.02em] text-[#F2EFE9] leading-tight pt-1"
              style={{ fontFamily: 'var(--font-serif)' }}
            >
              PULSE — Ultimate Student Planner
            </h1>
            <p className="text-[13.5px] text-[#A8A49B]">
              Your personal space to study, organize and grow.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#9E9B93] sm:pb-1">
            <span className="text-[#E8E4DA] font-medium">{greeting}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{fullDateLabel}</span>
            <span aria-hidden="true" className="hidden sm:inline">·</span>
            <span className="text-[#A7C99C] font-mono tabular-nums">
              {formatDurationHuman(todayTotalSeconds)} studied today
            </span>
          </div>
        </div>

        {/* Active View Content */}
        <div key={activeView} className="animate-view-fade">
          {activeView === 'dashboard' ? (
            <PlannerDashboard
              state={state}
              todayISO={todayISO}
              burnoutScore={assessment.score}
              burnoutLabel={assessment.levelLabel}
              todaySleepHours={todaySleepHours}
              elapsedMs={elapsedMs}
              todayTotalMs={todayTotalMs}
              todaySessionsCount={todaySessionsCount}
              onNavigate={setActiveView}
              onToggleCheck={handleToggleCheck}
              onAddCheck={(label, scope) => handleAddCheck(label, scope)}
              onIncrementHabit={handleIncrementHabit}
              onDecrementHabit={handleDecrementHabit}
              onCycleAssignmentStatus={handleCycleAssignmentStatus}
              onUpdateSleepHours={handleUpdateSleepHours}
              onSelectStopwatchSubject={handleSelectStopwatchSubject}
              onStartOrResumeStopwatch={handleResumeStopwatch}
              onPauseStopwatch={handlePauseStopwatch}
              onLockInCommit={handleLockInCommit}
              renderSidebarWidgets={renderSidebarWidgets}
              weeklyGraphSection={
                <WeeklyStudyGraphCard
                  sessions={state.studySessions}
                  todayISO={todayISO}
                  liveElapsedMs={elapsedMs}
                  onOpenAnalytics={() => setActiveView('analytics')}
                />
              }
              hydrationCard={
                <HydrationDashboardCard
                  hydration={state.hydration}
                  nowMs={hydrationNowMs}
                  notificationPermission={notificationPermission}
                  onDrinkWater={handleDrinkWater}
                  onUpdateSettings={handleUpdateHydrationSettings}
                  onTogglePause={handleToggleHydrationPause}
                  onRequestNotificationPermission={handleRequestNotificationPermission}
                />
              }
              friendsSection={
                <FriendsSection
                  signedIn={Boolean(friendsSync.user)}
                  signingIn={friendsSync.signingIn}
                  friends={friendsSync.friends}
                  incomingCount={friendsSync.incomingRequests.length}
                  myFriendCode={friendsSync.profile?.friendCode ?? null}
                  error={friendsSync.error}
                  onSignIn={() => void friendsSync.signInWithGoogle()}
                  onOpenShareView={() => setActiveView('friends')}
                  onSearchFriend={friendsSync.searchFriend}
                  onSendRequest={friendsSync.sendRequestTo}
                  onRemoveFriend={friendsSync.removeFriend}
                />
              }
            />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              <div className="hidden lg:block lg:col-span-3">
                {renderSidebarWidgets()}
              </div>
              <div className="lg:col-span-9 min-w-0">
                {activeView === 'subjects' && (
                  <MySubjectsView
                    subjects={state.customSubjects}
                    sessions={state.studySessions}
                    stopwatch={state.activeStopwatch}
                    elapsedMs={elapsedMs}
                    onAddSubject={handleAddSubject}
                    onRenameSubject={handleRenameSubject}
                    onDeleteSubject={handleDeleteSubject}
                    onStartSubjectStopwatch={handleStartSubjectStopwatch}
                    onPauseStopwatch={handlePauseStopwatch}
                    onResumeStopwatch={handleResumeStopwatch}
                    onEndSession={handleStopAndSaveSession}
                    onOpenLockIn={handleOpenLockIn}
                  />
                )}
                {activeView === 'analytics' && (
                  <TodayStudyAnalyticsView
                    customSubjects={state.customSubjects}
                    sessions={state.studySessions}
                    stopwatch={state.activeStopwatch}
                    elapsedMs={elapsedMs}
                    todayTotalMs={todayTotalMs}
                    todayISO={todayISO}
                    onSelectSubject={handleSelectStopwatchSubject}
                    onStartOrResume={handleResumeStopwatch}
                    onPause={handlePauseStopwatch}
                    onLockInCommit={handleLockInCommit}
                    onOpenSubjects={() => setActiveView('subjects')}
                  />
                )}
                {activeView === 'assignments' && (
                  <AssignmentTrackerView
                    assignments={state.assignments}
                    customSubjects={state.customSubjects}
                    onAdd={handleAddAssignment}
                    onCycleStatus={handleCycleAssignmentStatus}
                    onDelete={handleDeleteAssignment}
                    onOpenSubjects={() => setActiveView('subjects')}
                  />
                )}
                {activeView === 'exams' && (
                  <ExamTrackerView
                    exams={state.exams}
                    customSubjects={state.customSubjects}
                    onAdd={handleAddExam}
                    onUpdatePrep={handleUpdateExamPrep}
                    onDelete={handleDeleteExam}
                    onOpenSubjects={() => setActiveView('subjects')}
                  />
                )}
                {activeView === 'study-planner' && (
                  <WeeklyStudyPlannerView
                    tasks={state.weeklyTasks}
                    customSubjects={state.customSubjects}
                    onAddTask={handleAddWeeklyTask}
                    onToggleTask={handleToggleWeeklyTask}
                    onDeleteTask={handleDeleteWeeklyTask}
                    onOpenSubjects={() => setActiveView('subjects')}
                  />
                )}
                {activeView === 'todos' && (
                  <TodoListView
                    items={state.focusChecklist}
                    onToggle={handleToggleCheck}
                    onAdd={handleAddCheck}
                    onDelete={handleDeleteCheck}
                  />
                )}
                {activeView === 'expenses' && (
                  <ExpenseManagerView
                    expenses={state.expenses}
                    monthlyBudget={state.monthlyBudget}
                    onUpdateBudget={(monthlyBudget) => {
                      setState((prev) => ({ ...prev, monthlyBudget }));
                      pushToast('Monthly budget updated.', 'sage');
                    }}
                    onAddExpense={handleAddExpense}
                    onUpdateExpense={handleUpdateExpense}
                    onDeleteExpense={handleDeleteExpense}
                  />
                )}
                {activeView === 'habits' && (
                  <HabitTrackerFullView
                    counterHabits={state.counterHabits}
                    logs={state.logs}
                    onIncrement={handleIncrementHabit}
                    onDecrement={handleDecrementHabit}
                    onDelete={handleDeleteCounterHabit}
                    onAdd={handleAddCounterHabit}
                    onUpdateTarget={handleUpdateHabitTarget}
                    onSaveDailyLog={handleSaveDailyLog}
                  />
                )}
                {activeView === 'sleep' && (
                  <SleepTrackerView
                    records={state.sleepRecords}
                    todayISO={todayISO}
                    onAddRecord={handleAddSleepRecord}
                    onUpdateRecord={handleUpdateSleepRecord}
                    onDeleteRecord={handleDeleteSleepRecord}
                  />
                )}
                {activeView === 'burnout' && (
                  <BurnoutGuardNotionView
                    logs={state.logs}
                    habits={state.habits}
                    assessment={assessment}
                  />
                )}
                {activeView === 'recovery' && (
                  <RecoveryPlannerNotionView
                    assessment={assessment}
                    blocks={state.recoveryPlan}
                    onToggleBlock={handleToggleRecoveryBlock}
                    onRegenerate={handleRegenerateRecovery}
                  />
                )}
                {activeView === 'friends' && (
                  <ShareAccountView
                    authReady={friendsSync.authReady}
                    signedIn={Boolean(friendsSync.user)}
                    signingIn={friendsSync.signingIn}
                    loading={friendsSync.loading}
                    profile={friendsSync.profile}
                    friends={friendsSync.friends}
                    incomingRequests={friendsSync.incomingRequests}
                    outgoingRequests={friendsSync.outgoingRequests}
                    pendingInviteCode={friendsSync.pendingInviteCode}
                    error={friendsSync.error}
                    onClearPendingInvite={friendsSync.clearPendingInvite}
                    onSignIn={() => void friendsSync.signInWithGoogle()}
                    onSignOut={() => void friendsSync.signOutAccount()}
                    onUpdateProfile={friendsSync.updateProfile}
                    onSearchFriend={friendsSync.searchFriend}
                    onSendRequest={friendsSync.sendRequestTo}
                    onAcceptRequest={friendsSync.acceptRequest}
                    onRejectRequest={friendsSync.rejectRequest}
                    onCancelRequest={friendsSync.cancelRequest}
                    onRemoveFriend={friendsSync.removeFriend}
                    onToast={pushToast}
                  />
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Quick Create Modal */}
      <QuickCreateModal
        kind={quickCreate}
        customSubjects={state.customSubjects}
        onClose={() => setQuickCreate(null)}
        onAddAssignment={handleAddAssignment}
        onAddExam={handleAddExam}
        onAddCounterHabit={handleAddCounterHabit}
        onAddExpense={handleAddExpense}
      />

      {/* Lock In Distraction-Free Study Mode */}
      <LockInOverlay
        stopwatch={state.activeStopwatch}
        elapsedMs={elapsedMs}
        todayTotalMs={todayTotalMs}
        onPause={handlePauseStopwatch}
        onResume={handleResumeStopwatch}
        onEndSession={handleStopAndSaveSession}
        onMinimize={handleMinimizeLockIn}
      />

      {/* Toasts */}
      <ToastHost toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
