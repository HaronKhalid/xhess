import { Chess, type Square } from 'chess.js';
import type { Color, GameReview, Label, MistakeTheme, MoveReview, PhaseAccuracy, PositionEval } from './types';
import { mainline, treeFromMoves, splitUci } from './tree';
import { moveAccuracy, winFor } from './score';

export const VALUE: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };

/** Net material the side to move wins by capturing on `sq`, with best play for both on that square. */
export function captureGain(fen: string, sq: string): number {
  const chess = new Chess(fen);
  const caps = chess.moves({ verbose: true }).filter((m) => m.to === sq && m.captured);
  if (!caps.length) return 0;
  caps.sort((a, b) => VALUE[a.piece] - VALUE[b.piece]);
  const m = caps[0];
  return Math.max(0, VALUE[m.captured!] - captureGain(m.after, sq));
}

/** The most valuable thing the side to move can win outright, if anything. */
export function biggestHanging(fen: string): { square: string; type: string; gain: number } | null {
  const chess = new Chess(fen);
  let best: { square: string; type: string; gain: number } | null = null;
  const seen = new Set<string>();
  for (const m of chess.moves({ verbose: true })) {
    if (!m.captured || seen.has(m.to)) continue;
    seen.add(m.to);
    const gain = captureGain(fen, m.to);
    if (gain > 0 && (!best || gain > best.gain)) best = { square: m.to, type: m.captured, gain };
  }
  return best;
}

export function phaseOf(fen: string, ply: number): keyof PhaseAccuracy {
  let heavy = 0;
  for (const c of fen.split(' ')[0]) if (/[nbrq]/i.test(c)) heavy += VALUE[c.toLowerCase()];
  if (heavy <= 26) return 'endgame';
  return ply <= 20 ? 'opening' : 'middlegame';
}

/** Turns raw engine evaluations into labels, accuracies and themes. evals[i] is the position before move i. */
export function reviewGame(moves: string[], evals: PositionEval[], openings: Record<string, [string, string]>, startFen?: string): GameReview {
  const nodes = mainline(treeFromMoves(moves, startFen));
  let opening: GameReview['opening'];
  let bookEnd = 0;
  for (let i = 1; i < nodes.length && i < 40; i++) {
    const hit = openings[epd(nodes[i].fen)];
    if (hit) { opening = { eco: hit[0], name: hit[1], ply: i }; bookEnd = i; }
  }
  const out: MoveReview[] = [];
  for (let i = 0; i < moves.length; i++) {
    const before = nodes[i], after = nodes[i + 1];
    const color = before.fen.split(' ')[1] as Color;
    const e = evals[i], n = evals[i + 1];
    if (!e || !n) break;
    const wb = winFor(e.score, color), wa = winFor(n.score, color);
    const drop = Math.max(0, wb - wa);
    const isBest = e.best === moves[i];
    const second = e.second ? winFor(e.second, color) : undefined;
    const mated = after.san.endsWith('#');
    let label: Label;
    if (i < bookEnd && drop < 10) label = 'book';
    else if (mated) label = 'best';
    // A miss: the opponent slipped and this move let them off, without leaving you worse.
    else if (drop >= 10 && wa >= 45 && out.length && out[i - 1].winBefore - out[i - 1].winAfter >= 10) label = 'miss';
    else if (drop >= 20) label = 'blunder';
    else if (drop >= 10) label = 'mistake';
    else if (drop >= 5) label = 'inaccuracy';
    else if (isBest) label = 'best';
    else if (drop < 2) label = 'excellent';
    else label = 'good';

    if (!mated && (label === 'best' || label === 'excellent') && wa >= 50) {
      if (second !== undefined && second < 97 && isSacrifice(before.fen, moves[i], after.fen)) label = 'brilliant';
      else if (isBest && second !== undefined && wa - second >= 15 && !isRecapture(nodes, i)) label = 'great';
    }
    let bestSan: string | undefined;
    if (e.best) { try { bestSan = new Chess(before.fen).move(splitUci(e.best)).san; } catch { /* keep undefined */ } }
    const mr: MoveReview = {
      ply: i + 1, color, san: after.san, uci: moves[i], label, winBefore: round(wb), winAfter: round(wa),
      accuracy: isBest || label === 'book' ? 100 : round(moveAccuracy(wb, wa)), bestUci: e.best, bestSan,
    };
    if (label === 'inaccuracy' || label === 'mistake' || label === 'miss' || label === 'blunder') mr.theme = themeOf(before.fen, after.fen, e, n, color, i + 1);
    out.push(mr);
  }
  return {
    evals, moves: out, opening,
    accuracy: { w: gameAccuracy(out, 'w'), b: gameAccuracy(out, 'b') },
    phases: { w: phases(out, nodes, 'w'), b: phases(out, nodes, 'b') },
  };
}

const round = (n: number) => Math.round(n * 10) / 10;
export const epd = (fen: string) => fen.split(' ').slice(0, 3).join(' ');

function isRecapture(nodes: { uci: string; san: string }[], i: number) {
  return i > 0 && nodes[i].san.includes('x') && nodes[i + 1].san.includes('x') && nodes[i].uci.slice(2, 4) === nodes[i + 1].uci.slice(2, 4);
}

/** A sacrifice leaves the opponent able to win at least two points that were not already lost. */
function isSacrifice(before: string, uci: string, after: string): boolean {
  const { from, to } = splitUci(uci);
  const chess = new Chess(before);
  const piece = chess.get(from as Square);
  if (!piece || piece.type === 'p' || piece.type === 'k') return false;
  const captured = chess.get(to as Square);
  // Cheap test first: most moves land on a square nobody attacks.
  if (!new Chess(after).isAttacked(to as Square, after.split(' ')[1] as Color)) return false;
  const net = captureGain(after, to) - (captured ? VALUE[captured.type] : 0);
  if (net < 2) return false;
  // If taking the piece only opens up something just as big, it is a tactic and not a sacrifice.
  const replies = new Chess(after).moves({ verbose: true }).filter((m) => m.to === to);
  return replies.every((m) => (biggestHanging(m.after)?.gain ?? 0) < net);
}

function themeOf(before: string, after: string, e: PositionEval, n: PositionEval, color: Color, ply: number): MistakeTheme {
  const sign = color === 'w' ? 1 : -1;
  if (e.score.mate !== undefined && e.score.mate * sign > 0) return 'Missed a checkmate';
  if (n.score.mate !== undefined && n.score.mate * sign < 0) return 'Allowed a checkmate';
  const hang = biggestHanging(after);
  if (hang && hang.gain >= 2 && n.best?.slice(2, 4) === hang.square) return 'Hung a piece';
  if (e.best) {
    const m = new Chess(before).move(splitUci(e.best));
    if (m.captured || m.san.includes('+')) return 'Missed a tactic';
  }
  return phaseOf(before, ply) === 'endgame' ? 'Endgame slip' : 'Drifted positionally';
}

const mean = (a: number[]) => a.reduce((s, x) => s + x, 0) / a.length;

/** Average of the plain mean and the harmonic mean, so one disaster matters but does not decide everything. */
function gameAccuracy(all: MoveReview[], c: Color): number {
  const a = all.filter((m) => m.color === c).map((m) => m.accuracy);
  if (!a.length) return 0;
  return (mean(a) + a.length / a.reduce((s, x) => s + 1 / Math.max(x, 10), 0)) / 2;
}
function phases(all: MoveReview[], nodes: { fen: string }[], c: Color): PhaseAccuracy {
  const b: Record<string, number[]> = { opening: [], middlegame: [], endgame: [] };
  all.forEach((m, i) => { if (m.color === c) b[phaseOf(nodes[i].fen, m.ply)].push(m.accuracy); });
  const f = (a: number[]) => (a.length >= 3 ? mean(a) : null);
  return { opening: f(b.opening), middlegame: f(b.middlegame), endgame: f(b.endgame) };
}
