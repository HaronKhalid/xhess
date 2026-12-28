import { BOTS } from './bots';
import type { GameRecord } from './types';

export const PER_LEVEL = 5;
export const puzzleLevel = (solved: number) => ({ level: Math.floor(solved / PER_LEVEL) + 1, into: solved % PER_LEVEL });

/** Three crowns for a win on your own, two with a little help, one with more. */
export const crownsFor = (help = 0) => (help === 0 ? 3 : help <= 2 ? 2 : 1);
/** The most crowns earned against each bot you have beaten. */
export function botCrowns(games: GameRecord[] = []): Map<number, number> {
  const out = new Map<number, number>();
  for (const g of games) if (g.botLevel && g.botLevel <= BOTS.length && g.you && g.result === (g.you === 'w' ? '1-0' : '0-1')) out.set(g.botLevel, Math.max(out.get(g.botLevel) ?? 0, crownsFor(g.help)));
  return out;
}
/** Bots you have beaten at least once. */
export const beatenBots = (games: GameRecord[] = []): Set<number> => new Set(botCrowns(games).keys());
