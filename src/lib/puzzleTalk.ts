import { Chess, type Square } from 'chess.js';
import { PIECE_NAME } from '../components/pieces';
import { mainTheme } from './themes';
import type { PieceType } from './types';

/** A nudge towards the idea, without giving the move away. */
const CUE: Record<string, string> = {
  mateIn1: 'There is a checkmate in one. Find it.', mateIn2: 'Think about checkmate, two moves deep.', mateIn3: 'There is a forced mate here. Start with checks.',
  backRankMate: 'Look at the back row. Can the king breathe?', smotheredMate: 'That king is boxed in by its own pieces.',
  fork: 'Can one piece attack two things at once?', pin: 'Something is stuck in front of a bigger piece.', skewer: 'Two pieces stand on one line. Hit the front one.',
  discoveredAttack: 'Moving one piece can open fire with another.', doubleCheck: 'Can you give check with two pieces at once?', hangingPiece: 'Something has been left undefended.',
  trappedPiece: 'One of their pieces is running out of squares.', deflection: 'Drag a defender away from its job.', attraction: 'Lure a piece onto a bad square.',
  sacrifice: 'Giving something up may pay off.', intermezzo: 'Don’t recapture yet. Is there a stronger move first?', quietMove: 'The winning move is not a check or a capture.',
  defensiveMove: 'First deal with their threat.', kingsideAttack: 'Their king is the target.', promotion: 'A pawn is close to becoming a queen.',
  zugzwang: 'Make them move when every move hurts.', pawnEndgame: 'Count the pawn race carefully.', rookEndgame: 'Activity wins rook endings.',
};
export const cue = (tags: string[]) => CUE[mainTheme(tags)] ?? 'Look at every check and capture first.';
export const hintFor = (fen: string, uci: string) => { const p = new Chess(fen).get(uci.slice(0, 2) as Square); return p ? `Look for a move with your ${PIECE_NAME[p.type as PieceType].toLowerCase()} on ${uci.slice(0, 2)}.` : 'Look at this piece.'; };
const PRAISE = ['Nice job. That was the best move.', 'Exactly right.', 'Well spotted.', 'That’s the one.'];
const MISS = ['Look at what your opponent can do in reply.', 'Good try. Check the captures again.', 'Not quite. Is there something more forcing?', 'Slow down and look at the whole board.'];
export const praise = (n: number) => PRAISE[n % PRAISE.length];
export const consolation = (n: number) => MISS[n % MISS.length];
