import { Chess } from 'chess.js';
import { splitUci } from './tree';
import type { Color, Result } from './types';

export interface Outcome { result: Result; reason: string }
const replay = (moves: string[], startFen?: string) => { const c = new Chess(startFen); moves.forEach((m) => c.move(splitUci(m))); return c; };

/** Replayed from the start, because repetition depends on the whole game. */
export function outcome(moves: string[], startFen?: string): Outcome | null {
  const c = replay(moves, startFen);
  if (c.isCheckmate()) return { result: c.turn() === 'w' ? '0-1' : '1-0', reason: 'checkmate' };
  if (c.isStalemate()) return { result: '1/2-1/2', reason: 'stalemate' };
  if (c.isInsufficientMaterial()) return { result: '1/2-1/2', reason: 'insufficient material' };
  if (c.isThreefoldRepetition()) return { result: '1/2-1/2', reason: 'repetition' };
  if (c.isDrawByFiftyMoves()) return { result: '1/2-1/2', reason: 'the fifty-move rule' };
  return null;
}

/** Running out of time loses, unless the other side has only a king left to win with. */
export function outOfTime(moves: string[], loser: Color, startFen?: string): Outcome {
  const canWin = replay(moves, startFen).board().flat().some((p) => p && p.color !== loser && p.type !== 'k');
  return canWin ? { result: loser === 'w' ? '0-1' : '1-0', reason: 'time' } : { result: '1/2-1/2', reason: 'insufficient material' };
}
