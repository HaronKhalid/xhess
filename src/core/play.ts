import { Chess } from 'chess.js'
import { type Color, legal, other, replay } from './moves'

export interface TimeControl { baseMs: number; incMs: number }
export interface PlayConfig { human: Color | 'both'; level: number; time: TimeControl | null }
export interface Outcome { result: '1-0' | '0-1' | '1/2-1/2'; reason: string }

export interface PlayGame {
  id: string
  createdAt: number
  config: PlayConfig
  moves: string[]
  /** Time left at the start of the current turn. */
  clock: Record<Color, number>
  /** null until the first move, so nobody loses time before the game begins. */
  turnStartedAt: number | null
  outcome: Outcome | null
}

export function newGame(config: PlayConfig, now = Date.now()): PlayGame {
  const base = config.time?.baseMs ?? 0
  return {
    id: crypto.randomUUID(), createdAt: now, config, moves: [],
    clock: { w: base, b: base }, turnStartedAt: null, outcome: null,
  }
}

export const turn = (g: PlayGame): Color => (g.moves.length % 2 ? 'b' : 'w')
const winFor = (c: Color) => (c === 'w' ? '1-0' : '0-1') as Outcome['result']

export function boardOutcome(chess: Chess): Outcome | null {
  if (chess.isCheckmate()) return { result: winFor(other(chess.turn())), reason: 'Checkmate' }
  if (chess.isStalemate()) return { result: '1/2-1/2', reason: 'Stalemate' }
  if (chess.isInsufficientMaterial()) return { result: '1/2-1/2', reason: 'Insufficient material' }
  if (chess.isThreefoldRepetition()) return { result: '1/2-1/2', reason: 'Threefold repetition' }
  if (chess.isDrawByFiftyMoves()) return { result: '1/2-1/2', reason: 'Fifty-move rule' }
  return null
}

export function timeLeft(g: PlayGame, color: Color, now: number): number {
  const running = !g.outcome && g.turnStartedAt !== null && turn(g) === color
  return Math.max(0, g.clock[color] - (running ? now - g.turnStartedAt! : 0))
}

/** Ends the game if the side to move has run out of time. */
export function checkFlag(g: PlayGame, now: number): PlayGame {
  const side = turn(g)
  if (g.outcome || !g.config.time || timeLeft(g, side, now) > 0) return g
  const winner = other(side)
  const bareKing = !replay(g.moves).board().flat().some((p) => p && p.color === winner && p.type !== 'k')
  return {
    ...g,
    clock: { ...g.clock, [side]: 0 },
    outcome: bareKing
      ? { result: '1/2-1/2', reason: 'Time out, but not enough material to win' }
      : { result: winFor(winner), reason: 'Time out' },
  }
}

/** Returns the same object when the move is illegal or the game is over. */
export function applyMove(g: PlayGame, uci: string, now: number): PlayGame {
  g = checkFlag(g, now)
  if (g.outcome) return g
  const chess = replay(g.moves)
  const lan = legal(chess.fen(), uci)
  if (!lan) return g
  const side = turn(g)
  const left = timeLeft(g, side, now) + (g.config.time?.incMs ?? 0)
  chess.move({ from: lan.slice(0, 2), to: lan.slice(2, 4), promotion: lan[4] })
  return {
    ...g,
    moves: [...g.moves, lan],
    clock: g.config.time ? { ...g.clock, [side]: left } : g.clock,
    turnStartedAt: now,
    outcome: boardOutcome(chess),
  }
}

export function resign(g: PlayGame): PlayGame {
  if (g.outcome) return g
  const loser = g.config.human === 'both' ? turn(g) : g.config.human
  return { ...g, outcome: { result: winFor(other(loser)), reason: 'Resignation' } }
}

/** Take-backs are for untimed games. Against the bot it returns to your own turn. */
export function undoCount(g: PlayGame): number {
  if (g.config.time || g.outcome) return 0
  if (g.config.human === 'both') return Math.min(1, g.moves.length)
  const n = turn(g) === g.config.human ? 2 : 1
  return g.moves.length >= n ? n : 0
}
export function undo(g: PlayGame): PlayGame {
  const n = undoCount(g)
  return n ? { ...g, moves: g.moves.slice(0, -n) } : g
}

export function formatClock(ms: number): string {
  if (ms < 10_000) return `0:0${(Math.floor(ms / 100) / 10).toFixed(1)}`
  const s = Math.ceil(ms / 1000)
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const ss = String(s % 60).padStart(2, '0')
  return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`
}
