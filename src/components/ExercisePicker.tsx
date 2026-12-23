/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import { Check, ChevronLeft, Dumbbell, History, Lock, Plus, Search, X } from 'lucide-react';
import { Exercise } from '../types';
import { CATALOG, LIBRARY_EXERCISES, MUSCLE_GROUPS, MuscleGroup, findCatalogItem, hasChosenPicture } from '../services/exerciseCatalog';

interface ExercisePickerProps {
  dateLabel: string;
  exercises: Exercise[];
  deletedIds: string[];
  selectedIds: string[];
  closedForAllIds: string[];
  isEditing: boolean;
  onToggle: (exerciseId: string) => void;
  onAddExercise: (name: string, weight: number, reps: number, sets: number, pictureKey: string | null) => void;
  onBack: () => void;
  onConfirm: () => void;
  onShowLast?: () => void; // absent when there is no earlier workout
}

const OTHER_GROUP = 'Другое';
type Filter = 'Все' | MuscleGroup | typeof OTHER_GROUP;

const inputClass =
  'w-full bg-input-dark border border-border-dark text-white text-base md:text-sm rounded-lg px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-accent-lime/50 placeholder-gray-600';

const normalize = (s: string) => s.toLowerCase().replace(/ё/g, 'е');

export default function ExercisePicker({
  dateLabel,
  exercises: allExercises,
  deletedIds,
  selectedIds,
  closedForAllIds,
  isEditing,
  onToggle,
  onAddExercise,
  onBack,
  onConfirm,
  onShowLast,
}: ExercisePickerProps) {
  const [filter, setFilter] = useState<Filter>('Все');
  const [query, setQuery] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newWeight, setNewWeight] = useState('10');
  const [newReps, setNewReps] = useState('12');
  const [newSets, setNewSets] = useState('4');

  const [pictureKey, setPictureKey] = useState<string | null>(null); // null: found by name
  const [showPictures, setShowPictures] = useState(false);
  const newPicture = pictureKey
    ? CATALOG.find(item => item.key === pictureKey)
    : newName.trim()
      ? findCatalogItem({ name: newName })
      : undefined;

  const exercises = useMemo(() => allExercises.filter(ex => !deletedIds.includes(ex.id)), [allExercises, deletedIds]);

  // The library offers only what the user's own exercises do not already cover
  const library = useMemo(() => {
    const covered = new Set(exercises.filter(ex => !hasChosenPicture(ex)).map(ex => findCatalogItem(ex)?.key));
    return LIBRARY_EXERCISES.filter(ex => !covered.has(findCatalogItem(ex)?.key));
  }, [exercises]);

  const hasOther = exercises.some(ex => !findCatalogItem(ex));
  const filters: Filter[] = ['Все', ...MUSCLE_GROUPS, ...(hasOther ? [OTHER_GROUP as Filter] : [])];

  const isVisible = (ex: Exercise) => {
    const group = findCatalogItem(ex)?.group ?? OTHER_GROUP;
    return (filter === 'Все' || group === filter) && normalize(ex.name).includes(normalize(query.trim()));
  };

  // Exercises closed for everyone go last
  const isClosedForAll = (ex: Exercise) => closedForAllIds.includes(ex.id);
  const ownVisible = exercises
    .filter(isVisible)
    .sort((a, b) => Number(isClosedForAll(a)) - Number(isClosedForAll(b)));
  const libraryVisible = library.filter(isVisible);

  const selectedNames = selectedIds
    .map(id => [...allExercises, ...LIBRARY_EXERCISES].find(ex => ex.id === id))
    .filter((ex): ex is Exercise => !!ex);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    onAddExercise(newName.trim(), parseFloat(newWeight) || 0, parseInt(newReps) || 0, parseInt(newSets) || 0, pictureKey);
    setNewName('');
    setPictureKey(null);
    setShowPictures(false);
    setShowAddForm(false);
    setFilter('Все');
    setQuery('');
  };

  const renderTile = (ex: Exercise) => {
    const item = findCatalogItem(ex);
    const order = selectedIds.indexOf(ex.id);
    const isSelected = order !== -1;
    return (
      <button
        key={ex.id}
        type="button"
        aria-pressed={isSelected}
        onClick={() => onToggle(ex.id)}
        className={`flex flex-col text-left rounded-xl overflow-hidden border-2 bg-card-dark transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-white ${
          isSelected ? 'border-accent-lime' : 'border-border-dark hover:border-gray-500'
        }`}
      >
        <div className="relative aspect-square w-full bg-input-dark">
          {item ? (
            <img src={item.image} alt="" loading="lazy" className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <Dumbbell className="h-12 w-12 text-gray-600" />
            </div>
          )}
          {isSelected && (
            <span className="absolute top-2 right-2 w-8 h-8 rounded-lg bg-accent-lime text-black font-black font-mono flex items-center justify-center shadow-lg">
              {order + 1}
            </span>
          )}
          {isClosedForAll(ex) && (
            <span className="absolute top-2 left-2 inline-flex items-center gap-1 bg-black/80 text-gray-300 text-[11px] font-bold px-2 py-1 rounded-md">
              <Lock className="h-3 w-3" /> закрыто
            </span>
          )}
        </div>
        <div className={`p-3 flex-1 w-full ${isSelected ? 'bg-accent-lime/10' : ''}`}>
          <h4 className="font-bold text-white text-sm leading-snug break-words">{ex.name}</h4>
          <p className="text-xs text-gray-400 leading-snug mt-1">
            {item?.description ?? `База: ${ex.defaultWeight} кг × ${ex.defaultReps} × ${ex.defaultSets}`}
          </p>
        </div>
      </button>
    );
  };

  const gridClass = 'grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3';

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          aria-label="Назад к выбору даты"
          className="w-11 h-11 shrink-0 flex items-center justify-center bg-card-dark border border-border-dark rounded-lg text-gray-300 hover:text-white cursor-pointer"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <div>
          <h2 className="text-lg font-black text-white leading-tight">Выберите упражнения</h2>
          <p className="text-sm text-gray-400">{dateLabel}</p>
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex gap-2">
          <div className="relative flex-1 min-w-0">
            <Search className="h-4 w-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Поиск"
              aria-label="Поиск упражнения"
              className={`${inputClass} pl-9`}
            />
          </div>
          <button
            type="button"
            onClick={() => setShowAddForm(v => !v)}
            className="shrink-0 inline-flex items-center gap-1.5 bg-input-dark hover:bg-white/5 border border-border-dark text-gray-200 text-sm font-bold rounded-lg px-4 cursor-pointer"
          >
            <Plus className="h-4 w-4 text-accent-lime" />
            Своё
          </button>
        </div>
        <div className="flex gap-2 overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0 sm:flex-wrap pb-1">
          {filters.map(f => (
            <button
              key={f}
              type="button"
              aria-pressed={filter === f}
              onClick={() => setFilter(f)}
              className={`shrink-0 text-sm font-bold rounded-lg px-4 h-11 border cursor-pointer transition-colors ${
                filter === f
                  ? 'bg-white text-black border-white'
                  : 'bg-card-dark text-gray-300 border-border-dark hover:text-white'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {showAddForm && (
        <form onSubmit={handleAdd} className="bg-card-dark border border-border-dark p-4 rounded-xl space-y-4">
          <div className="grid grid-cols-3 md:grid-cols-6 gap-3">
            <label className="col-span-3 text-xs text-gray-400 space-y-1">
              <span className="block">Название упражнения</span>
              <input
                type="text"
                required
                autoFocus
                value={newName}
                onChange={e => setNewName(e.target.value)}
                placeholder="Например: Тяга гантели"
                className={inputClass}
              />
            </label>
            {[
              { label: 'Вес, кг', value: newWeight, set: setNewWeight, step: '0.25' },
              { label: 'Повторы', value: newReps, set: setNewReps, step: '1' },
              { label: 'Подходы', value: newSets, set: setNewSets, step: '1' },
            ].map(f => (
              <label key={f.label} className="text-xs text-gray-400 space-y-1">
                <span className="block">{f.label}</span>
                <input
                  type="number"
                  min="0"
                  step={f.step}
                  required
                  value={f.value}
                  onChange={e => f.set(e.target.value)}
                  className={`${inputClass} font-mono`}
                />
              </label>
            ))}
          </div>
          <div className="flex items-center gap-3">
            {newPicture ? (
              <img src={newPicture.image} alt="" className="w-20 h-20 rounded-lg object-cover shrink-0" />
            ) : (
              <span className="w-20 h-20 rounded-lg bg-input-dark flex items-center justify-center shrink-0">
                <Dumbbell className="h-8 w-8 text-gray-600" />
              </span>
            )}
            <div className="min-w-0">
              <p className="text-sm text-gray-300">
                {newPicture
                  ? pictureKey
                    ? 'Картинка выбрана'
                    : 'Картинка подобрана по названию'
                  : newName.trim()
                    ? 'По названию не нашлась'
                    : 'Картинка появится по названию'}
              </p>
              <button
                type="button"
                onClick={() => setShowPictures(v => !v)}
                className="min-h-11 text-sm font-bold text-accent-lime cursor-pointer"
              >
                {showPictures ? 'Скрыть картинки' : newPicture ? 'Выбрать другую' : 'Выбрать картинку'}
              </button>
            </div>
          </div>

          {showPictures && (
            <div className="grid grid-cols-4 sm:grid-cols-8 gap-2 max-h-72 overflow-y-auto overscroll-contain">
              {CATALOG.map(item => (
                <button
                  key={item.key}
                  type="button"
                  aria-label={`Картинка: ${item.name}`}
                  aria-pressed={newPicture?.key === item.key}
                  onClick={() => {
                    setPictureKey(item.key);
                    setShowPictures(false);
                  }}
                  className={`aspect-square rounded-lg overflow-hidden border-2 cursor-pointer ${
                    newPicture?.key === item.key ? 'border-accent-lime' : 'border-transparent'
                  }`}
                >
                  <img src={item.image} alt="" loading="lazy" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="text-gray-400 hover:text-white text-sm font-semibold px-3 py-2.5 cursor-pointer"
            >
              Отмена
            </button>
            <button
              type="submit"
              className="bg-accent-lime hover:bg-lime-400 text-black text-sm font-bold rounded-lg px-4 py-2.5 cursor-pointer"
            >
              Добавить и выбрать
            </button>
          </div>
        </form>
      )}

      {ownVisible.length > 0 && (
        <section className="space-y-3">
          <h3 className="text-sm font-bold text-gray-300">Ваши упражнения</h3>
          <div className={gridClass}>{ownVisible.map(renderTile)}</div>
        </section>
      )}

      {libraryVisible.length > 0 && (
        <section className="space-y-3">
          <h3 className="text-sm font-bold text-gray-300">Ещё упражнения</h3>
          <div className={gridClass}>{libraryVisible.map(renderTile)}</div>
        </section>
      )}

      {ownVisible.length === 0 && libraryVisible.length === 0 && (
        <p className="bg-card-dark rounded-xl border border-border-dark p-8 text-center text-gray-400 text-sm">
          Ничего не нашлось. Добавьте упражнение кнопкой «Своё».
        </p>
      )}

      {!showAddForm && (
        <div className="sticky bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-10 bg-card-dark border border-border-dark rounded-xl p-3 shadow-2xl flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="flex-1 min-w-0">
            {selectedNames.length === 0 ? (
              <p className="text-sm text-gray-400">Отметьте нужные упражнения</p>
            ) : (
                <div className="flex gap-1.5 overflow-x-auto" aria-label={`Выбрано: ${selectedNames.length}`}>
                  {selectedNames.map(ex => (
                    <button
                      key={ex.id}
                      type="button"
                      onClick={() => onToggle(ex.id)}
                      aria-label={`Убрать: ${ex.name}`}
                      className="shrink-0 inline-flex items-center gap-1.5 bg-input-dark border border-border-dark text-gray-200 text-sm rounded-lg px-3 h-11 cursor-pointer hover:border-gray-500"
                    >
                      {ex.name}
                      <X className="h-3 w-3 text-gray-500" />
                    </button>
                  ))}
                </div>
            )}
          </div>
          <div className="flex gap-2">
            {onShowLast && (
              <button
                type="button"
                onClick={onShowLast}
                aria-label="Прошлая тренировка"
                title="Прошлая тренировка"
                className="shrink-0 w-13 h-13 inline-flex items-center justify-center bg-input-dark border border-border-dark text-accent-lime rounded-lg cursor-pointer hover:border-gray-500"
              >
                <History className="h-5 w-5" />
              </button>
            )}
            <button
              type="button"
              disabled={selectedNames.length === 0}
              onClick={onConfirm}
              className="flex-1 inline-flex items-center justify-center gap-2 bg-accent-lime hover:bg-lime-400 disabled:bg-input-dark disabled:text-gray-500 disabled:cursor-not-allowed text-black font-black text-sm rounded-lg px-6 h-13 cursor-pointer transition-colors"
            >
              <Check className="h-4 w-4 stroke-[3px]" />
              {isEditing ? 'Готово' : 'Создать тренировку'}
              {selectedNames.length > 0 && ` (${selectedNames.length})`}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
