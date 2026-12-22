/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Calendar } from 'lucide-react';
import { toLocalDateString } from '../services/sessionStore';

interface DatePickerProps {
  value: string; // YYYY-MM-DD
  workoutDates: Set<string>;
  onChange: (date: string) => void;
}

const parse = (date: string) => new Date(`${date}T00:00:00`);

const daysAgo = (count: number) => {
  const d = new Date();
  d.setDate(d.getDate() - count);
  return toLocalDateString(d);
};

export default function DatePicker({ value, workoutDates, onChange }: DatePickerProps) {
  const week = [6, 5, 4, 3, 2, 1, 0].map(daysAgo);
  const today = week[6];
  const relative = value === today ? 'Сегодня' : value === week[5] ? 'Вчера' : null;
  const weekday = parse(value).toLocaleDateString('ru-RU', { weekday: 'long' });
  const isThisYear = value.slice(0, 4) === today.slice(0, 4);

  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm text-gray-400">{relative ? `${relative}, ${weekday}` : weekday[0].toUpperCase() + weekday.slice(1)}</p>
          <p className="text-3xl font-black text-white leading-tight">
            {parse(value).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })}
            {!isThisYear && <span className="text-lg text-gray-400"> {value.slice(0, 4)}</span>}
          </p>
        </div>
        {/* Safari draws its own date field unevenly, so it lies invisible over a plain icon button */}
        <div className="relative w-12 h-12 shrink-0 rounded-xl bg-input-dark border border-border-dark overflow-hidden focus-within:border-accent-lime">
          <Calendar className="absolute inset-0 m-auto h-5 w-5 text-accent-lime" />
          <input
            type="date"
            aria-label="Выбрать другую дату"
            value={value}
            onChange={e => e.target.value && onChange(e.target.value)}
            onClick={e => {
              try {
                e.currentTarget.showPicker();
              } catch {
                // Older browsers open the picker by themselves
              }
            }}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          />
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1.5">
        {week.map(day => {
          const isSelected = day === value;
          const hasWorkout = workoutDates.has(day);
          return (
            <button
              key={day}
              type="button"
              aria-pressed={isSelected}
              aria-label={`${parse(day).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })}${hasWorkout ? ', есть тренировка' : ''}`}
              onClick={() => onChange(day)}
              className={`h-16 rounded-xl border flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-colors ${
                isSelected
                  ? 'bg-accent-lime border-accent-lime text-black'
                  : 'bg-input-dark border-border-dark text-gray-200 hover:border-gray-500'
              }`}
            >
              <span className={`text-[11px] ${isSelected ? 'text-black/70' : 'text-gray-400'}`}>
                {parse(day).toLocaleDateString('ru-RU', { weekday: 'short' })}
              </span>
              <span className="text-lg font-black leading-none">{parse(day).getDate()}</span>
              <span className={`w-1.5 h-1.5 rounded-full ${hasWorkout ? (isSelected ? 'bg-black' : 'bg-accent-lime') : ''}`} />
            </button>
          );
        })}
      </div>
    </div>
  );
}
