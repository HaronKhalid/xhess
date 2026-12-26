import { Chess } from 'chess.js';
import { epd } from './review';
import { splitUci, START_FEN } from './tree';
import type { GameRecord } from './types';

export type Book = Record<string, Record<string, number>>;
/** Your wins, draws and losses after each move from each position. */
export type MyMoves = Map<string, Map<string, [number, number, number]>>;
const DEPTH = 30;

export function myMoves(games: GameRecord[]): MyMoves {
  const out: MyMoves = new Map();
  for (const g of games) {
    if (!g.you || g.result === '*' || g.startFen) continue;
    const slot = g.result === '1/2-1/2' ? 1 : (g.result === '1-0') === (g.you === 'w') ? 0 : 2;
    const c = new Chess(START_FEN);
    for (const uci of g.moves.slice(0, DEPTH)) {
      const key = epd(c.fen());
      try { c.move(splitUci(uci)); } catch { break; }
      const at = out.get(key) ?? out.set(key, new Map()).get(key)!;
      const t = at.get(uci) ?? at.set(uci, [0, 0, 0]).get(uci)!;
      t[slot]++;
    }
  }
  return out;
}

export interface Choice { uci: string; san: string; name?: [string, string]; lines: number; mine?: [number, number, number] }
/** The moves worth listing here: the named continuations, plus anything you have played yourself. */
export function choices(fen: string, book: Book, names: Record<string, [string, string]>, mine: MyMoves): Choice[] {
  const key = epd(fen), known = book[key] ?? {}, own = mine.get(key);
  return [...new Set([...Object.keys(known), ...(own?.keys() ?? [])])].flatMap((uci) => {
    const c = new Chess(fen);
    try { const m = c.move(splitUci(uci)); return [{ uci, san: m.san, name: names[epd(c.fen())], lines: known[uci] ?? 0, mine: own?.get(uci) }]; } catch { return []; }
  }).sort((a, b) => b.lines - a.lines || (b.mine?.reduce((x, y) => x + y) ?? 0) - (a.mine?.reduce((x, y) => x + y) ?? 0));
}
