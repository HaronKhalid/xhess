import { createStore } from './store';
import { dayKey, dayStreak } from './training';
import type { Puzzle } from './types';

export const HEARTS = 5;
export const daily = createStore<{ date: string; lost: number; solved: Record<string, number> }>('xhess.daily', { date: '', lost: 0, solved: {} });
/** The same puzzle for everyone on a given day. */
export function dailyPuzzle(all: Puzzle[], day = dayKey()): Puzzle | undefined {
  const pool = all.filter((p) => p.rating >= 1100 && p.rating <= 1900 && p.solution.length >= 3);
  let h = 0; for (const c of day) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const set = pool.length ? pool : all;
  return set[h % set.length];
}
export const dailyStreak = () => dayStreak(daily.get().solved);
