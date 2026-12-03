import { ALL_DAYS } from './pilgrimageData';
import { PilgrimageDay } from './types';

const ROMAN_MONTHS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
const POLISH_MONTHS_GEN = [
  'stycznia',
  'lutego',
  'marca',
  'kwietnia',
  'maja',
  'czerwca',
  'lipca',
  'sierpnia',
  'września',
  'października',
  'listopada',
  'grudnia',
];

export function toIsoDateInput(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseIsoDateInput(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return new Date();
  return new Date(y, m - 1, d, 12, 0, 0);
}

export function formatShortRomanDate(date: Date): string {
  return `${date.getDate()} ${ROMAN_MONTHS[date.getMonth()]}`;
}

export function formatLongPolishDate(date: Date): string {
  return `${date.getDate()} ${POLISH_MONTHS_GEN[date.getMonth()]} ${date.getFullYear()}`;
}

/**
 * Finds the exact PilgrimageDay in the canonical 14 VI – 13 VI (+ 29 II) schedule
 * corresponding to the given calendar date (day & month).
 */
export function findCanonicalDayForDate(date: Date): PilgrimageDay {
  const shortStr = formatShortRomanDate(date);
  const found = ALL_DAYS.find((d) => d.date === shortStr);
  return found ?? ALL_DAYS[0];
}

/**
 * Computes the shifted calendar date for a given pilgrimage day when the user activates
 * the "Przesuń Start (Dzień 1 = wybrana data)" modifier.
 */
export function getShiftedDateForDay(
  startDate: Date,
  day: PilgrimageDay
): { short: string; full: string } {
  const offsetDays = day.isLeapDay ? 260 : Math.round(day.order) - 1;
  const target = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate() + offsetDays, 12, 0, 0);
  return {
    short: formatShortRomanDate(target),
    full: formatLongPolishDate(target),
  };
}
