import { Chess } from 'chess.js';
import { splitUci } from './tree';

export type Style = 'balanced' | 'attacker' | 'defender' | 'trader' | 'pawns' | 'knights' | 'bishops' | 'queen' | 'checks' | 'castler';
export const STYLE_NAME: Record<Style, string> = {
  balanced: 'All-rounder', attacker: 'Attacker', defender: 'Defender', trader: 'Loves trades', pawns: 'Pawn pusher',
  knights: 'Knight lover', bishops: 'Bishop lover', queen: 'Early queen', checks: 'Checks everything', castler: 'Safety first',
};

/** How much a move suits a style, from 0 (not at all) to 2. */
export function styleScore(fen: string, uci: string, style: Style): number {
  if (style === 'balanced') return 0;
  const chess = new Chess(fen), white = chess.turn() === 'w';
  let m;
  try { m = chess.move(splitUci(uci)); } catch { return 0; }
  const rank = (sq: string) => (white ? Number(sq[1]) : 9 - Number(sq[1]));
  const forward = rank(m.to) - rank(m.from), check = /[+#]/.test(m.san), castle = m.san.startsWith('O-O');
  if (style === 'attacker') return (check ? 1 : 0) + (forward > 0 && rank(m.to) >= 4 ? 1 : 0);
  if (style === 'defender') return forward <= 0 && !castle ? 1 : castle ? 2 : rank(m.to) <= 3 ? 0.5 : 0;
  if (style === 'trader') return m.captured ? (m.captured === m.piece || m.captured === 'q' ? 2 : 1.3) : 0;
  if (style === 'pawns') return m.piece === 'p' ? (rank(m.to) >= 4 ? 2 : 1.2) : 0;
  if (style === 'knights') return m.piece === 'n' ? 2 : m.captured === 'n' ? 0 : 0.2;
  if (style === 'bishops') return m.piece === 'b' ? 2 : m.captured === 'b' ? 0 : 0.2;
  if (style === 'queen') return m.piece === 'q' ? 2 : 0;
  if (style === 'checks') return check ? 2 : 0;
  return castle ? 2 : m.piece === 'k' ? 0 : 0.3;
}
