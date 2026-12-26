import { describe, expect, it, vi } from 'vitest';
vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {}, removeItem: () => {} });
const { achievements, longestStreak } = await import('./achievements');
const { choices, myMoves } = await import('./explorer');
const { completeFen, fenProblem, possibleCastling, toCells, toPlacement } = await import('./fen');
const { withOpponent } = await import('./profile');
const { fixedLines, lineId, spoken } = await import('./speech');
const { gameToPgn, parsePgn, movesOf, splitGames } = await import('./pgn');
const { START_FEN } = await import('./tree');
import type { GameRecord } from './types';

const game = (over: Partial<GameRecord>): GameRecord => ({ id: 'g', date: Date.UTC(2026, 0, 2, 12), white: 'You', black: 'Moss', you: 'w', botLevel: 3, timeControl: '3+2', result: '1-0', reason: 'resignation', moves: ['e2e4', 'e7e5'], source: 'played', ...over });

describe('PGN files', () => {
  it('reads clock tags, rest-of-line comments, zero castling and a byte-order mark', () => {
    const p = parsePgn('\uFEFF[Event "x"]\n% note\n1. e4 { [%clk 0:03:00] } e5 ; the main line\n2. Nf3 {sharp; very} Nc6 3. Bc4 Bc5 4. 0-0 Nf6 *');
    expect(movesOf(p.tree)).toHaveLength(8);
    expect(Object.values(p.tree.nodes).map((n) => n.comment).filter(Boolean)).toEqual(['sharp; very']);
  });
  it('writes a saved game that reads back the same, and splits files of many', () => {
    const one = gameToPgn(game({})), two = gameToPgn(game({ moves: ['d2d4'], result: '*' }));
    expect(one).toContain('[TimeControl "180+2"]');
    expect(one).toContain('[Date "2026.01.02"]');
    const parts = splitGames(`${one}\n${two}`);
    expect(parts.map((x) => movesOf(parsePgn(x).tree))).toEqual([['e2e4', 'e7e5'], ['d2d4']]);
  });
});

describe('set-up positions', () => {
  it('accepts real positions and explains bad ones', () => {
    expect(fenProblem(START_FEN)).toBeNull();
    expect(fenProblem('8/8/8/8/8/8/8/4K3 w - - 0 1')).toMatch(/Black needs exactly one king/);
    expect(fenProblem('4k2P/8/8/8/8/8/8/4K3 w - - 0 1')).toMatch(/Pawns/);
    expect(fenProblem('4k3/8/8/8/8/8/4R3/4K3 w - - 0 1')).toMatch(/Black is in check/);
    expect(fenProblem('4k3/8/8 w - - 0 1')).toMatch(/eight rows/);
  });
  it('converts squares both ways and limits castling to unmoved pieces', () => {
    const placement = START_FEN.split(' ')[0];
    expect(toPlacement(toCells(placement))).toBe(placement);
    expect(possibleCastling(toCells('r3k3/8/8/8/8/8/8/4K2R'))).toBe('Kq');
    expect(completeFen('4k3/8/8/8/8/8/8/4K3 b')).toBe('4k3/8/8/8/8/8/8/4K3 b - - 0 1');
  });
});

describe('opening explorer', () => {
  it('lists named moves first and adds your own results', () => {
    const key = START_FEN.split(' ').slice(0, 3).join(' ');
    const list = choices(START_FEN, { [key]: { d2d4: 9, e2e4: 12 } }, {}, myMoves([game({}), game({ result: '0-1' }), game({ moves: ['a2a3'], result: '1/2-1/2' })]));
    expect(list.map((c) => [c.san, c.lines, c.mine])).toEqual([['e4', 12, [1, 0, 1]], ['d4', 9, undefined], ['a3', 0, [0, 1, 0]]]);
  });
});

describe('local opponents', () => {
  it('keeps the latest first, once each, and skips placeholders and yourself', () => {
    let list = withOpponent([], '  Sara   Khan ');
    list = withOpponent(withOpponent(list, 'Ben'), 'sara khan');
    expect(list).toEqual(['sara khan', 'Ben']);
    for (const n of ['', 'White', 'black', 'You', 'me']) expect(withOpponent(list, n, 'Me')).toBe(list);
  });
});

describe('voice', () => {
  it('says notation the way people do', () => {
    expect(spoken('Nf3 is best. O-O, then Qxd5+ and exd5.')).toBe('knight f3 is best. castles short, then queen takes d5, check and e takes d5.');
    expect(spoken('e8=Q wins, Rae1 too. “En passant”')).toBe('e8 becomes a queen wins, rook a e1 too. En passant');
  });
  it('gives every recordable sentence its own file name', () => {
    const lines = fixedLines();
    expect(lines.length).toBeGreaterThan(80);
    expect(new Set(lines.map(lineId)).size).toBe(lines.length);
  });
});

describe('achievements', () => {
  it('finds the longest run of days, across a month end', () => { expect(longestStreak({ '2026-01-30': 1, '2026-01-31': 1, '2026-02-01': 1, '2026-02-05': 1 })).toBe(3); });
  it('counts wins and caps progress at the goal', () => {
    const list = achievements({ games: [game({}), game({ id: 'h', result: '0-1' })], reviews: [], puzzles: { rating: 1600, best: 2, done: [] }, training: { lessons: [], drills: [], runs: [], days: {} }, solvedDaily: {} });
    const by = Object.fromEntries(list.map((a) => [a.id, a.value]));
    expect(by).toMatchObject({ 'first-win': 1, 'first-game': 1, 'games-25': 2, 'bots-4': 1, 'rating-1500': 1500 });
    expect(new Set(list.map((a) => a.id)).size).toBe(list.length);
  });
});
