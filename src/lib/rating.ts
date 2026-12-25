import type { GameRecord } from './types';

/** Roughly how strong each bot plays. */
export const BOT_RATING = [400, 600, 900, 1400, 1750, 2100, 2500, 3000];
export type Pace = 'Blitz' | 'Rapid' | 'No clock';
export const PACES: Pace[] = ['Blitz', 'Rapid', 'No clock'];
export const paceOf = (tc: string): Pace => (tc === 'none' || !/^\d/.test(tc) ? 'No clock' : Number(tc.split('+')[0]) < 10 ? 'Blitz' : 'Rapid');

export interface Point { date: number; rating: number }
/** An Elo rating replayed from your games against the bots, oldest first. */
export function ratingHistory(games: GameRecord[], pace?: Pace): Point[] {
  let r = 800;
  return games.filter((g) => g.botLevel && g.you && g.result !== '*' && (!pace || paceOf(g.timeControl) === pace)).sort((a, b) => a.date - b.date).map((g, i) => {
    const got = g.result === '1/2-1/2' ? 0.5 : (g.result === '1-0') === (g.you === 'w') ? 1 : 0;
    const expected = 1 / (1 + 10 ** ((BOT_RATING[g.botLevel! - 1] - r) / 400));
    r = Math.max(100, Math.round(r + (i < 10 ? 64 : 24) * (got - expected)));
    return { date: g.date, rating: r };
  });
}
