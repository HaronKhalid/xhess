import { useMemo, useState } from 'react';
import { useWidth } from '../components/WinGraph';
import { outcomeFor, reviewOf, when } from '../components/GameRow';
import { Icon } from '../components/Icon';
import { Empty, LoadError, Loading } from '../components/States';
import { isError, LABEL_ORDER, LABELS } from '../lib/coach';
import { DRILLS } from '../lib/lessons';
import { paceOf, PACES, ratingHistory, type Pace, type Point } from '../lib/rating';
import { training } from '../lib/training';
import { LabelBadge } from '../components/LabelBadge';
import { StatTiles } from '../components/StatTiles';
import { go } from '../lib/route';
import { reviewing, useGames, useOpenings } from '../lib/state';
import type { GameRecord, GameReview, Label, MistakeTheme } from '../lib/types';

type Item = { g: GameRecord; r: GameReview; o: 'win' | 'loss' | 'draw' | 'none' };
const avg = (a: number[]) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
const TIP: Record<MistakeTheme, string> = {
  'Hung a piece': 'Before you let go, check what the opponent can take.', 'Missed a tactic': 'Look at every check and capture first.',
  'Missed a checkmate': 'When the enemy king is short of squares, count checks.', 'Allowed a checkmate': 'Give your king an escape square early.',
  'Endgame slip': 'Bring the king forward and push passed pawns.', 'Drifted positionally': 'Improve your worst-placed piece when nothing is forced.',
};

const SPANS = [[7, '7D'], [30, '30D'], [90, '90D'], [365, '1Y'], [0, 'All']] as const;
const TABS = ['Overview', 'Openings', 'Moves', 'Endgames'] as const;

export function Insights() {
  const { games, error, retry } = useGames(), op = useOpenings();
  const [pace, setPace] = useState<Pace | ''>(''), [span, setSpan] = useState(0), [side, setSide] = useState<'all' | 'w' | 'b'>('all'), [tab, setTab] = useState<(typeof TABS)[number]>('Overview');
  const { drills } = training.use();
  const mine = useMemo(() => (games || []).filter((g) => g.you), [games]);
  const within = (date: number) => !span || Date.now() - date < span * 86400000;
  const items = useMemo<Item[]>(() => mine.filter((g) => (side === 'all' || g.you === side) && (!pace || paceOf(g.timeControl) === pace) && within(g.date))
    .map((g) => ({ g, r: reviewOf(g, op.data)!, o: outcomeFor(g) })).reverse(), [mine, op.data, side, span, pace]);
  if (error || op.error) return <main className="page center" id="main"><LoadError text={(error || op.error)!} retry={() => { retry(); op.retry(); }} /></main>;
  if (!games || !op.data) return <main className="page center" id="main"><Loading text="Adding up your games" /></main>;
  const reviewed = items.filter((x) => x.r), n = items.length;
  const history = ratingHistory(mine, pace || undefined), shown = history.filter((h) => within(h.date));
  const now = history[history.length - 1]?.rating, start = history[history.length - shown.length - 1]?.rating ?? 800;
  const acc = reviewed.map((x) => x.r.accuracy[x.g.you!]);
  const count = (k: Item['o'], list = items) => list.filter((x) => x.o === k).length;
  const pct = (a: number) => (n ? `${Math.round((a / n) * 100)}%` : '');

  const openings = new Map<string, { win: number; draw: number; loss: number; acc: number[] }>();
  reviewed.forEach((x) => { const k = x.r.opening?.name.split(':')[0] ?? 'Other'; const e = openings.get(k) ?? { win: 0, draw: 0, loss: 0, acc: [] }; if (x.o !== 'none') e[x.o]++; e.acc.push(x.r.accuracy[x.g.you!]); openings.set(k, e); });
  const oList = [...openings].map(([name, e]) => ({ name, ...e, n: e.win + e.draw + e.loss })).filter((e) => e.n).sort((a, b) => b.n - a.n).slice(0, 8), oMax = Math.max(1, ...oList.map((o) => o.n));
  const phases = (['opening', 'middlegame', 'endgame'] as const).map((p) => ({ p, v: avg(reviewed.map((x) => x.r.phases[x.g.you!][p]).filter((v): v is number => v !== null)) }));
  const weak = phases.filter((p) => p.v !== null).sort((a, b) => a.v! - b.v!)[0];
  const themes = new Map<MistakeTheme, { n: number; ex: { id: string; ply: number; lost: number } }>();
  reviewed.forEach((x) => x.r.moves.forEach((m) => { if (m.color !== x.g.you || !isError(m.label) || m.label === 'inaccuracy' || !m.theme) return; const lost = m.winBefore - m.winAfter, e = themes.get(m.theme); if (!e) themes.set(m.theme, { n: 1, ex: { id: x.g.id, ply: m.ply, lost } }); else { e.n++; if (lost > e.ex.lost) e.ex = { id: x.g.id, ply: m.ply, lost }; } }));
  const tList = [...themes].sort((a, b) => b[1].n - a[1].n), tMax = tList[0]?.[1].n ?? 1;
  const labelCount = (l: Label) => reviewed.reduce((s, x) => s + x.r.moves.filter((m) => m.color === x.g.you && m.label === l).length, 0);
  const need = <p className="note-line">Review a game to fill this in.</p>;

  return (
    <main className="page insights" id="main">
      <header className="page-head"><h1>Stats</h1>
        <label className="select"><span className="sr">Which games</span><select value={pace} onChange={(e) => setPace(e.target.value as Pace | '')}><option value="">All games</option>{PACES.map((p) => <option key={p}>{p}</option>)}</select><Icon name="down" size={18} /></label></header>
      <div className="seg spans" role="group" aria-label="Period">{SPANS.map(([v, t]) => <button key={v} aria-pressed={span === v} onClick={() => setSpan(v)}>{t}</button>)}</div>
      <StatTiles />
      {!n ? <Empty icon="insights" title="No games yet" text="Play a game and your stats start here."><button className="btn primary" onClick={() => go('play')}>Play a game</button></Empty> : <>
        <p className="games-count"><b className="num">{n}</b> {n === 1 ? 'game' : 'games'}</p>
        {!pace && <ul className="statrows">{PACES.map((p) => { const h = ratingHistory(mine, p), last = h[h.length - 1]?.rating; return <li key={p}><button onClick={() => setPace(p)}><Icon name={p === 'Blitz' ? 'bolt' : p === 'Rapid' ? 'clock' : 'play'} /><span>{p}</span><b className="num">{last ?? '–'}</b><Icon name="next" size={18} /></button></li>; })}
          <li><button onClick={() => setTab('Moves')}><LabelBadge label="brilliant" size={22} /><span>Brilliant moves</span><b className="num">{labelCount('brilliant')}</b><Icon name="next" size={18} /></button></li></ul>}
        <div className="seg" role="group" aria-label="Section">{TABS.map((t) => <button key={t} aria-pressed={tab === t} onClick={() => setTab(t)}>{t}</button>)}</div>
        {tab === 'Overview' && <>
          <section className="card wide"><h2>Rating against bots</h2>
            {now === undefined ? <p className="note-line">Finish a game against a bot to start a rating.</p> : <>
              <p className="bigrating"><b className="num">{now}</b><em className={`num ${now >= start ? 'up' : 'down'}`}>{now >= start ? '↑' : '↓'} {Math.abs(now - start)}</em></p>
              {shown.length > 1 && <RatingLine points={shown} />}
              <p className="num note-line">Highest {Math.max(...history.map((h) => h.rating))}. An estimate from how strong each bot plays.</p></>}</section>
          <section className="card wide"><div className="seg" role="group" aria-label="Side">{([['all', 'All'], ['w', 'White'], ['b', 'Black']] as const).map(([v, t]) => <button key={v} aria-pressed={side === v} onClick={() => setSide(v)}>{t}</button>)}</div>
            <div className="wdl num"><div><b>{count('win')}</b><span>Wins {pct(count('win'))}</span></div><div><b>{count('draw')}</b><span>Draws {pct(count('draw'))}</span></div><div><b>{count('loss')}</b><span>Losses {pct(count('loss'))}</span></div></div>
            <div className="stackbar" aria-hidden="true">{(['win', 'draw', 'loss'] as const).map((k) => (count(k) ? <i key={k} className={k} style={{ flexGrow: count(k) }} /> : null))}</div></section>
          <section className="card wide"><h2>Accuracy</h2>{acc.length > 1 ? <><p className="bigrating"><b className="num">{avg(acc)!.toFixed(1)}</b><span>average, best {Math.max(...acc).toFixed(1)}</span></p><AccLine items={reviewed} /></> : acc.length ? <p className="bigrating"><b className="num">{acc[0].toFixed(1)}</b><span>one reviewed game</span></p> : need}</section>
        </>}
        {tab === 'Openings' && <section className="card wide"><h2>Results by opening</h2>{oList.length ? <><p className="legend"><span className="k win" />Won<span className="k draw" />Drawn<span className="k loss" />Lost</p>
          <ul className="bars">{oList.map((o) => <li key={o.name}><div className="bar-h"><span>{o.name}</span><span className="num">{[o.win && `${o.win} won`, o.draw && `${o.draw} drawn`, o.loss && `${o.loss} lost`].filter(Boolean).join(', ')}</span></div><div className="stackbar" style={{ width: `${(o.n / oMax) * 100}%` }}>{(['win', 'draw', 'loss'] as const).map((k) => o[k] ? <i key={k} className={k} style={{ flexGrow: o[k] }} /> : null)}</div></li>)}</ul></> : need}</section>}
        {tab === 'Moves' && <>
          <section className="card wide"><h2>Your moves</h2><ul className="movekinds">{LABEL_ORDER.map((l) => <li key={l}><LabelBadge label={l} size={24} /><b className="num">{labelCount(l)}</b><span>{LABELS[l].name}</span></li>)}</ul></section>
          <section className="card wide"><h2>Common mistakes</h2>{tList.length ? <ul className="mistakes">{tList.map(([t, e]) => <li key={t}><button onClick={() => { reviewing.set({ id: e.ex.id, ply: e.ex.ply }); go('review'); }}><span className="mt"><b>{t}</b><small>{TIP[t]}</small></span><span className="track"><i style={{ width: `${(e.n / tMax) * 100}%` }} /></span><b className="num">{e.n}</b><span className="see">See the worst<Icon name="next" size={16} /></span></button></li>)}</ul> : need}</section>
        </>}
        {tab === 'Endgames' && <section className="card wide"><h2>Accuracy by game phase</h2>{weak ? <><ul className="bars">{phases.map(({ p, v }) => <li key={p}><div className="bar-h"><span>{p[0].toUpperCase() + p.slice(1)}</span><b className="num">{v === null ? 'No games' : v.toFixed(1)}</b></div><div className="track"><i className={p === weak.p ? 'hot' : ''} style={{ width: `${v ?? 0}%` }} /></div></li>)}</ul>
          <p className="note-line">Your {weak.p} costs you the most.</p></> : need}<p className="num">{drills.length} of {DRILLS.length} endgame exercises solved.</p><button className="btn" onClick={() => go('endgames')}>Practise endgames</button></section>}
      </>}
    </main>
  );
}

function RatingLine({ points }: { points: Point[] }) {
  const [ref, w] = useWidth<HTMLDivElement>(), H = 140;
  const lo = Math.min(...points.map((p) => p.rating)) - 30, hi = Math.max(...points.map((p) => p.rating)) + 30;
  const x = (i: number) => (i / (points.length - 1)) * w, y = (v: number) => 6 + (1 - (v - lo) / (hi - lo)) * (H - 12);
  const d = points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(p.rating).toFixed(1)}`).join('');
  return <div className="rline" ref={ref}><svg width={w} height={H} role="img" aria-label={`Rating from ${points[0].rating} to ${points[points.length - 1].rating}`}><path className="area" d={`${d}L${w} ${H}L0 ${H}Z`} /><path className="stroke" d={d} /></svg></div>;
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
