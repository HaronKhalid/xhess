import type { Color } from '../core/moves'

/** Always from White's point of view. `over` is a finished game: 1, 0 or -1. */
export interface Score { kind: 'cp' | 'mate' | 'over'; value: number }
export interface EngineLine { rank: number; depth: number; score: Score; pv: string[] }

export function parseInfo(line: string, turn: Color): EngineLine | null {
  // Bound scores are provisional results of a narrowed search, so skip them.
  if (!line.startsWith('info ') || /\b(lower|upper)bound\b/.test(line)) return null
  const m = line.match(/\bdepth (\d+)\b.*?\bscore (cp|mate) (-?\d+)\b.*?\bpv (.+)$/)
  if (!m) return null
  const value = Number(m[3]) * (turn === 'w' ? 1 : -1)
  return {
    rank: Number(line.match(/\bmultipv (\d+)/)?.[1] ?? 1),
    depth: Number(m[1]),
    score: { kind: m[2] as 'cp' | 'mate', value },
    pv: m[4].trim().split(/\s+/),
  }
}

export function formatScore(s: Score): string {
  if (s.kind === 'over') return s.value === 0 ? '½-½' : s.value > 0 ? '1-0' : '0-1'
  if (s.kind === 'mate') return `${s.value < 0 ? '-' : ''}M${Math.abs(s.value)}`
  return `${s.value > 0 ? '+' : ''}${(s.value / 100).toFixed(1)}`
}
