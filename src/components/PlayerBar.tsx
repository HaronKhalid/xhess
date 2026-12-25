import type { ReactNode } from 'react';
import type { Color, PieceType } from '../lib/types';
import { settings } from '../lib/state';
import { Piece, PIECE_NAME } from './pieces';

const FULL: Record<string, number> = { q: 1, r: 2, b: 2, n: 2, p: 8 };
const WORTH: Record<string, number> = { q: 9, r: 5, b: 3, n: 3, p: 1 };
/** What `color` has captured, read from the position. */
export function capturedBy(fen: string, color: Color): { types: PieceType[]; lead: number } {
  const n: Record<string, number> = {};
  for (const c of fen.split(' ')[0]) if (/[a-z]/i.test(c)) n[c] = (n[c] || 0) + 1;
  const cnt = (t: string, c: Color) => n[c === 'w' ? t.toUpperCase() : t] || 0;
  const them: Color = color === 'w' ? 'b' : 'w', types: PieceType[] = [];
  let lead = 0;
  for (const t of ['p', 'n', 'b', 'r', 'q'] as PieceType[]) {
    for (let i = cnt(t, them); i < FULL[t]; i++) types.push(t);
    lead += (cnt(t, color) - cnt(t, them)) * WORTH[t];
  }
  return { types, lead };
}

export function PlayerBar({ name, note, face, color, fen, clock, active }: { name: string; note?: ReactNode; face: ReactNode; color: Color; fen: string; clock?: ReactNode; active?: boolean }) {
  const { types, lead } = capturedBy(fen, color), look = settings.use();
  const them: Color = color === 'w' ? 'b' : 'w';
  return (
    <div className={`player${active ? ' active' : ''}`}>
      {face}
      <div className="who">
        <div className="name"><span className={`side ${color}`} aria-label={color === 'w' ? 'White' : 'Black'} role="img" /><b>{name}</b>{note && <span className="note">{note}</span>}</div>
        <div className="taken" role="img" aria-label={types.length ? `Captured: ${types.map((t) => PIECE_NAME[t]).join(', ')}${lead > 0 ? `. Ahead by ${lead}` : ''}` : 'Nothing captured'}>
          {types.map((t, i) => <span key={i} className={i && types[i - 1] !== t ? 'gap' : ''}><Piece type={t} color={them} set={look.pieces} style={look.style} mini /></span>)}
          {lead > 0 && <em>+{lead}</em>}
        </div>
      </div>
      {clock}
    </div>
  );
}
