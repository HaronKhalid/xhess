import { BOTS } from './bots';
import type { GameRecord } from './types';

/** Points needed to finish a puzzle level. Each level asks for a little more than the last. */
export const levelSize = (level: number) => 1000 + 200 * (level - 1);
/** Which level a puzzle score is on, and how far into it. */
export function puzzleLevel(score: number): { level: number; into: number; size: number } {
  let level = 1, into = Math.max(0, score);
  while (into >= levelSize(level)) into -= levelSize(level++);
  return { level, into, size: levelSize(level) };
}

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
