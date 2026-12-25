import { reviewOf } from './GameRow';
import { Icon } from './Icon';
import { BOTS } from '../lib/bots';
import { beatenBots } from '../lib/progress';
import { go, type Route } from '../lib/route';
import { puzzleStats, useGames, useOpenings } from '../lib/state';
import { bestOf, training } from '../lib/training';

export function StatTiles() {
  const p = puzzleStats.use(), { runs } = training.use(), { games } = useGames(), book = useOpenings().data;
  const acc = (games ?? []).filter((g) => g.you).slice(0, 10).flatMap((g) => { const r = reviewOf(g, book); return r ? [r.accuracy[g.you!]] : []; });
  const rush = Math.max(bestOf(runs, '3'), bestOf(runs, '5'), bestOf(runs, 'survival'));
  const tiles: [string, string, string | number, Route][] = [
    ['puzzle', 'Puzzles', p.rating, 'puzzles'], ['bolt', 'Rush best', rush || '–', 'rush'],
    ['target', 'Accuracy', acc.length ? (acc.reduce((a, b) => a + b, 0) / acc.length).toFixed(0) : '–', 'insights'],
    ['trophy', 'Bots beaten', `${beatenBots(games).size}/${BOTS.length}`, 'play'],
  ];
  return <div className="stat-tiles">{tiles.map(([icon, name, v, to]) => <button key={name} className={'st-' + icon} onClick={() => go(to)}><Icon name={icon} size={28} /><b className="num">{v}</b><span>{name}</span></button>)}</div>;
}
