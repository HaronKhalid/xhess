import { useEffect, useMemo, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import { Board, type Arrow } from '../components/Board';
import { BotFace } from '../components/BotFace';
import { Focus, Tool, usePhone } from '../components/Focus';
import { BOTS } from '../lib/bots';
import { puzzleLevel } from '../lib/progress';
import { GameLayout, useStepKeys } from '../components/GameLayout';
import { Icon } from '../components/Icon';
import { LevelBar } from '../components/LevelBar';
import { PUZZLE_PARTS } from '../lib/puzzleParts';
import { Empty, LoadError, Loading } from '../components/States';
import { play, soundFor } from '../lib/sound';
import { puzzleStats, partsNear, usePuzzles, analysis } from '../lib/state';
import { addMove, newTree, splitUci } from '../lib/tree';
import type { Color, Puzzle } from '../lib/types';
import { pickPuzzle } from '../lib/race';
import { go, useParam } from '../lib/route';
import { THEMES } from '../lib/themes';
import { consolation, cue, hintFor, praise } from '../lib/puzzleTalk';
import { countToday } from '../lib/training';
import { clockText, puzzlePoints, ratingChange } from '../lib/scoring';

export function openPuzzle(p: Puzzle) {
  let tree = newTree(p.fen), id = 'n0'; for (const m of [p.setup, ...p.solution]) { const r = addMove(tree, id, m); if (!r) break; tree = r.tree; id = r.id; }
  analysis.set({ tree, current: 'n1', labels: {}, headers: {}, title: p.theme, result: '*', flipped: p.fen.split(' ')[1] === 'w' }); go('analysis');
}

export function Puzzles() { const theme = useParam(); return <Session key={theme} theme={THEMES[theme] ? theme : undefined} />; }

/** Puzzles match your rating and move it, whether or not you picked a theme. */
function Session({ theme }: { theme?: string }) {
  const { rating, done } = puzzleStats.use(), [spread, setSpread] = useState(1), parts = partsNear(rating, spread), all = parts.length === PUZZLE_PARTS.length;
  const { data, error, retry } = usePuzzles(parts);
  const [current, setCurrent] = useState<Puzzle | null>(null);
  const pool = useMemo(() => (data || []).filter((p) => !theme || p.tags.includes(theme)), [data, theme]);
  const left = useMemo(() => { const d = new Set(done); return pool.filter((p) => !d.has(p.id)).length; }, [pool, done]);
  const pick = () => { const st = puzzleStats.get(); setCurrent(pickPuzzle(pool, st.rating, new Set(st.done)) ?? null); };
  // When few are left near your rating, look a hundred points further out.
  const thin = !!data && left < 25 && !all;
  useEffect(() => { if (thin) setSpread((n) => n + 1); else if (data && !current) pick(); }, [data, thin]);
  if (error && !current) return <main className="page center" id="main"><LoadError text={error} retry={retry} /></main>;
  if (!current && (!data || thin || left > 0)) return <main className="page center" id="main"><Loading text="Setting up a puzzle" /></main>;
  if (!current) return <main className="page center" id="main"><Empty icon="puzzle" title="You solved them all" text={`That was all ${pool.length} in this set. Go round again whenever you like.`}><button className="btn primary" onClick={() => { const ids = new Set(pool.map((p) => p.id)); puzzleStats.set((x) => ({ done: x.done.filter((d) => !ids.has(d)) })); pick(); }}>Start again</button></Empty></main>;
  return <Solve key={current.id} p={current} theme={theme} next={pick} />;
}

type Phase = 'intro' | 'solve' | 'reply' | 'wrong' | 'solved' | 'shown';
function Solve({ p, theme, next }: { p: Puzzle; theme?: string; next: () => void }) {
  const s = puzzleStats.use(), phone = usePhone();
  const [moves, setMoves] = useState<string[]>([]);   // setup move, then the solution so far
  const [phase, setPhase] = useState<Phase>('intro');
  const [bad, setBad] = useState<string | null>(null);
  const [hint, setHint] = useState(0);
  const [delta, setDelta] = useState<number | null>(null);
  const [flip, setFlip] = useState(false);
  const [gain, setGain] = useState<number | null>(null), [climbed, setClimbed] = useState(0), mistakes = useRef(0);
  const scored = useRef(false), clean = useRef(false), hinted = useRef(false), timers = useRef<number[]>([]);
  const began = useRef(0), [ms, setMs] = useState(0);
  useEffect(() => {
    if (phase === 'intro' || phase === 'solved' || phase === 'shown') return;
    began.current ||= performance.now();
    const t = window.setInterval(() => setMs(performance.now() - began.current), 500);
    return () => clearInterval(t);
  }, [phase]);
  const askHint = () => { hinted.current = true; setHint(Math.min(2, hint + 1)); };
  const later = (f: () => void, ms: number) => { timers.current.push(window.setTimeout(f, ms)); };
  useEffect(() => { later(() => { setMoves([p.setup]); setPhase('solve'); play('move'); }, 700); return () => timers.current.forEach(clearTimeout); }, []);
  const fenAfter = (ms: string[]) => { const c = new Chess(p.fen); ms.forEach((m) => c.move(splitUci(m))); return c; };
  const side: Color = p.fen.split(' ')[1] === 'w' ? 'b' : 'w';
  const c = useMemo(() => fenAfter(bad ? [...moves, bad] : moves), [moves, bad]);
  const step = moves.length - 1, want = p.solution[step];

  const score = (ok: boolean) => {
    if (scored.current) return; scored.current = true;
    const took = performance.now() - (began.current || performance.now());
    setMs(took);
    const d = ratingChange(s.rating, p.rating, ok, s.tried, hinted.current);
    countToday();
    puzzleStats.set((x) => ({ themes: Object.fromEntries([...Object.entries(x.themes), ...p.tags.map((t) => { const [a, n] = x.themes[t] ?? [0, 0]; return [t, [a + (ok ? 1 : 0), n + 1]] as [string, [number, number]]; })]) }));
    clean.current = ok;
    setDelta(d);
    puzzleStats.set((x) => ({ solved: x.solved + (ok ? 1 : 0), tried: x.tried + 1, ms: x.ms + took, recent: [...x.recent, { id: p.id, rating: p.rating, theme: p.theme, ok, ms: took, date: Date.now(), change: d }].slice(-20) }));
    puzzleStats.set((x) => { const streak = ok ? x.streak + 1 : 0; return { rating: x.rating + d, streak, best: Math.max(x.best, streak), log: [...x.log, ok].slice(-10), history: [...x.history, [Date.now(), x.rating + d] as [number, number]].slice(-500) }; });
  };
  const finish = (state: 'solved' | 'shown') => {
    const pts = puzzlePoints({ mistakes: mistakes.current, hinted: hinted.current, shown: state === 'shown' });
    const before = puzzleLevel(puzzleStats.get().score).level, after = puzzleLevel(puzzleStats.get().score + pts).level;
    setPhase(state); setGain(pts); if (after > before) setClimbed(after);
    puzzleStats.set((x) => ({ score: x.score + pts, done: [...x.done.filter((d) => d !== p.id), p.id] }));
  };
  const onMove = (uci: string) => {
    const t = fenAfter(moves), m = t.move(splitUci(uci));
    if (uci !== want && !(t.isCheckmate())) {
      mistakes.current++; score(false); play('wrong'); setBad(uci); setPhase('wrong'); setHint(0);
      later(() => { setBad(null); setPhase((x) => (x === 'wrong' ? 'solve' : x)); }, 1100); return;
    }
    const now = [...moves, uci]; setMoves(now); setHint(0);
    if (t.isCheckmate() || step + 1 >= p.solution.length) { if (!scored.current) score(true); play('right'); finish('solved'); return; }
    play(soundFor(m.san)); setPhase('reply');
    later(() => { const r = p.solution[step + 1]; setMoves([...now, r]); setPhase('solve'); play('move'); }, 520);
  };
  const showSolution = () => {
    score(false); setPhase('shown'); setBad(null); setHint(0);
    timers.current.forEach(clearTimeout);
    const base = moves.length ? moves : [p.setup]; setMoves(base);
    p.solution.slice(base.length - 1).forEach((_, i) => later(() => { setMoves([...base, ...p.solution.slice(base.length - 1, base.length + i)]); play('move'); if (base.length + i === p.solution.length) finish('shown'); }, 650 * (i + 1)));
  };
  useStepKeys({ first: () => {}, prev: () => {}, next: () => (phase === 'solved' || phase === 'shown') && next(), last: () => {}, flip: () => setFlip(!flip) });
  const over = phase === 'solved' || phase === 'shown';
  const arrows: Arrow[] = hint === 2 && want ? [{ from: want.slice(0, 2), to: want.slice(2, 4), kind: 'best' }] : [];
  const sans = useMemo(() => { const t = fenAfter([p.setup]); return p.solution.map((m) => t.move(splitUci(m)).san); }, [p]);
  const sideName = side === 'w' ? 'White' : 'Black';
  const n = s.log.length + step;
  const [title, text] = phase === 'intro' ? [`${sideName} to play`, 'Watch the last move.']
    : phase === 'wrong' ? [`${c.history().slice(-1)[0]} is incorrect`, consolation(n)]
      : phase === 'solved' ? [climbed ? `You reached level ${climbed}!` : clean.current ? 'Solved!' : 'Got there', `${p.theme}: ${sans.join(' ')}`]
        : phase === 'shown' ? ['Here’s how it goes', `${p.theme}: ${sans.join(' ')}`]
          : hint && want ? ['Hint', hint === 1 ? hintFor(c.fen(), want) : `Play ${sans[step]}.`]
            : step > 0 ? [`${sans[step - 2]} is correct`, praise(n)] : [`${sideName} to play`, cue(p.tags)];
  const board = <div className={`shaker ${phase}`}><Board fen={c.fen()} orientation={(side === 'w') !== flip ? 'w' : 'b'} movable={phase === 'solve' ? side : null} onMove={onMove} lastMove={bad ?? moves[moves.length - 1]} arrows={arrows} hints={hint === 1 && want ? [want.slice(0, 2)] : []} badge={bad ? { square: bad.slice(2, 4), label: 'mistake' } : phase === 'solved' ? { square: moves[moves.length - 1].slice(2, 4), label: 'best' } : null} /></div>;
  if (phone) {
    const { level } = puzzleLevel(s.score);
    return (
      <Focus title={theme ? THEMES[theme] : `Puzzles, level ${level}`} onBack={() => go('puzzles')} action={<button className="iconbtn" aria-label="Flip board" onClick={() => setFlip(!flip)}><Icon name="flip" /></button>}
        top={<div className="rv-say coachline" aria-live="assertive"><BotFace bot={BOTS[3]} size={56} mood="glad" /><section className={`bubble${phase === 'solved' ? ' ok' : phase === 'wrong' ? ' bad' : ''}`}><header><i className={`turn-sq ${side}`} /><h2>{title}</h2></header><p className="num">{text}</p></section></div>}
        board={board}
        under={<div className="focus-score points"><LevelBar gain={gain} /><p className="num"><span>Rating {s.rating}{delta !== null && <em className={delta >= 0 ? 'up' : 'down'}> {delta >= 0 ? '+' : '−'}{Math.abs(delta)}</em>}</span><span>Puzzle {p.rating}</span><span>{clockText(ms)}</span></p></div>}
        tools={over ? <><Tool icon="analyse" name="Analyse" onClick={() => openPuzzle(p)} /><Tool icon="next" name="Next puzzle" primary onClick={next} /></>
          : <><Tool icon="bulb" name={hint === 1 ? 'Show move' : 'Hint'} on={hint > 0} disabled={phase !== 'solve' || hint === 2} onClick={askHint} /><Tool icon="eye" name="Solution" disabled={phase === 'intro' || phase === 'reply'} onClick={showSolution} /></>} />
    );
  }
  return (
    <GameLayout title="Puzzle" top={<div className="puzzle-top"><span className="num">Puzzle rated {p.rating}, {clockText(ms)}</span><button className="textbtn" onClick={() => go('puzzles')}>{theme ? THEMES[theme] : 'All puzzles'}</button></div>}
      bottom={<div className="puzzle-top"><span className={`turn ${side}`}><i />{over ? 'Finished' : `You play ${sideName}`}</span><button className="iconbtn" aria-label="Flip board (F)" onClick={() => setFlip(!flip)}><Icon name="flip" /></button></div>}
      board={board}
      panel={
        <div className="stack puzzle-panel">
          <div className="scorecard"><LevelBar gain={gain} /><p className="num"><span>Rating {s.rating}{delta !== null && <em className={delta >= 0 ? 'up' : 'down'}> {delta >= 0 ? '+' : '−'}{Math.abs(delta)}</em>}</span><span>Best streak {s.best}</span></p></div>
          <section className={`verdict ${phase}`} aria-live="assertive"><Icon name={phase === 'solved' ? 'check' : phase === 'wrong' ? 'close' : phase === 'shown' ? 'eye' : 'puzzle'} size={30} /><div><h2>{title}</h2><p className="num">{text}</p></div></section>
          {over ? (
            <div className="acts-col"><button className="btn primary big" onClick={next} autoFocus>Next puzzle</button><button className="btn" onClick={() => openPuzzle(p)}><Icon name="analyse" />Analyse it</button></div>
          ) : (
            <div className="two"><button className="btn" onClick={askHint} disabled={phase !== 'solve' || hint === 2}><Icon name="bulb" />{hint === 1 ? 'Show move' : 'Hint'}</button><button className="btn" onClick={showSolution} disabled={phase === 'intro' || phase === 'reply'}><Icon name="eye" />Solution</button></div>
          )}
          {s.log.length > 0 && <div className="plog"><span>Last {s.log.length}</span><ol>{s.log.map((ok, i) => <li key={i} className={ok ? 'ok' : 'no'} aria-label={ok ? 'Solved' : 'Missed'}><Icon name={ok ? 'check' : 'close'} size={16} /></li>)}</ol></div>}
        </div>
      } />
  );
}
