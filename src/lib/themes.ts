/** Lichess puzzle tags we show, in the order they are listed. */
export const THEMES: Record<string, string> = {
  mateIn1: 'Mate in one', mateIn2: 'Mate in two', mateIn3: 'Mate in three', backRankMate: 'Back row mate', smotheredMate: 'Smothered mate',
  fork: 'Fork', pin: 'Pin', skewer: 'Skewer', discoveredAttack: 'Discovered attack', doubleCheck: 'Double check', hangingPiece: 'Hanging piece', trappedPiece: 'Trapped piece',
  deflection: 'Deflection', attraction: 'Attraction', sacrifice: 'Sacrifice', intermezzo: 'In-between move', quietMove: 'Quiet move', defensiveMove: 'Defence', kingsideAttack: 'Kingside attack',
  promotion: 'Promotion', zugzwang: 'Zugzwang', pawnEndgame: 'Pawn endings', rookEndgame: 'Rook endings', bishopEndgame: 'Bishop endings', knightEndgame: 'Knight endings', queenEndgame: 'Queen endings',
  opening: 'In the opening', middlegame: 'In the middlegame', endgame: 'In the endgame',
};
const BROAD = new Set(['opening', 'middlegame', 'endgame']);
export const mainTheme = (tags: string[]) => tags.find((t) => !BROAD.has(t) && THEMES[t]) ?? tags[0];
