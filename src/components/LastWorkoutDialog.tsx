/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Dumbbell, X } from 'lucide-react';
import { Athlete, Exercise, LogEntry } from '../types';
import { getAthleteStyle } from '../services/athleteStyles';
import { findCatalogItem } from '../services/exerciseCatalog';
import { PastWorkout } from '../services/workouts';

interface LastWorkoutDialogProps {
  workouts: PastWorkout[];
  athletes: Athlete[];
  exercises: Exercise[];
  formatDate: (date: string) => string;
  onClose: () => void;
}

const formatResult = (log: LogEntry) => `${log.weight > 0 ? `${log.weight} кг × ` : ''}${log.reps} × ${log.sets}`;

const openModal = (dialog: HTMLDialogElement | null) => {
  if (dialog && !dialog.open) dialog.showModal();
};

export default function LastWorkoutDialog({ workouts, athletes, exercises, formatDate, onClose }: LastWorkoutDialogProps) {
  return (
    <dialog
      ref={openModal}
      aria-label="Прошлая тренировка"
      onClose={onClose}
      onClick={e => {
        // The content fills the dialog, so a click on the dialog itself is one on the backdrop
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-x-0 top-auto bottom-0 sm:inset-0 sm:m-auto w-full max-w-full sm:max-w-md h-fit max-h-[75dvh] overflow-y-auto overscroll-contain bg-card-dark text-white border border-border-dark rounded-t-2xl sm:rounded-2xl backdrop:bg-black/70"
    >
      <div className="px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <div className="sticky top-0 bg-card-dark flex items-center justify-between py-2">
          <h3 className="text-lg font-black">Прошлая тренировка</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть"
            className="w-11 h-11 -mr-2 flex items-center justify-center text-gray-400 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-5">
          {workouts.map(workout => (
            <section key={workout.date}>
              <p className="text-sm text-gray-400">
                {athletes.filter(a => workout.athleteIds.includes(a.id)).map(a => a.name).join(', ')} · {formatDate(workout.date)}
              </p>
              <ul className="divide-y divide-border-dark">
                {[...new Set(workout.logs.map(log => log.exerciseId))].map(exerciseId => {
                  const exercise = exercises.find(ex => ex.id === exerciseId);
                  const item = exercise && findCatalogItem(exercise);
                  return (
                    <li key={exerciseId} className="flex items-center gap-3 py-2.5">
                      {item ? (
                        <img src={item.image} alt="" className="w-12 h-12 rounded-lg object-cover shrink-0" />
                      ) : (
                        <span className="w-12 h-12 rounded-lg bg-input-dark flex items-center justify-center shrink-0">
                          <Dumbbell className="h-5 w-5 text-gray-600" />
                        </span>
                      )}
                      <div className="min-w-0">
                        <p className="text-sm font-bold leading-tight break-words">{exercise?.name ?? 'Упражнение'}</p>
                        <div className="flex flex-wrap gap-x-4 mt-1">
                          {athletes.map(athlete =>
                            workout.logs
                              .filter(log => log.exerciseId === exerciseId && log.athleteId === athlete.id)
                              .map(log => (
                                <span key={log.id} className="inline-flex items-center gap-1.5 text-sm text-gray-300 whitespace-nowrap">
                                  <span className={`w-2 h-2 rounded-full ${getAthleteStyle(athlete.id).solid}`} />
                                  {workout.athleteIds.length > 1 && <span className="sr-only">{athlete.name}: </span>}
                                  {formatResult(log)}
                                </span>
                              )),
                          )}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </dialog>
  );
}
