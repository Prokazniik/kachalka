/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { Check, ChevronLeft, Dumbbell, LayoutGrid, Lock, Play, RotateCcw, Trash2, Unlock } from 'lucide-react';
import { Athlete, Exercise, LogEntry, ClosedExercise } from '../types';
import { findPreviousResult } from '../services/dbService';
import { logKey } from '../services/syncQueue';
import { LIBRARY_EXERCISES, findCatalogItem } from '../services/exerciseCatalog';
import {
  SessionState,
  SetInput,
  WorkoutSession,
  loadSessionState,
  saveSessionState,
  toLocalDateString,
} from '../services/sessionStore';
import AthletePicker from './AthletePicker';
import DatePicker from './DatePicker';
import { getAthleteStyle } from '../services/athleteStyles';
import ExercisePicker from './ExercisePicker';

interface WorkoutTrackerProps {
  athletes: Athlete[];
  exercises: Exercise[];
  logs: LogEntry[];
  closed: ClosedExercise[];
  onSaveWorkout: (date: string, newLogs: LogEntry[], newExercises: Exercise[], knownLogKeys: string[]) => void;
  onDeleteWorkout: (date: string) => void;
  onToggleCloseExercise: (athleteId: string, exerciseId: string) => void;
  onAddExercise: (exercise: Exercise) => void;
}

const inputKey = (exerciseId: string, athleteId: string) => `${exerciseId}_${athleteId}`;

const formatDate = (date: string) => {
  const parsed = new Date(`${date}T00:00:00`);
  if (isNaN(parsed.getTime())) return date;
  return parsed.toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' });
};

interface StepperFieldProps {
  label: string;
  value: number;
  step: number;
  bigStep?: number;
  inputStep?: string;
  onChange: (value: number) => void;
}

function StepperField({ label, value, step, bigStep, inputStep, onChange }: StepperFieldProps) {
  const shift = (delta: number) => onChange(parseFloat((value + delta).toFixed(2)));
  const button = (delta: number, className: string) => (
    <button
      type="button"
      onClick={() => shift(delta)}
      aria-label={`${label}: ${delta > 0 ? 'плюс' : 'минус'} ${Math.abs(delta)}`}
      className={`h-11 rounded-md border font-mono font-bold text-sm active:scale-95 transition-transform cursor-pointer ${className}`}
    >
      {delta > 0 ? '+' : '−'}{Math.abs(delta)}
    </button>
  );
  return (
    <div className="bg-black/45 border border-border-dark rounded-lg p-1.5">
      <span className="block text-[11px] font-bold text-gray-400 text-center">{label}</span>
      <input
        type="number"
        inputMode="decimal"
        min="0"
        step={inputStep}
        aria-label={label}
        value={value}
        onFocus={e => e.target.select()}
        onChange={e => onChange(parseFloat(e.target.value) || 0)}
        className="w-full py-1 text-center text-2xl font-black font-mono text-white bg-transparent focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
      />
      <div className="grid grid-cols-2 gap-1">
        {button(-step, 'bg-input-dark hover:bg-white/5 border-border-dark text-gray-200')}
        {button(step, 'bg-input-dark hover:bg-white/5 border-border-dark text-gray-200')}
        {bigStep && button(-bigStep, 'bg-rose-950/40 hover:bg-rose-900/40 border-rose-900/30 text-rose-400')}
        {bigStep && button(bigStep, 'bg-accent-lime/10 hover:bg-accent-lime/20 border-accent-lime/20 text-accent-lime')}
      </div>
    </div>
  );
}

export default function WorkoutTracker({
  athletes: allAthletes,
  exercises,
  logs,
  closed,
  onSaveWorkout,
  onDeleteWorkout,
  onToggleCloseExercise,
  onAddExercise,
}: WorkoutTrackerProps) {
  const [state, setState] = useState<SessionState>(loadSessionState);
  const [startDate, setStartDate] = useState(() => state.activeDate ?? toLocalDateString(new Date()));
  const [pickedAthleteIds, setPickedAthleteIds] = useState<string[] | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => saveSessionState(state), [state]);

  const date = state.activeDate;
  const session = date ? state.sessions[date] : undefined;

  useEffect(() => {
    setConfirmDelete(false);
    window.scrollTo(0, 0);
  }, [date, session?.step]);

  const findExercise = (id: string) =>
    exercises.find(ex => ex.id === id) ?? LIBRARY_EXERCISES.find(ex => ex.id === id);

  const loggedExercises = (forDate: string): Exercise[] => {
    const ids = new Set(logs.filter(log => log.date === forDate).map(log => log.exerciseId));
    return [...ids].map(id => exercises.find(ex => ex.id === id)).filter((ex): ex is Exercise => !!ex);
  };

  const loggedAthleteIds = (forDate: string) =>
    allAthletes.map(a => a.id).filter(id => logs.some(log => log.date === forDate && log.athleteId === id));

  // Whoever trained on this date, otherwise whoever came last time
  const getDefaultAthleteIds = (forDate: string): string[] => {
    const onDate = loggedAthleteIds(forDate);
    if (onDate.length > 0) return onDate;
    const lastDate = logs.reduce((max, log) => (log.date > max ? log.date : max), '');
    const last = loggedAthleteIds(lastDate);
    return last.length > 0 ? last : allAthletes.map(a => a.id);
  };

  const getLogKeys = (forDate: string) => logs.filter(log => log.date === forDate).map(logKey);

  // A saved workout follows the data: what was entered on another phone shows up here
  useEffect(() => {
    if (!date || !session?.saved) return;
    const union = (own: string[], added: string[]) => [...new Set([...own, ...added])];
    updateSession({
      exerciseIds: union(session.exerciseIds, loggedExercises(date).map(ex => ex.id)),
      athleteIds: union(session.athleteIds ?? [], loggedAthleteIds(date)),
      knownLogKeys: getLogKeys(date),
    });
  }, [logs, date, session?.saved]);

  const updateSession = (patch: Partial<WorkoutSession>) =>
    setState(prev => {
      if (!prev.activeDate) return prev;
      const current = prev.sessions[prev.activeDate];
      return {
        ...prev,
        sessions: {
          ...prev.sessions,
          [prev.activeDate]: { ...current, touchedOn: toLocalDateString(new Date()), ...patch },
        },
      };
    });

  const closeSession = () => setState(prev => ({ ...prev, activeDate: null }));

  // ---------- Step 1: date ----------
  if (!date || !session) {
    const draft = state.sessions[startDate];
    const unsavedDraft = draft && !draft.saved && draft.exerciseIds.length > 0 ? draft : null;
    const saved = loggedExercises(startDate);
    const shown = unsavedDraft
      ? unsavedDraft.exerciseIds.map(findExercise).filter((ex): ex is Exercise => !!ex)
      : saved;

    const athleteIds = pickedAthleteIds ?? unsavedDraft?.athleteIds ?? getDefaultAthleteIds(startDate);

    const handleStart = () => {
      const next: WorkoutSession = {
        ...(unsavedDraft ?? {
          step: saved.length > 0 ? 'log' : 'pick',
          exerciseIds: saved.map(ex => ex.id),
          inputs: {},
          knownLogKeys: getLogKeys(startDate),
          saved: saved.length > 0 && pickedAthleteIds === null,
        }),
        athleteIds,
        touchedOn: toLocalDateString(new Date()),
      };
      setPickedAthleteIds(null);
      setState(prev => ({ activeDate: startDate, sessions: { ...prev.sessions, [startDate]: next } }));
    };

    return (
      <div className="max-w-md mx-auto bg-card-dark border border-border-dark rounded-2xl p-5 sm:p-6 space-y-5">
        <h2 className="text-sm font-bold text-gray-300">Когда тренировка?</h2>
        <DatePicker
          value={startDate}
          workoutDates={new Set(logs.map(log => log.date))}
          onChange={next => {
            setStartDate(next);
            setPickedAthleteIds(null);
          }}
        />

        <div className="space-y-2">
          <h2 className="text-sm font-bold text-gray-300">Кто тренируется?</h2>
          <AthletePicker athletes={allAthletes} selectedIds={athleteIds} onChange={setPickedAthleteIds} />
        </div>

        {shown.length > 0 && (
          <div className="bg-black/30 border border-border-dark rounded-lg p-3 text-sm">
            <p className="font-bold text-white">
              {unsavedDraft ? 'Есть несохранённая тренировка' : 'За эту дату тренировка уже записана'}
            </p>
            <p className="text-gray-400 mt-1">{shown.map(ex => ex.name).join(', ')}</p>
          </div>
        )}

        <button
          type="button"
          disabled={athleteIds.length === 0}
          onClick={handleStart}
          className="w-full inline-flex items-center justify-center gap-2 bg-accent-lime hover:bg-lime-400 disabled:opacity-40 text-black font-black text-base rounded-xl px-6 py-4 cursor-pointer transition-colors"
        >
          <Play className="h-5 w-5 fill-black" />
          {athleteIds.length === 0 ? 'Отметьте, кто тренируется' : unsavedDraft ? 'Продолжить тренировку' : saved.length > 0 ? 'Открыть тренировку' : 'Начать тренировку'}
        </button>
      </div>
    );
  }

  const athleteIds = session.athleteIds ?? getDefaultAthleteIds(date);
  const athletes = allAthletes.filter(a => athleteIds.includes(a.id));

  const isClosedFor = (athleteId: string, exerciseId: string) =>
    closed.some(c => c.athleteId === athleteId && c.exerciseId === exerciseId);

  const isAlreadySaved = loggedExercises(date).length > 0;

  // ---------- Step 2: exercises ----------
  if (session.step === 'pick') {
    const handleToggle = (id: string) =>
      updateSession({
        saved: false,
        exerciseIds: session.exerciseIds.includes(id)
          ? session.exerciseIds.filter(x => x !== id)
          : [...session.exerciseIds, id],
      });

    const handleAdd = (name: string, weight: number, reps: number, sets: number) => {
      const existing = exercises.find(ex => ex.name.toLowerCase() === name.toLowerCase());
      const exercise = existing ?? {
        id: `ex_${Date.now()}`,
        name,
        defaultWeight: weight,
        defaultReps: reps,
        defaultSets: sets,
        unit: 'кг',
      };
      if (!existing) onAddExercise(exercise);
      if (!session.exerciseIds.includes(exercise.id)) handleToggle(exercise.id);
    };

    return (
      <ExercisePicker
        dateLabel={formatDate(date)}
        exercises={exercises}
        selectedIds={session.exerciseIds}
        closedForAllIds={exercises.filter(ex => athletes.every(a => isClosedFor(a.id, ex.id))).map(ex => ex.id)}
        isEditing={isAlreadySaved}
        onToggle={handleToggle}
        onAddExercise={handleAdd}
        onBack={closeSession}
        onConfirm={() => updateSession({ step: 'log' })}
      />
    );
  }

  // ---------- Step 3: sets for each athlete ----------
  const sessionExercises = session.exerciseIds.map(findExercise).filter((ex): ex is Exercise => !!ex);

  const findSavedLog = (exerciseId: string, athleteId: string) =>
    logs.find(log => log.date === date && log.exerciseId === exerciseId && log.athleteId === athleteId);

  // Last recorded result, or the exercise's base values when there is none
  const getStartingValues = (ex: Exercise, athleteId: string): SetInput => {
    const prev = findPreviousResult(logs, athleteId, ex.id, date);
    return prev
      ? { weight: prev.weight, reps: prev.reps, sets: prev.sets }
      : { weight: ex.defaultWeight, reps: ex.defaultReps, sets: ex.defaultSets };
  };

  const getValues = (ex: Exercise, athleteId: string): SetInput =>
    session.inputs[inputKey(ex.id, athleteId)] ?? findSavedLog(ex.id, athleteId) ?? getStartingValues(ex, athleteId);

  const setValues = (ex: Exercise, athleteId: string, values: SetInput) =>
    updateSession({ saved: false, inputs: { ...session.inputs, [inputKey(ex.id, athleteId)]: values } });

  const changeField = (ex: Exercise, athleteId: string, field: keyof SetInput, value: number) => {
    const { weight, reps, sets } = getValues(ex, athleteId);
    const clean = Math.max(0, field === 'weight' ? value : Math.trunc(value));
    setValues(ex, athleteId, { weight, reps, sets, [field]: clean });
  };

  // In a saved workout an athlete may have skipped an exercise the others did.
  // Such a pair stays empty until someone fills it in.
  const isSkipped = (ex: Exercise, athleteId: string) => {
    if (session.inputs[inputKey(ex.id, athleteId)] || findSavedLog(ex.id, athleteId)) return false;
    const known = (session.knownLogKeys ?? []).map(key => key.split('|'));
    return known.some(([, a]) => a === athleteId) && known.some(([, , e]) => e === ex.id);
  };

  const logsToSave: LogEntry[] = sessionExercises.flatMap(ex =>
    athletes.flatMap(athlete => {
      const existing = findSavedLog(ex.id, athlete.id);
      if (isSkipped(ex, athlete.id)) return [];
      // A closed exercise is skipped unless it already has a result for this workout
      if (isClosedFor(athlete.id, ex.id) && !existing && !session.inputs[inputKey(ex.id, athlete.id)]) return [];
      const { weight, reps, sets } = getValues(ex, athlete.id);
      return [{
        id: existing?.id ?? `log_${Date.now()}_${ex.id}_${athlete.id}`,
        date,
        workoutId: existing?.workoutId ?? `day_${date}`,
        exerciseId: ex.id,
        athleteId: athlete.id,
        weight,
        reps,
        sets,
      }];
    })
  );

  const handleSave = () => {
    const newExercises = sessionExercises.filter(ex => !exercises.some(own => own.id === ex.id));
    onSaveWorkout(date, logsToSave, newExercises, session.knownLogKeys ?? []);
    updateSession({ saved: true, inputs: {} });
  };

  const handleDelete = () => {
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    onDeleteWorkout(date);
    setState(prev => {
      const { [date]: _removed, ...sessions } = prev.sessions;
      return { activeDate: null, sessions };
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={closeSession}
          aria-label="Назад к выбору даты"
          className="w-11 h-11 shrink-0 flex items-center justify-center bg-card-dark border border-border-dark rounded-lg text-gray-300 hover:text-white cursor-pointer"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <div className="flex-1 min-w-0">
          <h2 className="text-lg font-black text-white leading-tight">Тренировка</h2>
          <p className="text-sm text-gray-400">{formatDate(date)}</p>
        </div>
        <button
          type="button"
          onClick={() => updateSession({ step: 'pick' })}
          className="shrink-0 min-h-11 inline-flex items-center gap-1.5 bg-input-dark hover:bg-white/5 border border-border-dark text-gray-200 text-sm font-bold rounded-lg px-4 cursor-pointer"
        >
          <LayoutGrid className="h-4 w-4 text-accent-lime" />
          Упражнения
        </button>
      </div>

      <AthletePicker
        athletes={allAthletes}
        selectedIds={athleteIds}
        onChange={ids => updateSession({ athleteIds: ids, saved: false })}
      />

      {sessionExercises.map((ex, idx) => {
        const item = findCatalogItem(ex);
        return (
          <div key={ex.id} className="bg-card-dark rounded-xl border border-border-dark overflow-hidden">
            <div className="bg-black/40 border-b border-border-dark p-3 flex items-center gap-3">
              {item ? (
                <img src={item.image} alt="" className="w-14 h-14 rounded-lg object-cover shrink-0" />
              ) : (
                <span className="w-14 h-14 rounded-lg bg-input-dark flex items-center justify-center shrink-0">
                  <Dumbbell className="h-6 w-6 text-gray-600" />
                </span>
              )}
              <div className="min-w-0">
                <h3 className="font-bold text-white text-base leading-tight">{idx + 1}. {ex.name}</h3>
                <p className="text-xs font-mono text-gray-400 mt-1">
                  База: {ex.defaultWeight} кг × {ex.defaultReps} × {ex.defaultSets}
                </p>
              </div>
            </div>

            <div className={`grid grid-cols-1 divide-y md:divide-y-0 md:divide-x divide-border-dark ${
              athletes.length === 3 ? 'md:grid-cols-3' : athletes.length === 2 ? 'md:grid-cols-2' : ''
            }`}>
              {athletes.map(athlete => {
                const values = getValues(ex, athlete.id);
                const isClosed = isClosedFor(athlete.id, ex.id);
                const prevLog = findPreviousResult(logs, athlete.id, ex.id, date);

                if (isSkipped(ex, athlete.id)) {
                  return (
                    <div key={athlete.id} className="p-3 sm:p-4 flex items-center gap-2">
                      <span className={`w-2.5 h-2.5 rounded-full ${getAthleteStyle(athlete.id).solid}`}></span>
                      <span className="font-extrabold text-base text-gray-500">{athlete.name}</span>
                      <span className="text-sm text-gray-500">не делал</span>
                      <button
                        type="button"
                        onClick={() => setValues(ex, athlete.id, getStartingValues(ex, athlete.id))}
                        className="ml-auto min-h-11 px-2 text-sm font-bold text-accent-lime cursor-pointer"
                      >
                        Добавить
                      </button>
                    </div>
                  );
                }

                return (
                  <div key={athlete.id} className="p-3 sm:p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className={`w-2.5 h-2.5 rounded-full ${getAthleteStyle(athlete.id).solid}`}></span>
                        <span className={`font-extrabold text-base ${isClosed ? 'text-gray-500' : 'text-white'}`}>{athlete.name}</span>
                        {isClosed && <span className="text-xs text-gray-500">упражнение закрыто</span>}
                      </div>
                      <button
                        type="button"
                        onClick={() => onToggleCloseExercise(athlete.id, ex.id)}
                        title={isClosed ? 'Открыть упражнение' : 'Закрыть упражнение для этого спортсмена'}
                        className={`min-h-11 px-2 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer hover:bg-white/5 ${
                          isClosed ? 'text-accent-lime' : 'text-gray-400 hover:text-white'
                        }`}
                      >
                        {isClosed ? <Unlock className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
                        {isClosed ? 'Открыть' : 'Закрыть'}
                      </button>
                    </div>

                    {!isClosed && (
                      <>
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="text-gray-400">
                            Прошлый раз:{' '}
                            {prevLog ? (
                              <span className="font-bold text-gray-200 font-mono">
                                {prevLog.weight} кг × {prevLog.reps} × {prevLog.sets}
                                <span className="text-gray-500 font-normal"> ({prevLog.date.split('-').reverse().slice(0, 2).join('.')})</span>
                              </span>
                            ) : (
                              'нет записей'
                            )}
                          </span>
                          <button
                            type="button"
                            onClick={() => setValues(ex, athlete.id, getStartingValues(ex, athlete.id))}
                            className="shrink-0 min-h-11 inline-flex items-center gap-1 font-bold text-accent-lime hover:text-white px-2 rounded-md cursor-pointer"
                          >
                            <RotateCcw className="h-3 w-3" />
                            Вернуть
                          </button>
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                          <StepperField
                            label="Вес, кг"
                            value={values.weight}
                            step={2.5}
                            bigStep={5}
                            inputStep="0.25"
                            onChange={v => changeField(ex, athlete.id, 'weight', v)}
                          />
                          <StepperField
                            label="Повторы"
                            value={values.reps}
                            step={1}
                            bigStep={2}
                            onChange={v => changeField(ex, athlete.id, 'reps', v)}
                          />
                          <StepperField
                            label="Подходы"
                            value={values.sets}
                            step={1}
                            onChange={v => changeField(ex, athlete.id, 'sets', v)}
                          />
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}

      <div className="sticky bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-10 bg-card-dark p-3 rounded-xl border border-border-dark shadow-2xl flex items-center gap-2">
        {isAlreadySaved && (
          <button
            type="button"
            onClick={handleDelete}
            onBlur={() => setConfirmDelete(false)}
            aria-label="Удалить тренировку"
            className={`shrink-0 min-h-12 inline-flex items-center gap-2 text-sm font-bold px-4 rounded-lg border cursor-pointer ${
              confirmDelete
                ? 'bg-red-600 hover:bg-red-500 text-white border-red-500'
                : 'bg-red-950/30 hover:bg-red-900/40 text-red-400 border-red-900/50'
            }`}
          >
            <Trash2 className="h-4 w-4" />
            {confirmDelete ? 'Точно удалить?' : <span className="hidden sm:inline">Удалить</span>}
          </button>
        )}
        <button
          type="button"
          onClick={handleSave}
          disabled={session.saved || logsToSave.length === 0}
          className="flex-1 min-h-12 inline-flex items-center justify-center gap-2 text-sm font-black px-4 rounded-lg bg-accent-lime hover:bg-lime-400 disabled:bg-input-dark disabled:text-gray-400 text-black cursor-pointer disabled:cursor-default transition-colors"
        >
          <Check className="h-4 w-4 stroke-[3px]" />
          {session.saved ? 'Тренировка сохранена' : isAlreadySaved ? 'Сохранить изменения' : 'Сохранить тренировку'}
        </button>
      </div>
    </div>
  );
}
