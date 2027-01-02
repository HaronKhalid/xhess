/** How a rated puzzle changes your numbers. */
export interface Attempt { id: string; rating: number; theme: string; ok: boolean; ms: number; date: number; change: number }

/**
 * Elo: beating a harder puzzle gains more, missing an easier one costs more.
 * New players move quickly towards their level. A solve with a hint earns nothing.
 */
export function ratingChange(mine: number, puzzle: number, ok: boolean, tried: number, hinted = false): number {
  if (ok && hinted) return 0;
  const d = Math.round((tried < 20 ? 40 : 20) * ((ok ? 1 : 0) - 1 / (1 + 10 ** ((puzzle - mine) / 400))));
  return ok ? Math.max(1, d) : Math.min(-1, d);
}

/** A change written with its sign: +12, −8 or ±0. */
export const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '±0');

export const clockText = (ms: number) => `${Math.floor(ms / 60_000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`;

/**
 * Points for a puzzle. They fill the level bar and have nothing to do with your rating:
 * a clean solve is worth far more than one with mistakes, and points are never taken away.
 */
export function puzzlePoints({ mistakes, hinted, shown }: { mistakes: number; hinted: boolean; shown: boolean }): number {
  if (shown) return 0;
  if (mistakes) return mistakes === 1 ? 12 : 10;
  return hinted ? 50 : 100;
}
