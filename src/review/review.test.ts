import { describe, expect, it } from 'vitest'
import { plies, START } from '../core/moves'
import { parseInfo, type Score } from '../engine/uci'
import { exchangeGain, isSacrifice } from './explain'
import { bookKey } from './openings'
import { buildReview, finishedScore, type PositionEval } from './review'
import { labelMove, moveAccuracy, winPercent } from './score'

const cp = (value: number): Score => ({ kind: 'cp', value })
const ev = (score: Score, ...pvs: string[]): PositionEval => ({
  score, lines: pvs.map((pv, i) => ({ rank: i + 1, depth: 10, score, pv: [pv] })),
})

describe('uci', () => {
  it('reports scores from White and skips bounds', () => {
    const l = 'info depth 12 seldepth 18 multipv 2 score cp 34 nodes 9 nps 9 time 1 pv e7e5 g1f3'
    expect(parseInfo(l, 'b')).toEqual({ rank: 2, depth: 12, score: cp(-34), pv: ['e7e5', 'g1f3'] })
    expect(parseInfo('info depth 9 score mate -2 pv a2a3', 'w')?.score).toEqual({ kind: 'mate', value: -2 })
    expect(parseInfo('info depth 9 score cp 5 lowerbound pv a2a3', 'w')).toBeNull()
  })
})

describe('scoring', () => {
  it('maps evaluations to win chances', () => {
    expect(winPercent(cp(0))).toBe(50)
    expect(winPercent(cp(100))).toBeCloseTo(59.1, 1)
    expect(winPercent({ kind: 'mate', value: -3 })).toBe(0)
  })
  it('keeps accuracy in range', () => {
    expect([moveAccuracy(0), moveAccuracy(100)]).toEqual([100, 0])
  })
  it('labels by loss', () => {
    const base = { isBest: false, inBook: false, winBefore: 60, winAfter: 50, winSecond: 58, sacrifice: false, recapture: false }
    const at = (loss: number) => labelMove({ ...base, loss })
    expect([1, 3, 7, 15, 30].map(at)).toEqual(['excellent', 'good', 'inaccuracy', 'mistake', 'blunder'])
    expect([4, 40].map((loss) => labelMove({ ...base, inBook: true, loss }))).toEqual(['book', 'blunder'])
    expect(labelMove({ ...base, isBest: true, loss: 0, winSecond: 40 })).toBe('great')
    expect(labelMove({ ...base, isBest: true, loss: 0, sacrifice: true })).toBe('brilliant')
  })
})

describe('board facts', () => {
  it('counts exchanges', () => {
    expect(exchangeGain('4k3/8/8/3n4/4P3/8/8/4K3 w - - 0 1', 'd5')).toBe(3)
    expect(exchangeGain('4k3/8/2p5/3p4/8/8/8/3QK3 w - - 0 1', 'd5')).toBe(0)
  })
  it('spots a sacrifice but not a safe move', () => {
    const p = plies(['e2e4', 'e7e5', 'f1c4', 'b8c6', 'c4f7', 'e8f7'])
    expect(isSacrifice(p[4])).toBe(true)
    expect(isSacrifice(p[2])).toBe(false)
  })
})

describe('review', () => {
  it('explains a hung queen for either colour and scores checkmate', () => {
    const moves = ['e2e4', 'e7e5', 'd1h5', 'b8c6', 'h5e5', 'c6e5']
    const r = buildReview(moves, START, [
      ev(cp(30), 'e2e4'), ev(cp(30), 'e7e5'), ev(cp(30), 'g1f3'), ev(cp(0), 'b8c6'),
      ev(cp(0), 'f1c4'), ev(cp(-800), 'c6e5'), ev(cp(-800), 'd2d4'),
    ], {}, 10)
    expect(r.moves[4]).toMatchObject({ label: 'blunder', reason: 'This loses the queen on e5 to Nxe5. Best was Bc4.' })
    expect(r.accuracy.b).toBe(100)
    expect(r.accuracy.w).toBeLessThan(80)
    expect(finishedScore(plies(['f2f3', 'e7e5', 'g2g4', 'd8h4']).at(-1)!.after)).toEqual({ kind: 'over', value: -1 })
  })
  it('stops book at the first unknown move', () => {
    const p = plies(['e2e4', 'a7a6'])
    const r = buildReview(['e2e4', 'a7a6'], START, [ev(cp(30), 'e2e4'), ev(cp(30), 'e7e5'), ev(cp(40), 'd2d4')],
      { [bookKey(p[0].after)]: "B00 King's Pawn Game" }, 10)
    expect(r.moves.map((m) => m.label)).toEqual(['book', 'excellent'])
    expect(r.opening).toBe("B00 King's Pawn Game")
  })
})
