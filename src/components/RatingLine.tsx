import type { Point } from '../lib/rating';
import { useWidth } from './WinGraph';

export function RatingLine({ points }: { points: Point[] }) {
  const [ref, w] = useWidth<HTMLDivElement>(), H = 140;
  const lo = Math.min(...points.map((p) => p.rating)) - 30, hi = Math.max(...points.map((p) => p.rating)) + 30;
  const x = (i: number) => (i / (points.length - 1)) * w, y = (v: number) => 6 + (1 - (v - lo) / (hi - lo)) * (H - 12);
  const d = points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(p.rating).toFixed(1)}`).join('');
  return <div className="rline" ref={ref}><svg width={w} height={H} role="img" aria-label={`Rating from ${points[0].rating} to ${points[points.length - 1].rating}`}><path className="area" d={`${d}L${w} ${H}L0 ${H}Z`} /><path className="stroke" d={d} /></svg></div>;
}
