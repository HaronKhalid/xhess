import { useMemo, useState } from 'react';
import { useWidth } from '../components/WinGraph';
import { outcomeFor, reviewOf, when } from '../components/GameRow';
import { Icon } from '../components/Icon';
import { Empty, LoadError, Loading } from '../components/States';
import { isError, LABEL_ORDER, LABELS } from '../lib/coach';
import { LabelBadge } from '../components/LabelBadge';
import { StatTiles } from '../components/StatTiles';
import { go } from '../lib/route';
import { reviewing, useGames, useOpenings } from '../lib/state';
import type { GameRecord, GameReview, MistakeTheme } from '../lib/types';

type Item = { g: GameRecord; r: GameReview; o: 'win' | 'loss' | 'draw' | 'none' };
const avg = (a: number[]) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
const TIP: Record<MistakeTheme, string> = {
  'Hung a piece': 'Before you let go, check what the opponent can take.', 'Missed a tactic': 'Look at every check and capture first.',
  'Missed a checkmate': 'When the enemy king is short of squares, count checks.', 'Allowed a checkmate': 'Give your king an escape square early.',
  'Endgame slip': 'Bring the king forward and push passed pawns.', 'Drifted positionally': 'Improve your worst-placed piece when nothing is forced.',
};

export function Insights() {
  const { games, error, retry } = useGames(), op = useOpenings();
  const [side, setSide] = useState<'all' | 'w' | 'b'>('all'), [span, setSpan] = useState(0);
  const items = useMemo<Item[]>(() => (games || []).filter((g) => g.you && (side === 'all' || g.you === side) && (!span || Date.now() - g.date < span * 86400000))
    .map((g) => ({ g, r: reviewOf(g, op.data)!, o: outcomeFor(g) })).filter((x) => x.r).reverse(), [games, op.data, side, span]);
  if (error || op.error) return <main className="page center" id="main"><LoadError text={(error || op.error)!} retry={() => { retry(); op.retry(); }} /></main>;
  if (!games || !op.data) return <main className="page center" id="main"><Loading text="Adding up your games" /></main>;
  const acc = items.map((x) => x.r.accuracy[x.g.you!]), n = items.length;
  const wins = items.filter((x) => x.o === 'win').length;
  const half = Math.floor(n / 2), a1 = avg(acc.slice(0, half)), a2 = avg(acc.slice(half)), diff = a1 !== null && a2 !== null ? a2 - a1 : 0;
  const head = n < 4 ? 'Stats' : diff > 1 ? `Your accuracy is up ${diff.toFixed(1)} points` : diff < -1 ? `Your accuracy is down ${Math.abs(diff).toFixed(1)} points` : 'Your accuracy is holding steady';

  const openings = new Map<string, { win: number; draw: number; loss: number; acc: number[] }>();
  items.forEach((x) => { const k = x.r.opening?.name.split(':')[0] ?? 'Other'; const e = openings.get(k) ?? { win: 0, draw: 0, loss: 0, acc: [] }; if (x.o !== 'none') e[x.o]++; e.acc.push(x.r.accuracy[x.g.you!]); openings.set(k, e); });
  const oList = [...openings].map(([name, e]) => ({ name, ...e, n: e.win + e.draw + e.loss })).filter((e) => e.n).sort((a, b) => b.n - a.n).slice(0, 6), oMax = Math.max(1, ...oList.map((o) => o.n));
  const phases = (['opening', 'middlegame', 'endgame'] as const).map((p) => ({ p, v: avg(items.map((x) => x.r.phases[x.g.you!][p]).filter((v): v is number => v !== null)) }));
  const weak = phases.filter((p) => p.v !== null).sort((a, b) => a.v! - b.v!)[0];
  const themes = new Map<MistakeTheme, { n: number; ex: { id: string; ply: number; lost: number } }>();
  items.forEach((x) => x.r.moves.forEach((m) => { if (m.color !== x.g.you || !isError(m.label) || m.label === 'inaccuracy' || !m.theme) return; const lost = m.winBefore - m.winAfter, e = themes.get(m.theme); if (!e) themes.set(m.theme, { n: 1, ex: { id: x.g.id, ply: m.ply, lost } }); else { e.n++; if (lost > e.ex.lost) e.ex = { id: x.g.id, ply: m.ply, lost }; } }));
  const tList = [...themes].sort((a, b) => b[1].n - a[1].n), tMax = tList[0]?.[1].n ?? 1;
  return (
    <main className="page insights" id="main">
      <header className="page-head"><h1>{head}</h1>
        <div className="filters"><div className="seg" role="group" aria-label="Side">{([['all', 'Both sides'], ['w', 'White'], ['b', 'Black']] as const).map(([v, t]) => <button key={v} aria-pressed={side === v} onClick={() => setSide(v)}>{t}</button>)}</div>
          <div className="seg" role="group" aria-label="Period">{([[0, 'All time'], [30, '30 days']] as const).map(([v, t]) => <button key={v} aria-pressed={span === v} onClick={() => setSpan(v)}>{t}</button>)}</div></div></header>
      <StatTiles />
      {n > 0 && <div className="cards">
        <section className="card"><h2>Your results</h2>
          <div className="wdl num">{(['win', 'draw', 'loss'] as const).map((k) => <div key={k}><b>{items.filter((x) => x.o === k).length}</b><span>{k === 'win' ? 'Won' : k === 'draw' ? 'Drawn' : 'Lost'}</span></div>)}</div>
          <div className="stackbar" aria-hidden="true">{(['win', 'draw', 'loss'] as const).map((k) => { const c = items.filter((x) => x.o === k).length; return c ? <i key={k} className={k} style={{ flexGrow: c }} /> : null; })}</div></section>
        <section className="card"><h2>Your moves</h2>
          <ul className="movekinds">{LABEL_ORDER.map((l) => <li key={l}><LabelBadge label={l} size={24} /><b className="num">{items.reduce((s, x) => s + x.r.moves.filter((m) => m.color === x.g.you && m.label === l).length, 0)}</b><span>{LABELS[l].name}</span></li>)}</ul></section>
      </div>}
      {n < 4 ? <Empty icon="insights" title={n ? 'More games, more insights' : 'No games yet'} text={`Trends and weak spots appear after four reviewed games. ${n ? `You have ${n} with this filter.` : ''}`}><button className="btn primary" onClick={() => go('play')}>Play a game</button></Empty> : <>
        <div className="figures"><div><b className="num">{avg(acc)!.toFixed(1)}</b><span>average accuracy</span></div><div><b className="num">{Math.round((wins / n) * 100)}%</b><span className="num">won, {wins} of {n} games</span></div><div><b className="num">{Math.max(...acc).toFixed(1)}</b><span>best game</span></div></div>
        <section className="card wide"><h2>Accuracy over time</h2><AccLine items={items} />
          <details><summary>Show as a table</summary><div className="scroll"><table><thead><tr><th>Date</th><th>Opponent</th><th>Result</th><th>Accuracy</th></tr></thead><tbody>{[...items].reverse().map((x) => <tr key={x.g.id}><td>{when(x.g.date)}</td><td>{x.g.you === 'w' ? x.g.black : x.g.white}</td><td>{x.o === 'win' ? 'Won' : x.o === 'loss' ? 'Lost' : 'Draw'}</td><td className="num">{x.r.accuracy[x.g.you!].toFixed(1)}</td></tr>)}</tbody></table></div></details></section>
        <div className="cards">
          <section className="card"><h2>Results by opening</h2><p className="legend"><span className="k win" />Won<span className="k draw" />Drawn<span className="k loss" />Lost</p>
            <ul className="bars">{oList.map((o) => <li key={o.name}><div className="bar-h"><span>{o.name}</span><span className="num">{[o.win && `${o.win} won`, o.draw && `${o.draw} drawn`, o.loss && `${o.loss} lost`].filter(Boolean).join(', ')}</span></div><div className="stackbar" style={{ width: `${(o.n / oMax) * 100}%` }}>{(['win', 'draw', 'loss'] as const).map((k) => o[k] ? <i key={k} className={k} style={{ flexGrow: o[k] }} title={`${o.name}: ${o[k]} ${k === 'win' ? 'won' : k === 'draw' ? 'drawn' : 'lost'}`} /> : null)}</div></li>)}</ul></section>
          <section className="card"><h2>Accuracy by game phase</h2>
            <ul className="bars">{phases.map(({ p, v }) => <li key={p}><div className="bar-h"><span>{p[0].toUpperCase() + p.slice(1)}</span><b className="num">{v === null ? 'No games' : v.toFixed(1)}</b></div><div className="track"><i className={p === weak?.p ? 'hot' : ''} style={{ width: `${v ?? 0}%` }} /></div></li>)}</ul>
            {weak && <p className="note-line">Your {weak.p} costs you the most. {weak.p === 'opening' ? 'Pick one opening per side and stick with it.' : weak.p === 'middlegame' ? 'A few puzzles a day help most here.' : 'Play more games to the very end, even simple ones.'}</p>}</section>
          <section className="card wide"><h2>Common mistakes</h2>
            <ul className="mistakes">{tList.map(([t, e]) => <li key={t}><button onClick={() => { reviewing.set({ id: e.ex.id, ply: e.ex.ply }); go('review'); }}><span className="mt"><b>{t}</b><small>{TIP[t]}</small></span><span className="track"><i style={{ width: `${(e.n / tMax) * 100}%` }} /></span><b className="num">{e.n}</b><span className="see">See the worst<Icon name="next" size={16} /></span></button></li>)}</ul></section>
        </div>
      </>}
    </main>
  );
}

function AccLine({ items }: { items: Item[] }) {
  const [ref, w] = useWidth<HTMLDivElement>(), [h, setH] = useState<number | null>(null);
  const H = 220, L = 34, R = 16, T = 14, B = 26, v = items.map((x) => x.r.accuracy[x.g.you!]);
  const lo = Math.max(0, Math.floor((Math.min(...v) - 4) / 10) * 10), t0 = items[0].g.date, t1 = items[items.length - 1].g.date;
  const x = (i: number) => L + ((items[i].g.date - t0) / Math.max(1, t1 - t0)) * (w - L - R), y = (a: number) => T + (1 - (a - lo) / (100 - lo)) * (H - T - B);
  const roll = v.map((_, i) => avg(v.slice(Math.max(0, i - 4), i + 1))!);
  const ticks = [lo, (lo + 100) / 2, 100];
  const near = (cx: number) => { const b = ref.current!.getBoundingClientRect(); return items.reduce((m, _, i) => (Math.abs(x(i) - (cx - b.left)) < Math.abs(x(m) - (cx - b.left)) ? i : m), 0); };
  const cur = h !== null ? items[h] : null, last = items.length - 1;
  return (
    <div className="accline" ref={ref} onPointerMove={(e) => setH(near(e.clientX))} onPointerLeave={() => setH(null)} onClick={(e) => { const i = near(e.clientX); reviewing.set({ id: items[i].g.id, ply: 0 }); go('review'); }}>
      <svg width={w} height={H} role="img" aria-label={`Accuracy per game, from ${v[0].toFixed(0)} to ${v[last].toFixed(0)}. Five-game average now ${roll[last].toFixed(0)}.`}>
        {ticks.map((t) => <g key={t}><path className="grid" d={`M${L} ${y(t)}H${w - R}`} /><text x={L - 8} y={y(t) + 4} textAnchor="end">{Math.round(t)}</text></g>)}
        <text x={L} y={H - 6}>{when(t0)}</text><text x={w - R} y={H - 6} textAnchor="end">{when(t1)}</text>
        {h !== null && <path className="cross" d={`M${x(h)} ${T}V${H - B}`} />}
        {v.map((a, i) => <circle key={i} className={`pt${i === h ? ' on' : ''}`} cx={x(i)} cy={y(a)} r={i === h ? 6 : 4} />)}
        <path className="avg" d={roll.map((a, i) => `${i ? 'L' : 'M'}${x(i)} ${y(a)}`).join('')} />
      </svg>
      <p className="legend"><span className="k line" />Five-game average<span className="k dotk" />Each game</p>
      {cur && h !== null && <div className="tip num" style={{ left: Math.max(90, Math.min(w - 90, x(h))), top: Math.max(0, y(v[h]) - 62) }}><b>{v[h].toFixed(1)}</b> against {cur.g.you === 'w' ? cur.g.black : cur.g.white}<br />{when(cur.g.date)}, {cur.o === 'win' ? 'won' : cur.o === 'loss' ? 'lost' : 'draw'}</div>}
    </div>
  );
}
