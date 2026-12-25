import type { Drill } from './lessons';
import { outcome } from './outcome';
import { mainline, treeFromMoves } from './tree';
import type { Color } from './types';

export interface Verdict { ok: boolean; text: string }
export const sideOf = (fen: string) => fen.split(' ')[1] as Color;
const count = (fen: string, piece: string, c: Color) => [...fen.split(' ')[0]].filter((x) => x === (c === 'w' ? piece.toUpperCase() : piece)).length;

/** Decides whether an endgame exercise is finished. Null means play on. */
export function judge(d: Drill, moves: string[]): Verdict | null {
  const you = sideOf(d.fen), them: Color = you === 'w' ? 'b' : 'w';
  const line = mainline(treeFromMoves(moves, d.fen)), fen = line[line.length - 1].fen;
  const o = outcome(moves, d.fen);
  if (o) {
    const draw = o.result === '1/2-1/2', won = !draw && (o.result === '1-0') === (you === 'w');
    if (won) return { ok: true, text: 'Checkmate. Cleanly done.' };
    if (draw) return d.goal === 'hold' ? { ok: true, text: `A draw by ${o.reason}. Half a point saved.` } : { ok: false, text: `That is a draw by ${o.reason}. You were winning.` };
    return { ok: false, text: 'You were checkmated.' };
  }
  // A new queen only counts once the opponent has had a chance to take it.
  if (sideOf(fen) !== you) return null;
  if (d.goal === 'promote') {
    if (count(fen, 'q', you)) return { ok: true, text: 'The pawn is home, and the queen wins easily.' };
    if (!count(fen, 'p', you)) return { ok: false, text: 'The pawn is gone, and so is the win.' };
  }
  if (d.goal === 'hold') {
    if (count(fen, 'q', them)) return { ok: false, text: 'The pawn got through and became a queen.' };
    if (moves.length / 2 >= d.hold!) return { ok: true, text: `You held for ${d.hold} moves. That is a draw in practice.` };
  }
  return null;
}
