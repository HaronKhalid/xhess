import { useMemo } from 'react';
import { reviewOf } from '../components/GameRow';
import { isError } from './coach';
import { COURSES, DRILLS, LESSONS } from './lessons';
import { puzzleStats, useGames, useOpenings } from './state';
import { createStore } from './store';
import { THEMES } from './themes';
import type { MistakeTheme } from './types';

export type RunMode = '3' | '5' | 'survival' | 'battle';
export interface Run { mode: RunMode; score: number; date: number; level?: number; botScore?: number }
export const training = createStore<{ lessons: string[]; drills: string[]; runs: Run[]; days: Record<string, number> }>('xhess.training', { lessons: [], drills: [], runs: [], days: {} });

export const DAY_GOAL = 5;
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export function countToday() { training.set((s) => ({ days: { ...s.days, [dayKey()]: (s.days[dayKey()] ?? 0) + 1 } })); }
export function finishLesson(id: string) { training.set((s) => ({ lessons: [...new Set([...s.lessons, id])] })); countToday(); }
export function finishDrill(id: string) { training.set((s) => ({ drills: [...new Set([...s.drills, id])] })); countToday(); }
export function addRun(r: Run) { training.set((s) => ({ runs: [...s.runs, r].slice(-300) })); }
export const bestOf = (runs: Run[], mode: RunMode) => runs.reduce((m, r) => (r.mode === mode ? Math.max(m, r.score) : m), 0);

/** Days in a row with some training. Today only breaks the streak once it is over. */
export function dayStreak(days: Record<string, number>, today = new Date()): number {
  const d = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 12);
  if (!days[dayKey(d)]) d.setDate(d.getDate() - 1);
  let n = 0;
  while (days[dayKey(d)]) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
/** The practised theme you miss most, once there are enough tries to say. */
export function weakestTheme(themes: Record<string, [number, number]>): string | undefined {
  return Object.entries(themes).filter(([t, [, n]]) => n >= 4 && THEMES[t]).map(([t, [ok, n]]) => ({ t, r: ok / n })).filter((x) => x.r < 0.75).sort((a, b) => a.r - b.r)[0]?.t;
}

const FIX: Record<MistakeTheme, string> = { 'Hung a piece': 'hangingPiece', 'Missed a tactic': 'fork', 'Missed a checkmate': 'mateIn2', 'Allowed a checkmate': 'defensiveMove', 'Endgame slip': 'endgame', 'Drifted positionally': 'quietMove' };
/** What to do next, worked out from lessons, puzzles and your own reviewed games. */
export function usePlan() {
  const t = training.use(), p = puzzleStats.use(), { games } = useGames(), book = useOpenings().data;
  const mistake = useMemo(() => {
    const n = new Map<MistakeTheme, number>();
    (games ?? []).filter((g) => g.you).slice(0, 30).forEach((g) => reviewOf(g, book)?.moves.forEach((m) => { if (m.color === g.you && m.theme && isError(m.label) && m.label !== 'inaccuracy') n.set(m.theme, (n.get(m.theme) ?? 0) + 1); }));
    const top = [...n].sort((a, b) => b[1] - a[1])[0];
    return top && { name: top[0], count: top[1], theme: FIX[top[0]] };
  }, [games, book]);
  const lesson = LESSONS.find((l) => !t.lessons.includes(l.id)), drill = DRILLS.find((d) => !t.drills.includes(d.id));
  const nextIn = (course: string) => COURSES.find((c) => c.id === course)?.lessons.find((l) => !t.lessons.includes(l.id));
  return { t, p, mistake, lesson, drill, nextIn, weak: weakestTheme(p.themes), unreviewed: games?.find((g) => g.source === 'played' && g.you && !g.evals) };
}
