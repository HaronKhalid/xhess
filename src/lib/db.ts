import Dexie, { type EntityTable } from 'dexie';
import { useSyncExternalStore } from 'react';
import { BOTS } from './bots';
import type { GameRecord } from './types';

/** Games live in IndexedDB. localStorage holds only about 5 MB, which reviewed games fill quickly. */
const db = new Dexie('open-chess') as Dexie & { games: EntityTable<GameRecord, 'id'> };
db.version(1).stores({ games: 'id, createdAt' });
db.version(2).stores({ games: 'id, date' }).upgrade((tx) => tx.table('games').toCollection().modify((g, ref) => { ref.value = fromV1(g); }));

interface V1 { id: string; createdAt: number; white: string; black: string; result: GameRecord['result']; reason: string; moves: string[]; startFen: string }
/** Converts a game saved by the first release. Its review used another format, so it is worked out again when opened. */
export function fromV1(g: V1): GameRecord {
  const you = g.white === 'You' ? 'w' : g.black === 'You' ? 'b' : undefined;
  const bot = BOTS.find((b) => `${g.white}|${g.black}`.includes(`(${b.title})`));
  const name = (n: string) => (bot && n.startsWith('Computer') ? bot.name : n);
  const reason = g.reason.toLowerCase();
  return {
    id: g.id, date: g.createdAt, white: name(g.white), black: name(g.black), you, botLevel: bot?.level, timeControl: 'none', result: g.result,
    reason: { 'time out': 'time', 'threefold repetition': 'repetition', 'fifty-move rule': 'the fifty-move rule' }[reason] ?? reason,
    moves: g.moves, startFen: g.startFen, source: 'played',
  };
}

interface State { mine: GameRecord[]; ready: boolean; /** Games are kept in memory only, because the browser refused to store them. */ unsaved: boolean }
let state: State = { mine: [], ready: false, unsaved: false };
const subs = new Set<() => void>();
const set = (p: Partial<State>) => { state = { ...state, ...p }; subs.forEach((f) => f()); };
const failed = () => set({ unsaved: true });

/** A record that is missing its basics would break every list it appears in. */
export const isGame = (g: unknown): g is GameRecord => {
  const x = g as GameRecord;
  return !!x && typeof x.id === 'string' && typeof x.white === 'string' && typeof x.black === 'string' && typeof x.result === 'string' && typeof x.date === 'number' && Array.isArray(x.moves) && x.moves.every((m) => typeof m === 'string');
};
export const storedGames = () => db.games.toArray().then((all) => all.filter(isGame), () => state.mine);
export const putGames = (list: GameRecord[]) => db.games.bulkPut(list);
export const wipeGames = () => db.games.clear();

let opened = false;
function open() {
  if (opened) return; opened = true;
  db.games.toArray().then(
    (all) => { const stored = all.filter(isGame); const now = new Set(state.mine.map((g) => g.id)); set({ mine: [...state.mine, ...stored.filter((g) => !now.has(g.id))], ready: true }); },
    () => set({ ready: true, unsaved: true }),
  );
}
const subscribe = (f: () => void) => { open(); subs.add(f); return () => { subs.delete(f); }; };
export const useLibrary = () => useSyncExternalStore(subscribe, () => state);

export function saveGame(g: GameRecord) {
  set({ mine: [g, ...state.mine.filter((x) => x.id !== g.id)] });
  db.games.put(g).catch(failed);
}
export function deleteGame(id: string) {
  set({ mine: state.mine.filter((g) => g.id !== id) });
  db.games.delete(id).catch(failed);
}
export function clearGames() {
  set({ mine: [] });
  db.games.clear().catch(failed);
}
