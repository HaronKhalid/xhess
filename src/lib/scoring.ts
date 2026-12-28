/** How a rated puzzle changes your numbers. */
export interface Attempt { id: string; rating: number; theme: string; ok: boolean; ms: number; date: number; points: number }

/** New players move quickly towards their level; after that the rating settles. */
export function ratingChange(mine: number, puzzle: number, ok: boolean, tried: number, hinted = false): number {
  if (ok && hinted) return 0;
  return Math.round((tried < 20 ? 48 : 24) * ((ok ? 1 : 0) - 1 / (1 + 10 ** ((puzzle - mine) / 400))));
}

/** Harder puzzles are worth more, a streak multiplies it (up to double), and speed adds a bonus. A hint halves it. */
export function pointsFor(puzzle: number, ok: boolean, streak: number, ms: number, hinted = false): { base: number; streak: number; speed: number; total: number } {
  if (!ok) return { base: 0, streak: 0, speed: 0, total: 0 };
  const base = Math.round(puzzle / 100), extra = Math.round(base * Math.min(Math.max(0, streak - 1), 10) / 10);
  const speed = Math.max(0, Math.min(10, Math.ceil((30_000 - ms) / 2000)));
  const full = base + extra + speed;
  return { base, streak: extra, speed, total: hinted ? Math.ceil(full / 2) : full };
}

export const clockText = (ms: number) => `${Math.floor(ms / 60_000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`;
