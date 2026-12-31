import { describe, expect, it } from 'vitest';
import { judgeMove, onMine, onYours } from './coachplay';
import { paceOf, ratingHistory } from './rating';
import type { GameRecord } from './types';

const game = (date: number, result: GameRecord['result'], botLevel = 4, timeControl = '3+2'): GameRecord => ({ id: 'g' + date, date, white: 'You', black: 'Bot', you: 'w', botLevel, timeControl, result, reason: 'checkmate', moves: [] });

describe('rating against bots', () => {
  it('rises with wins, falls with losses and splits by pace', () => {
    const h = ratingHistory([game(2, '0-1'), game(1, '1-0')]);
    expect(h[0].rating).toBeGreaterThan(800);
    expect(h[1].rating).toBeLessThan(h[0].rating);
    expect(ratingHistory([game(1, '1-0', 4, '10+0')], 'Blitz')).toEqual([]);
    expect([paceOf('3+2'), paceOf('15+10'), paceOf('none')]).toEqual(['Blitz', 'Rapid', 'No clock']);
  });
});

describe('coach', () => {
  const start = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  const after = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1';
  it('praises the best move and flags a bad one', () => {
    expect(judgeMove({ score: { cp: 30 }, best: 'e2e4' }, { score: { cp: 30 } }, 'e2e4', 'w')).toBe('best');
    expect(judgeMove({ score: { cp: 30 }, best: 'e2e4' }, { score: { cp: -400 } }, 'f2f3', 'w')).toBe('blunder');
    expect(onYours('mistake', 'e4', start, { score: { cp: 0 }, best: 'd2d4' }, after, 1)).toContain('d4');
  });
  it('talks about its own move', () => {
    expect(onMine('Qh4#', after, 3)).toContain('mate');
    expect(onMine('e5', 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2', 2)).toContain('e5');
  });
});

describe('ratings from people and imported games', () => {
  const g = (id: string, white: string, black: string, extra = {}) => ({ id, date: Number(id), white, black, moves: ['e2e4', 'a7a6', `m${id}`], result: '1-0' as const, timeControl: '10+0', reason: 'checkmate', source: 'played' as const, ...extra });
  const rate = (games: Parameters<typeof ratingHistory>[0], name = 'Dan') => ratingHistory(games, undefined, name).map((p) => p.rating);
  it('counts pass and play for the side with your name', () => {
    expect(rate([g('1', 'dan', 'Sam')])).toEqual([832]);
    expect(rate([g('1', 'Sam', 'Dan')])).toEqual([768]);
    expect(rate([g('1', 'Sam', 'Ali')])).toEqual([]);
    expect(rate([g('1', 'White', 'Black')], '')).toEqual([]);
  });
  it('counts an imported game by name, once, and uses the ratings in it', () => {
    const one = g('1', 'Dan', 'Sam', { source: 'imported', elo: { b: 1600 } });
    expect(rate([one])[0]).toBeGreaterThan(850);
    expect(rate([one, { ...one, id: '2', date: 2 }])).toHaveLength(1);
    expect(rate([g('1', 'Magnus', 'Sam', { source: 'imported', you: 'w' })])).toEqual([]);
  });
});
