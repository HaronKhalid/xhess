import { useMemo } from 'react';
import { Icon } from '../components/Icon';
import { RatingLine } from '../components/RatingLine';
import { go } from '../lib/route';
import { clockText, signed } from '../lib/scoring';
import { puzzleStats } from '../lib/state';
import { THEMES } from '../lib/themes';

export function PuzzleStats() {
  const p = puzzleStats.use();
  const points = useMemo(() => p.history.map(([date, rating]) => ({ date, rating })), [p.history]);
  const themes = Object.entries(p.themes).filter(([id, [, n]]) => THEMES[id] && n >= 3).map(([id, [a, n]]) => ({ id, name: THEMES[id], rate: a / n, n })).sort((a, b) => b.rate - a.rate || b.n - a.n);
  const tiles: [string, string | number, string][] = [
    ['target', p.tried, 'rated puzzles'],
    ['check', p.solved, 'solved'],
    ['puzzle', p.tried ? `${Math.round((p.solved / p.tried) * 100)}%` : '–', 'first try'],
    ['flame', p.best, 'best streak'],
    ['clock', p.tried ? clockText(p.ms / p.tried) : '–', 'average time'],
    ['trophy', Math.max(p.rating, ...points.map((x) => x.rating)), 'highest rating'],
  ];
  const list = (title: string, rows: typeof themes) => (
    <section className="card"><h2>{title}</h2><ul className="themebars">{rows.map((t) => <li key={t.id}><button onClick={() => go('solve', t.id)}><span>{t.name}</span><span className="track" aria-hidden="true"><i style={{ width: `${t.rate * 100}%` }} /></span><b className="num">{Math.round(t.rate * 100)}%</b></button></li>)}</ul></section>
  );
  return (
    <main className="page progress" id="main">
      <header className="page-head"><h1>Puzzle profile</h1><button className="btn" onClick={() => go('puzzles')}>Back</button></header>
      <section className="card wide"><p className="bigrating"><b className="num">{p.rating}</b><span>puzzle rating{p.streak ? `, ${p.streak} in a row` : ''}</span></p>
        {points.length > 1 ? <RatingLine points={points} /> : <p className="note-line">Solve a few rated puzzles and your rating line starts here.</p>}
        <button className="btn primary" onClick={() => go('solve')}><Icon name="puzzle" />Solve puzzles</button></section>
      <ul className="ptiles">{tiles.map(([icon, v, name]) => <li key={name}><Icon name={icon} size={24} /><b className="num">{v}</b><span>{name}</span></li>)}</ul>
      <div className="cards">
        {themes.length >= 2 ? <>{list('Strongest', themes.slice(0, 4))}{list('Work on these', themes.slice(-4).reverse())}</> : <section className="card wide"><h2>Themes</h2><p className="note-line">Your strongest and weakest themes appear after a few more puzzles.</p></section>}
        {p.recent.length > 0 && <section className="card wide"><h2>Recent</h2><ul className="recent">{[...p.recent].reverse().map((a) => <li key={a.date} className={a.ok ? 'ok' : 'no'}><Icon name={a.ok ? 'check' : 'close'} size={18} /><span>{a.theme}</span><small className="num">{a.rating}</small><small className="num">{clockText(a.ms)}</small><b className={`num ${(a.change ?? 0) >= 0 ? 'up' : 'down'}`}>{signed(a.change ?? 0)}</b></li>)}</ul></section>}
      </div>
    </main>
  );
}
