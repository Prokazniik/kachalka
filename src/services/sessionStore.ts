/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// Unsaved workouts kept on this device, so that a reload or a tab switch loses nothing.

export interface SetInput {
  weight: number;
  reps: number;
  sets: number;
}

export interface WorkoutSession {
  step: 'pick' | 'log';
  date: string; // YYYY-MM-DD
  athleteIds: string[]; // Fixed when the workout starts
  exerciseIds: string[]; // In the order they were picked
  inputs: Record<string, SetInput>; // Only values the coach changed, keyed by `${exerciseId}_${athleteId}`
  knownLogKeys?: string[]; // Saved rows this screen has shown; only these may be removed on save
  saved: boolean;
  touchedOn: string; // YYYY-MM-DD
}

export interface SessionState {
  activeKey: string | null;
  sessions: Record<string, WorkoutSession>; // Keyed by date and athletes, see getSessionKey
}

const STORAGE_KEY = 'gym_tracker_sessions_v2';
const OLD_STORAGE_KEY = 'gym_tracker_sessions_v1';
const KEEP_DAYS = 7;

export const getSessionKey = (date: string, athleteIds: string[]) => `${date}_${[...athleteIds].sort().join('-')}`;

export function toLocalDateString(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

// Earlier versions kept one workout per date, keyed by that date
function convertOldState(): SessionState | null {
  const old = JSON.parse(localStorage.getItem(OLD_STORAGE_KEY) || 'null');
  if (!old?.sessions) return null;
  const sessions = Object.entries<any>(old.sessions).map(([date, s]) => {
    const athleteIds: string[] = s.athleteIds ?? ['petya', 'roma'];
    return [getSessionKey(date, athleteIds), { ...s, date, athleteIds }] as const;
  });
  return {
    activeKey: sessions.find(([, s]) => s.date === old.activeDate)?.[0] ?? null,
    sessions: Object.fromEntries(sessions),
  };
}

export function loadSessionState(): SessionState {
  try {
    const parsed: SessionState | null = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null') ?? convertOldState();
    if (!parsed?.sessions) return { activeKey: null, sessions: {} };

    const today = toLocalDateString(new Date());
    const oldest = new Date();
    oldest.setDate(oldest.getDate() - KEEP_DAYS);
    const cutoff = toLocalDateString(oldest);

    const sessions = Object.fromEntries(
      Object.entries(parsed.sessions).filter(([, s]) => s.touchedOn >= cutoff)
    );
    // Reopen a workout automatically only on the day it was last touched
    const active = parsed.activeKey ? sessions[parsed.activeKey] : undefined;
    return {
      activeKey: active?.touchedOn === today ? parsed.activeKey : null,
      sessions,
    };
  } catch (e) {
    console.error('Error parsing saved sessions', e);
    return { activeKey: null, sessions: {} };
  }
}

export function saveSessionState(state: SessionState) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}
