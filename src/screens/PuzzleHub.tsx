import { Tile } from '../components/Train';
import { puzzleStats, usePuzzles } from '../lib/state';
import { THEMES } from '../lib/themes';
import { bestOf, training } from '../lib/training';
import { go } from '../lib/route';

export function PuzzleHub() {
  const p = puzzleStats.use(), { runs } = training.use(), { data } = usePuzzles();
  const wins = runs.filter((r) => r.mode === 'battle' && r.score > (r.botScore ?? 0)).length, best = Math.max(bestOf(runs, '3'), bestOf(runs, '5'), bestOf(runs, 'survival'));
  return (
    <main className="page" id="main">
      <header className="page-head"><h1>Puzzles</h1>{data && <p className="dim num">{data.length.toLocaleString()} from real games</p>}</header>
      <div className="tiles big">
        <Tile icon="puzzle" name="Rated puzzles" note={`You’re rated ${p.rating}${p.streak ? `, ${p.streak} in a row` : ''}`} to="solve" />
        <Tile icon="bolt" name="Puzzle rush" note={best ? `Your best is ${best}` : 'Beat the clock, three misses and out'} to="rush" />
        <Tile icon="swords" name="Puzzle battle" note={wins ? `${wins} won so far` : 'Race one of the bots'} to="battle" />
        <Tile icon="trophy" name="Leaderboard" note="Your best runs" to="leaders" />
      </div>
      <section aria-labelledby="themes-h"><h2 id="themes-h">Practise a theme</h2>
        <div className="themes">{Object.entries(THEMES).map(([id, name]) => { const s = p.themes[id]; return <button key={id} onClick={() => go('solve', id)}><b>{name}</b><small className="num">{s ? `${Math.round((s[0] / s[1]) * 100)}% of ${s[1]}` : 'New'}</small></button>; })}</div></section>
    </main>
  );
}
