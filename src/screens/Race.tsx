import { useEffect, useRef, useState } from 'react';
import { BotFace } from '../components/BotFace';
import { formatClock } from '../components/Clock';
import { Focus, Tool, usePhone } from '../components/Focus';
import { GameLayout } from '../components/GameLayout';
import { Icon } from '../components/Icon';
import { PuzzleBoard, solverSide } from '../components/PuzzleBoard';
import { LoadError, Loading } from '../components/States';
import { BOTS } from '../lib/bots';
import { BATTLE_MS, botRace, pickPuzzle, STRIKES, tally, targetRating } from '../lib/race';
import { go } from '../lib/route';
import { partsNear, usePuzzles } from '../lib/state';
import { createStore } from '../lib/store';
import { addRun, bestOf, countToday, training, type RunMode } from '../lib/training';
import type { Puzzle } from '../lib/types';
import { openPuzzle } from './Puzzles';

const RUSH = [['3', '3 minutes', 'Fast and sharp'], ['5', '5 minutes', 'Time to think'], ['survival', 'Survival', 'No clock at all']] as const;
const choice = createStore<{ mode: '3' | '5' | 'survival'; level: number }>('xhess.race', { mode: '3', level: 3 });

export function Rush() {
  const { mode } = choice.use(), { runs } = training.use(), [on, setOn] = useState(0);
  if (on) return <Run key={on} mode={mode} again={() => setOn(on + 1)} leave={() => setOn(0)} />;
  return (
    <main className="page" id="main">
      <h1>Puzzle rush</h1><p className="lead">Solve as many as you can. They get harder as you go, and three misses end the run.</p>
      <fieldset className="choice narrow"><legend className="sr">Length</legend><div className="sides">{RUSH.map(([id, name, note]) => <label key={id}><input type="radio" name="rush" checked={mode === id} onChange={() => choice.set({ mode: id })} /><span><b>{name}</b><small>{note}</small><small className="num">Best {bestOf(runs, id) || '–'}</small></span></label>)}</div></fieldset>
      <div className="row-acts"><button className="btn primary" onClick={() => setOn(1)}><Icon name="bolt" />Start</button><button className="btn" onClick={() => go('leaders')}><Icon name="trophy" />Leaderboard</button></div>
    </main>
  );
}

export function Battle() {
  const { level } = choice.use(), { runs } = training.use(), [on, setOn] = useState(0), bot = BOTS[level - 1];
  if (on) return <Run key={on} mode="battle" level={level} again={() => setOn(on + 1)} leave={() => setOn(0)} />;
  const won = (l: number) => runs.filter((r) => r.mode === 'battle' && r.level === l && r.score > r.botScore!).length;
  return (
    <main className="page" id="main">
      <h1>Puzzle battle</h1><p className="lead">You and a bot solve puzzles for three minutes. Three misses and you’re out. The most solved wins.</p>
      <fieldset className="bots eight"><legend className="sr">Opponent</legend>{BOTS.slice(0, 8).map((b) => <label key={b.level}><input type="radio" name="bot" checked={level === b.level} onChange={() => choice.set({ level: b.level })} /><span className="bot"><BotFace bot={b} size={64} mood="glad" /><b>{b.name}</b><small className="num">{won(b.level) ? `Beaten ${won(b.level)}×` : b.title}</small></span></label>)}</fieldset>
      <div className="row-acts"><button className="btn primary" onClick={() => setOn(1)}><Icon name="swords" />Battle {bot.name}</button></div>
      <p className="hint-text">The bot’s pace and mistakes are simulated from its level. Battles against other people need a server.</p>
    </main>
  );
}

function Run({ mode, level, again, leave }: { mode: RunMode; level?: number; again: () => void; leave: () => void }) {
  const limit = mode === 'survival' ? 0 : mode === 'battle' ? BATTLE_MS : Number(mode) * 60000;
  const [p, setP] = useState<Puzzle>(), [log, setLog] = useState<{ p: Puzzle; ok: boolean }[]>([]), [over, setOver] = useState(false), [elapsed, setElapsed] = useState(0);
  const [bots] = useState(() => (level ? botRace(level) : [])), [before] = useState(() => bestOf(training.get().runs, mode));
  const began = useRef(0), used = useRef(new Set<string>());
  const phone = usePhone(), bot = level ? BOTS[level - 1] : null;
  const score = log.filter((x) => x.ok).length, strikes = log.length - score;
  const first = usePuzzles(partsNear(targetRating(0))), { error, retry } = first;
  // The harder parts are fetched a few puzzles before they are needed, and the run goes on while they load.
  const data = usePuzzles(partsNear(targetRating(score + 5))).data ?? first.data;
  const next = (n: number) => { const q = pickPuzzle(data!, targetRating(n), used.current); if (q) { used.current.add(q.id); setP(q); } else setOver(true); };
  useEffect(() => { if (data && !p) { began.current = performance.now(); next(0); } }, [data]);
  useEffect(() => {
    if (!p || over) return;
    const t = setInterval(() => { const e = performance.now() - began.current; setElapsed(e); if (limit && e >= limit) setOver(true); }, 100);
    return () => clearInterval(t);
  }, [!p, over]);
  const theirs = tally(bots, over ? BATTLE_MS : elapsed), saved = useRef(false);
  useEffect(() => { if (over && !saved.current) { saved.current = true; addRun({ mode, score, date: Date.now(), ...(level ? { level, botScore: theirs.score } : {}) }); countToday(); } }, [over]);
  if (error) return <main className="page center" id="main"><LoadError text={error} retry={retry} /></main>;
  if (!data || !p) return <main className="page center" id="main"><Loading text="Setting up the puzzles" /></main>;
  const result = (ok: boolean) => {
    const l = [...log, { p, ok }]; setLog(l);
    const good = l.filter((x) => x.ok).length;
    if (l.length - good >= STRIKES) setOver(true); else if (!over) next(good);
  };
  if (over) {
    const title = bot ? (score > theirs.score ? `You beat ${bot.name}` : score === theirs.score ? `A tie with ${bot.name}` : `${bot.name} wins this one`) : score > before ? (before ? 'A new record' : 'Your first score') : 'Run finished';
    return (
      <main className="page center" id="main"><div className="runover">
        <h1>{title}</h1>
        <div className="scoreline num"><div><b>{score}</b><span>you</span></div>{bot ? <div><b>{theirs.score}</b><span>{bot.name}</span></div> : <div><b>{Math.max(before, score)}</b><span>best</span></div>}</div>
        <div className="row-acts"><button className="btn primary" onClick={again}><Icon name="retry" />Go again</button><button className="btn" onClick={leave}>Change setup</button><button className="btn" onClick={() => go('leaders')}><Icon name="trophy" />Leaderboard</button></div>
        {log.length > 0 && <section><h2>Your puzzles</h2><p className="hint-text">Pick one to study it on the analysis board.</p><ol className="runlog">{log.map((x, i) => <li key={i}><button className={x.ok ? 'ok' : 'no'} onClick={() => openPuzzle(x.p)} aria-label={`Puzzle rated ${x.p.rating}, ${x.ok ? 'solved' : 'missed'}`}><Icon name={x.ok ? 'check' : 'close'} size={16} /><span className="num">{x.p.rating}</span></button></li>)}</ol></section>}
      </div></main>
    );
  }
  const left = Math.max(0, limit - elapsed), side = solverSide(p), Marks = ({ n }: { n: number }) => <span className="strikes" role="img" aria-label={`${n} of ${STRIKES} misses`}>{Array.from({ length: STRIKES }, (_, i) => <i key={i} className={i < n ? 'on' : ''}><Icon name="close" size={14} /></i>)}</span>;
  const clock = <span className={`num racetime${limit && left < 15000 ? ' low' : ''}`}>{limit ? formatClock(left) : formatClock(elapsed)}</span>;
  const turnTag = <span className={`turn ${side}`}><i />{side === 'w' ? 'White' : 'Black'} to move</span>;
  const scores = <div className="race-score" aria-live="polite"><div className="mine"><span>You</span><b className="num">{score}</b><Marks n={strikes} /></div>{bot && <div><span className="vs"><BotFace bot={bot} size={28} />{bot.name}</span><b className="num">{theirs.score}</b><Marks n={theirs.strikes} /></div>}</div>;
  if (phone) return (
    <Focus title={bot ? 'Puzzle battle' : 'Puzzle rush'} onBack={leave} top={scores} above={<div className="puzzle-top">{turnTag}{clock}</div>}
      board={<PuzzleBoard key={p.id} p={p} onResult={result} />} under={<div className="focus-score"><span className="num dim">Puzzle rated {p.rating}</span></div>}
      tools={<Tool icon="flag" name="End run" onClick={() => setOver(true)} />} />
  );
  return (
    <GameLayout title={bot ? 'Puzzle battle' : 'Puzzle rush'}
      top={<div className="puzzle-top">{turnTag}{clock}</div>}
      bottom={<div className="puzzle-top"><span className="num dim">Puzzle rated {p.rating}</span><Marks n={strikes} /></div>}
      board={<PuzzleBoard key={p.id} p={p} onResult={result} />}
      panel={<div className="stack puzzle-panel">
        {scores}
        {log.length > 0 && <ol className="runlog">{log.slice(-12).map((x, i) => <li key={i}><span className={x.ok ? 'ok' : 'no'}><Icon name={x.ok ? 'check' : 'close'} size={16} /><span className="num">{x.p.rating}</span></span></li>)}</ol>}
        <button className="btn" onClick={() => setOver(true)}><Icon name="flag" />End run</button>
      </div>} />
  );
}
