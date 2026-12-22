/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// Full class names, because Tailwind only generates classes it finds written out in the source
const STYLES = {
  petya: {
    solid: 'bg-indigo-500',
    text: 'text-indigo-400',
    soft: 'bg-indigo-500/10 text-indigo-400',
    bar: 'bg-indigo-600/20 border border-indigo-500/20',
    border: 'border-indigo-500/20',
  },
  roma: {
    solid: 'bg-orange-500',
    text: 'text-orange-400',
    soft: 'bg-orange-500/10 text-orange-400',
    bar: 'bg-orange-600/20 border border-orange-500/20',
    border: 'border-orange-500/20',
  },
  pasha: {
    solid: 'bg-teal-500',
    text: 'text-teal-400',
    soft: 'bg-teal-500/10 text-teal-400',
    bar: 'bg-teal-600/20 border border-teal-500/20',
    border: 'border-teal-500/20',
  },
};

const FALLBACK = {
  solid: 'bg-gray-500',
  text: 'text-gray-300',
  soft: 'bg-gray-500/10 text-gray-300',
  bar: 'bg-gray-600/20 border border-gray-500/20',
  border: 'border-gray-500/20',
};

export const getAthleteStyle = (athleteId: string) => STYLES[athleteId as keyof typeof STYLES] ?? FALLBACK;
