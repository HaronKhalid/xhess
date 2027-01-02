import { START_FEN } from './tree';
import { ATTACK, ENDINGS_MORE, GAMBITS, MATES_MORE, OPENINGS_MORE, PLANS_MORE, RULES, s, TRAPS } from './lessonsMore';
import type { PieceType } from './types';

export interface Step {
  /** Leave out to carry on from the position the last step ended in. */
  fen?: string;
  text: string;
  /** Moves that count as right, best first. Without any, the step is only read. */
  moves?: string[];
  /** The opponent's answer, played before the next step. */
  reply?: string;
  /** Shown once the move is found. */
  done?: string;
}
export interface Lesson { id: string; name: string; /** What the lesson is about, shown as its picture. */ piece: PieceType; steps: Step[] }
export interface Course { id: string; name: string; note: string; /** The bot level who teaches it. */ coach: number; /** Puzzle theme to practise afterwards. */ theme?: string; lessons: Lesson[] }

const BASE: Course[] = [
  { id: 'basics', name: 'How the pieces move', note: 'Start here if chess is new to you', coach: 1, theme: 'mateIn1', lessons: [
    { id: 'rook', name: 'The rook', piece: 'r', steps: [
      s('7k/8/8/3p4/8/8/8/K2R4 w - - 0 1', 'The rook moves in straight lines, as far as it likes. Take the pawn.', 'd1d5', 'You capture by landing on the enemy piece.'),
      s('7k/8/8/8/p2R4/8/8/7K w - - 0 1', 'Rooks go sideways too. Take this pawn.', 'd4a4', 'A rook covers 14 squares from anywhere on an empty board.'),
    ] },
    { id: 'bishop', name: 'The bishop', piece: 'b', steps: [
      s('7k/8/8/6p1/8/8/3B4/K7 w - - 0 1', 'The bishop moves along diagonals. Take the pawn.', 'd2g5', 'Clean capture.'),
      s('k7/8/8/8/2p5/8/B7/7K w - - 0 1', 'A bishop stays on one colour for the whole game. This one lives on light squares. Take the pawn.', 'a2c4', 'That is why players like to keep both bishops: together they cover every square.'),
    ] },
    { id: 'queen', name: 'The queen', piece: 'q', steps: [
      s('1k6/8/8/8/3Q3p/8/8/K7 w - - 0 1', 'The queen moves like a rook and a bishop combined. Take the pawn.', 'd4h4', 'That was a rook-style move.'),
      s('1k6/6p1/8/8/3Q4/8/8/K7 w - - 0 1', 'Now use the diagonal.', 'd4g7', 'The queen is your strongest piece, so keep it safe.'),
    ] },
    { id: 'knight', name: 'The knight', piece: 'n', steps: [
      s('7k/8/8/4p3/8/3N4/8/K7 w - - 0 1', 'The knight moves in an L: two squares one way, then one to the side. Take the pawn.', 'd3e5', 'Each knight move lands on the opposite colour.'),
      s('7k/8/8/8/8/2p5/PPP5/KN6 w - - 0 1', 'Knights are the only pieces that jump over others. Take the pawn with your knight.', 'b1c3', 'Nothing can block a knight.'),
    ] },
    { id: 'king', name: 'The king', piece: 'k', steps: [
      s('7k/8/8/8/8/3p4/4K3/8 w - - 0 1', 'The king moves one square in any direction. Take the pawn.', 'e2d3', 'The king is slow, but it can fight.'),
      s('7k/8/8/8/8/8/4rK2/8 w - - 0 1', 'The rook gives check, but nothing protects it. Deal with it.', 'f2e2', 'A king may capture, as long as the square it lands on is safe.'),
    ] },
    { id: 'pawn', name: 'The pawn', piece: 'p', steps: [
      s(START_FEN, 'Pawns move forward one square, or two on their first move. Push the king’s pawn two squares.', 'e2e4', 'The most popular first move in chess.'),
      s('7k/8/8/3p4/4P3/8/8/K7 w - - 0 1', 'Pawns capture diagonally forward. Take the pawn.', 'e4d5', 'Pawns are the only pieces that capture differently from how they move.'),
      s('8/P6k/8/8/8/8/8/K7 w - - 0 1', 'A pawn that reaches the far side becomes a new piece. Push it and choose a queen.', 'a7a8q', 'That is promotion. You can have more than one queen.'),
      s('7k/8/8/3pP3/8/8/8/K7 w - d6 0 1', 'Black just played the pawn from d7 to d5, passing yours. You may capture it as if it had moved one square.', 'e5d6', 'This is “en passant”. It is only allowed on the very next move.'),
    ] },
    { id: 'castling', name: 'Castling', piece: 'k', steps: [
      s('r3k2r/pppqbppp/2npbn2/4p3/2B1P3/2NPBN2/PPPQ1PPP/R3K2R w KQkq - 0 8', 'Castling moves king and rook together. Move the king two squares towards the nearer rook.', 'e1g1', 'Your king is tucked away and the rook joins the game.'),
      s('r3k2r/pppqbppp/2npbn2/4p3/2B1P3/2NPBN2/PPPQ1PPP/R3K2R w KQkq - 0 8', 'You can castle on the other side too. Move the king two squares to the left.', 'e1c1', 'You can’t castle out of check, through check, or after the king or that rook has moved.'),
    ] },
    { id: 'check', name: 'Check and checkmate', piece: 'k', steps: [
      s('4r2k/8/8/8/8/8/3B1P2/4K3 w - - 0 1', 'Your king is in check from the rook. Block the line with your bishop.', 'd2e3', 'There are three ways out of check: block, capture or move the king.'),
      s('4r2k/8/8/1B6/8/8/8/4K3 w - - 0 1', 'Check again. This time you can capture the attacker.', 'b5e8', 'Capturing the attacker is often the best answer.'),
      s('6k1/5ppp/8/8/8/8/8/K3R3 w - - 0 1', 'Checkmate is a check with no way out. Find it.', 'e1e8', 'Checkmate. The king’s own pawns trapped it.'),
      s('k7/8/1K6/8/8/8/8/2Q5 w - - 0 1', 'Careful: queen to c7 leaves Black with no move and no check. That is stalemate, a draw. Give checkmate instead.', 'c1c8', 'Always check that the enemy king has a move, or is in check.'),
    ] },
  ] },
  { id: 'mates', name: 'Checkmate patterns', note: 'Finish the games you are winning', coach: 5, theme: 'mateIn2', lessons: [
    { id: 'ladder', name: 'The ladder', piece: 'r', steps: [
      s('8/6k1/R7/8/8/8/8/1R5K w - - 0 1', 'Two rooks push the king back one row at a time. The a-rook guards the sixth row. Check with the other one.', 'b1b7', 'The king must step back.', 'g7f8'),
      s(undefined, 'Now finish it.', 'a6a8', 'Checkmate. One rook guards while the other checks.'),
    ] },
    { id: 'queen-mate', name: 'Queen and king', piece: 'q', steps: [
      s('3k4/8/3K4/8/8/8/8/7Q w - - 0 1', 'Your king guards the row in front of theirs. Give mate on the back row.', 'h1h8 h1a8', 'The kings face each other and the queen does the rest.'),
      s('k7/8/2K5/8/8/8/8/1Q6 w - - 0 1', 'The queen can also land right next to the king, if your own king protects it.', 'b1b7', 'This is called the kiss of death.'),
    ] },
    { id: 'back-rank', name: 'The back row', piece: 'r', steps: [
      s('6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', 'The king has no air behind its pawns. Punish it.', 'd1d8', 'Push a pawn in front of your own king early to avoid this.'),
      s('1r1r2k1/5ppp/8/8/8/8/3Q1PPP/3R2K1 w - - 0 1', 'Here the back row is guarded. Can you break through anyway?', 'd2d8', 'You give up the queen to remove a guard.', 'b8d8'),
      s(undefined, 'Finish the job.', 'd1d8', 'Two attackers against two guards, and you had the first move.'),
    ] },
    { id: 'smothered', name: 'Smothered mate', piece: 'n', steps: [
      s('6rk/6pp/8/6N1/8/8/8/K7 w - - 0 1', 'The king is boxed in by its own pieces. One knight move ends it.', 'g5f7', 'Only a knight can give this kind of mate.'),
      s('5r1k/6pp/7N/8/2Q5/8/8/K7 w - - 0 1', 'Now build the box yourself. Look for a shocking queen move.', 'c4g8', 'The rook has to take, because your knight protects the queen.', 'f8g8'),
      s(undefined, 'And the finish.', 'h6f7', 'Players have loved this pattern for five hundred years.'),
    ] },
    { id: 'scholars', name: 'The four-move mate', piece: 'q', steps: [
      s('r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 3 3', 'You are Black. White threatens to take on f7 with checkmate. Stop it.', 'g7g6 d8e7 d8f6 g8h6', 'Seen in time, White’s early queen just becomes a target.'),
      s('r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4', 'Here Black missed the threat. You are White.', 'h5f7', 'It only works once per opponent, so learn better openings next.'),
    ] },
  ] },
  { id: 'tactics', name: 'Tactics', note: 'Win material with one good idea', coach: 3, theme: 'fork', lessons: [
    { id: 'fork', name: 'The fork', piece: 'n', steps: [
      s('r3k3/8/8/3N4/8/8/8/4K3 w - - 0 1', 'A fork attacks two things at once. Hit the king and the rook together.', 'd5c7', 'The king must move, and then the rook is yours.', 'e8d7'),
      s(undefined, 'Collect.', 'c7a8', 'Knights are the best forkers, because nothing can block them.'),
      s('4k3/8/2n1n3/8/3P4/8/8/4K3 w - - 0 1', 'Even a pawn can fork.', 'd4d5', 'Both knights are attacked, and only one can get away.'),
    ] },
    { id: 'pin', name: 'The pin', piece: 'r', steps: [
      s('4k3/8/4n3/8/8/8/6K1/R7 w - - 0 1', 'A pinned piece can’t move, because something bigger stands behind it. Pin the knight to its king.', 'a1e1', 'The knight is stuck: moving it would expose the king.'),
      s('4k3/8/4n3/3P4/8/8/6K1/4R3 w - - 0 1', 'The knight is pinned. Attack a pinned piece again and it falls.', 'd5e6', 'It could not run, so it was lost.'),
    ] },
    { id: 'skewer', name: 'The skewer', piece: 'r', steps: [
      s('8/8/8/8/q2k4/8/6K1/7R w - - 0 1', 'A skewer is a pin turned around: the bigger piece is in front. Check the king and look what is behind it.', 'h1h4', 'The king has to step aside.', 'd4e5'),
      s(undefined, 'Take what it was hiding.', 'h4a4', 'A rook for a queen is a great trade.'),
    ] },
    { id: 'discovered', name: 'Discovered attack', piece: 'n', steps: [
      s('4k3/8/q7/8/4N3/8/8/4R1K1 w - - 0 1', 'Your knight blocks your rook. Move the knight so the rook gives check and the knight hits the queen.', 'e4c5', 'Two threats from one move. Black can only answer the check.', 'e8d8'),
      s(undefined, 'Now take the queen.', 'c5a6', 'When two of your pieces stand on one line, look for this.'),
      s('3qkb2/3p1p2/8/8/4N3/8/8/4R1K1 w - - 0 1', 'If both pieces give check, blocking and capturing don’t help. Find the double check.', 'e4f6 e4d6', 'Against a double check only the king can move, and here it can’t.'),
    ] },
    { id: 'overload', name: 'The overworked guard', piece: 'r', steps: [
      s('3r2k1/5ppp/8/3n4/8/8/5PPP/3RR1K1 w - - 0 1', 'Black’s rook guards the knight and also the back row. Ask it to do both.', 'd1d5', 'If the rook takes back, it leaves the back row.', 'd8d5'),
      s(undefined, 'Punish it.', 'e1e8', 'Look for pieces that have two jobs.'),
    ] },
  ] },
  { id: 'openings', name: 'Opening plans', note: 'Reach a good position every time', coach: 4, theme: 'opening', lessons: [
    { id: 'italian', name: 'Italian Game', piece: 'b', steps: [
      s(START_FEN, 'Three goals in every opening: take the centre, bring out pieces, make the king safe. Start with the centre.', 'e2e4', 'This also opens a path for the bishop and queen.', 'e7e5'),
      s(undefined, 'Develop a knight and attack the pawn on e5.', 'g1f3', 'A developing move with a threat.', 'b8c6'),
      s(undefined, 'Bring the bishop to c4, where it eyes f7, the weakest point near Black’s king.', 'f1c4', 'This is the Italian Game.', 'f8c5'),
      s(undefined, 'Now make your king safe.', 'e1g1', 'Four moves, two pieces out and a safe king.'),
    ] },
    { id: 'ruy', name: 'Ruy Lopez', piece: 'b', steps: [
      s('r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3', 'Instead of c4, put the bishop on b5 to press the knight that guards e5.', 'f1b5', 'One of the oldest and most respected openings.', 'a7a6'),
      s(undefined, 'Black asks the bishop to decide. Keep it, and keep the pressure.', 'b5a4', 'Taking on c6 is also playable.', 'g8f6'),
      s(undefined, 'Castle. Don’t worry about the e4 pawn.', 'e1g1', 'If Black takes it, your rook comes to e1 with strong pressure.'),
    ] },
    { id: 'queens-gambit', name: 'Queen’s Gambit', piece: 'p', steps: [
      s(START_FEN, 'Start with the queen’s pawn this time.', 'd2d4', 'It is protected by the queen from the start.', 'd7d5'),
      s(undefined, 'Offer a side pawn to pull Black’s pawn away from the centre.', 'c2c4', 'It is hardly a real gambit: you usually win the pawn back.', 'e7e6'),
      s(undefined, 'Black holds the centre. Add pressure on d5 with a knight.', 'b1c3', 'Every move points at d5.', 'g8f6'),
      s(undefined, 'Pin that knight to the queen.', 'c1g5', 'Next come e3, Nf3 and castling.'),
    ] },
    { id: 'sicilian', name: 'Sicilian for Black', piece: 'p', steps: [
      s('rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1', 'You are Black. Fight for d4 from the side, so the game is not symmetrical.', 'c7c5', 'The most popular fighting answer to e4.', 'g1f3'),
      s(undefined, 'Support your centre and open the bishop’s path.', 'd7d6', 'This also keeps White’s pawn from reaching e5 easily.', 'd2d4'),
      s(undefined, 'Swap your side pawn for a centre pawn.', 'c5d4', 'You now have two centre pawns against one.', 'f3d4'),
      s(undefined, 'Develop and hit the e4 pawn.', 'g8f6', 'White has to defend it.', 'b1c3'),
      s(undefined, 'The Najdorf move: stop pieces from landing on b5.', 'a7a6', 'Fischer and Kasparov played this for years.'),
    ] },
    { id: 'french', name: 'French for Black', piece: 'p', steps: [
      s('rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1', 'A solid choice: prepare to challenge the centre next move.', 'e7e6', 'Black accepts less space for a firm position.', 'd2d4'),
      s(undefined, 'Now strike.', 'd7d5', 'White must protect, push or trade the e4 pawn.', 'b1c3'),
      s(undefined, 'Develop and attack e4 again.', 'g8f6', 'Later you will hit White’s centre with c5.'),
    ] },
  ] },
  { id: 'strategy', name: 'Making a plan', note: 'What to do when nothing is hanging', coach: 7, theme: 'quietMove', lessons: [
    { id: 'open-file', name: 'Open files', piece: 'r', steps: [
      s('r5k1/pp3pp1/7p/8/8/7P/PP3PP1/R5K1 w - - 0 1', 'Rooks need open lines. Take one before Black does.', 'a1d1 a1e1 a1c1', 'From there the rook can enter Black’s side of the board.'),
      s('6k1/pp3pp1/7p/8/8/7P/PP3PP1/3R2K1 w - - 0 1', 'Use the file: put the rook on the seventh row, where the pawns are.', 'd1d7', 'Pawns can’t defend themselves from the side.'),
    ] },
    { id: 'outpost', name: 'Outposts', piece: 'n', steps: [
      s('5bk1/pp3ppp/3p1n2/8/2P1P3/2N2P2/PP1B2PP/5K2 w - - 0 1', 'No black pawn can ever attack d5. That makes it a perfect home for a knight.', 'c3d5', 'A knight on a protected square in the centre is often worth more than a bishop.'),
    ] },
    { id: 'trade', name: 'Trade when ahead', piece: 'q', steps: [
      s('1r1q2k1/5pp1/7p/8/8/3Q4/3R1PPP/3R2K1 w - - 0 1', 'You are a rook ahead. Fewer pieces means fewer tricks for Black. Trade queens.', 'd3d8', 'Black takes back with the rook.', 'b8d8'),
      s(undefined, 'Take back, and swap the rooks too.', 'd2d8', 'With a rook against nothing, the rest is simple.', 'g8h7'),
      s(undefined, 'The queens are gone and you are still a rook up. Step into the endgame course to learn how to finish.'),
    ] },
  ] },
  { id: 'endings', name: 'Endgame essentials', note: 'Turn small edges into wins', coach: 6, theme: 'pawnEndgame', lessons: [
    { id: 'square', name: 'The pawn race', piece: 'p', steps: [
      s('8/8/7k/P7/8/8/8/K7 w - - 0 1', 'Can the king catch your pawn? Picture a square from the pawn to the last row. The king is outside it, so run.', 'a5a6', 'The king is one step too slow.'),
    ] },
    { id: 'opposition', name: 'The opposition', piece: 'k', steps: [
      s('4k3/8/8/4K3/4P3/8/8/8 w - - 0 1', 'In king and pawn endings, the king leads and the pawn follows. Step forward so the kings face each other.', 'e5e6', 'Black must give way, and your pawn gets through.', 'e8d8'),
      s(undefined, 'Clear the road for your pawn by taking control of its path.', 'e6f7', 'Your king now guards every square the pawn needs.'),
      s('4k3/8/8/4K3/4P3/8/8/8 b - - 0 1', 'Same position, but you are Black and it is your move. Hold the draw.', 'e8e7', 'Now White’s king can’t get past you.'),
    ] },
    { id: 'lucena', name: 'Building a bridge', piece: 'r', steps: [
      s('1K1k4/1P6/8/8/8/8/r7/2R5 w - - 0 1', 'The most useful rook ending. Your king is stuck in front of its pawn. First, drive the black king away.', 'c1d1', 'Now your king has room to come out.', 'd8e7'),
      s(undefined, 'Your king will be chased by checks. Put the rook on the fourth row, ready to block them.', 'd1d4', 'This is the bridge. The king walks out and the rook shields it.'),
    ] },
    { id: 'breakthrough', name: 'Pawn breakthrough', piece: 'p', steps: [
      s('7k/ppp5/8/PPP5/8/8/8/7K w - - 0 1', 'Three pawns against three, and yours are further forward. Start with the middle one.', 'b5b6', 'However Black takes, another pawn gets through.', 'a7b6'),
      s(undefined, 'Give up one more.', 'c5c6', 'It looks reckless, but count the squares.', 'b7c6'),
      s(undefined, 'Now nobody can stop you.', 'a5a6', 'Two pawns well spent.'),
    ] },
  ] },
];
const more = (id: string, extra: Lesson[]) => { const c = BASE.find((x) => x.id === id)!; return { ...c, lessons: [...c.lessons, ...extra] }; };
/** In the order they are taught. */
export const COURSES: Course[] = [
  BASE[0], RULES, more('mates', MATES_MORE), more('tactics', []), ATTACK,
  more('openings', OPENINGS_MORE), GAMBITS, TRAPS, more('strategy', PLANS_MORE), more('endings', ENDINGS_MORE),
];
export const LESSONS = COURSES.flatMap((c) => c.lessons.map((l) => ({ ...l, course: c })));
export const findLesson = (id?: string) => LESSONS.find((l) => l.id === id);

export interface Drill {
  id: string; name: string; note: string; piece: PieceType; fen: string;
  /** `mate`: give checkmate. `promote`: get a pawn home safely. `hold`: don't lose for this many of your moves. */
  goal: 'mate' | 'promote' | 'hold'; hold?: number; tip: string; level: 1 | 2 | 3;
}
export const DRILLS: Drill[] = [
  { id: 'two-rooks', name: 'Two rooks', note: 'Roll the king to the edge', piece: 'r', fen: '8/8/8/3k4/8/8/8/R3K2R w - - 0 1', goal: 'mate', level: 1, tip: 'Use the rooks like a ladder: one guards a row, the other checks on the next.' },
  { id: 'queen', name: 'King and queen', note: 'The ending you must know', piece: 'q', fen: '8/8/8/4k3/8/8/8/3QK3 w - - 0 1', goal: 'mate', level: 1, tip: 'Shrink the king’s box with the queen, bring your own king up, and watch for stalemate.' },
  { id: 'rook', name: 'King and rook', note: 'Slower, but always winning', piece: 'r', fen: '8/8/8/4k3/8/8/8/R3K3 w - - 0 1', goal: 'mate', level: 2, tip: 'Cut the king off with the rook. Check only when the kings face each other.' },
  { id: 'two-bishops', name: 'Two bishops', note: 'Drive the king into a corner', piece: 'b', fen: '8/8/8/4k3/8/8/8/2B1KB2 w - - 0 1', goal: 'mate', level: 3, tip: 'Keep the bishops side by side. Together they make a wall. Your king has to help.' },
  { id: 'bishop-knight', name: 'Bishop and knight', note: 'The hardest basic mate', piece: 'n', fen: '8/8/8/4k3/8/8/8/4KBN1 w - - 0 1', goal: 'mate', level: 3, tip: 'Mate is only possible in a corner of your bishop’s colour. You have 50 moves.' },
  { id: 'king-pawn', name: 'Escort the pawn', note: 'King first, pawn second', piece: 'p', fen: '4k3/8/8/4K3/4P3/8/8/8 w - - 0 1', goal: 'promote', level: 1, tip: 'Keep your king in front of the pawn and take the opposition.' },
  { id: 'hold-pawn', name: 'Stop the pawn', note: 'Save half a point', piece: 'p', fen: '4k3/8/8/4K3/4P3/8/8/8 b - - 0 1', goal: 'hold', hold: 15, level: 1, tip: 'Stay in front of the pawn. When you must step back, step straight back.' },
  { id: 'lucena', name: 'Lucena position', note: 'Win with rook and pawn', piece: 'r', fen: '1K1k4/1P6/8/8/8/8/r7/2R5 w - - 0 1', goal: 'promote', level: 2, tip: 'Push the king away with a check, then put your rook on the fourth row as a shield.' },
  { id: 'philidor', name: 'Philidor position', note: 'Draw a pawn down', piece: 'r', fen: '4k3/R7/7r/3KP3/8/8/8/8 b - - 0 1', goal: 'hold', hold: 15, level: 2, tip: 'Keep your rook on the sixth row until the pawn steps there. Then check from behind.' },
  { id: 'queen-pawn', name: 'Queen against pawn', note: 'One step from promotion', piece: 'q', fen: '8/8/8/8/3Q4/7K/4p3/5k2 w - - 0 1', goal: 'mate', level: 3, tip: 'Force the king in front of its own pawn with checks. Each time it is, bring your king one step closer.' },
];
export const findDrill = (id?: string) => DRILLS.find((d) => d.id === id);
