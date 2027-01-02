import { START_FEN } from './tree';
import type { Course, Lesson, Step } from './lessons';
import type { PieceType } from './types';

export const s = (fen: string | undefined, text: string, moves?: string, done?: string, reply?: string): Step => ({ fen, text, moves: moves?.split(' '), done, reply });
const l = (id: string, name: string, piece: PieceType, ...steps: Step[]): Lesson => ({ id, name, piece, steps });

/** An opening played move by move. Each entry is your move, what to know before it, what it did, and the answer. */
type Move = [move: string, text: string, done: string, reply?: string];
const line = (id: string, name: string, piece: PieceType, fen: string, moves: Move[]) =>
  l(id, name, piece, ...moves.map(([m, text, done, reply], i) => s(i ? undefined : fen, text, m, done, reply)));
// The positions a line starts from, after White’s first move.
const E4 = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1';
const D4 = 'rnbqkbnr/pppppppp/8/8/3P4/8/PPP1PPPP/RNBQKBNR b KQkq - 0 1';

export const RULES: Course = { id: 'rules', name: 'Rules of the game', note: 'Values, draws, notation and special moves', coach: 2, theme: 'mateIn1', lessons: [
  l('values', 'What pieces are worth', 'r',
    s('8/7k/1r6/8/3B4/8/5n2/K7 w - - 0 1', 'A pawn is worth 1, a knight or bishop 3, a rook 5 and a queen 9. Take the more valuable piece.', 'd4b6', 'A rook is worth about two points more than a knight.'),
    s('7k/8/2p5/3p3n/8/8/8/K2Q4 w - - 0 1', 'Before you take, ask who takes back. One of these is guarded. Take the free one.', 'd1h5', 'Taking the pawn would have cost your queen for a single point.')),
  l('notation', 'Reading chess moves', 'n',
    s(START_FEN, 'Files are lettered a to h and rows numbered 1 to 8. N means knight. Play Nf3.', 'g1f3', 'Knight to f3. A pawn move is written with the square alone, like e4.', 'e7e5'),
    s(undefined, 'Now play Nxe5. The x means a capture.', 'f3e5', 'A plus sign means check, a hash means checkmate, and O-O means castling.')),
  l('stalemate', 'Stalemate', 'k',
    s('7k/5K2/8/8/8/8/8/6Q1 w - - 0 1', 'If the player to move has no legal move and is not in check, the game is a draw. Do not stalemate: give checkmate.', 'g1g7 g1g8 g1h2 g1h1', 'Checkmate. The queen on g6 instead would only have drawn.')),
  l('draws', 'Other ways to draw', 'k',
    s('4k3/8/8/8/8/8/8/4KB2 w - - 0 1', 'A king and one bishop, or one knight, cannot checkmate a lone king. The game is drawn at once.'),
    s('4k3/7r/8/8/8/8/R7/4K3 w - - 0 1', 'If the same position appears three times, either player can claim a draw.'),
    s('4k3/8/8/8/8/8/8/R3K3 w - - 0 1', 'The fifty-move rule: fifty moves each with no capture and no pawn move is a draw. Count in long endgames.')),
  l('underpromotion', 'Choosing the new piece', 'n',
    s('8/2q1P1k1/8/8/8/8/8/K7 w - - 0 1', 'A pawn may become a queen, rook, bishop or knight. Here a queen is not the best. Promote so that you attack king and queen together.', 'e7e8n', 'A new knight forks them. You win the queen next.', 'g7f7'),
    s(undefined, 'Take the queen.', 'e8c7', 'Underpromotion is rare, but it wins games.')),
] };

export const MATES_MORE: Lesson[] = [
  l('arabian', 'Arabian mate', 'r', s('7k/R7/5N2/8/8/8/8/K7 w - - 0 1', 'Rook and knight work together in the corner. Give mate.', 'a7h7', 'The knight guards the rook and the escape square.')),
  l('anastasia', 'Anastasia’s mate', 'n', s('5r2/4Nppk/8/8/8/4R3/8/K7 w - - 0 1', 'Your knight takes away g6 and g8. Use the rook.', 'e3h3', 'The king is stuck between the edge and its own pawn.')),
  l('boden', 'Boden’s mate', 'b', s('2kr4/3p4/8/8/5B2/8/4B3/6K1 w - - 0 1', 'Two bishops on crossing diagonals. Finish the king.', 'e2a6', 'Castled long is where this pattern appears most.')),
  l('opera', 'The opera mate', 'r', s('4kb1r/p4ppp/8/6B1/8/8/PPP2PPP/2KR4 w - - 0 1', 'The bishop guards the square your rook needs. Find it.', 'd1d8', 'Morphy finished a famous game at the opera with this.')),
  l('epaulette', 'Epaulette mate', 'q', s('3rkr2/8/8/8/8/8/Q7/6K1 w - - 0 1', 'The king’s own rooks sit on its shoulders. Use that.', 'a2e6', 'Its own pieces took away both sides.')),
  l('dovetail', 'Dovetail mate', 'q', s('1r6/pk6/8/1P6/8/2Q5/8/6K1 w - - 0 1', 'Put your queen right next to the king, where a pawn protects it.', 'c3c6', 'The only squares she does not cover are filled by Black’s own pieces.')),
  l('battery', 'Queen and bishop', 'b', s('5rk1/5p1p/5BpQ/8/8/8/8/6K1 w - - 0 1', 'Your bishop sits on f6. Bring the queen in.', 'h6g7', 'A bishop on f6 and a queen on g7 is a pattern worth remembering.')),
  l('h-file', 'Queen and knight', 'q', s('5rk1/5pp1/8/6N1/8/8/8/K6Q w - - 0 1', 'The h-file is open and your knight is ready. Mate.', 'h1h7', 'An open file next to a castled king is a danger sign.')),
];

export const ATTACK: Course = { id: 'attack', name: 'Advanced tactics', note: 'Combine two ideas and calculate', coach: 5, theme: 'sacrifice', lessons: [
  l('remove', 'Remove the defender', 'b',
    s('4k3/6pp/2n5/1B2p3/8/5N2/6PP/4K3 w - - 0 1', 'The knight on c6 guards the pawn on e5. Get rid of the guard.', 'b5c6', 'With check, so Black has no time to save anything.', 'e8f8'),
    s(undefined, 'Now the pawn has no friend.', 'f3e5', 'When something is defended once, attack the defender.')),
  l('decoy', 'The decoy', 'r',
    s('6k1/6p1/3q4/6N1/8/8/8/K6R w - - 0 1', 'Lure the king onto a square where your knight can fork it. Give up the rook.', 'h1h8', 'Black has only one reply: take it.', 'g8h8'),
    s(undefined, 'Now the fork.', 'g5f7', 'King and queen at once.', 'h8g8'),
    s(undefined, 'Take the queen.', 'f7d6', 'A rook for a queen. The rook was well spent.')),
  l('trapped', 'Trap a piece', 'p',
    s('6k1/8/8/8/8/8/5PPb/5K2 w - - 0 1', 'The bishop has grabbed a pawn. Shut the door behind it.', 'g2g3', 'The bishop has no safe square left.', 'g8f7'),
    s(undefined, 'Now go and get it.', 'f1g2', 'The king attacks it, and it cannot escape.', 'f7e6'),
    s(undefined, 'Take it.', 'g2h2', 'Think twice before grabbing a pawn with a bishop.')),
  l('greek-gift', 'The Greek gift', 'b',
    s('r1bq1rk1/pppn1ppp/4p3/3pP3/1b1P4/2NB1N2/PPP2PPP/R1BQK2R w KQ - 0 1', 'A classic attack on a castled king. Your pawn on e5 keeps the defender away from f6. Sacrifice on h7.', 'd3h7', 'The king is dragged into the open.', 'g8h7'),
    s(undefined, 'Check with the knight.', 'f3g5', 'The queen is coming to join.', 'h7g8'),
    s(undefined, 'Bring the queen towards h7.', 'd1h5', 'Mate on h7 is threatened, and Black is in deep trouble.')),
] };

export const OPENINGS_MORE: Lesson[] = [
  line('london', 'London System', 'b', START_FEN, [
    ['d2d4', 'The London is the same solid setup against almost anything. Start with the queen’s pawn.', 'The centre is yours to hold.', 'd7d5'],
    ['c1f4', 'Bring this bishop out before your e-pawn shuts it in.', 'It watches the dark squares.', 'g8f6'],
    ['e2e3', 'Support d4.', 'Quiet and firm.', 'c7c5'],
    ['c2c3', 'Black hits your centre. Hold it.', 'A pawn triangle on c3, d4 and e3.', 'b8c6'],
    ['b1d2', 'Develop the other knight behind the pawns.', 'Next come Ngf3, Bd3 and castling.']]),
  line('scotch', 'Scotch Game', 'n', START_FEN, [
    ['e2e4', 'Take the centre.', 'A good start.', 'e7e5'], ['g1f3', 'Attack e5.', 'With a threat.', 'b8c6'],
    ['d2d4', 'Open the centre at once.', 'This is the Scotch.', 'e5d4'], ['f3d4', 'Take back with the knight.', 'Your pieces have open lines.', 'g8f6'],
    ['b1c3', 'Defend e4 by developing.', 'Simple and strong.']]),
  line('vienna', 'Vienna Game', 'n', START_FEN, [
    ['e2e4', 'Take the centre.', 'A good start.', 'e7e5'], ['b1c3', 'This time the queen’s knight first. Your f-pawn stays free to move.', 'The Vienna.', 'g8f6'],
    ['f1c4', 'Aim at f7.', 'The bishop is active.', 'b8c6'], ['d2d3', 'Support e4 and open the other bishop.', 'Later you can play f4.']]),
  line('english', 'English Opening', 'p', START_FEN, [
    ['c2c4', 'Control d5 from the side.', 'This is the English.', 'e7e5'], ['b1c3', 'Add a second piece to d5.', 'Natural development.', 'g8f6'],
    ['g2g3', 'Prepare to put a bishop on the long diagonal.', 'A fianchetto.', 'd7d5'], ['c4d5', 'Trade your side pawn for a centre pawn.', 'Black takes back with the knight.', 'f6d5'],
    ['f1g2', 'Finish the fianchetto and press the knight.', 'The bishop rakes the board.']]),
  line('caro-kann', 'Caro-Kann for Black', 'p', E4, [
    ['c7c6', 'You are Black. Prepare d5 without shutting in your light-squared bishop.', 'The Caro-Kann is very hard to break.', 'd2d4'],
    ['d7d5', 'Now challenge e4.', 'Your c-pawn supports it.', 'b1c3'], ['d5e4', 'Trade.', 'The centre opens a little.', 'c3e4'],
    ['c8f5', 'Bring the bishop out with a threat, before playing e6.', 'The point of the whole opening.']]),
  line('scandinavian', 'Scandinavian', 'q', E4, [
    ['d7d5', 'You are Black. Hit e4 immediately.', 'Direct and easy to learn.', 'e4d5'], ['d8d5', 'Win the pawn back.', 'The queen is out early, so be ready to move her.', 'b1c3'],
    ['d5a5', 'Step aside to a safe square.', 'She still watches the centre.', 'd2d4'], ['g8f6', 'Develop.', 'Then c6, bishop f5 and e6.']]),
  line('kings-indian', 'King’s Indian', 'b', D4, [
    ['g8f6', 'You are Black. Stop White playing e4 straight away.', 'A flexible start.', 'c2c4'], ['g7g6', 'Make a home for the bishop.', 'White takes the centre; you will strike back.', 'b1c3'],
    ['f8g7', 'Put the bishop on the long diagonal.', 'It is your best attacker.', 'e2e4'], ['d7d6', 'Hold back e5 for the moment.', 'Castle next, then hit the centre.', 'g1f3'],
    ['e8g8', 'King safety first.', 'Now e5 is the plan.']]),
  line('slav', 'Slav Defence', 'p', D4, [
    ['d7d5', 'You are Black. Meet the centre head on.', 'An equal share.', 'c2c4'], ['c7c6', 'Support d5 without blocking your bishop.', 'This is the Slav.', 'g1f3'],
    ['g8f6', 'Develop.', 'Natural.', 'b1c3'], ['d5c4', 'Now take the pawn. White will spend time winning it back.', 'Use that time.', 'a2a4'], ['c8f5', 'Bring the bishop out.', 'A sound, active position.']]),
  line('nimzo', 'Nimzo-Indian', 'b', D4, [
    ['g8f6', 'You are Black. Control e4.', 'A piece does the job of a pawn.', 'c2c4'], ['e7e6', 'Open the bishop’s road.', 'Flexible.', 'b1c3'],
    ['f8b4', 'Pin the knight that wants to support e4.', 'The Nimzo-Indian, a favourite of champions.', 'e2e3'], ['e8g8', 'Castle.', 'Now c5 or d5 can follow.']]),
  line('petrov', 'Petrov Defence', 'n', E4, [
    ['e7e5', 'You are Black. Meet e4 with e5.', 'Fair share of the centre.', 'g1f3'], ['g8f6', 'Instead of defending, counterattack.', 'The Petrov.', 'f3e5'],
    ['d7d6', 'Do not take e4 yet, or you lose your queen or a pawn. Kick the knight first.', 'Much better.', 'e5f3'], ['f6e4', 'Now it is safe to take.', 'Material is level and you are comfortable.']]),
];

export const GAMBITS: Course = { id: 'gambits', name: 'Gambits', note: 'Give a pawn, get the initiative', coach: 6, theme: 'opening', lessons: [
  line('kings-gambit', 'King’s Gambit', 'p', START_FEN, [
    ['e2e4', 'A gambit offers material for speed or space. Start in the centre.', 'Ready.', 'e7e5'], ['f2f4', 'Offer the f-pawn.', 'If Black takes, your d-pawn has the centre to itself.', 'e5f4'],
    ['g1f3', 'Stop the queen check on h4.', 'Always do this first.', 'g7g5'], ['f1c4', 'Develop towards f7.', 'You have a lead in development for the pawn.']]),
  line('evans', 'Evans Gambit', 'b', 'r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4', [
    ['b2b4', 'From the Italian Game, offer the b-pawn to gain time.', 'The Evans Gambit.', 'c5b4'], ['c2c3', 'Hit the bishop and prepare d4.', 'A free move for your centre.', 'b4a5'],
    ['d2d4', 'Now take the whole centre.', 'Your pieces come out fast.', 'e5d4'], ['e1g1', 'Castle and keep attacking.', 'A pawn or two for a big attack.']]),
  line('danish', 'Danish Gambit', 'b', START_FEN, [
    ['e2e4', 'This one gives two pawns.', 'Begin.', 'e7e5'], ['d2d4', 'Open it up.', 'Black takes.', 'e5d4'],
    ['c2c3', 'Offer a second pawn.', 'Lines open for your pieces.', 'd4c3'], ['f1c4', 'Develop and leave b2 hanging.', 'Aimed at f7.', 'c3b2'],
    ['c1b2', 'Take back with the bishop.', 'Two bishops pointing at the king.']]),
  line('scotch-gambit', 'Scotch Gambit', 'b', 'r1bqkbnr/pppp1ppp/2n5/4p3/3PP3/5N2/PPP2PPP/RNBQKB1R b KQkq d3 0 3', [
    ['e5d4', 'You are Black against the Scotch. Take the pawn.', 'White can take back or gambit it.', 'f1c4'], ['g8f6', 'Do not cling to the pawn. Develop and hit e4.', 'Safe and active.', 'e4e5'],
    ['d7d5', 'Counter in the centre.', 'This breaks the attack.', 'c4b5'], ['f6e4', 'The knight finds a fine square.', 'Black is doing well.']]),
  line('smith-morra', 'Smith-Morra Gambit', 'p', 'rnbqkbnr/pp1ppppp/8/2p5/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2', [
    ['d2d4', 'Against the Sicilian, offer a pawn for open files.', 'Black takes.', 'c5d4'], ['c2c3', 'Offer it again.', 'The Smith-Morra.', 'd4c3'],
    ['b1c3', 'Take back with the knight.', 'A lead in development.', 'b8c6'], ['g1f3', 'Keep developing.', 'Rooks will come to c1 and d1.', 'd7d6'], ['f1c4', 'Aim at f7.', 'Every piece has a job.']]),
  line('budapest', 'Budapest Gambit', 'n', 'rnbqkb1r/pppppppp/5n2/8/2PP4/8/PP2PPPP/RNBQKBNR b KQkq - 0 2', [
    ['e7e5', 'You are Black. Strike at d4 by offering the e-pawn.', 'The Budapest.', 'd4e5'], ['f6g4', 'Go after the pawn.', 'You will soon win it back.', 'g1f3'],
    ['b8c6', 'Pile up on e5.', 'A natural developing move.', 'c1f4'], ['f8b4', 'Check and develop.', 'Black has active pieces.']]),
] };

export const TRAPS: Course = { id: 'traps', name: 'Opening traps', note: 'Spring them, and never fall in', coach: 4, theme: 'hangingPiece', lessons: [
  l('fools-mate', 'Fool’s mate', 'q',
    s('rnbqkbnr/pppp1ppp/8/4p3/6P1/5P2/PPPPP2P/RNBQKBNR b KQkq - 0 2', 'White has weakened the king with f3 and g4. You are Black: mate in one.', 'd8h4', 'The shortest game possible. Be careful with your f-pawn.')),
  l('legal', 'Légal’s trap', 'n',
    s('rn1qkbnr/ppp2p1p/3p2p1/4p3/2B1P1b1/2N2N2/PPPP1PPP/R1BQK2R w KQkq - 0 5', 'Your knight looks pinned to your queen. Take the e5 pawn anyway.', 'f3e5', 'If Black takes the queen, mate follows.', 'g4d1'),
    s(undefined, 'Check with the bishop.', 'c4f7', 'The king has one square.', 'e8e7'),
    s(undefined, 'Mate with the other knight.', 'c3d5', 'A pin to the queen is not a pin to the king.')),
  l('fried-liver', 'Fried Liver attack', 'n',
    s('r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4', 'Black played the Two Knights. Go straight for f7.', 'f3g5', 'Two pieces hit one weak square.', 'd7d5'),
    s(undefined, 'Take the pawn.', 'e4d5', 'If Black takes back with the knight, you can strike.', 'f6d5'),
    s(undefined, 'Sacrifice on f7.', 'g5f7', 'The king is pulled out.', 'e8f7'),
    s(undefined, 'Check and hit the knight again.', 'd1f3', 'Black has to walk the king to e6. Defenders usually play Na5 instead of taking on d5.')),
  l('blackburne', 'Blackburne’s trap', 'n',
    s('r1bqkbnr/pppp1ppp/8/4N3/2BnP3/8/PPPP1PPP/RNBQK2R b KQkq - 0 4', 'You are Black. White greedily took on e5. Bring your queen to hit two things.', 'd8g5', 'The knight and g2 are both attacked.', 'e5f7'),
    s(undefined, 'Let the rook go and take g2.', 'g5g2', 'White’s king is in real danger.', 'h1f1'),
    s(undefined, 'Take the e-pawn with check.', 'g2e4', 'The queen or the king is coming to grief.', 'c4e2'),
    s(undefined, 'Finish with the knight.', 'd4f3', 'Smothered by its own pieces. Do not grab on e5.')),
  l('elephant', 'Elephant trap', 'b',
    s('r1bqkb1r/pppn1ppp/5n2/3N2B1/3P4/8/PP2PPPP/R2QKBNR b KQkq - 0 6', 'You are Black. White took on d5, thinking your knight on f6 is pinned to your queen. Take back anyway.', 'f6d5', 'It looks as if you have lost your queen.', 'g5d8'),
    s(undefined, 'Here is the point: give check.', 'f8b4', 'White has only one way out, and it costs the queen.', 'd1d2'),
    s(undefined, 'Take the queen.', 'b4d2', 'Now recover the bishop.', 'e1d2'),
    s(undefined, 'Finish the job.', 'e8d8', 'Black is a whole piece up. Look for checks before you trust a pin.')),
] };

export const PLANS_MORE: Lesson[] = [
  l('checklist', 'Before every move', 'q',
    s('6k1/5ppp/8/3r4/8/8/3Q1PPP/6K1 w - - 0 1', 'Ask three questions: what does their move attack, what is undefended, and are there checks or captures? Something is undefended.', 'd2d5', 'Looking for loose pieces wins more games than any opening.')),
  l('passed', 'Passed pawns', 'p',
    s('8/5ppp/6k1/1P6/8/8/5PPP/6K1 w - - 0 1', 'A passed pawn has no enemy pawn to stop it. Their king is far away, so push.', 'b5b6', 'Passed pawns must be pushed.', 'g6f6'),
    s(undefined, 'Again.', 'b6b7', 'One square to go.', 'f6e7'),
    s(undefined, 'Make a new queen.', 'b7b8q', 'The king was one step too slow.')),
  l('seventh', 'Rooks on the seventh', 'r',
    s('5rk1/pp4pp/8/8/8/8/PP4PP/3R1RK1 w - - 0 1', 'Trade the rook that defends, then invade.', 'f1f8', 'Black has to take back.', 'g8f8'),
    s(undefined, 'Now the seventh row is yours.', 'd1d7', 'Two pawns are attacked and the king is cut off.')),
  l('worst-piece', 'Improve your worst piece', 'n',
    s('6k1/pp3ppp/4p3/3pP3/3P4/8/PP3PPP/N5K1 w - - 0 1', 'Your knight in the corner does nothing. Start it towards the centre.', 'a1b3 a1c2', 'With no tactics around, make your least useful piece better.')),
  l('king-safety', 'King safety', 'k',
    s('r4rk1/ppp2ppp/8/8/8/8/PPP2PPP/R4RK1 w - - 0 1', 'Pawns in front of your king are its shield, but one escape square saves you from back-row mates. Make one.', 'h2h3 g2g3 h2h4', 'Now a check on the back row is harmless.')),
  l('isolated', 'Attack weak pawns', 'q',
    s('3r2k1/pp3ppp/8/3p4/8/1Q6/PP3PPP/3R2K1 w - - 0 1', 'The d-pawn has no pawns beside it. Attack it more times than it is defended: it is already hit twice and guarded once.', 'd1d5 b3d5', 'A lone pawn is a target for the whole game.')),
  l('phases', 'Opening, middle, end', 'k',
    s(START_FEN, 'A game has three phases. In the opening, take the centre, develop every piece once and castle.'),
    s('r1bq1rk1/pp2bppp/2n1pn2/3p4/3P4/2NBPN2/PP3PPP/R1BQ1RK1 w - - 0 9', 'In the middlegame, choose a plan: attack the king, win a weak pawn, or take an open file.'),
    s('8/5pk1/6p1/8/3K4/6P1/5P2/8 w - - 0 1', 'In the endgame the king becomes a fighter, and passed pawns decide.')),
];

export const ENDINGS_MORE: Lesson[] = [
  l('active-king', 'Wake up the king', 'k',
    s('6k1/5ppp/8/8/8/8/5PPP/6K1 w - - 0 1', 'With the queens gone, the king is a strong piece. March it towards the centre.', 'g1f1', 'In endings, every step towards the middle counts.')),
  l('rook-behind', 'Rook behind the pawn', 'r',
    s('2r3k1/8/8/P7/8/8/6K1/3R4 w - - 0 1', 'Rooks belong behind passed pawns, yours or theirs. Get your rook behind the a-pawn.', 'd1a1', 'As the pawn advances, the rook gains room.')),
  l('outside', 'The outside passer', 'p',
    s('8/5pp1/4k3/8/P3K3/8/5PP1/8 w - - 0 1', 'A passed pawn far from the other pawns pulls the enemy king away. Push it.', 'a4a5', 'Black must chase it, and your king takes the other side.')),
  l('wrong-bishop', 'The wrong bishop', 'b',
    s('1k6/8/8/P7/8/4B3/8/4K3 b - - 0 1', 'You are Black. The bishop cannot control a8, the pawn’s last square. Run to the corner and draw.', 'b8a8 b8b7', 'White cannot force you out of that corner.')),
  l('promote-queen', 'Queen against a pawn', 'q',
    s('8/8/8/8/3Q4/7K/4p3/5k2 w - - 0 1', 'The pawn is about to queen. Check so that the king has to step in front of it.', 'd4f4', 'Each time the king blocks its own pawn, your king gets a free move.')),
  l('promotion-race', 'Queen with check', 'p',
    s('8/P7/8/8/8/6k1/7p/1K6 w - - 0 1', 'Both sides are about to promote, and you move first. Queen now.', 'a7a8q', 'First to queen usually controls the new pawn’s square. The queen watches h1 down the long diagonal.')),
];
