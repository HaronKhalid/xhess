import { reviewOf } from './GameRow';
import { Icon } from './Icon';
import { profile } from '../lib/profile';
import { myGames, ratingHistory } from '../lib/rating';
import { go, type Route } from '../lib/route';
import { puzzleStats, useGames, useOpenings } from '../lib/state';
import { PACE_ICON } from '../lib/time';

/** Your ratings at a glance: overall, the three quick paces, puzzles and accuracy. */
export function StatTiles() {
  const p = puzzleStats.use(), { games } = useGames(), book = useOpenings().data, { name } = profile.use();
  const all = games ?? [];
  const acc = myGames(all, name).flatMap((g) => { const r = reviewOf(g, book); return r ? [r.accuracy[g.you!]] : []; }).slice(0, 10);
  const rated = (pace?: 'Rapid' | 'Blitz' | 'Bullet') => ratingHistory(all, pace, name).at(-1)?.rating ?? '–';
  const tiles: [string, string, string | number, Route][] = [
    ['trophy', 'Rating', rated(), 'insights'], [PACE_ICON.Rapid, 'Rapid', rated('Rapid'), 'insights'], [PACE_ICON.Blitz, 'Blitz', rated('Blitz'), 'insights'],
    [PACE_ICON.Bullet, 'Bullet', rated('Bullet'), 'insights'], ['puzzle', 'Puzzles', p.rating, 'puzzles'],
    ['learn', 'Accuracy', acc.length ? (acc.reduce((a, b) => a + b, 0) / acc.length).toFixed(0) : '–', 'insights'],
  ];
  return <div className="stat-tiles" aria-label="Your ratings" role="group">{tiles.map(([icon, label, v, to]) => <button key={label} className={'st-' + icon} onClick={() => go(to)}><Icon name={icon} size={24} /><b className="num">{v}</b><span>{label}</span></button>)}</div>;
}
