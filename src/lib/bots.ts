import type { Color, EngineLine } from './types';
import { winFor } from './score';
import { STYLE_NAME, styleScore, type Style } from './styles';

export type BotEngine =
  | { kind: 'sample'; depth: number; multipv: number; spread: number; stray: number }
  | { kind: 'elo'; elo: number; movetime: number }
  | { kind: 'full'; movetime: number };

export interface Bot {
  level: number;
  title: string;
  name: string;
  piece: 'p' | 'n' | 'b' | 'r' | 'q' | 'k';
  bio: string;
  strength: string;
  engine: BotEngine;
  lines: Lines;
  rating: number;
  group: Group;
  style: Style;
  /** Opening move orders the bot likes to follow, in UCI. */
  book?: string[];
}
export interface Lines { hello: string; capture: string; check: string; slip: string; win: string; lose: string; draw: string }
export type Group = 'New to chess' | 'Beginner' | 'Intermediate' | 'Advanced' | 'Master' | 'Personalities';
export const GROUPS: Group[] = ['New to chess', 'Beginner', 'Intermediate', 'Advanced', 'Master', 'Personalities'];

/** Levels 1 to 3 pick loosely from the engine's candidates. Levels 4 to 7 use Stockfish's own rating limiter. */
const CORE: Omit<Bot, 'rating' | 'group' | 'style' | 'book'>[] = [
  { level: 1, title: 'Learner', name: 'Pip', piece: 'p', strength: 'New to chess',
    bio: 'Just learned how the pieces move. Leaves things lying around.',
    engine: { kind: 'sample', depth: 3, multipv: 12, spread: 16, stray: 0.22 },
    lines: { hello: 'Hi! Which one is the horse again?', capture: 'Ooh, I got one!', check: 'Is that check? I think that’s check.', slip: 'Was that on purpose?', win: 'Wait, I won? I won!', lose: 'Good game! I learned a lot.', draw: 'Nobody loses. I like that.' } },
  { level: 2, title: 'Casual', name: 'Juno', piece: 'n', strength: 'Knows the basics',
    bio: 'Plays on lunch breaks. Loves knights, forgets about bishops.',
    engine: { kind: 'sample', depth: 5, multipv: 9, spread: 8, stray: 0.09 },
    lines: { hello: 'Quick one before lunch?', capture: 'I’ll have that, thanks.', check: 'Check! Always fun to say.', slip: 'Oh, that looks tasty.', win: 'That was fun. Again?', lose: 'You got me. Sandwich time.', draw: 'Fair enough, even split.' } },
  { level: 3, title: 'Improver', name: 'Moss', piece: 'r', strength: 'Steady beginner',
    bio: 'Does ten puzzles a day. Spots one-move threats, misses two-move ones.',
    engine: { kind: 'sample', depth: 8, multipv: 6, spread: 4.5, stray: 0.02 },
    lines: { hello: 'I’ve been practising.', capture: 'I saw that one coming.', check: 'Check. Straight from my notebook.', slip: 'I think I’ve seen this puzzle.', win: 'The practice is working!', lose: 'I’ll write that one down.', draw: 'Solid game from both of us.' } },
  { level: 4, title: 'Club', name: 'Bram', piece: 'b', strength: 'About 1400',
    bio: 'Tuesday nights at the club since forever. Will trade queens happily.',
    engine: { kind: 'elo', elo: 1400, movetime: 200 },
    lines: { hello: 'Tea’s on. Shall we?', capture: 'I’ll take that trade.', check: 'Check, my friend.', slip: 'Are you sure about that?', win: 'Well fought. Next Tuesday?', lose: 'Beautifully done. Hats off.', draw: 'A proper club draw.' } },
  { level: 5, title: 'Strong', name: 'Odette', piece: 'q', strength: 'About 1750',
    bio: 'Attacks first and asks questions later. Watch your king.',
    engine: { kind: 'elo', elo: 1750, movetime: 300 },
    lines: { hello: 'I hope your king is comfortable.', capture: 'One less defender.', check: 'Check. There’s more coming.', slip: 'That opens a door.', win: 'The attack always lands.', lose: 'You held. I’m impressed.', draw: 'You survived. Barely.' } },
  { level: 6, title: 'Expert', name: 'Ravi', piece: 'n', strength: 'About 2100',
    bio: 'Quiet, patient, and very fond of a small endgame edge.',
    engine: { kind: 'elo', elo: 2100, movetime: 450 },
    lines: { hello: 'No hurry. Take your time.', capture: 'Simplifying.', check: 'Check.', slip: 'That square will matter later.', win: 'Small edges add up.', lose: 'Precise play. Well earned.', draw: 'Balanced to the end.' } },
  { level: 7, title: 'Master', name: 'Ilse', piece: 'k', strength: 'About 2500',
    bio: 'Knows your opening better than you do. Rarely blinks.',
    engine: { kind: 'elo', elo: 2500, movetime: 700 },
    lines: { hello: 'Show me what you’ve prepared.', capture: 'As expected.', check: 'Check. Forced, I believe.', slip: 'Not the move I was worried about.', win: 'You made me think. Good.', lose: 'I’ll be studying this one.', draw: 'Correct result.' } },
  { level: 8, title: 'Maximum', name: 'Zero', piece: 'k', strength: 'Full Stockfish',
    bio: 'The whole engine with nothing held back. Good luck.',
    engine: { kind: 'full', movetime: 1200 },
    lines: { hello: 'Ready.', capture: 'Material updated.', check: 'Check.', slip: 'Evaluation changed.', win: 'Game complete.', lose: 'Unexpected. Congratulations.', draw: 'Equal.' } },
];

const CORE_META: [number, Group, Style][] = [[400, 'New to chess', 'balanced'], [600, 'Beginner', 'knights'], [900, 'Beginner', 'balanced'], [1400, 'Intermediate', 'trader'], [1750, 'Advanced', 'attacker'], [2100, 'Master', 'defender'], [2500, 'Master', 'balanced'], [3000, 'Master', 'balanced']];

/** Below this Stockfish's own limiter can't go, so weaker bots sample from a shallow search. */
const ELO_FLOOR = 1320;
const WEAK = [[100, 1, 16, 30, 0.5], [150, 2, 14, 24, 0.4], [400, 3, 12, 16, 0.22], [600, 5, 9, 8, 0.09], [900, 8, 6, 4.5, 0.02], [ELO_FLOOR, 9, 5, 3, 0.005]];
export function engineFor(rating: number): BotEngine {
  if (rating >= 2900) return { kind: 'full', movetime: 1200 };
  if (rating >= ELO_FLOOR) return { kind: 'elo', elo: Math.round(rating), movetime: Math.round(150 + (rating - ELO_FLOOR) * 0.5) };
  const i = Math.max(1, WEAK.findIndex((w) => w[0] >= rating)), a = WEAK[i - 1], b = WEAK[i];
  const k = Math.min(1, Math.max(0, (rating - a[0]) / (b[0] - a[0]))), mix = (n: number) => a[n] + (b[n] - a[n]) * k;
  return { kind: 'sample', depth: Math.round(mix(1)), multipv: Math.round(mix(2)), spread: mix(3), stray: mix(4) };
}

const BOOKS: Record<string, string[]> = {
  italian: ['e2e4 e7e5 g1f3 b8c6 f1c4 f8c5'], kingsGambit: ['e2e4 e7e5 f2f4'], london: ['d2d4 d7d5 c1f4 g8f6 e2e3', 'd2d4 g8f6 c1f4'],
  sicilian: ['e2e4 c7c5 g1f3 d7d6', 'e2e4 c7c5'], french: ['e2e4 e7e6 d2d4 d7d5'], caro: ['e2e4 c7c6 d2d4 d7d5'], queensGambit: ['d2d4 d7d5 c2c4'],
  english: ['c2c4 e7e5 b1c3'], wayward: ['e2e4 e7e5 d1h5 b8c6 f1c4'], fianchetto: ['g2g3 d7d5 f1g2', 'e2e4 g7g6'], scotch: ['e2e4 e7e5 g1f3 b8c6 d2d4'],
  grob: ['g2g4'], edge: ['a2a4', 'h2h4', 'e2e4 h7h5'], scandi: ['e2e4 d7d5'],
};

const VOICES: Record<Style, Omit<Lines, 'hello'>> = {
  balanced: { capture: 'I’ll take that.', check: 'Check.', slip: 'Interesting choice.', win: 'Good game!', lose: 'Well played.', draw: 'Fair result.' },
  attacker: { capture: 'One wall down!', check: 'Run, little king!', slip: 'An open door!', win: 'Full speed always pays.', lose: 'I pushed too hard.', draw: 'Next time I break through.' },
  defender: { capture: 'That attack is over.', check: 'Just a small check.', slip: 'Patience pays.', win: 'The wall held.', lose: 'You found the crack.', draw: 'Nothing gets through.' },
  trader: { capture: 'Swap you!', check: 'Check. Shall we trade?', slip: 'Fewer pieces, fewer problems.', win: 'Simple is strong.', lose: 'I traded the wrong one.', draw: 'Just two kings soon.' },
  pawns: { capture: 'My pawns are hungry.', check: 'Check!', slip: 'The pawns march on.', win: 'Little soldiers, big win.', lose: 'I left too many holes.', draw: 'The line held.' },
  knights: { capture: 'Hop, and gone.', check: 'Neigh! I mean, check.', slip: 'My horse saw that.', win: 'Long live the knights.', lose: 'My horses got tired.', draw: 'A quiet stable.' },
  bishops: { capture: 'From across the board!', check: 'A diagonal check.', slip: 'You forgot my bishop.', win: 'Diagonals win games.', lose: 'Wrong colour for me.', draw: 'We stayed on our colours.' },
  queen: { capture: 'Her Majesty takes it.', check: 'The queen says check.', slip: 'The queen noticed.', win: 'Bow to the queen!', lose: 'I came out too early.', draw: 'The queen is satisfied.' },
  checks: { capture: 'Mine now.', check: 'CHECK! I love saying it.', slip: 'Is a check coming? Yes!', win: 'Checkmate, my favourite check.', lose: 'I ran out of checks.', draw: 'Check… draw.' },
  castler: { capture: 'Safely taken.', check: 'Check. Careful now.', slip: 'Is your king safe?', win: 'Safety first wins.', lose: 'My house had a window open.', draw: 'Everyone got home safe.' },
};

type Row = [name: string, rating: number, group: Group, style: Style, book: keyof typeof BOOKS | '', hello: string, bio: string];
const ROSTER: Row[] = [
  ['Bibi', 150, 'New to chess', 'balanced', '', 'Do the little ones go backwards?', 'Met chess this morning. Very excited.'],
  ['Tobi', 250, 'New to chess', 'pawns', '', 'I brought all my pawns!', 'Pushes pawns first and thinks later.'],
  ['Nana Rose', 300, 'New to chess', 'castler', '', 'Slowly, dear. My glasses are upstairs.', 'Plays between cups of tea.'],
  ['Milo', 350, 'New to chess', 'queen', 'wayward', 'Look, my queen can go everywhere!', 'Brings the queen out at once.'],
  ['Zara', 500, 'New to chess', 'checks', '', 'I learned a new word: check!', 'Gives check whenever possible.'],
  ['Hamza', 550, 'Beginner', 'attacker', 'italian', 'Ready? I attack first.', 'Charges forward and counts later.'],
  ['Lina', 650, 'Beginner', 'bishops', 'italian', 'My bishops and I say hello.', 'Fond of long diagonals.'],
  ['Kofi', 700, 'Beginner', 'trader', 'scandi', 'Trade you something?', 'Swaps everything off.'],
  ['Meera', 750, 'Beginner', 'castler', 'london', 'First my king goes home.', 'Castles early and often thinks of safety.'],
  ['Diego', 800, 'Beginner', 'attacker', 'kingsGambit', 'A pawn for you. Take it!', 'Gives up pawns to get at your king.'],
  ['Yuki', 950, 'Beginner', 'knights', '', 'Watch the forks.', 'Jumps her knights into your camp.'],
  ['Omar', 1000, 'Intermediate', 'balanced', 'italian', 'Peace be upon you. Good luck.', 'Plays classical, sensible chess.'],
  ['Freya', 1100, 'Intermediate', 'attacker', 'scotch', 'Let’s open the board.', 'Likes open lines and quick play.'],
  ['Arjun', 1200, 'Intermediate', 'defender', 'caro', 'Break through if you can.', 'Builds a solid wall.'],
  ['Sofia', 1300, 'Intermediate', 'pawns', 'french', 'My pawn chain is ready.', 'Grabs space with pawns.'],
  ['Chen', 1350, 'Intermediate', 'trader', 'queensGambit', 'Simple positions, please.', 'Heads for endgames.'],
  ['Amara', 1450, 'Intermediate', 'bishops', 'fianchetto', 'My bishop is watching the corner.', 'Tucks a bishop in the corner and waits.'],
  ['Lukas', 1500, 'Intermediate', 'knights', 'english', 'Guten Tag. Knights ready.', 'Manoeuvres patiently.'],
  ['Ines', 1550, 'Advanced', 'attacker', 'sicilian', 'Sharp positions are my home.', 'Plays the Sicilian and hunts kings.'],
  ['Bilal', 1650, 'Advanced', 'castler', 'london', 'Steady hands today.', 'Rarely leaves his king exposed.'],
  ['Noor', 1800, 'Advanced', 'balanced', 'queensGambit', 'Shall we play properly?', 'Well prepared in the opening.'],
  ['Mateo', 1850, 'Advanced', 'checks', 'italian', 'I hope your king likes exercise.', 'Keeps your king running.'],
  ['Hana', 1950, 'Advanced', 'defender', 'caro', 'I can wait all day.', 'Soaks up pressure, then strikes.'],
  ['Viktor', 2000, 'Advanced', 'trader', 'english', 'The endgame will decide.', 'Grinds small edges.'],
  ['Selin', 2050, 'Advanced', 'pawns', 'french', 'Space is everything.', 'Squeezes with her pawns.'],
  ['Idris', 2200, 'Master', 'attacker', 'sicilian', 'No quiet games today.', 'A fearless attacking master.'],
  ['Anika', 2300, 'Master', 'bishops', 'queensGambit', 'Two bishops are plenty.', 'Makes the bishop pair count.'],
  ['Rafael', 2400, 'Master', 'balanced', 'scotch', 'Bring your best.', 'Good at everything.'],
  ['Meilin', 2650, 'Master', 'defender', 'french', 'Precision, please.', 'Almost never loses the thread.'],
  ['Aurel', 2800, 'Master', 'balanced', 'english', 'Let us see your idea.', 'Plays like a champion.'],
  ['The Gambler', 900, 'Personalities', 'attacker', 'kingsGambit', 'Double or nothing!', 'Every pawn is a ticket to your king.'],
  ['Wall-e Walter', 1100, 'Personalities', 'defender', 'london', 'I have built a very nice wall.', 'Does nothing, very well.'],
  ['Queen Bee', 700, 'Personalities', 'queen', 'wayward', 'Bzz. My queen is out already.', 'Lives and dies by the early queen.'],
  ['Sir Trots', 1250, 'Personalities', 'knights', '', 'A knight never walks straight.', 'Will keep both horses at any price.'],
  ['Coach Kai', 1400, 'Personalities', 'castler', 'italian', 'Centre, develop, castle!', 'Plays the textbook, every time.'],
  ['Wildcard', 800, 'Personalities', 'pawns', 'grob', 'Who needs theory?', 'Opens with whatever nobody expects.'],
  ['The Edge', 600, 'Personalities', 'pawns', 'edge', 'The centre is overrated.', 'Loves the pawns at the sides.'],
  ['Professor Pax', 1900, 'Personalities', 'trader', 'queensGambit', 'Let us simplify the question.', 'Trades until the answer is clear.'],
  ['Night Owl', 1600, 'Personalities', 'checks', 'sicilian', 'Hoo goes first?', 'Sees checks in the dark.'],
];

export const BOTS: Bot[] = [
  ...CORE.map((b, i) => ({ ...b, rating: CORE_META[i][0], group: CORE_META[i][1], style: CORE_META[i][2] })),
  ...ROSTER.map(([name, rating, group, style, book, hello, bio], i): Bot => ({
    level: CORE.length + 1 + i, name, rating, group, style, bio, title: group === 'Personalities' ? STYLE_NAME[style] : group, piece: 'p',
    strength: `About ${rating}`, engine: engineFor(rating), book: book ? BOOKS[book] : undefined, lines: { hello, ...VOICES[style] },
  })),
];

/** Two opponents whose strength isn't fixed. */
export const ENGINE_ID = 1000, ADAPTIVE_ID = 1001;
export const MIN_ENGINE = 100, MAX_ENGINE = 3000;
function variable(level: number, rating: number): Bot {
  const adaptive = level === ADAPTIVE_ID, r = Math.round(Math.min(MAX_ENGINE, Math.max(MIN_ENGINE, rating)));
  return {
    level, rating: r, name: adaptive ? 'Echo' : 'Engine', title: adaptive ? 'Adaptive' : 'Custom', group: 'Personalities', style: 'balanced', piece: 'k', strength: r >= 2900 ? 'Full Stockfish' : `About ${r}`, engine: engineFor(r),
    bio: adaptive ? 'Plays at your level, wherever that is today.' : 'Stockfish at exactly the strength you choose.',
    lines: { hello: adaptive ? 'I play just like you. Ready?' : 'Ready when you are.', ...VOICES.balanced },
  };
}
export const botById = (level: number, rating = 800): Bot => (level === ENGINE_ID || level === ADAPTIVE_ID ? variable(level, rating) : BOTS[level - 1] ?? BOTS[0]);
export const isBotId = (level: number) => level === ENGINE_ID || level === ADAPTIVE_ID || (Number.isInteger(level) && level >= 1 && level <= BOTS.length);

/** The next move of the bot's favourite opening, if the game is still on it. */
export function bookMove(bot: Pick<Bot, 'book'>, moves: string[], rnd = Math.random): string | undefined {
  const next = (bot.book ?? []).map((line) => line.split(' ')).filter((l) => l.length > moves.length && moves.every((m, i) => l[i] === m)).map((l) => l[moves.length]);
  return next.length ? next[Math.floor(rnd() * next.length)] : undefined;
}

/** A stronger bot keeps the engine's choice unless a move about as good suits its style better. */
export function styled(fen: string, lines: EngineLine[], chosen: string, style: Style, turn: Color): string {
  const base = lines.find((l) => l.pv[0] === chosen);
  if (style === 'balanced' || !base) return chosen;
  const floor = winFor(base.score, turn) - 4;
  let best = chosen, score = styleScore(fen, chosen, style);
  for (const l of lines) { const s = styleScore(fen, l.pv[0], style); if (s > score && winFor(l.score, turn) >= floor) { best = l.pv[0]; score = s; } }
  return best;
}

/** Picks a human-looking move for the sampling bots. `legal` is every legal move, for the odd stray one. */
export function sampleMove(e: Extract<BotEngine, { kind: 'sample' }>, lines: EngineLine[], legal: string[], turn: Color, rnd = Math.random, liking: (uci: string) => number = () => 0): string {
  if (!lines.length || rnd() < e.stray) return legal[Math.floor(rnd() * legal.length)];
  const wins = lines.map((l) => winFor(l.score, turn));
  const top = Math.max(...wins);
  const w = wins.map((x, i) => Math.exp(-(top - x) / e.spread + 0.9 * liking(lines[i].pv[0])));
  let r = rnd() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < w.length; i++) if ((r -= w[i]) <= 0) return lines[i].pv[0];
  return lines[0].pv[0];
}
