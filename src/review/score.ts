import type { Color } from '../core/moves'
import type { Score } from '../engine/uci'

/** White's win chance, 0-100 (Lichess's published curve). */
export function winPercent(s: Score): number {
  if (s.kind !== 'cp') return s.value > 0 ? 100 : s.value < 0 ? 0 : 50
  return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * s.value)) - 1)
}
export const winFor = (s: Score, c: Color) => (c === 'w' ? winPercent(s) : 100 - winPercent(s))

export const moveAccuracy = (loss: number) =>
  loss <= 0 ? 100 : Math.min(100, Math.max(0, 103.1668 * Math.exp(-0.04354 * loss) - 3.1669))

export type Label =
  | 'brilliant' | 'great' | 'best' | 'excellent' | 'good' | 'book' | 'inaccuracy' | 'mistake' | 'blunder'

export const LABELS: Record<Label, { name: string; icon: string }> = {
  brilliant: { name: 'Brilliant', icon: '!!' },
  great: { name: 'Great', icon: '!' },
  best: { name: 'Best', icon: '★' },
  excellent: { name: 'Excellent', icon: '✓' },
  good: { name: 'Good', icon: '•' },
  book: { name: 'Book', icon: '≡' },
  inaccuracy: { name: 'Inaccuracy', icon: '?!' },
  mistake: { name: 'Mistake', icon: '?' },
  blunder: { name: 'Blunder', icon: '??' },
}

export interface LabelInput {
  isBest: boolean
  loss: number
  inBook: boolean
  winBefore: number
  winAfter: number
  /** Win chance after the second-best move; null when there is only one legal move. */
  winSecond: number | null
  sacrifice: boolean
  recapture: boolean
}

export function labelMove(i: LabelInput): Label {
  // Opening data includes known traps, so a named line can still be a real error.
  if (i.inBook && i.loss < 10) return 'book'
  if ((i.isBest || i.loss < 2) && i.sacrifice && i.winSecond !== null && i.winAfter >= 50 && i.winSecond < 95) return 'brilliant'
  if (i.isBest && i.winSecond !== null && !i.recapture && i.winBefore - i.winSecond >= 10) return 'great'
  if (i.isBest) return 'best'
  if (i.loss < 2) return 'excellent'
  if (i.loss < 5) return 'good'
  if (i.loss < 10) return 'inaccuracy'
  if (i.loss < 20) return 'mistake'
  return 'blunder'
}
