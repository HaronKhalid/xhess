import { useEffect, useRef, useState } from 'react';
import type { GameReview } from '../lib/types';
import { winChance } from '../lib/score';
import { LABELS } from '../lib/coach';

export function useWidth<T extends Element>() {
  const ref = useRef<T>(null), [w, setW] = useState(340);
  useEffect(() => { const e = ref.current; if (!e) return; const ro = new ResizeObserver(([x]) => setW(Math.max(120, x.contentRect.width))); ro.observe(e); return () => ro.disconnect(); }, []);
  return [ref, w] as const;
}
/** White's win chance after every move. Hover to read a move, click to go to it. */
export function WinGraph({ review, ply, onPick, height: tall = 96 }: { review: GameReview; ply: number; onPick: (ply: number) => void; height?: number }) {
  const [ref, w] = useWidth<HTMLDivElement>();
  const height = w < 500 && innerWidth <= 820 && innerHeight > 500 ? 52 : tall;
  const [hover, setHover] = useState<number | null>(null);
  const pts = review.evals.map((e) => winChance(e.score)), n = pts.length - 1;
  const x = (i: number) => 5 + (i / Math.max(1, n)) * (w - 10), y = (v: number) => 4 + (1 - v / 100) * (height - 8);
  const line = pts.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join('');
  const near = (cx: number) => { const b = ref.current!.getBoundingClientRect(); return Math.max(0, Math.min(n, Math.round(((cx - b.left - 5) / (b.width - 10)) * n))); };
  const show = hover ?? null, m = show ? review.moves[show - 1] : null;
  return (
    <div className="wingraph" ref={ref} style={{ height }} role="slider" tabIndex={0} aria-label="Win chance graph" aria-valuemin={0} aria-valuemax={n} aria-valuenow={ply}
      aria-valuetext={`Move ${ply}: White ${Math.round(pts[ply] ?? 50)}%`}
      onPointerMove={(e) => setHover(near(e.clientX))} onPointerLeave={() => setHover(null)} onClick={(e) => onPick(near(e.clientX))}>
      <svg width={w} height={height} aria-hidden="true">
        <rect width={w} height={height} rx="8" className="g-black" />
        <path className="g-white" d={`${line}L${x(n)} ${height}L${x(0)} ${height}Z`} />
        <path className="g-mid" d={`M0 ${y(50)}H${w}`} />
        {review.moves.filter((q) => ['brilliant', 'great', 'mistake', 'miss', 'blunder'].includes(q.label)).map((q) => <circle key={q.ply} cx={x(q.ply)} cy={y(pts[q.ply])} r="4.500" fill={`var(--l-${q.label})`} className="g-dot" />)}
        <path className="g-now" d={`M${x(ply)} 0V${height}`} />
        {show !== null && <path className="g-hover" d={`M${x(show)} 0V${height}`} />}
      </svg>
      {show !== null && <div className="tip num" style={{ left: Math.max(70, Math.min(w - 70, x(show))) }}>{m ? <><b>{Math.ceil(m.ply / 2)}{m.color === 'w' ? '.' : '…'} {m.san}</b> {LABELS[m.label].name}, </> : 'Start, '}White {Math.round(pts[show])}%</div>}
    </div>
  );
}
