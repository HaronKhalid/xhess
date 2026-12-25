import { Chess } from 'chess.js';
import { PIECE_NAME } from '../components/pieces';
import { biggestHanging } from './review';
import { winFor } from './score';
import { splitUci } from './tree';
import type { Color, Label, PieceType, Score } from './types';

export interface Eval { score: Score; best?: string }
export const COACH_LEVELS = [{ level: 1, name: 'New to chess' }, { level: 2, name: 'Beginner' }, { level: 3, name: 'Improver' }, { level: 4, name: 'Intermediate' }];

export function judgeMove(before: Eval, after: Eval, uci: string, color: Color): Label {
  const drop = winFor(before.score, color) - winFor(after.score, color);
  return drop >= 20 ? 'blunder' : drop >= 10 ? 'mistake' : drop >= 5 ? 'inaccuracy' : before.best === uci ? 'best' : drop < 2 ? 'excellent' : 'good';
}
const pick = (a: string[], n: number) => a[n % a.length];
const sanOf = (fen: string, uci?: string) => { if (!uci) return; try { return new Chess(fen).move(splitUci(uci)).san; } catch { return; } };
const word = (t: string) => PIECE_NAME[t as PieceType].toLowerCase();

/** Why a move makes sense, read from the move itself. */
export function idea(san: string, ply: number): string | undefined {
  if (san.startsWith('O-O')) return 'Castling gets the king safe and brings a rook into play.';
  if (san.includes('=')) return 'A new queen changes everything.';
  if (san.includes('+')) return 'A check, so the king has to be dealt with first.';
  if (ply <= 20 && /^Q/.test(san) && ply <= 8) return 'The queen is out early, so it may get chased around.';
  if (san.includes('x')) return 'That trade changes the balance, so count what is left.';
  if (ply <= 12 && /^[de][45]$/.test(san)) return 'Taking a share of the centre.';
  if (ply <= 20 && /^[NB]/.test(san)) return 'Developing a piece towards the action.';
  if (ply <= 14 && /^[ah]/.test(san)) return 'Edge pawns can usually wait until the pieces are out.';
  if (ply > 40 && /^K/.test(san)) return 'In the endgame the king is a strong piece.';
}

/** What the coach says about your move. */
export function onYours(label: Label, san: string, fenBefore: string, before: Eval, fenAfter: string, ply: number): string {
  const better = sanOf(fenBefore, before.best), hang = biggestHanging(fenAfter);
  if (san.endsWith('#')) return 'Checkmate! Beautifully finished.';
  if (label === 'best') return `${san}. ${idea(san, ply) ?? pick(['That’s the best move there is.', 'Spot on, I’d have played it too.', 'Excellent choice, exactly right.'], ply)}`;
  if (label === 'excellent' || label === 'good') return `${san}. ${idea(san, ply) ?? pick(['A solid move. Keep your pieces working together.', 'Nicely done.', 'Good. Watch what I might do next.'], ply)}`;
  if (hang && hang.gain >= 2) return `Careful: after ${san} your ${word(hang.type)} on ${hang.square} can be taken. ${better ? `${better} was safer. ` : ''}Undo if you like.`;
  return `${san} is ${label === 'inaccuracy' ? 'a little loose' : label === 'mistake' ? 'a mistake' : 'a blunder'}. ${better ? `Have a look at ${better}.` : ''} Undo if you like.`;
}
/** What the coach says about its own move. */
export function onMine(san: string, fenAfter: string, ply: number): string {
  if (san.endsWith('#')) return 'That’s mate. Let’s go through it together afterwards.';
  if (san.includes('+')) return `${san}, check! Get your king safe first.`;
  const gift = biggestHanging(fenAfter);
  if (gift && gift.gain >= 2) return `I played ${san}. There might be a chance for you here, look closely.`;
  const f = fenAfter.split(' ');
  f[1] = f[1] === 'w' ? 'b' : 'w'; f[3] = '-';
  let threat: ReturnType<typeof biggestHanging> = null;
  try { threat = biggestHanging(f.join(' ')); } catch { /* the flipped position is not always legal */ }
  if (threat && threat.gain >= 2) return `I played ${san}. Watch your ${word(threat.type)} on ${threat.square}.`;
  if (san.includes('x')) return `I’ll take that with ${san}. Can you win something back?`;
  return `My move: ${san}. ${idea(san, ply) ?? pick(['What is it trying to do?', 'Check every capture before you reply.', 'Which of your pieces is doing the least?', 'Think about king safety.', 'Control the centre when you can.'], ply)}`;
}
