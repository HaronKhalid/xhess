import type { GameNode, GameReview, Label, MoveReview } from './types';
import { biggestHanging } from './review';
import { pvToSan } from './engine';
import { PIECE_NAME } from '../components/pieces';
import type { PieceType } from './types';

export const LABELS: Record<Label, { name: string; verb: string }> = {
  brilliant: { name: 'Brilliant', verb: 'is brilliant' }, great: { name: 'Great', verb: 'is a great find' },
  best: { name: 'Best', verb: 'is the best move' }, excellent: { name: 'Excellent', verb: 'is excellent' },
  good: { name: 'Good', verb: 'is good' }, book: { name: 'Book', verb: 'is a book move' },
  inaccuracy: { name: 'Inaccuracy', verb: 'is an inaccuracy' }, mistake: { name: 'Mistake', verb: 'is a mistake' },
  blunder: { name: 'Blunder', verb: 'is a blunder' },
};
export const LABEL_ORDER = Object.keys(LABELS) as Label[];
export const isError = (l: Label) => l === 'inaccuracy' || l === 'mistake' || l === 'blunder';

export const pieceWord = (t: string) => PIECE_NAME[t as PieceType];

/** Explains one reviewed move from facts the engine and the board can back up. */
export function explain(m: MoveReview, review: GameReview, before: GameNode, after: GameNode): string {
  const swing = Math.round(m.winBefore - m.winAfter);
  const e = review.evals[m.ply - 1], n = review.evals[m.ply];
  const chance = `Win chance goes from ${Math.round(m.winBefore)}% to ${Math.round(m.winAfter)}%.`;
  if (after.san.endsWith('#')) return 'Checkmate. There is no better way to finish.';
  switch (m.label) {
    case 'book': return review.opening ? `A well-known move from opening theory. The game follows the ${review.opening.name}.` : 'A well-known opening move.';
    case 'brilliant': return `It gives up material on purpose, and it works. The reply that wins material back only helps the attack. Win chance stays at ${Math.round(m.winAfter)}%.`;
    case 'great': return 'The only move that keeps the position together. Every other choice was clearly worse.';
    case 'best': return after.san.includes('x') ? 'The strongest capture on the board, and the engine’s first choice.' : 'The engine’s first choice here.';
    case 'excellent': return `Almost as strong as the top move${m.bestSan ? `, ${m.bestSan}` : ''}. Nothing is lost.`;
    case 'good': return `A sound move. ${m.bestSan ? `${m.bestSan} was slightly more accurate.` : ''}`;
  }
  const reply = n?.pv?.length ? pvToSan(after.fen, n.pv, 1)[0] : undefined;
  if (m.theme === 'Missed a checkmate') return `There was a forced checkmate starting with ${m.bestSan}. ${chance}`;
  if (m.theme === 'Allowed a checkmate') return `This lets your opponent force checkmate, starting with ${reply}. ${m.bestSan} was the way to hold on.`;
  if (m.theme === 'Hung a piece') {
    const h = biggestHanging(after.fen);
    return `This leaves the ${h ? pieceWord(h.type) + ' on ' + h.square : 'piece'} open to ${reply}. ${chance}`;
  }
  if (m.theme === 'Missed a tactic') return `${m.bestSan} was stronger${e?.pv.length > 2 ? `, with the idea ${pvToSan(before.fen, e.pv, 3).join(' ')}` : ''}. ${chance}`;
  return `${m.bestSan ? `${m.bestSan} keeps more control. ` : ''}${reply ? `Now ${reply} is awkward to meet. ` : ''}${swing >= 10 ? chance : `It costs about ${swing}% win chance.`}`;
}
