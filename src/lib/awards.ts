import { useEffect, useMemo, useState } from 'react';
import { reviewOf } from '../components/GameRow';
import { achievements, type Award } from './achievements';
import { daily } from './daily';
import { puzzleStats, useGames, useOpenings } from './state';
import { createStore } from './store';
import { training } from './training';

/** When each achievement was first reached. */
export const awards = createStore<{ got: Record<string, number> }>('xhess.awards', { got: {} });

export function useAwards(): Award[] | undefined {
  const { games } = useGames(), book = useOpenings().data, p = puzzleStats.use(), t = training.use(), d = daily.use();
  const reviews = useMemo(() => (games ?? []).filter((g) => g.you && g.source !== 'classic').flatMap((g) => { const r = reviewOf(g, book); return r ? [{ g, r }] : []; }), [games, book]);
  return useMemo(() => games && achievements({ games, reviews, puzzles: p, training: t, solvedDaily: d.solved }), [games, reviews, p, t, d]);
}

/** Records new achievements and returns the ones to announce. */
export function useAnnouncements() {
  const list = useAwards(), [fresh, setFresh] = useState<Award[]>([]);
  useEffect(() => {
    if (!list) return;
    const { got } = awards.get(), now = list.filter((a) => a.value >= a.goal && !got[a.id]);
    if (!now.length) return;
    awards.set({ got: { ...got, ...Object.fromEntries(now.map((a) => [a.id, Date.now()])) } });
    setFresh(now);
  }, [list]);
  useEffect(() => { if (!fresh.length) return; const t = setTimeout(() => setFresh([]), 6000); return () => clearTimeout(t); }, [fresh]);
  return [fresh, () => setFresh([])] as const;
}
