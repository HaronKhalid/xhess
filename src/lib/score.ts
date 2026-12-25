import type { Color, Score } from './types';

/** Win chance for White, 0 to 100. The curve is the one Lichess publishes for centipawns. */
export function winChance(s: Score): number {
  if (s.mate !== undefined) return s.mate > 0 ? 100 : 0;
  const cp = Math.max(-1500, Math.min(1500, s.cp ?? 0));
  return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * cp)) - 1);
}
export const winFor = (s: Score, c: Color) => (c === 'w' ? winChance(s) : 100 - winChance(s));

/** "+1.4", "−0.3", "M4" or "−M2". Mate already on the board reads "#". */
export function formatScore(s?: Score): string {
  if (!s) return '…';
  if (s.mate !== undefined) return Math.abs(s.mate) >= 999 ? '#' : (s.mate < 0 ? '−' : '') + 'M' + Math.abs(s.mate);
  const v = (s.cp ?? 0) / 100;
  if (Math.abs(v) < 0.05) return '0.0';
  return (v > 0 ? '+' : '−') + Math.abs(v).toFixed(1);
}

export function moveAccuracy(before: number, after: number): number {
  return Math.max(0, Math.min(100, 103.1668 * Math.exp(-0.04354 * Math.max(0, before - after)) - 3.1669));
}
