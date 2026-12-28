import { LESSONS, DRILLS } from './lessons';
import { beatenBots } from './progress';
import { dayKey, type Run } from './training';
import type { GameRecord, GameReview } from './types';

export interface Facts {
  games: GameRecord[]; reviews: { g: GameRecord; r: GameReview }[];
  puzzles: { rating: number; best: number; done: string[] };
  training: { lessons: string[]; drills: string[]; runs: Run[]; days: Record<string, number> };
  solvedDaily: Record<string, number>;
}
export interface Award { id: string; group: 'Games' | 'Puzzles' | 'Learning' | 'Habit'; name: string; note: string; value: number; goal: number }

/** The longest run of days in a row found in a set of day keys. */
export function longestStreak(days: Record<string, number>): number {
  const set = new Set(Object.keys(days));
  let best = 0;
  for (const k of set) {
    const [y, m, d] = k.split('-').map(Number);
    if (set.has(dayKey(new Date(y, m - 1, d - 1, 12)))) continue;
    let n = 0;
    while (set.has(dayKey(new Date(y, m - 1, d + n, 12)))) n++;
    best = Math.max(best, n);
  }
  return best;
}

export function achievements(f: Facts): Award[] {
  // Pass and play counts as playing; only games against bots can be won by "you".
  const finished = f.games.filter((g) => g.source === 'played').length;
  const played = f.games.filter((g) => g.source === 'played' && g.you);
  const wins = played.filter((g) => g.botLevel && g.result === (g.you === 'w' ? '1-0' : '0-1')).length;
  const bots = beatenBots(played).size;
  const mine = f.reviews.filter((x) => x.g.you && x.g.source !== 'classic');
  const brilliant = mine.reduce((s, x) => s + x.r.moves.filter((m) => m.color === x.g.you && m.label === 'brilliant').length, 0);
  const sharp = Math.floor(mine.reduce((m, x) => (x.g.moves.length >= 30 ? Math.max(m, x.r.accuracy[x.g.you!]) : m), 0));
  const rush = f.training.runs.reduce((m, r) => (r.mode !== 'battle' ? Math.max(m, r.score) : m), 0);
  const days = longestStreak(f.training.days);
  const a = (group: Award['group'], id: string, name: string, note: string, value: number, goal: number): Award => ({ group, id, name, note, value: Math.min(value, goal), goal });
  return [
    a('Games', 'first-game', 'First game', 'Finish a game', finished, 1),
    a('Games', 'first-win', 'First win', 'Beat any bot', wins, 1),
    a('Games', 'games-25', 'Regular', 'Finish 25 games', finished, 25),
    a('Games', 'bots-4', 'Getting going', 'Beat four different bots', bots, 4),
    a('Games', 'bots-8', 'Giant killer', 'Beat eight different bots', bots, 8),
    a('Games', 'bots-25', 'Collector', 'Beat 25 different bots', bots, 25),
    a('Games', 'brilliant', 'Brilliant', 'Play a brilliant move in a reviewed game', brilliant, 1),
    a('Games', 'accuracy-90', 'Clean game', 'Reach 90 accuracy over 15 moves or more', sharp, 90),
    a('Puzzles', 'puzzles-10', 'Warming up', 'Solve 10 puzzles', f.puzzles.done.length, 10),
    a('Puzzles', 'puzzles-100', 'Hundred club', 'Solve 100 puzzles', f.puzzles.done.length, 100),
    a('Puzzles', 'puzzles-500', 'Puzzle devotee', 'Solve 500 puzzles', f.puzzles.done.length, 500),
    a('Puzzles', 'streak-10', 'On a roll', 'Solve 10 rated puzzles in a row', f.puzzles.best, 10),
    a('Puzzles', 'rating-1500', 'Sharp eye', 'Reach a puzzle rating of 1500', f.puzzles.rating, 1500),
    a('Puzzles', 'rush-15', 'Quick hands', 'Score 15 in puzzle rush', rush, 15),
    a('Puzzles', 'daily-7', 'Daily regular', 'Solve 7 daily puzzles', Object.keys(f.solvedDaily).length, 7),
    a('Learning', 'lesson-1', 'First lesson', 'Finish a lesson', f.training.lessons.length, 1),
    a('Learning', 'lesson-all', 'Graduate', 'Finish every lesson', LESSONS.filter((l) => f.training.lessons.includes(l.id)).length, LESSONS.length),
    a('Learning', 'drill-all', 'Endgame craft', 'Solve every endgame exercise', DRILLS.filter((d) => f.training.drills.includes(d.id)).length, DRILLS.length),
    a('Habit', 'days-3', 'Three in a row', 'Train three days running', days, 3),
    a('Habit', 'days-7', 'Full week', 'Train seven days running', days, 7),
    a('Habit', 'days-30', 'A month strong', 'Train thirty days running', days, 30),
  ];
}
