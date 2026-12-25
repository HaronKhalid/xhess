import type { GameRecord } from './types';

export const PER_LEVEL = 5;
export const puzzleLevel = (solved: number) => ({ level: Math.floor(solved / PER_LEVEL) + 1, into: solved % PER_LEVEL });
/** Levels of the bots you have beaten at least once. */
export function beatenBots(games: GameRecord[] = []): Set<number> {
  return new Set(games.filter((g) => g.botLevel && g.you && g.result === (g.you === 'w' ? '1-0' : '0-1')).map((g) => g.botLevel!));
}
