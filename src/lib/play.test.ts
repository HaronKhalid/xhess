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
