import { useEffect, useMemo, useState } from 'react';
import type { Color, GameRecord, GameTree, Label, Puzzle, Result } from './types';
import { PIECE_SETS, type PieceSet, type PieceStyle } from '../components/pieces';
import { useLibrary } from './db';
import { createStore } from './store';
import { mainTheme, THEMES } from './themes';
import { newTree, treeFromMoves } from './tree';
import { isBotId } from './bots';
import type { Attempt } from './scoring';

/* ---------- Settings ---------- */
export type BoardTheme = 'walnut' | 'rosewood' | 'stone' | 'club' | 'sage';
export interface Settings {
  theme: 'dark' | 'light' | 'device'; board: BoardTheme; pieces: PieceSet; style: PieceStyle;
  sound: boolean; speed: 'off' | 'fast' | 'normal' | 'slow'; coords: 'inside' | 'off'; dots: boolean;
  engineOn: boolean; depth: number; arrows: boolean;
  /** Lessons, the coach and the welcome are read aloud. */
  voice: boolean;
}
export const settings = createStore<Settings>('xhess.settings', {
  theme: 'dark', board: 'sage', pieces: 'tournament', style: '2d', sound: true, speed: 'normal', coords: 'inside', dots: true,
  engineOn: true, depth: 18, arrows: true, voice: true,
});
export const BOARDS: { id: BoardTheme; name: string }[] = [
  { id: 'walnut', name: 'Walnut' }, { id: 'rosewood', name: 'Rosewood' }, { id: 'stone', name: 'Stone' }, { id: 'club', name: 'Club blue' }, { id: 'sage', name: 'Sage' },
];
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
let puzzles: Puzzle[] | undefined;
export function usePuzzles() {
  const f = useFile<Row[]>('puzzles.json');
  if (f.data) puzzles ??= f.data.map(([id, fen, moves, rating, t]) => { const [setup, ...solution] = moves.split(' '), tags = t.split(' '); return { id, fen, setup, solution, rating, tags, theme: THEMES[mainTheme(tags)] }; });
  return { ...f, data: puzzles };
}
export const useOpenings = () => useFile<Record<string, [string, string]>>('openings.json');

/* ---------- Review and analysis ---------- */
export const reviewing = createStore<{ id: string | null; ply: number }>('xhess.review', { id: null, ply: 0 });
export interface AnalysisState { tree: GameTree; current: string; flipped: boolean; title: string; labels: Record<string, Label>; headers: Record<string, string>; result: Result }
export const analysis = createStore<AnalysisState>('xhess.analysis', {
  tree: newTree(), current: 'n0', flipped: false, title: 'New analysis', labels: {}, headers: {}, result: '*',
}, (a) => !!a.tree.nodes[a.tree.root] && !!a.tree.nodes[a.current]);

/* ---------- Puzzles ---------- */
export const puzzleStats = createStore<{ rating: number; streak: number; best: number; done: string[]; log: boolean[]; /** Rating after each rated puzzle, with when. */ history: [number, number][]; /** Solved first time, and tried, per theme. */ themes: Record<string, [number, number]>; points: number; solved: number; tried: number; /** Total time spent on rated puzzles. */ ms: number; recent: Attempt[] }>('xhess.puzzles', {
  rating: 1200, streak: 0, best: 0, done: [], log: [], history: [], themes: {}, points: 0, solved: 0, tried: 0, ms: 0, recent: [],
});
