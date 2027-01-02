import type { Color, PieceType } from '../lib/types';

/**
 * Every set comes in two styles: drawn flat (2D) and rendered from sculpted 3D models.
 * Each style of a set is one picture: columns K Q R B N P, white on top and black below.
 * A cell is 1.3 squares wide, so shadows and tall crowns can reach past the square.
 */
export type PieceStyle = '2d' | '3d';
export type PieceSet = 'tournament' | 'carved' | 'wizard' | 'ottoman' | 'islamic' | 'mughal' | 'rosewood' | 'club' | 'marble' | 'metal';
/** note is [2D, 3D]. */
export const PIECE_SETS: { id: PieceSet; name: string; note: [string, string] }[] = [
  { id: 'tournament', name: 'Classic', note: ['White and charcoal', 'Limed oak, bog oak and gilt'] },
  { id: 'carved', name: 'Carved', note: ['Honey and walnut brown', 'Draped figures, light wood and walnut'] },
  { id: 'wizard', name: 'Wizard', note: ['Enchanted armour', 'Old gold and black iron'] },
  { id: 'ottoman', name: 'Ottoman', note: ['Red court, blue court', 'Painted court figures'] },
  { id: 'islamic', name: 'Islamic', note: ['Ring-and-dot inlay', 'Ivory and green lacquer'] },
  { id: 'mughal', name: 'Mughal', note: ['Domes and elephants', 'Marble and red sandstone'] },
  { id: 'rosewood', name: 'Rosewood', note: ['Cream and russet', 'Maple, rosewood and gilt'] },
  { id: 'club', name: 'Club', note: ['Ivory and ink blue', 'Ivory and black, red trim'] },
  { id: 'marble', name: 'Marble', note: ['Mist and deep green', 'White and black, gilt trim'] },
  { id: 'metal', name: 'Metal', note: ['Steel and copper', 'Pewter and gunmetal'] },
];
export const PIECE_NAME: Record<PieceType, string> = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };
const COL = 'kqrbnp';

export function Piece({ type, color, set, style, mini = false }: { type: PieceType; color: Color; set: PieceSet; style: PieceStyle; mini?: boolean }) {
  return (
    <span className={`piece-art ${color} style-${style}`} aria-hidden="true"
      style={{ backgroundImage: `url("pieces/${set}${style === '2d' ? '-2d' : ''}${mini ? '-small' : ''}.webp")`, backgroundPosition: `${COL.indexOf(type) * 20}% ${color === 'w' ? 0 : 100}%` }} />
  );
}
