/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// Unsaved workouts kept on this device, one per date, so that a reload or a tab switch loses nothing.

export interface SetInput {
  weight: number;
  reps: number;
  sets: number;
}

export interface WorkoutSession {
  step: 'pick' | 'log';
  athleteIds?: string[]; // Missing in sessions saved before athletes could be picked
  exerciseIds: string[]; // In the order they were picked
  inputs: Record<string, SetInput>; // Only values the coach changed, keyed by `${exerciseId}_${athleteId}`
  knownLogKeys?: string[]; // Saved rows this screen has shown; only these may be removed on save
  saved: boolean;
  touchedOn: string; // YYYY-MM-DD
}

export interface SessionState {
  activeDate: string | null;
  sessions: Record<string, WorkoutSession>;
}

const STORAGE_KEY = 'gym_tracker_sessions_v1';
const KEEP_DAYS = 7;

export function toLocalDateString(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function loadSessionState(): SessionState {
  try {
    const parsed: SessionState = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (!parsed?.sessions) return { activeDate: null, sessions: {} };

    const today = toLocalDateString(new Date());
    const oldest = new Date();
    oldest.setDate(oldest.getDate() - KEEP_DAYS);
    const cutoff = toLocalDateString(oldest);

    const sessions = Object.fromEntries(
      Object.entries(parsed.sessions).filter(([, s]) => s.touchedOn >= cutoff)
    );
    // Reopen a workout automatically only on the day it was last touched
    const active = parsed.activeDate ? sessions[parsed.activeDate] : undefined;
    return {
      activeDate: active?.touchedOn === today ? parsed.activeDate : null,
      sessions,
    };
  } catch (e) {
    console.error('Error parsing saved sessions', e);
    return { activeDate: null, sessions: {} };
  }
}

export function saveSessionState(state: SessionState) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}
