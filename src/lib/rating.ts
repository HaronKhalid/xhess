import { botById } from './bots';
import { profile } from './profile';
import { paceOf, type Pace } from './time';
import type { Color, GameRecord } from './types';

export { paceOf, PACES, type Pace } from './time';

const START = 800;
const low = (s = '') => s.replace(/\s+/g, ' ').trim().toLowerCase();

/** Which side you played. Bot games say so; pass and play and imported games are matched by your name. */
export function sideOf(g: GameRecord, name = profile.get().name): Color | undefined {
  if (g.source === 'classic') return undefined;
  if (g.botLevel && g.you) return g.you;
  const me = low(name), mine = (n: string) => n === 'You' || (!!me && low(n) === me);
  const w = mine(g.white), b = mine(g.black);
  if (w !== b) return w ? 'w' : 'b';
  // A game against a bot from a set-up position has no bot level, and still has your side.
  return g.source === 'played' ? g.you : undefined;
}
/** Your games, each with your side filled in. */
export const myGames = (games: GameRecord[], name = profile.get().name): GameRecord[] =>
  games.flatMap((g) => { const you = sideOf(g, name) ?? (g.source === 'classic' ? undefined : g.you); return you ? [{ ...g, you }] : []; });

/** Finished games against a bot or a named person count, unless you had help from hints or take-backs. */
export const isRated = (g: GameRecord, name = profile.get().name) =>
  g.result !== '*' && !g.help && !!sideOf(g, name) && (!!g.botLevel || g.source === 'imported' || g.source === 'played' && !g.you);

export interface Point { id?: string; date: number; rating: number }
/** An Elo rating replayed from your games, oldest first. */
export function ratingHistory(games: GameRecord[], pace?: Pace, name = profile.get().name): Point[] {
  let r = START, n = 0;
  /** People have no set strength, so each gets a rating of their own, starting level with yours. */
  const people = new Map<string, number>(), seen = new Set<string>(), out: Point[] = [];
  for (const g of [...games].sort((a, b) => a.date - b.date)) {
    if (!isRated(g, name) || (pace && paceOf(g.timeControl) !== pace)) continue;
    // Importing a game you already have, or one you exported, must not count it again.
    const key = `${g.result} ${(g.moves ?? []).join(' ')}`;
    if (g.source === 'imported' && seen.has(key)) continue;
    seen.add(key);
    const you = sideOf(g, name)!, them = you === 'w' ? 'b' : 'w';
    const got = g.result === '1/2-1/2' ? 0.5 : (g.result === '1-0') === (you === 'w') ? 1 : 0;
    const who = low(you === 'w' ? g.black : g.white);
    const other = g.botLevel ? botById(g.botLevel, g.botRating).rating : g.elo?.[them] ?? people.get(who) ?? r;
    const expected = 1 / (1 + 10 ** ((other - r) / 400)), k = n++ < 10 ? 64 : 24;
    if (!g.botLevel) people.set(who, Math.max(100, Math.round(other - k * (got - expected))));
    r = Math.max(100, Math.round(r + k * (got - expected)));
    out.push({ id: g.id, date: g.date, rating: r });
  }
  return out;
}
