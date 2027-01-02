import { useEffect, useMemo, useState } from 'react';
import type { Color, GameRecord, GameTree, Label, Puzzle, Result } from './types';
import { PIECE_SETS, type PieceSet, type PieceStyle } from '../components/pieces';
import { useLibrary } from './db';
import { createStore } from './store';
import { PUZZLE_PARTS } from './puzzleParts';
import { mainTheme, THEMES } from './themes';
import { newTree, treeFromMoves } from './tree';
import { isBotId } from './bots';
import type { Attempt } from './scoring';

/* ---------- Settings ---------- */
export type BoardTheme = 'heirloom' | 'walnut' | 'rosewood' | 'stone' | 'club' | 'sage' | 'flat-green' | 'flat-blue' | 'flat-brown' | 'flat-grey';
export interface Settings {
  theme: 'dark' | 'light' | 'device'; board: BoardTheme; pieces: PieceSet; style: PieceStyle;
  sound: boolean; speed: 'off' | 'fast' | 'normal' | 'slow'; coords: 'inside' | 'off'; dots: boolean;
  engineOn: boolean; depth: number; arrows: boolean;
  /** Lessons, the coach and the welcome are read aloud. */
  voice: boolean;
  /** Which redesign these settings have already been moved to. */
  look: number;
}
export const settings = createStore<Settings>('xhess.settings', {
  theme: 'dark', board: 'flat-green', pieces: 'tournament', style: '2d', sound: true, speed: 'normal', coords: 'inside', dots: true,
  engineOn: true, depth: 18, arrows: true, voice: true, look: 0,
});
export const BOARDS: { id: BoardTheme; name: string; /** A plain board without a frame, with its letters inside the squares. */ flat?: boolean }[] = [
  { id: 'heirloom', name: 'Maple' }, { id: 'walnut', name: 'Walnut' }, { id: 'rosewood', name: 'Rosewood' }, { id: 'stone', name: 'Stone' }, { id: 'club', name: 'Club blue' }, { id: 'sage', name: 'Sage' },
  { id: 'flat-green', name: 'Green', flat: true }, { id: 'flat-blue', name: 'Blue', flat: true }, { id: 'flat-brown', name: 'Brown', flat: true }, { id: 'flat-grey', name: 'Grey', flat: true },
];
// Everyone is moved to the flat green board and 2D pieces once. Their own choice is kept from then on.
if (settings.get().look < 3) settings.set({ look: 3, board: 'flat-green', pieces: 'tournament', style: '2d' });
// Settings saved before the 3D pieces name boards and sets that no longer exist.
if (!BOARDS.some((b) => b.id === settings.get().board)) settings.set({ board: 'walnut' });
if (!PIECE_SETS.some((p) => p.id === settings.get().pieces)) settings.set({ pieces: 'tournament' });
export const SPEED_MS = { off: 0, fast: 100, normal: 180, slow: 380 };

/* ---------- Live game ---------- */
export interface LiveGame {
  id: string; mode: 'bot' | 'pass'; level: number; you: Color; tc: string;
  /** The coach comments as you play. */
  coach?: boolean;
  /** Strength of a bot whose level can be chosen, and how much help you have had. */
  rating?: number; help?: number;
  /** Who is playing each side in pass and play. */
  names?: { w: string; b: string };
  startFen?: string; moves: string[];
  /** Milliseconds left, after each move. Index 0 is the start. Empty when there is no clock. */
  clock: { w: number; b: number }[];
  /** Time already spent on the current move, kept when you leave the board. */
  spent: number;
  result: Result; reason: string; flipped: boolean; startedAt: number;
}
/** A saved game is only picked up again if every move in it still plays. */
const playable = ({ game: g }: { game: LiveGame | null }) => {
  if (g === null) return true;
  if (!Array.isArray(g.moves) || !Array.isArray(g.clock) || !isBotId(g.level)) return false;
  treeFromMoves(g.moves, g.startFen); // throws on a broken game, which restore treats as damaged
  return true;
};
export const live = createStore<{ game: LiveGame | null }>('xhess.live', { game: null }, playable);

export function startGame(g: Pick<LiveGame, 'mode' | 'level' | 'you' | 'tc'> & Partial<LiveGame>) {
  const ms = g.tc === 'none' ? 0 : Number(g.tc.split('+')[0]) * 60000;
  live.set({ game: { id: 'g' + Date.now().toString(36), moves: [], clock: ms ? [{ w: ms, b: ms }] : [], spent: 0, result: '*', reason: '', flipped: false, startedAt: Date.now(), ...g } });
}

/* ---------- Library ---------- */
/** Loads a JSON file once and keeps it, with loading, error and retry. */
const cache: Record<string, unknown> = {};
export function useFile<T>(path: string): { data?: T; error?: string; retry: () => void } {
  const [, bump] = useState(0);
  const [error, setError] = useState<string>();
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (cache[path]) return;
    let on = true;
    fetch(new URL(path, document.baseURI))
      .then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
      .then((d) => { cache[path] = d; if (on) { setError(undefined); bump((n) => n + 1); } })
      .catch(() => on && setError('This didn’t load. Check your connection and try again.'));
    return () => { on = false; };
  }, [path, attempt]);
  return { data: cache[path] as T | undefined, error, retry: () => { setError(undefined); setAttempt((n) => n + 1); } };
}

/** Your saved games, plus the classics that ship with the app. */
export function useGames(): { games?: GameRecord[]; error?: string; retry: () => void } {
  const { data, error, retry } = useFile<GameRecord[]>('games.json');
  const { mine, ready } = useLibrary();
  const games = useMemo(() => {
    const saved = new Set(mine.map((g) => g.id));
    return [...mine, ...(data || []).filter((g) => !saved.has(g.id))].sort((a, b) => b.date - a.date);
  }, [mine, data]);
  // Your own games still open when the classics fail to load.
  return ready && (data || error) ? { games, error: data || mine.length ? undefined : error, retry } : { retry };
}
type Row = [id: string, fen: string, moves: string, rating: number, tags: string];
const loaded = new Map<number, Puzzle[]>(), loading = new Map<number, Promise<void>>();
const toPuzzle = ([id, fen, moves, rating, t]: Row): Puzzle => { const [setup, ...solution] = moves.split(' '), tags = t.split(' '); return { id, fen, setup, solution, rating, tags, theme: THEMES[mainTheme(tags)] }; };
const loadPart = (n: number) => {
  let job = loading.get(n);
  if (!job) {
    job = fetch(new URL(`puzzles/${n}.json`, document.baseURI)).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json(); }).then((d: Row[]) => { loaded.set(n, d.map(toPuzzle)); });
    job.catch(() => loading.delete(n)); loading.set(n, job);
  }
  return job;
};
/** The parts that hold puzzles around a rating: its own hundred, and `spread` hundreds to each side. */
export const partsNear = (rating: number, spread = 1) => {
  const at = Math.min(PUZZLE_PARTS[PUZZLE_PARTS.length - 1], Math.max(PUZZLE_PARTS[0], Math.floor(rating / 100)));
  return PUZZLE_PARTS.filter((n) => Math.abs(n - at) <= spread);
};
/** Puzzles come in parts, one for every 100 rating points, and only the parts asked for are downloaded. `data` is everything loaded so far, once those parts are in. */
export function usePuzzles(parts: number[]): { data?: Puzzle[]; error?: string; retry: () => void } {
  const [, bump] = useState(0), [error, setError] = useState<string>(), [attempt, setAttempt] = useState(0), key = parts.join();
  useEffect(() => {
    if (parts.every((n) => loaded.has(n))) return;
    let on = true;
    Promise.all(parts.map(loadPart)).then(() => { if (on) { setError(undefined); bump((n) => n + 1); } }, () => on && setError('The puzzles didn’t load. Check your connection and try again.'));
    return () => { on = false; };
  }, [key, attempt]);
  const ready = parts.every((n) => loaded.has(n)), size = loaded.size;
  const data = useMemo(() => (ready ? PUZZLE_PARTS.flatMap((n) => loaded.get(n) ?? []) : undefined), [ready, size]);
  return { data, error: ready ? undefined : error, retry: () => { setError(undefined); setAttempt((n) => n + 1); } };
}
export const useOpenings = () => useFile<Record<string, [string, string]>>('openings.json');

/* ---------- Review and analysis ---------- */
export const reviewing = createStore<{ id: string | null; ply: number }>('xhess.review', { id: null, ply: 0 });
export interface AnalysisState { tree: GameTree; current: string; flipped: boolean; title: string; labels: Record<string, Label>; headers: Record<string, string>; result: Result }
export const analysis = createStore<AnalysisState>('xhess.analysis', {
  tree: newTree(), current: 'n0', flipped: false, title: 'New analysis', labels: {}, headers: {}, result: '*',
}, (a) => !!a.tree.nodes[a.tree.root] && !!a.tree.nodes[a.current]);

/* ---------- Puzzles ---------- */
export const puzzleStats = createStore<{ rating: number; /** Points from solved puzzles. They fill the level bar. */ score: number; streak: number; best: number; done: string[]; log: boolean[]; /** Rating after each rated puzzle, with when. */ history: [number, number][]; /** Solved first time, and tried, per theme. */ themes: Record<string, [number, number]>; solved: number; tried: number; /** Total time spent on rated puzzles. */ ms: number; recent: Attempt[] }>('xhess.puzzles', {
  rating: 1200, score: 0, streak: 0, best: 0, done: [], log: [], history: [], themes: {}, solved: 0, tried: 0, ms: 0, recent: [],
});
