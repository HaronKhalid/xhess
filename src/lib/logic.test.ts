import { describe, expect, it } from 'vitest';
import { BOTS, sampleMove } from './bots';
import { explain } from './coach';
import { fromV1 } from './db';
import { outcome, outOfTime } from './outcome';
import { movesOf, parsePgn, toPgn } from './pgn';
import { captureGain, epd, reviewGame } from './review';
import { formatScore, moveAccuracy, winChance } from './score';
import { addMove, mainline, newTree, prune, treeFromMoves } from './tree';
import type { PositionEval, Score } from './types';
import { parseInfo } from './uci';

const u = (s: string) => s.split(' ');
const ev = (cp: number, best: string, second?: number): PositionEval => ({ score: { cp }, best, pv: [best], ...(second === undefined ? {} : { second: { cp: second } }) });

describe('game endings', () => {
  it('detects mate, stalemate and repetition', () => {
    expect(outcome(u('f2f3 e7e5 g2g4 d8h4'))).toEqual({ result: '0-1', reason: 'checkmate' });
    expect(outcome(u('g1f3 g8f6 f3g1 f6g8 g1f3 g8f6 f3g1 f6g8'))?.reason).toBe('repetition');
    expect(outcome(u('e2e3 a7a5 d1h5 a8a6 h5a5 h7h5 h2h4 a6h6 a5c7 f7f6 c7d7 e8f7 d7b7 d8d3 b7b8 d3h7 b8c8 f7g6 c8e6'))?.reason).toBe('stalemate');
    expect(outcome(u('e2e4'))).toBeNull();
  });
  it('draws on time when the winner has a bare king', () => {
    expect(outOfTime(['e2e4'], 'b')).toEqual({ result: '1-0', reason: 'time' });
    expect(outOfTime([], 'w', '4k3/8/8/8/8/8/4Q3/4K3 w - - 0 1').result).toBe('1/2-1/2');
  });
});

describe('PGN', () => {
  it('round-trips moves, variations and custom starts', () => {
    const p = parsePgn('1. e4 {good} e5 (1... c5 2. Nf3) 2. Nf3 1-0');
    expect(movesOf(p.tree)).toEqual(u('e2e4 e7e5 g1f3'));
    const again = parsePgn(toPgn(p.tree, {}, p.result));
    expect(again.result).toBe('1-0');
    expect(Object.keys(again.tree.nodes)).toHaveLength(Object.keys(p.tree.nodes).length);
    const t = treeFromMoves(['a7a8q'], '8/P6k/8/8/8/8/8/K7 w - - 0 1');
    expect(mainline(parsePgn(toPgn(t, {}, '*')).tree)[1].san).toBe('a8=Q');
  });
  it('rejects junk and illegal moves', () => {
    expect(() => parsePgn('hello there')).toThrow();
    expect(() => parsePgn('1. e5')).toThrow(/1\. "e5" isn't legal/);
  });
});

describe('move tree', () => {
  it('branches, rejects illegal moves and prunes', () => {
    const t = treeFromMoves(u('e2e4 e7e5')), r = addMove(t, 'n1', 'c7c5')!;
    expect(r.tree.nodes.n1.children).toHaveLength(2);
    expect(addMove(newTree(), 'n0', 'e2e5')).toBeNull();
    expect(prune(r.tree, r.id).nodes.n1.children).toHaveLength(1);
  });
});

describe('engine output and scores', () => {
  it('reads scores from White’s side and skips bounds', () => {
    expect(parseInfo('info depth 12 multipv 2 score cp 34 nodes 9 nps 9 pv e7e5 g1f3', 'b')).toMatchObject({ rank: 2, score: { cp: -34 }, pv: ['e7e5', 'g1f3'] });
    expect(parseInfo('info depth 9 score cp 5 lowerbound pv a2a3', 'w')).toBeNull();
  });
  it('maps scores to win chance and accuracy', () => {
    expect(winChance({ cp: 0 })).toBe(50);
    expect(winChance({ mate: -3 } as Score)).toBe(0);
    expect(formatScore({ mate: -2 })).toBe('−M2');
    expect(moveAccuracy(50, 60)).toBeCloseTo(100, 3);
    expect(moveAccuracy(100, 0)).toBe(0);
  });
  it('always gives a beginner bot a legal move', () => {
    const e = BOTS[0].engine; if (e.kind !== 'sample') throw new Error();
    for (const r of [0, 0.5, 0.999]) expect(['a2a3', 'b2b3']).toContain(sampleMove(e, [], ['a2a3', 'b2b3'], 'w', () => r));
  });
});

describe('review', () => {
  it('labels and explains a hung queen', () => {
    const moves = u('e2e4 e7e5 d1h5 b8c6 h5e5 c6e5');
    const r = reviewGame(moves, [ev(30, 'e2e4'), ev(30, 'e7e5'), ev(30, 'g1f3'), ev(0, 'b8c6'), ev(0, 'f1c4'), ev(-800, 'c6e5'), ev(-800, 'd2d4')], {});
    expect(r.moves[4]).toMatchObject({ label: 'blunder', theme: 'Hung a piece', bestSan: 'Bc4' });
    const n = mainline(treeFromMoves(moves));
    expect(explain(r.moves[4], r, n[4], n[5])).toContain('queen on e5 open to Nxe5');
    expect(r.accuracy.b).toBe(100);
  });
  it('does not hide a blunder behind an opening name', () => {
    const n = mainline(treeFromMoves(u('f2f3 e7e5 g2g4')));
    const mate: PositionEval = { score: { mate: -1 }, best: 'd8h4', pv: ['d8h4'] };
    const r = reviewGame(u('f2f3 e7e5 g2g4'), [ev(0, 'e2e4'), ev(-60, 'e7e5'), ev(-70, 'e2e3'), mate], { [epd(n[3].fen)]: ['A00', 'Trap'] });
    expect(r.moves.map((m) => m.label)).toEqual(['book', 'book', 'blunder']);
    expect(r.moves[2].theme).toBe('Allowed a checkmate');
  });
  it('counts exchanges', () => {
    expect(captureGain('4k3/8/8/3n4/4P3/8/8/4K3 w - - 0 1', 'd5')).toBe(3);
    expect(captureGain('4k3/8/2p5/3p4/8/8/8/3QK3 w - - 0 1', 'd5')).toBe(0);
  });
});

it('converts games saved by the first release', () => {
  expect(fromV1({ id: 'a', createdAt: 5, white: 'Computer (Club)', black: 'You', result: '1-0', reason: 'Time out', moves: ['e2e4'], startFen: 'x' }))
    .toMatchObject({ id: 'a', date: 5, white: 'Bram', black: 'You', you: 'b', botLevel: 4, reason: 'time' });
});

describe('a miss', () => {
  it('is a chance given by the opponent and let go', () => {
    const r = reviewGame(u('e2e4 e7e5 g1f3'), [ev(0, 'e2e4'), ev(0, 'e7e5'), ev(120, 'd2d4'), ev(0, 'b8c6')], {});
    expect(r.moves[1].label).toBe('mistake');
    expect(r.moves[2].label).toBe('miss');
  });
});
