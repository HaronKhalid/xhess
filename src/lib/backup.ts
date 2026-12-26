import { Chess } from 'chess.js';
import { isGame, putGames, storedGames, wipeGames } from './db';
import { START_FEN, splitUci } from './tree';
import type { GameRecord } from './types';

interface Backup { app: 'xhess'; version: 1; saved: number; games: GameRecord[]; data: Record<string, string> }
const keys = () => Object.keys(localStorage).filter((k) => k.startsWith('xhess.'));

export async function makeBackup(): Promise<string> {
  const b: Backup = { app: 'xhess', version: 1, saved: Date.now(), games: await storedGames(), data: Object.fromEntries(keys().map((k) => [k, localStorage.getItem(k)!])) };
  return JSON.stringify(b);
}

const replays = (g: GameRecord) => { try { const c = new Chess(g.startFen || START_FEN); g.moves.forEach((m) => c.move(splitUci(m))); return true; } catch { return false; } };

/** Reads a backup file and throws a readable error if it isn't one. Nothing is written here. */
export function readBackup(text: string): { games: GameRecord[]; skipped: number; data: Record<string, string> } {
  let b: Partial<Backup>;
  try { b = JSON.parse(text); } catch { throw new Error('That file isn’t a backup: it couldn’t be read.'); }
  if (b?.app !== 'xhess' || !Array.isArray(b.games) || typeof b.data !== 'object' || !b.data) throw new Error('That file isn’t an Xhess backup.');
  const games = b.games.filter((g) => isGame(g) && replays(g));
  const data = Object.fromEntries(Object.entries(b.data).filter(([k, v]) => k.startsWith('xhess.') && typeof v === 'string'));
  return { games, skipped: b.games.length - games.length, data };
}

/** Games are added to the ones already here; settings and progress are replaced. Reload afterwards. */
export async function applyBackup(b: ReturnType<typeof readBackup>) {
  await putGames(b.games);
  Object.entries(b.data).forEach(([k, v]) => localStorage.setItem(k, v));
}

/** Removes games, results and records. Settings stay. Reload afterwards. */
export async function wipeData() {
  await wipeGames().catch(() => {});
  keys().filter((k) => k !== 'xhess.settings').forEach((k) => localStorage.removeItem(k));
}
