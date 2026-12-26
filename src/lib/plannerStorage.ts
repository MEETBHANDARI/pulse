import type { PlannerState } from '../types/planner';
import type { PulseState } from '../types/pulse';
import { getTodayISO } from './plannerHelpers';
import { createInitialPlannerState } from './plannerSeed';
import { resetHydrationIfNewDay } from './studyExtras';

const PLANNER_KEY = 'pulse_planner_workspace_v2';
const LEGACY_KEY = 'pulse_wellness_state_v1';

export function loadPlannerState(): PlannerState {
  try {
    const raw = window.localStorage.getItem(PLANNER_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PlannerState>;
      if (parsed && typeof parsed === 'object' && Array.isArray(parsed.counterHabits)) {
        const defaults = createInitialPlannerState();
        const customSubjects = Array.isArray(parsed.customSubjects)
          ? parsed.customSubjects
          : [];
        const allowedNames = new Set(
          customSubjects.map((s) => s.name.trim().toLowerCase()).filter(Boolean)
        );
        const hydrationMerged =
          parsed.hydration && typeof parsed.hydration === 'object'
            ? resetHydrationIfNewDay(
                {
                  ...defaults.hydration,
                  ...parsed.hydration,
                  history: Array.isArray(parsed.hydration.history)
                    ? parsed.hydration.history
                    : [],
                },
                getTodayISO()
              )
            : defaults.hydration;

        return {
          ...defaults,
          ...parsed,
          customSubjects,
          assignments: Array.isArray(parsed.assignments)
            ? parsed.assignments.filter((a) =>
                allowedNames.has((a.subject ?? '').trim().toLowerCase())
              )
            : [],
          exams: Array.isArray(parsed.exams)
            ? parsed.exams.filter((e) =>
                allowedNames.has((e.subject ?? '').trim().toLowerCase())
              )
            : [],
          weeklyTasks: Array.isArray(parsed.weeklyTasks)
            ? parsed.weeklyTasks.filter((t) =>
                allowedNames.has((t.subject ?? '').trim().toLowerCase())
              )
            : [],
          studySessions: Array.isArray(parsed.studySessions)
            ? parsed.studySessions
            : [],
          sleepRecords: Array.isArray(parsed.sleepRecords)
            ? parsed.sleepRecords
            : [],
          hydration: hydrationMerged,
          activeStopwatch:
            parsed.activeStopwatch && typeof parsed.activeStopwatch === 'object'
              ? {
                  ...defaults.activeStopwatch,
                  ...parsed.activeStopwatch,
                }
              : defaults.activeStopwatch,
          expenses: Array.isArray(parsed.expenses)
            ? parsed.expenses.map((exp, idx) => ({
                ...exp,
                createdAt: exp.createdAt ?? idx,
              }))
            : defaults.expenses,
        };
      }
    }

    // Preserve any existing PULSE v1 wellness logs & habits gracefully!
    const seed = createInitialPlannerState();
    const legacyRaw = window.localStorage.getItem(LEGACY_KEY);
    if (legacyRaw) {
      const legacy = JSON.parse(legacyRaw) as PulseState;
      if (legacy && Array.isArray(legacy.logs) && legacy.logs.length > 0) {
        return {
          ...seed,
          logs: legacy.logs,
          habits: Array.isArray(legacy.habits) && legacy.habits.length > 0 ? legacy.habits : seed.habits,
          recoveryPlan:
            Array.isArray(legacy.recoveryPlan) && legacy.recoveryPlan.length > 0
              ? legacy.recoveryPlan
              : seed.recoveryPlan,
        };
      }
    }

    return seed;
  } catch {
    return createInitialPlannerState();
  }
}

export function savePlannerState(state: PlannerState): void {
  try {
    window.localStorage.setItem(
      PLANNER_KEY,
      JSON.stringify({
        ...state,
        lastUpdated: new Date().toISOString(),
      })
    );
  } catch {
    // Gracefully ignore quota / private mode errors
  }
}

export function resetPlannerState(): PlannerState {
  try {
    window.localStorage.removeItem(PLANNER_KEY);
  } catch {
    // Ignore storage errors
  }
  return createInitialPlannerState();
}
