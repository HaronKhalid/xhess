import { Chess, type PieceSymbol, type Square } from 'chess.js'
import { other, parseUci, type Ply, uciToSan } from '../core/moves'
import type { Score } from '../engine/uci'
import type { Label } from './score'

const VALUE: Record<PieceSymbol, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 }
const NAME: Record<PieceSymbol, string> = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' }

/** Material the side to move wins by starting captures on a square, both sides playing sensibly. */
export function exchangeGain(fen: string, square: string): number {
  const chess = new Chess(fen)
  const captures = chess.moves({ verbose: true }).filter((m) => m.to === square && m.captured)
  if (!captures.length) return 0
  const m = captures.reduce((a, b) => (VALUE[b.piece] < VALUE[a.piece] ? b : a))
  return Math.max(0, VALUE[m.captured!] - exchangeGain(m.after, square))
}

/** The moved piece (not a pawn) can be taken for a real material loss. */
export function isSacrifice(p: Ply): boolean {
  const to = p.uci.slice(2, 4)
  const piece = new Chess(p.after).get(to as Square)
  if (!piece || piece.type === 'p' || piece.type === 'k') return false
  return exchangeGain(p.after, to) - (p.captured ? VALUE[p.captured as PieceSymbol] : 0) >= 2
}

/** Pieces a move attacks that are worth more than the attacker or undefended. */
function forked(fen: string, uci: string): string[] {
  const chess = new Chess(fen)
  const { to } = parseUci(uci)
  let me
  try { me = chess.move(parseUci(uci)) } catch { return [] }
  const attacker = VALUE[me.promotion ?? me.piece]
  return chess.board().flat()
    .filter((p) => p && p.color !== me.color && p.type !== 'p'
      && chess.attackers(p.square, me.color).includes(to as Square)
      && (VALUE[p.type] > attacker || !chess.attackers(p.square, p.color).length))
    .map((p) => NAME[p!.type])
}

export interface ExplainInput {
  ply: Ply
  label: Label
  before: Score
  after: Score
  bestLine: string[]
  replyLine: string[]
}

/** Plain-language reason built only from engine output and board facts. */
export function explain({ ply, label, before, after, bestLine, replyLine }: ExplainInput): string {
  const side = ply.color === 'w' ? 1 : -1
  const best = uciToSan(ply.before, bestLine.slice(0, 1))[0]
  const instead = best && best !== ply.san ? ` Best was ${best}.` : ''

  if (ply.san.endsWith('#')) return 'Checkmate.'
  if (label === 'book') return 'A known opening move.'
  if (label === 'brilliant') return 'A sound sacrifice: the piece can be taken, but the position holds up.'
  if (label === 'great') return 'The only move that keeps the position. Everything else was clearly worse.'
  if (label === 'best') return 'The strongest move here.'
  if (label === 'excellent' || label === 'good') return `A sound move.${instead}`

  if (after.kind === 'mate' && after.value * side < 0) return `This allows checkmate in ${Math.abs(after.value)}.${instead}`
  if (before.kind === 'mate' && before.value * side > 0) return `This misses checkmate in ${Math.abs(before.value)}.${instead}`

  const reply = replyLine[0]
  if (reply) {
    const replySan = uciToSan(ply.after, [reply])[0]
    const target = new Chess(ply.after).get(parseUci(reply).to as Square)
    if (target && target.color === ply.color && exchangeGain(ply.after, parseUci(reply).to) >= 1)
      return `This loses the ${NAME[target.type]} on ${parseUci(reply).to} to ${replySan}.${instead}`
    const hit = forked(ply.after, reply)
    if (hit.length >= 2) return `This allows ${replySan}, attacking the ${hit[0]} and ${hit[1]} together.${instead}`
  }
  if (bestLine[0]) {
    const to = parseUci(bestLine[0]).to
    const target = new Chess(ply.before).get(to as Square)
    if (target && target.color === other(ply.color) && exchangeGain(ply.before, to) >= 1)
      return `This misses the chance to win a ${NAME[target.type]}.${instead}`
  }
  return `This gives up part of your position.${instead}`
}
