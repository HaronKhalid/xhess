import { useMemo } from 'react';
import { go } from '../lib/route';
import { reviewing, useOpenings } from '../lib/state';
import type { Color, GameRecord, GameReview } from '../lib/types';
import { reviewGame } from '../lib/review';
import { Face } from './Face';
import { Icon } from './Icon';
import { plural } from '../lib/words';

const memo = new WeakMap<object, GameReview>();
/** The stored review, or one worked out now and kept with the game. */
export function reviewOf(g: GameRecord, book?: Record<string, [string, string]>): GameReview | undefined {
  if (!g.evals || !book || g.evals.length !== g.moves.length + 1) return;
  const hit = memo.get(g.evals); if (hit) return hit;
  const r = g.review ? { ...g.review, evals: g.evals } : reviewGame(g.moves, g.evals, book, g.startFen); memo.set(g.evals, r); return r;
}
export const outcomeFor = (g: GameRecord): 'win' | 'loss' | 'draw' | 'none' => (g.result === '1/2-1/2' ? 'draw' : !g.you || g.result === '*' ? 'none' : (g.result === '1-0') === (g.you === 'w') ? 'win' : 'loss');
export function when(d: number, classic = false): string {
  const t = new Date(d);
  if (classic) return String(t.getUTCFullYear());
  const day = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const n = Math.round((day(new Date()) - day(t)) / 86400000);
  return n <= 0 ? 'Today' : n === 1 ? 'Yesterday' : n < 7 ? `${n} days ago` : t.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}

export function GameRow({ g }: { g: GameRecord }) {
  const book = useOpenings().data;
  const r = useMemo(() => reviewOf(g, book), [g, book]);
  const o = outcomeFor(g), c: Color = g.you ?? 'w', other = g.you === 'w' ? g.black : g.white;
  const word = { win: 'Won', loss: 'Lost', draw: 'Draw', none: g.result.replace('1/2-1/2', '½–½').replace('-', ' – ') }[o];
  return (
    <button className="gamerow" onClick={() => { reviewing.set({ id: g.id, ply: 0 }); go('review'); }}>
      <Face name={g.you ? other : g.white} level={g.botLevel} color={g.you === 'w' ? 'b' : 'w'} />
      <span className="gr-main"><b>{g.you ? `${other}` : `${g.white} – ${g.black}`}</b><small>{r?.opening?.name ?? (g.evals ? 'No named opening' : 'Not reviewed yet')}</small></span>
      <span className={`outcome ${o}`}><Icon name={o === 'win' ? 'trophy' : o === 'draw' ? 'draw' : o === 'loss' ? 'flag' : 'check'} size={16} />{word}</span>
      <span className="gr-acc num">{r ? <>{r.accuracy[c].toFixed(1)}<small className="unit">accuracy</small></> : <small>Review it</small>}</span>
      <span className="gr-when"><span className="num">{when(g.date, g.source === 'classic')}</span><small className="num">{plural(Math.ceil(g.moves.length / 2), 'move')}{g.timeControl !== 'none' && `, ${g.timeControl}`}</small></span>
    </button>
  );
}
