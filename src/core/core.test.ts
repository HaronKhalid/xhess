import { describe, expect, it } from 'vitest'
import { legal, plies, START, uciToSan } from './moves'
import { parseImport, parsePgn, toPgn } from './pgn'
import { applyMove, checkFlag, formatClock, newGame, type PlayConfig, resign, timeLeft, undo } from './play'

const run = (config: PlayConfig, moves: string[]) =>
  moves.reduce((g, m) => applyMove(g, m, 0), newGame(config, 0))
const free: PlayConfig = { human: 'both', level: 0, time: null }
const blitz: PlayConfig = { human: 'both', level: 0, time: { baseMs: 1000, incMs: 100 } }

describe('moves', () => {
  it('rejects illegal moves and requires a promotion piece', () => {
    expect(legal(START, 'e2e5')).toBeNull()
    expect(legal('8/P6k/8/8/8/8/8/K7 w - - 0 1', 'a7a8q')).toBe('a7a8q')
  })
  it('handles castling and en passant', () => {
    expect(plies(['e2e4', 'a7a6', 'e4e5', 'd7d5', 'e5d6']).at(-1)!.san).toBe('exd6')
    expect(plies(['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'f8c5', 'e1g1']).at(-1)!.san).toBe('O-O')
  })
  it('stops SAN conversion at a bad move', () => {
    expect(uciToSan(START, ['e2e4', 'e2e4'])).toEqual(['e4'])
  })
})

describe('play', () => {
  it('detects checkmate, stalemate and repetition', () => {
    expect(run(free, ['f2f3', 'e7e5', 'g2g4', 'd8h4']).outcome).toEqual({ result: '0-1', reason: 'Checkmate' })
    const shuffle = ['g1f3', 'g8f6', 'f3g1', 'f6g8']
    expect(run(free, [...shuffle, ...shuffle]).outcome?.reason).toBe('Threefold repetition')
    const stale = 'e2e3 a7a5 d1h5 a8a6 h5a5 h7h5 h2h4 a6h6 a5c7 f7f6 c7d7 e8f7 d7b7 d8d3 b7b8 d3h7 b8c8 f7g6 c8e6'
    expect(run(free, stale.split(' ')).outcome?.reason).toBe('Stalemate')
  })
  it('ignores moves after the end', () => {
    const g = run(free, ['f2f3', 'e7e5', 'g2g4', 'd8h4'])
    expect(applyMove(g, 'a2a3', 0)).toBe(g)
  })
  it('runs the clock from the first move and adds increment', () => {
    let g = newGame(blitz, 0)
    expect(timeLeft(g, 'w', 5000)).toBe(1000)
    g = applyMove(g, 'e2e4', 5000)
    g = applyMove(g, 'e7e5', 5400)
    expect(g.clock).toEqual({ w: 1100, b: 700 })
  })
  it('flags the side to move, even if a late move arrives', () => {
    const g = applyMove(newGame(blitz, 0), 'e2e4', 0)
    expect(checkFlag(g, 999).outcome).toBeNull()
    const late = applyMove(g, 'e7e5', 1000)
    expect(late.outcome).toEqual({ result: '1-0', reason: 'Time out' })
    expect(late.moves).toHaveLength(1)
  })
  it('undoes back to the human turn and never in timed games', () => {
    const vsBot: PlayConfig = { human: 'w', level: 0, time: null }
    expect(undo(run(vsBot, ['e2e4', 'e7e5'])).moves).toEqual([])
    expect(undo(run(vsBot, ['e2e4'])).moves).toEqual([])
    const black = run({ ...vsBot, human: 'b' }, ['e2e4'])
    expect(undo(black)).toBe(black)
    expect(undo(run(blitz, ['e2e4'])).moves).toHaveLength(1)
  })
  it('resigns for the human', () => {
    expect(resign(run({ human: 'b', level: 0, time: null }, ['e2e4'])).outcome?.result).toBe('1-0')
  })
  it('formats clocks', () => {
    expect([formatClock(600_000), formatClock(9_950), formatClock(3_600_000)]).toEqual(['10:00', '0:09.9', '1:00:00'])
  })
})

describe('pgn', () => {
  it('round-trips, including custom start positions', () => {
    const g = { startFen: START, moves: ['e2e4', 'e7e5'], white: 'Ann', black: 'Bo', result: '1-0' }
    expect(parsePgn(toPgn(g))).toEqual(g)
    const custom = { ...g, startFen: '8/P6k/8/8/8/8/8/K7 w - - 0 1', moves: ['a7a8q'] }
    expect(parsePgn(toPgn(custom))).toEqual(custom)
  })
  it('reads comments, variations and FEN, and rejects junk', () => {
    expect(parseImport('1. e4 {good} e5 (1... c5 2. Nf3) 2. Nf3 *').moves).toHaveLength(3)
    expect(parseImport('8/P6k/8/8/8/8/8/K7 w - - 0 1').moves).toEqual([])
    expect(() => parseImport('hello there')).toThrow()
    expect(() => parseImport('')).toThrow()
  })
})
