import type { PulseState } from '../types/pulse';
import { createEmptyState } from './seedData';

const STORAGE_KEY = 'pulse_wellness_state_v1';

export function loadPulseState(): PulseState | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PulseState;
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.habits)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function savePulseState(state: PulseState): void {
  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        ...state,
        lastUpdated: new Date().toISOString(),
      })
    );
  } catch {
    // Gracefully ignore storage quota / privacy mode errors
  }
}

export function clearPulseState(): PulseState {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
  return createEmptyState();
}
