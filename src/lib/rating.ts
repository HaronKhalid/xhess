import { botById } from './bots';
import { paceOf, type Pace } from './time';
import type { GameRecord } from './types';

export { paceOf, PACES, type Pace } from './time';

/** Games against bots count, unless you had help from hints or take-backs. */
export const isRated = (g: GameRecord) => !!g.botLevel && !!g.you && g.result !== '*' && !g.help;

export interface Point { id?: string; date: number; rating: number }
/** An Elo rating replayed from your games against the bots, oldest first. */
export function ratingHistory(games: GameRecord[], pace?: Pace): Point[] {
  let r = 800;
  return games.filter((g) => isRated(g) && (!pace || paceOf(g.timeControl) === pace)).sort((a, b) => a.date - b.date).map((g, i) => {
    const got = g.result === '1/2-1/2' ? 0.5 : (g.result === '1-0') === (g.you === 'w') ? 1 : 0;
    const expected = 1 / (1 + 10 ** ((botById(g.botLevel!, g.botRating).rating - r) / 400));
    r = Math.max(100, Math.round(r + (i < 10 ? 64 : 24) * (got - expected)));
    return { id: g.id, date: g.date, rating: r };
  });
}
