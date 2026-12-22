/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Check } from 'lucide-react';
import { Athlete } from '../types';
import { getAthleteStyle } from '../services/athleteStyles';

interface AthletePickerProps {
  athletes: Athlete[];
  selectedIds: string[];
  onChange: (ids: string[]) => void;
}

export default function AthletePicker({ athletes, selectedIds, onChange }: AthletePickerProps) {
  return (
    <div className="grid grid-cols-3 gap-2" role="group" aria-label="Кто тренируется">
      {athletes.map(athlete => {
        const isSelected = selectedIds.includes(athlete.id);
        return (
          <button
            key={athlete.id}
            type="button"
            aria-pressed={isSelected}
            onClick={() =>
              onChange(
                athletes.map(a => a.id).filter(id => (id === athlete.id ? !isSelected : selectedIds.includes(id)))
              )
            }
            className={`h-12 rounded-xl border-2 flex items-center justify-center gap-2 font-bold text-base transition-colors cursor-pointer ${
              isSelected
                ? 'bg-white/10 border-gray-400 text-white'
                : 'bg-input-dark border-border-dark text-gray-500 hover:text-gray-300'
            }`}
          >
            <span className={`w-5 h-5 rounded-md flex items-center justify-center ${isSelected ? getAthleteStyle(athlete.id).solid : 'border border-gray-600'}`}>
              {isSelected && <Check className="h-3.5 w-3.5 stroke-[3px] text-white" />}
            </span>
            {athlete.name}
          </button>
        );
      })}
    </div>
  );
}
