/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Dumbbell, Trash2, Undo2 } from 'lucide-react';
import { Exercise, LogEntry } from '../types';
import { findCatalogItem } from '../services/exerciseCatalog';

interface ExerciseManagerProps {
  exercises: Exercise[];
  logs: LogEntry[];
  deletedIds: string[];
  onSetDeleted: (exerciseId: string, deleted: boolean) => void;
}

export default function ExerciseManager({ exercises, logs, deletedIds, onSetDeleted }: ExerciseManagerProps) {
  const [confirmingId, setConfirmingId] = useState<string | null>(null);

  const describe = (ex: Exercise) => {
    const days = new Set(logs.filter(log => log.exerciseId === ex.id).map(log => log.date)).size;
    return days === 0 ? 'Ещё не делали' : `Дней с упражнением: ${days}`;
  };

  const renderRow = (ex: Exercise, isDeleted: boolean) => {
    const item = findCatalogItem(ex);
    const isConfirming = confirmingId === ex.id;
    return (
      <li key={ex.id} className="flex items-center gap-3 py-2">
        {item ? (
          <img src={item.image} alt="" loading="lazy" className={`w-11 h-11 rounded-lg object-cover shrink-0 ${isDeleted ? 'opacity-40' : ''}`} />
        ) : (
          <span className="w-11 h-11 rounded-lg bg-input-dark flex items-center justify-center shrink-0">
            <Dumbbell className="h-5 w-5 text-gray-600" />
          </span>
        )}
        <div className="flex-1 min-w-0">
          <p className={`text-sm font-bold leading-tight break-words ${isDeleted ? 'text-gray-500' : 'text-white'}`}>{ex.name}</p>
          <p className="text-xs text-gray-500">{describe(ex)}</p>
        </div>
        {isDeleted ? (
          <button
            type="button"
            onClick={() => onSetDeleted(ex.id, false)}
            className="shrink-0 h-11 px-3 inline-flex items-center gap-1.5 text-sm font-bold text-accent-lime cursor-pointer"
          >
            <Undo2 className="h-4 w-4" />
            Вернуть
          </button>
        ) : (
          <button
            type="button"
            aria-label={`Удалить упражнение: ${ex.name}`}
            onClick={() => {
              if (!isConfirming) {
                setConfirmingId(ex.id);
                return;
              }
              setConfirmingId(null);
              onSetDeleted(ex.id, true);
            }}
            onBlur={() => setConfirmingId(null)}
            className={`shrink-0 h-11 min-w-11 px-3 inline-flex items-center justify-center rounded-lg text-sm font-bold cursor-pointer ${
              isConfirming ? 'bg-red-600 text-white' : 'text-gray-400 hover:text-red-400'
            }`}
          >
            {isConfirming ? 'Удалить?' : <Trash2 className="h-4 w-4" />}
          </button>
        )}
      </li>
    );
  };

  const active = exercises.filter(ex => !deletedIds.includes(ex.id));
  const deleted = exercises.filter(ex => deletedIds.includes(ex.id));

  return (
    <section className="space-y-2">
      <h4 className="text-base font-black text-white">Упражнения</h4>
      <p className="text-sm text-gray-400">Удалённое пропадёт из выбора и графиков. Записи прошлых тренировок останутся.</p>
      <ul className="divide-y divide-border-dark">{active.map(ex => renderRow(ex, false))}</ul>
      {deleted.length > 0 && (
        <>
          <h5 className="text-sm font-bold text-gray-400 pt-3">Удалённые</h5>
          <ul className="divide-y divide-border-dark">{deleted.map(ex => renderRow(ex, true))}</ul>
        </>
      )}
    </section>
  );
}
