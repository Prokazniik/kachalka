/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { LogEntry } from '../types';

// One date can hold several workouts, each with its own athletes. An athlete is in one of them at most,
// so rows sharing a workoutId form a workout, and workouts sharing an athlete are the same one.
export function getAthleteGroups(logs: LogEntry[], date: string): string[][] {
  const byWorkout = new Map<string, Set<string>>();
  logs
    .filter(log => log.date === date)
    .forEach(log => byWorkout.set(log.workoutId, (byWorkout.get(log.workoutId) ?? new Set()).add(log.athleteId)));

  return [...byWorkout.values()].reduce<string[][]>((groups, athletes) => {
    const own = [...athletes];
    const overlapping = groups.filter(group => group.some(id => athletes.has(id)));
    const rest = groups.filter(group => !overlapping.includes(group));
    return [...rest, [...new Set([...overlapping.flat(), ...own])]];
  }, []);
}
