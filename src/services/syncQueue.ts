/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Athlete, ClosedExercise, Exercise, LogEntry, Workout } from '../types';

export interface AppData {
  athletes: Athlete[];
  exercises: Exercise[];
  workouts: Workout[];
  logs: LogEntry[];
  closed: ClosedExercise[];
  paidWorkouts: string[];
}

export interface PaySession {
  sessionKey: string; // `${date}_${athleteId}`
  date: string;
  athleteId: string;
  amount: number;
  paid?: boolean; // Absent when the workout was only logged: the payment mark then stays as it is
}

// One edit made on this device. Only edits travel to the sheet, never the whole state,
// so two phones cannot overwrite each other. Applying the same change twice is harmless.
export interface Change {
  id: string;
  saveLogs: LogEntry[];
  removeLogs: Pick<LogEntry, 'date' | 'athleteId' | 'exerciseId'>[];
  addExercises: Exercise[];
  closed: { athleteId: string; exerciseId: string; closedAt: string | null }[]; // null reopens
  sessions: PaySession[];
}

// A deleted exercise is a row in the Closed sheet with this in place of an athlete. Its past results
// stay readable, it can be brought back, and every version of the sheet's script supports it.
export const DELETED_MARK = '_deleted';

let counter = 0;
export function createChange(parts: Partial<Omit<Change, 'id'>>): Change {
  return {
    id: `${Date.now()}_${counter++}_${Math.random().toString(36).slice(2, 8)}`,
    saveLogs: [],
    removeLogs: [],
    addExercises: [],
    closed: [],
    sessions: [],
    ...parts,
  };
}

export const logKey = (log: Pick<LogEntry, 'date' | 'athleteId' | 'exerciseId'>) =>
  `${log.date}|${log.athleteId}|${log.exerciseId}`;

export function applyChange<T extends Omit<AppData, 'athletes'>>(data: T, change: Change): T {
  const touchedLogs = new Set([...change.saveLogs, ...change.removeLogs].map(logKey));
  const knownExercises = new Set(data.exercises.map(ex => ex.id));
  const touchedClosed = new Set(change.closed.map(c => `${c.athleteId}|${c.exerciseId}`));
  const paid = new Set(data.paidWorkouts);
  change.sessions.forEach(s => {
    if (s.paid === true) paid.add(s.sessionKey);
    if (s.paid === false) paid.delete(s.sessionKey);
  });

  return {
    ...data,
    logs: [...data.logs.filter(log => !touchedLogs.has(logKey(log))), ...change.saveLogs],
    exercises: [...data.exercises, ...change.addExercises.filter(ex => !knownExercises.has(ex.id))],
    closed: [
      ...data.closed.filter(c => !touchedClosed.has(`${c.athleteId}|${c.exerciseId}`)),
      ...change.closed.flatMap(({ closedAt, ...c }) => (closedAt ? [{ ...c, closedAt }] : [])),
    ],
    paidWorkouts: [...paid],
  };
}

// Compares a date's rows as this device showed them with what the user saved.
// Untouched rows are left out, so someone else's newer value for them survives. Only rows in
// `removableKeys` can be removed: a row added from another phone was never on this screen.
export function diffLogs(shown: LogEntry[], saved: LogEntry[], removableKeys: string[]): Pick<Change, 'saveLogs' | 'removeLogs'> {
  const before = new Map(shown.map(log => [logKey(log), log]));
  const after = new Set(saved.map(logKey));
  return {
    saveLogs: saved.filter(log => {
      const old = before.get(logKey(log));
      return !old || old.weight !== log.weight || old.reps !== log.reps || old.sets !== log.sets;
    }),
    removeLogs: shown
      .filter(log => !after.has(logKey(log)) && removableKeys.includes(logKey(log)))
      .map(({ date, athleteId, exerciseId }) => ({ date, athleteId, exerciseId })),
  };
}

// ---------- Changes waiting to be sent, kept on the device ----------

const STORAGE_KEY = 'gym_tracker_pending_changes_v1';

export function getPending(): Change[] {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
  } catch (e) {
    console.error('Error parsing pending changes', e);
    return [];
  }
}

export function addPending(change: Change) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify([...getPending(), change]));
}

export function removePending(id: string) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(getPending().filter(c => c.id !== id)));
}

// Google serves reads with a short delay, so a change sent moments ago may be missing from them
const RECENT_MS = 60_000;
let recent: { sentAt: number; change: Change }[] = [];

export function markSent(change: Change) {
  recent = [...recent, { sentAt: Date.now(), change }];
}

export function withLocalChanges<T extends Omit<AppData, 'athletes'>>(data: T): T {
  recent = recent.filter(r => Date.now() - r.sentAt < RECENT_MS);
  return [...recent.map(r => r.change), ...getPending()].reduce(applyChange, data);
}
