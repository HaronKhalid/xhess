import type { Color, EngineLine } from './types';
import { winFor } from './score';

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
  lines: { hello: string; capture: string; check: string; slip: string; win: string; lose: string; draw: string };
}

/** Levels 1 to 3 pick loosely from the engine's candidates. Levels 4 to 7 use Stockfish's own rating limiter. */
export const BOTS: Bot[] = [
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

/** Picks a human-looking move for the sampling bots. `legal` is every legal move, for the odd stray one. */
export function sampleMove(e: Extract<BotEngine, { kind: 'sample' }>, lines: EngineLine[], legal: string[], turn: Color, rnd = Math.random): string {
  if (!lines.length || rnd() < e.stray) return legal[Math.floor(rnd() * legal.length)];
  const wins = lines.map((l) => winFor(l.score, turn));
  const top = Math.max(...wins);
  const w = wins.map((x) => Math.exp(-(top - x) / e.spread));
  let r = rnd() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < w.length; i++) if ((r -= w[i]) <= 0) return lines[i].pv[0];
  return lines[0].pv[0];
}
