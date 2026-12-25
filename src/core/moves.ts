import { Chess, DEFAULT_POSITION } from 'chess.js'

export type Color = 'w' | 'b'
export const START = DEFAULT_POSITION
export const other = (c: Color): Color => (c === 'w' ? 'b' : 'w')

export interface Ply {
  uci: string
  san: string
  color: Color
  before: string
  after: string
  captured?: string
}

export const parseUci = (uci: string) => ({
  from: uci.slice(0, 2),
  to: uci.slice(2, 4),
  promotion: uci[4],
})

export function replay(moves: string[], startFen = START): Chess {
  const chess = new Chess(startFen)
  for (const m of moves) chess.move(parseUci(m))
  return chess
}

export function plies(moves: string[], startFen = START): Ply[] {
  return replay(moves, startFen).history({ verbose: true }).map((m) => ({
    uci: m.lan, san: m.san, color: m.color, before: m.before, after: m.after, captured: m.captured,
  }))
}

/** Returns the canonical UCI move, or null when it is illegal. */
export function legal(fen: string, uci: string): string | null {
  try {
    return new Chess(fen).move(parseUci(uci)).lan
  } catch {
    return null
  }
}

/** Turns an engine line into SAN, stopping at the first move that does not apply. */
export function uciToSan(fen: string, line: string[]): string[] {
  const chess = new Chess(fen)
  const out: string[] = []
  for (const uci of line) {
    try {
      out.push(chess.move(parseUci(uci)).san)
    } catch {
      break
    }
  }
  return out
}

export const moveNumber = (fen: string) => Number(fen.split(' ')[5])
export const turnOf = (fen: string) => fen.split(' ')[1] as Color
