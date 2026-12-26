import { Chess, type Square } from 'chess.js';

/** The position as 64 entries, a8 first. An entry is a FEN letter, or '' for an empty square. */
export const toCells = (placement: string): string[] => placement.split('/').flatMap((row) => [...row].flatMap((c) => (/\d/.test(c) ? Array<string>(Number(c)).fill('') : [c])));
export const toPlacement = (cells: string[]) => Array.from({ length: 8 }, (_, r) => cells.slice(r * 8, r * 8 + 8).map((c) => c || '1').join('').replace(/1+/g, (m) => String(m.length))).join('/');
export const squareName = (i: number) => 'abcdefgh'[i % 8] + (8 - (i >> 3));

/** Castling rights that the pieces still allow. */
export function possibleCastling(cells: string[]): string {
  const at = (sq: string) => cells[(8 - Number(sq[1])) * 8 + 'abcdefgh'.indexOf(sq[0])];
  return [['K', 'e1', 'h1', 'K', 'R'], ['Q', 'e1', 'a1', 'K', 'R'], ['k', 'e8', 'h8', 'k', 'r'], ['q', 'e8', 'a8', 'k', 'r']]
    .filter(([, k, r, king, rook]) => at(k) === king && at(r) === rook).map(([right]) => right).join('');
}

/** Fills in the fields people often leave off a pasted FEN. */
export function completeFen(text: string): string {
  const f = text.trim().split(/\s+/);
  return [...f, ...['w', '-', '-', '0', '1'].slice(f.length - 1)].slice(0, 6).join(' ');
}

/** Why a position cannot be played, in words, or null if it can. The engine must never be given a bad one. */
export function fenProblem(fen: string): string | null {
  const [placement, turn] = fen.split(' ');
  const rows = placement?.split('/') ?? [];
  if (rows.length !== 8 || rows.some((r) => !/^[pnbrqkPNBRQK1-8]+$/.test(r) || toCells(r).length !== 8)) return 'Each of the eight rows needs exactly eight squares.';
  if (turn !== 'w' && turn !== 'b') return 'Say whose move it is: w or b.';
  const cells = toCells(placement);
  for (const [k, p, name] of [['K', 'P', 'White'], ['k', 'p', 'Black']]) {
    if (cells.filter((c) => c === k).length !== 1) return `${name} needs exactly one king.`;
    if (cells.filter((c) => c === p).length > 8) return `${name} has more than eight pawns.`;
    if (cells.filter((c) => c && (c === c.toUpperCase()) === (k === 'K')).length > 16) return `${name} has more than sixteen pieces.`;
  }
  if (cells.some((c, i) => /p/i.test(c) && (i < 8 || i >= 56))) return 'Pawns can’t stand on the first or last row.';
  let chess: Chess;
  try { chess = new Chess(fen); } catch { return 'That FEN isn’t a legal position.'; }
  const other = turn === 'w' ? 'b' : 'w', king = squareName(cells.indexOf(other === 'w' ? 'K' : 'k'));
  if (chess.isAttacked(king as Square, turn)) return `${other === 'w' ? 'White' : 'Black'} is in check but it isn’t their move.`;
  return null;
}
