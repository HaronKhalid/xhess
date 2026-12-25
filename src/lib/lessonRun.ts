import { Chess } from 'chess.js';
import type { Lesson } from './lessons';
import { splitUci } from './tree';

export const fenAfter = (fen: string, uci: string) => { const c = new Chess(fen); c.move(splitUci(uci)); return c.fen(); };
/** The position each step starts from. Steps without their own carry on after the best move and the reply. */
export function stepFens(l: Pick<Lesson, 'steps'>): string[] {
  const out: string[] = [];
  l.steps.forEach((s, i) => {
    if (s.fen) { out.push(s.fen); return; }
    const prev = l.steps[i - 1]; let fen = fenAfter(out[i - 1], prev.moves![0]);
    if (prev.reply) fen = fenAfter(fen, prev.reply);
    out.push(fen);
  });
  return out;
}
