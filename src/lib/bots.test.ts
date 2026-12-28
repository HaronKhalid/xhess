import { describe, expect, it } from 'vitest';
import { Chess } from 'chess.js';
import { ADAPTIVE_ID, bookMove, botById, BOTS, engineFor, ENGINE_ID, GROUPS, isBotId, styled } from './bots';
import { botCrowns, crownsFor } from './progress';
import { pointsFor, ratingChange } from './scoring';
import { styleScore } from './styles';
import { paceOf, parseTc, PRESETS, tcName } from './time';
import { splitUci } from './tree';
import type { GameRecord } from './types';
import { ratingHistory } from './rating';

describe('bot roster', () => {
  it('has unique names, ids in order, and every group filled', () => {
    expect(BOTS.length).toBeGreaterThanOrEqual(45);
    expect(new Set(BOTS.map((b) => b.name)).size).toBe(BOTS.length);
    BOTS.forEach((b, i) => expect(b.level).toBe(i + 1));
    GROUPS.forEach((g) => expect(BOTS.some((b) => b.group === g)).toBe(true));
  });
  it('only follows openings made of legal moves', () => {
    for (const b of BOTS) for (const line of b.book ?? []) { const c = new Chess(); for (const m of line.split(' ')) expect(() => c.move(splitUci(m))).not.toThrow(); }
    expect(bookMove({ book: ['e2e4 e7e5'] }, ['e2e4'])).toBe('e7e5');
    expect(bookMove({ book: ['e2e4 e7e5'] }, ['d2d4'])).toBeUndefined();
  });
  it('gets stronger settings as the rating rises', () => {
    let spread = Infinity, elo = 0;
    for (let r = 100; r <= 3000; r += 50) {
      const e = engineFor(r);
      if (e.kind === 'sample') { expect(e.spread).toBeLessThanOrEqual(spread); spread = e.spread; }
      if (e.kind === 'elo') { expect(e.elo).toBeGreaterThanOrEqual(Math.max(1320, elo)); elo = e.elo; }
    }
    expect(engineFor(3000).kind).toBe('full');
  });
  it('knows the two bots whose strength varies', () => {
    expect(botById(ADAPTIVE_ID, 1234).rating).toBe(1234);
    expect(botById(ENGINE_ID, 99999).rating).toBe(3000);
    expect(isBotId(ENGINE_ID) && isBotId(BOTS.length)).toBe(true);
    expect(isBotId(0) || isBotId(BOTS.length + 1)).toBe(false);
  });
});

describe('styles', () => {
  const start = new Chess().fen();
  it('likes different moves', () => {
    expect(styleScore(start, 'g1f3', 'knights')).toBeGreaterThan(styleScore(start, 'e2e4', 'knights'));
    expect(styleScore(start, 'e2e4', 'pawns')).toBeGreaterThan(styleScore(start, 'g1f3', 'pawns'));
    expect(styleScore(start, 'zz', 'attacker')).toBe(0);
  });
  it('never swaps to a clearly worse move', () => {
    const line = (uci: string, cp: number) => ({ score: { cp }, pv: [uci], depth: 8 }) as never;
    expect(styled(start, [line('e2e4', 40), line('g1f3', 30)], 'e2e4', 'knights', 'w')).toBe('g1f3');
    expect(styled(start, [line('e2e4', 40), line('g1f3', -300)], 'e2e4', 'knights', 'w')).toBe('e2e4');
  });
});

describe('time controls', () => {
  it('sorts presets into the pace they are listed under', () => PRESETS.forEach((g) => g.list.forEach((t) => expect(paceOf(t)).toBe(g.pace))));
  it('accepts sensible custom clocks only', () => {
    expect(parseTc('0.5+2')).toEqual({ minutes: 0.5, increment: 2 });
    ['0+5', '181+0', '5+61', 'abc', '5'].forEach((t) => expect(parseTc(t)).toBeNull());
    expect(tcName('0.5+0')).toBe('30 sec');
    expect(tcName('3+2')).toBe('3 + 2');
    expect(tcName('none')).toBe('No clock');
  });
});

describe('scores', () => {
  const game = (id: string, help?: number): GameRecord => ({ id, date: Number(id), botLevel: 3, you: 'w', result: '1-0', help, timeControl: '3+0', source: 'played' }) as GameRecord;
  it('gives crowns by how much help you had, and keeps the best', () => {
    expect([crownsFor(0), crownsFor(2), crownsFor(5)]).toEqual([3, 2, 1]);
    expect(botCrowns([game('1', 4), game('2'), game('3', 1)]).get(3)).toBe(3);
  });
  it('does not rate games where you had help', () => expect(ratingHistory([game('1'), game('2', 1)]).map((p) => p.id)).toEqual(['1']));
  it('rewards harder puzzles, streaks and speed, and nothing for a miss', () => {
    expect(pointsFor(2000, true, 1, 60_000).total).toBeGreaterThan(pointsFor(800, true, 1, 60_000).total);
    expect(pointsFor(1200, true, 6, 60_000).total).toBeGreaterThan(pointsFor(1200, true, 1, 60_000).total);
    expect(pointsFor(1200, true, 1, 2000).total).toBeGreaterThan(pointsFor(1200, true, 1, 60_000).total);
    expect(pointsFor(1200, false, 9, 1000).total).toBe(0);
    expect(ratingChange(1200, 1200, true, 50, true)).toBe(0);
    expect(ratingChange(1200, 1200, true, 0)).toBeGreaterThan(ratingChange(1200, 1200, true, 50));
  });
});
