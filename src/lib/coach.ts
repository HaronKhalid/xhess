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
  miss: { name: 'Miss', verb: 'is a miss' }, blunder: { name: 'Blunder', verb: 'is a blunder' },
};
export const LABEL_ORDER = Object.keys(LABELS) as Label[];
export const isError = (l: Label) => l === 'inaccuracy' || l === 'mistake' || l === 'miss' || l === 'blunder';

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
  if (m.label === 'miss') return `Your opponent had just slipped, and ${m.bestSan ?? 'there was a move that'} would have punished it. ${chance}`;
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

/** One or two sentences that sum the game up, from the point of view of whoever played it. */
export function verdict(review: GameReview, you: 'w' | 'b' | undefined, result: string): string {
  if (!you) return `White played at ${review.accuracy.w.toFixed(0)}% accuracy and Black at ${review.accuracy.b.toFixed(0)}%. Let’s see where the game turned.`;
  const mine = review.moves.filter((m) => m.color === you);
  const blunders = mine.filter((m) => m.label === 'blunder').length, ahead = mine.some((m) => m.winBefore >= 80);
  const mated = mine.some((m) => m.theme === 'Allowed a checkmate');
  if (result === '1/2-1/2') return ahead ? 'You were winning at one point and it ended level. Let’s find where the win slipped.' : 'An even fight that ended level. Let’s look for the chances both sides had.';
  if (result === '*') return 'This game wasn’t finished. Here is how it was going.';
  const won = (result === '1-0') === (you === 'w');
  if (won) return blunders ? `You won, though ${blunders === 1 ? 'one blunder' : `${blunders} blunders`} gave your opponent a chance.` : 'A clean win. You stayed in control and never let it slip.';
  if (ahead) return mated ? 'You built a good advantage, then allowed a mating attack. Let’s work on turning that into a win.' : 'You built a winning position and it got away. Let’s work on converting it.';
  return blunders ? 'A blunder decided this one. Let’s find it and fix it.' : 'Your opponent played the better game. Let’s see where it tilted.';
}
/** A phase of the game as a move label, so it reads at a glance. */
export const phaseLabel = (v: number): Label => (v >= 90 ? 'best' : v >= 80 ? 'excellent' : v >= 65 ? 'good' : v >= 50 ? 'inaccuracy' : 'mistake');
