import type { Puzzle } from './types';

export const STRIKES = 3;
export const BATTLE_MS = 180_000;
/** Puzzles get harder as the score climbs. */
export const targetRating = (n: number) => 500 + n * 55;
export function pickPuzzle(all: Puzzle[], target: number, used: Set<string>, rnd = Math.random): Puzzle | undefined {
  const near = all.filter((p) => !used.has(p.id)).sort((a, b) => Math.abs(a.rating - target) - Math.abs(b.rating - target)).slice(0, 25);
  return near[Math.floor(rnd() * near.length)];
}

/** How each bot does in a puzzle battle: solving strength, and seconds per puzzle. */
const SOLVER = [[750, 17], [950, 14], [1200, 12], [1450, 10], [1750, 8.5], [2100, 7], [2500, 5.5], [2900, 4]] as const;
/** Rolls the bot's whole battle up front, as the moments it solves or misses a puzzle. */
export function botRace(level: number, rnd = Math.random): { at: number; ok: boolean }[] {
  const [strength, pace] = SOLVER[level - 1], out: { at: number; ok: boolean }[] = [];
  let t = 0, solved = 0, missed = 0;
  while (missed < STRIKES) {
    t += pace * 1000 * (0.6 + rnd() * 0.8) * (1 + solved / 40);
    if (t > BATTLE_MS) break;
    const ok = rnd() < 1 / (1 + 10 ** ((targetRating(solved) - strength) / 400));
    if (ok) solved++; else missed++;
    out.push({ at: t, ok });
  }
  return out;
}
export const tally = (events: { at: number; ok: boolean }[], elapsed: number) => {
  const seen = events.filter((e) => e.at <= elapsed);
  return { score: seen.filter((e) => e.ok).length, strikes: seen.filter((e) => !e.ok).length };
};
