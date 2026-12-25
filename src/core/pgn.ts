import { Chess } from 'chess.js'
import { START } from './moves'

export interface GameRecord {
  startFen: string
  moves: string[]
  white: string
  black: string
  result: string
}

export function parsePgn(text: string): GameRecord {
  const chess = new Chess()
  chess.loadPgn(text.trim())
  const history = chess.history({ verbose: true })
  const h = chess.getHeaders()
  if (!history.length) throw new Error('No moves found in that PGN.')
  return {
    startFen: history[0].before,
    moves: history.map((m) => m.lan),
    white: h.White && h.White !== '?' ? h.White : 'White',
    black: h.Black && h.Black !== '?' ? h.Black : 'Black',
    result: h.Result ?? '*',
  }
}

/** Accepts a FEN or a PGN, because people paste either into the same box. */
export function parseImport(text: string): GameRecord {
  const t = text.trim()
  if (!t) throw new Error('Paste a PGN or FEN first.')
  if (/^[pnbrqkPNBRQK1-8]+(\/[pnbrqkPNBRQK1-8]+){7}\s/.test(t)) {
    return { startFen: new Chess(t).fen(), moves: [], white: 'White', black: 'Black', result: '*' }
  }
  return parsePgn(t)
}

export function toPgn(g: GameRecord, date = new Date()): string {
  const chess = new Chess(g.startFen)
  for (const m of g.moves) chess.move({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] })
  chess.setHeader('Event', 'Open Chess game')
  chess.setHeader('Date', date.toISOString().slice(0, 10).replaceAll('-', '.'))
  chess.setHeader('White', g.white)
  chess.setHeader('Black', g.black)
  chess.setHeader('Result', g.result)
  if (g.startFen !== START) {
    chess.setHeader('SetUp', '1')
    chess.setHeader('FEN', g.startFen)
  }
  return chess.pgn()
}
