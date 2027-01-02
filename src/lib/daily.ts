import { createStore } from './store';
import { dayKey, dayStreak } from './training';
import type { Puzzle } from './types';

export const HEARTS = 5;
export const daily = createStore<{ date: string; lost: number; solved: Record<string, number> }>('xhess.daily', { date: '', lost: 0, solved: {} });
const hash = (day: string) => { let h = 0; for (const c of day) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
/** The part of the puzzle collection that the day's puzzle comes from: rated 1100 to 1899. */
export const dailyPart = (day = dayKey()) => 11 + (hash(day) % 8);
/** The same puzzle for everyone on a given day. */
export function dailyPuzzle(all: Puzzle[], day = dayKey()): Puzzle | undefined {
  const part = all.filter((p) => Math.floor(p.rating / 100) === dailyPart(day)), pool = part.filter((p) => p.solution.length >= 3);
  const set = pool.length ? pool : part;
  return set[Math.floor(hash(day) / 8) % set.length];
}
export const dailyStreak = () => dayStreak(daily.get().solved);
