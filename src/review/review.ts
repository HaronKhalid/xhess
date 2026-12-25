import { Chess } from 'chess.js'
import { type Color, plies, START, turnOf } from '../core/moves'
import type { SearchOptions, SearchResult } from '../engine/engine'
import type { EngineLine, Score } from '../engine/uci'
import { explain, isSacrifice } from './explain'
import { type Book, bookKey, openingName } from './openings'
import { type Label, labelMove, moveAccuracy, winFor } from './score'

export interface MoveReview { label: Label; loss: number; accuracy: number; best: string | null; reason: string }
export interface GameReview {
  depth: number
  scores: Score[]
  moves: MoveReview[]
  accuracy: Record<Color, number | null>
  opening: string | null
}
export interface PositionEval { score: Score; lines: EngineLine[] }

const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null)

export function finishedScore(fen: string): Score | null {
  const c = new Chess(fen)
  if (c.isCheckmate()) return { kind: 'over', value: turnOf(fen) === 'w' ? -1 : 1 }
  if (c.isStalemate() || c.isInsufficientMaterial()) return { kind: 'over', value: 0 }
  return null
}

/** Pure step: turns position evaluations into labels, reasons and accuracy. */
export function buildReview(moves: string[], startFen: string, evals: PositionEval[], book: Book, depth: number): GameReview {
  const game = plies(moves, startFen)
  let inBook = startFen === START
  const reviewed = game.map((p, i): MoveReview => {
    const before = evals[i]
    const after = evals[i + 1]
    const best = before.lines[0]?.pv[0] ?? null
    const isBest = best === p.uci
    const winBefore = winFor(before.score, p.color)
    const winAfter = winFor(after.score, p.color)
    const loss = isBest ? 0 : Math.max(0, winBefore - winAfter)
    inBook &&= bookKey(p.after) in book
    const label = labelMove({
      isBest, loss, inBook, winBefore, winAfter,
      winSecond: before.lines[1] ? winFor(before.lines[1].score, p.color) : null,
      sacrifice: isSacrifice(p),
      recapture: !!p.captured && !!game[i - 1]?.captured && game[i - 1].uci.slice(2, 4) === p.uci.slice(2, 4),
    })
    return {
      label, loss, best, accuracy: moveAccuracy(loss),
      reason: explain({
        ply: p, label, before: before.score, after: after.score,
        bestLine: before.lines[0]?.pv ?? [], replyLine: after.lines[0]?.pv ?? [],
      }),
    }
  })
  const of = (c: Color) => mean(reviewed.filter((_, i) => game[i].color === c).map((m) => m.accuracy))
  return {
    depth, scores: evals.map((e) => e.score), moves: reviewed,
    accuracy: { w: of('w'), b: of('b') },
    opening: openingName(book, game.map((p) => p.after)),
  }
}

export interface ReviewOptions {
  moves: string[]
  startFen: string
  depth: number
  book: Book
  search: (o: SearchOptions) => Promise<SearchResult>
  signal?: AbortSignal
  onProgress?: (done: number, total: number) => void
}

export async function reviewGame(o: ReviewOptions): Promise<GameReview> {
  const fens = [o.startFen, ...plies(o.moves, o.startFen).map((p) => p.after)]
  const evals: PositionEval[] = []
  for (let i = 0; i < fens.length; i++) {
    const over = finishedScore(fens[i])
    if (over) evals.push({ score: over, lines: [] })
    else {
      const { lines } = await o.search({
        startFen: o.startFen, moves: o.moves.slice(0, i), depth: o.depth, multipv: 2, signal: o.signal,
      })
      if (!lines.length) throw new Error('The engine returned no evaluation.')
      evals.push({ score: lines[0].score, lines })
    }
    o.onProgress?.(i + 1, fens.length)
  }
  return buildReview(o.moves, o.startFen, evals, o.book, o.depth)
}
