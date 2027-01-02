import { useEffect, useMemo, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import { Board, type Arrow } from '../components/Board';
import { EvalBar } from '../components/EvalBar';
import { Focus, Tool, usePhone } from '../components/Focus';
import { judgeMove, onMine, onYours, type Eval } from '../lib/coachplay';
import { BotFace, PersonFace, type Mood } from '../components/BotFace';
import { Clock, formatClock } from '../components/Clock';
import { Dialog } from '../components/Dialog';
import { GameLayout, StepButtons, useStepKeys } from '../components/GameLayout';
import { Icon } from '../components/Icon';
import { MoveList } from '../components/MoveList';
import { PlayerBar } from '../components/PlayerBar';
import { SwipeTabs } from '../components/SwipeTabs';
import { bookMove, botById, BOTS, sampleMove, styled } from '../lib/bots';
import { styleScore } from '../lib/styles';
import { paceOf, ratingHistory } from '../lib/rating';
import { tcName } from '../lib/time';
import { saveGame } from '../lib/db';
import { engine } from '../lib/engine';
import { outcome, outOfTime } from '../lib/outcome';
import { epd } from '../lib/review';
import { go } from '../lib/route';
import { winFor } from '../lib/score';
import { play, soundFor } from '../lib/sound';
import { speak, stopVoice } from '../lib/voice';
import { VoiceButtons } from '../components/VoiceButtons';
import { saveOpponent, shownName } from '../lib/profile';
import { NameFields } from '../components/NameFields';
import { countToday } from '../lib/training';
import { live, reviewing, startGame, useGames, useOpenings, type LiveGame as Live } from '../lib/state';
import { mainline, splitUci, treeFromMoves } from '../lib/tree';
import type { Color, Label, Result } from '../lib/types';
import { plural } from '../lib/words';

const REASON: Record<string, string> = { checkmate: 'by checkmate', time: 'on time', resignation: 'by resignation', stalemate: 'by stalemate', repetition: 'by repetition', agreement: 'by agreement' };
export const reasonText = (r: string) => REASON[r] ?? 'by ' + r;

/** The name of one side in pass and play. */
export const sideName = (g: Live, c: Color) => g.names?.[c].trim() || (c === 'w' ? 'White' : 'Black');
export const opponentName = (g: Live) => (g.coach ? 'Coach' : g.mode === 'bot' ? botById(g.level, g.rating).name : sideName(g, 'b'));

export function LiveGame() {
  const { game } = live.use();
  return game ? <Table key={game.id} g={game} /> : <NoGame />;
}
function NoGame() {
  return (
    <main className="page center" id="main"><div className="blank"><PersonFace initial="?" size={64} /><h1>No game on the board</h1><p>Pick an opponent and the board is yours.</p><button className="btn primary" onClick={() => go('play')}>Set up a game</button></div></main>
  );
}

function Table({ g }: { g: Live }) {
  const tree = useMemo(() => treeFromMoves(g.moves, g.startFen), [g.moves, g.startFen]);
  const line = useMemo(() => mainline(tree), [tree]);
  const [ply, setPly] = useState(g.moves.length);
  const [confirm, setConfirm] = useState<'resign' | 'draw' | null>(null);
  const [showEnd, setShowEnd] = useState(g.result !== '*');
  const [chat, setChat] = useState<{ who: 'bot' | 'you'; text: string }[]>(() => (g.mode === 'bot' ? [{ who: 'bot', text: botById(g.level, g.rating).lines.hello }] : []));
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const openings = useOpenings().data;
  const at = Math.min(ply, g.moves.length), end = line[line.length - 1], node = line[at];
  const turn = end.fen.split(' ')[1] as Color, over = g.result !== '*';
  const bot = g.mode === 'bot' ? botById(g.level, g.rating) : null;
  const phone = usePhone();
  const [paused, setPaused] = useState(false), [options, setOptions] = useState(false);
  const engineSide = g.mode === 'bot' && turn !== g.you && !over;
  const orient: Color = (g.you === 'w') !== g.flipped ? 'w' : 'b';
  const setGame = (p: Partial<Live>) => live.set((s) => ({ game: s.game && { ...s.game, ...p } }));

  /* ----- clock ----- */
  const timed = g.clock.length > 0, running = timed && !over && !paused && g.moves.length > 0;
  const since = useRef(performance.now());
  const [, tick] = useState(0);
  /** Time on the live clock, even while looking back at earlier moves. */
  const now = (c: Color) => (g.clock[g.clock.length - 1]?.[c] ?? 0) - (running && c === turn ? g.spent + performance.now() - since.current : 0);
  const left = (c: Color) => {
    const base = g.clock[Math.min(at === g.moves.length ? g.clock.length - 1 : at, g.clock.length - 1)]?.[c] ?? 0;
    return at === g.moves.length && !over && g.moves.length > 0 && c === turn ? base - g.spent - (running ? performance.now() - since.current : 0) : base;
  };
  useEffect(() => {
    since.current = performance.now();
    if (!running) return;
    const t = setInterval(() => tick((n) => n + 1), 100);
    // Leaving the board pauses the game and keeps the time already used.
    const pause = () => { const cur = live.get().game; if (cur && cur.id === g.id && cur.moves.length === g.moves.length && cur.result === '*') live.set({ game: { ...cur, spent: cur.spent + performance.now() - since.current } }); since.current = performance.now(); };
    addEventListener('pagehide', pause);
    return () => { clearInterval(t); removeEventListener('pagehide', pause); pause(); };
  }, [running, g.moves.length, g.id]);
  const lowAt = Math.min(30000, Number(g.tc.split('+')[0]) * 60000 * 0.15);
  const isLow = (c: Color) => timed && !over && left(c) < lowAt;
  const flagged = running && now(turn) <= 0;
  const myLow = running && turn === g.you && now(g.you) < lowAt;
  useEffect(() => { if (myLow) play('low'); }, [myLow]);

  /* ----- finishing ----- */
  const finish = (result: Result, reason: string, moves = g.moves, clock = g.clock) => {
    live.set({ game: { ...g, moves, clock, result, reason, spent: 0 } });
    const other = opponentName(g);
    if (moves.length > 1) saveGame({
      id: g.id, date: Date.now(), white: g.mode === 'pass' ? sideName(g, 'w') : g.you === 'w' ? 'You' : other, black: g.mode === 'pass' ? sideName(g, 'b') : g.you === 'b' ? 'You' : other,
      you: g.mode === 'pass' ? undefined : g.you, botLevel: g.mode === 'bot' && !g.startFen ? g.level : undefined, botRating: g.rating, help: g.help, timeControl: g.tc, result, reason, moves, startFen: g.startFen,
      clocks: clock.length ? moves.map((_, i) => Math.round(clock[i + 1][i % 2 ? 'b' : 'w'] / 100) / 10) : undefined, source: 'played',
    });
    if (moves.length > 1) countToday();
    const won = result === '1/2-1/2' ? null : (result === '1-0') === (g.you === 'w');
    if (bot) setChat((c) => [...c, { who: 'bot', text: won === null ? bot.lines.draw : won ? bot.lines.lose : bot.lines.win }]);
    play(won === null ? 'draw' : won || g.mode === 'pass' ? 'win' : 'loss');
    setTimeout(() => setShowEnd(true), 650);
  };
  useEffect(() => { if (flagged) { const o = outOfTime(g.moves, turn, g.startFen); finish(o.result, o.reason); } }, [flagged]);

  /* ----- moving ----- */
  const commit = (uci: string) => {
    const c = new Chess(end.fen); let m;
    try { m = c.move(splitUci(uci)); } catch { return; }
    const moves = [...g.moves, m.lan];
    let clock = g.clock;
    if (timed) {
      const last = clock[clock.length - 1], inc = Number(g.tc.split('+')[1]) * 1000;
      const used = g.moves.length ? g.spent + performance.now() - since.current : 0;
      clock = [...clock, { ...last, [turn]: Math.max(100, last[turn] - used + (g.moves.length ? inc : 0)) }];
    }
    since.current = performance.now();
    setPly(moves.length);
    const o = outcome(moves, g.startFen);
    if (o) { finish(o.result, o.reason, moves, clock); return; }
    play(soundFor(m.san));
    if (bot && turn !== g.you && (m.san.includes('+') || (m.captured && Math.random() < 0.4))) setChat((k) => [...k, { who: 'bot', text: m.san.includes('+') ? bot.lines.check : bot.lines.capture }]);
    setGame({ moves, clock, spent: 0, flipped: g.mode === 'pass' && passFlip ? moves.length % 2 === 1 : g.flipped });
  };
  const [passFlip, setPassFlip] = useState(false);

  const commitRef = useRef(commit); commitRef.current = commit;
  useEffect(() => {
    if (!engineSide || paused) return;
    const ac = new AbortController(), who = botById(g.level, g.rating), e = who.engine, history = { startFen: g.startFen, moves: g.moves }, began = performance.now();
    setError(false);
    (async () => {
      try {
        const legal = new Chess(end.fen).moves({ verbose: true }).map((m) => m.lan);
        // In a fast game the bot has to keep an eye on its own clock.
        const clockLeft = g.clock.length ? g.clock[g.clock.length - 1][turn] : Infinity;
        const known = !g.startFen ? bookMove(who, g.moves) : undefined;
        let move: string | null;
        if (known && legal.includes(known)) move = known;
        else if (e.kind === 'sample') {
          const r = await engine.run({ fen: end.fen, history, limit: 'depth ' + e.depth, multipv: e.multipv, signal: ac.signal });
          if (r.cancelled) return;
          move = sampleMove(e, r.lines, legal, turn, Math.random, (uci) => styleScore(end.fen, uci, who.style));
        } else {
          const flavour = who.style !== 'balanced';
          const r = await engine.run({ fen: end.fen, history, limit: 'movetime ' + Math.round(Math.min(e.movetime, Math.max(50, clockLeft / 40))), elo: e.kind === 'elo' ? e.elo : undefined, multipv: flavour ? 4 : 1, signal: ac.signal });
          if (r.cancelled) return;
          move = r.best && styled(end.fen, r.lines, r.best, who.style, turn);
        }
        const wait = Math.max(0, Math.min(550 + Math.random() * 500, clockLeft / 60) - (performance.now() - began));
        await new Promise((r) => setTimeout(r, wait));
        if (!ac.signal.aborted && move) commitRef.current(move);
      } catch { if (!ac.signal.aborted) setError(true); }
    })();
    return () => ac.abort();
  }, [engineSide, end.fen, g.id, attempt, paused]);

  /* ----- coach ----- */
  const [evals, setEvals] = useState<Record<string, Eval>>({});
  const asked = useRef(new Set<string>());
  /** The engine's view of a position, worked out once. */
  const evaluate = async (fen: string) => {
    if (asked.current.has(fen)) return;
    asked.current.add(fen);
    const c = new Chess(fen);
    if (c.isGameOver()) { setEvals((x) => ({ ...x, [fen]: { score: c.isCheckmate() ? { mate: c.turn() === 'w' ? -999 : 999 } : { cp: 0 } } })); return; }
    try {
      const r = await engine.run({ fen, limit: 'depth 12' });
      if (r.lines[0]) setEvals((x) => ({ ...x, [fen]: { score: r.lines[0].score, best: r.lines[0].pv[0] } }));
    } catch { asked.current.delete(fen); }
  };
  useEffect(() => { if (g.coach) line.slice(-3).forEach((n) => evaluate(n.fen)); }, [end.fen, g.coach]);
  const [hint, setHint] = useState<string | null>(null);
  const showHint = async () => { if (hint !== end.fen) setGame({ help: (g.help ?? 0) + 1 }); setHint(end.fen); if (!evals[end.fen]) { asked.current.delete(end.fen); await evaluate(end.fen); } };
  const hintMove = hint === end.fen && at === g.moves.length && !over ? evals[end.fen]?.best : undefined;
  const arrows: Arrow[] = hintMove ? [{ from: hintMove.slice(0, 2), to: hintMove.slice(2, 4), kind: 'best' }] : [];
  // The latest move of yours, and the latest of the coach's.
  const mineAt = turn === g.you ? g.moves.length - 1 : g.moves.length, theirsAt = turn === g.you ? g.moves.length : g.moves.length - 1;
  const before = evals[line[mineAt - 1]?.fen ?? ''], after = evals[line[mineAt]?.fen ?? ''];
  const label: Label | null = g.coach && mineAt > 0 && before && after ? (line[mineAt].san.endsWith('#') ? 'best' : judgeMove(before, after, line[mineAt].uci, g.you)) : null;
  const said = !g.coach ? [] : !g.moves.length ? ['Let’s play. Move when you’re ready and I’ll talk you through it.'] : [
    label ? onYours(label, line[mineAt].san, line[mineAt - 1].fen, before!, line[mineAt].fen, mineAt) : '',
    theirsAt > 0 && turn === g.you ? onMine(end.san, end.fen, theirsAt) : '',
  ].filter(Boolean);
  // The coach reads each new remark once, without cutting off the one before.
  const heard = useRef(new Set<string>());
  useEffect(() => { const fresh = said.filter((t) => !heard.current.has(t)); fresh.forEach((t) => heard.current.add(t)); speak(fresh, {}, true); }, [said.join('\n')]);
  useEffect(() => stopVoice, []);
  const badge = label && at === g.moves.length && (mineAt === at || line[at].uci.slice(2, 4) !== line[mineAt].uci.slice(2, 4)) ? { square: line[mineAt].uci.slice(2, 4), label } : null;

  const canUndo = !over && g.moves.length > (g.mode === 'pass' ? 0 : g.you === 'w' ? 0 : 1);
  const takeBack = () => {
    const n = g.mode === 'pass' ? 1 : turn === g.you ? 2 : 1, moves = g.moves.slice(0, Math.max(0, g.moves.length - n));
    since.current = performance.now();
    setPly(moves.length);
    setGame({ moves, clock: timed ? g.clock.slice(0, moves.length + 1) : [], spent: 0, help: g.mode === 'bot' ? (g.help ?? 0) + 1 : g.help });
  };
  const [asking, setAsking] = useState(false);
  const offerDraw = async () => {
    setConfirm(null);
    if (g.mode === 'pass') { finish('1/2-1/2', 'agreement'); return; }
    setAsking(true);
    setChat((c) => [...c, { who: 'you', text: 'Draw?' }]);
    try {
      const r = await engine.run({ fen: end.fen, limit: 'depth 10' });
      const w = r.lines[0] ? winFor(r.lines[0].score, g.you) : 0;
      if (g.moves.length >= 40 && w > 44 && live.get().game?.moves.length === g.moves.length) finish('1/2-1/2', 'agreement');
      else setChat((c) => [...c, { who: 'bot', text: g.moves.length < 40 ? 'A bit early for that. Let’s play on.' : 'No thanks, I like my position.' }]);
    } catch { setChat((c) => [...c, { who: 'bot', text: 'Let’s play on.' }]); }
    setAsking(false);
  };

  const steps = { first: () => setPly(0), prev: () => setPly(Math.max(0, at - 1)), next: () => setPly(Math.min(g.moves.length, at + 1)), last: () => setPly(g.moves.length), flip: () => setGame({ flipped: !g.flipped }) };
  useStepKeys(steps);

  const won = over ? (g.result === '1/2-1/2' ? null : (g.result === '1-0') === (g.you === 'w')) : undefined;
  const { games } = useGames();
  const pace = paceOf(g.tc), history = over ? ratingHistory(games ?? [], pace) : [], mineNow = history.findIndex((h) => h.id === g.id);
  const change = mineNow < 0 ? null : { now: history[mineNow].rating, by: history[mineNow].rating - (history[mineNow - 1]?.rating ?? 800) };
  const mood: Mood = over ? (won === null ? 'calm' : won ? 'sad' : 'glad') : engineSide ? 'think' : 'calm';
  const opening = useMemo(() => { if (!openings) return; for (let i = Math.min(at, 36); i > 0; i--) { const h = openings[epd(line[i].fen)]; if (h) return h; } }, [openings, line, at]);
  const bar = (c: Color) => {
    const mine = g.mode !== 'pass' && c === g.you;
    const name = g.mode === 'pass' ? sideName(g, c) : mine ? shownName('You') : opponentName(g);
    return (
      <PlayerBar key={c} name={name} color={c} fen={node.fen} active={!over && turn === c}
        face={g.mode === 'pass' ? <PersonFace initial={name[0]} tone={c} /> : mine ? <PersonFace initial={name[0]} tone="you" /> : <BotFace bot={g.coach ? BOTS[3] : bot!} mood={mood} />}
        note={!mine && engineSide && c === turn ? <span className="thinking"><i /><i /><i />thinking</span> : !mine && bot && !g.coach ? bot.title : undefined}
        clock={timed ? <Clock ms={left(c)} active={!over && turn === c && g.moves.length > 0} low={isLow(c)} label={`${name} clock`} /> : undefined} />
    );
  };
  const review = () => { reviewing.set({ id: g.id, ply: 0 }); go('review'); };
  const rematch = () => { startGame({ mode: g.mode, coach: g.coach, rating: g.rating, level: g.level, you: g.mode === 'pass' ? 'w' : g.you === 'w' ? 'b' : 'w', tc: g.tc, names: g.names && { w: g.names.b, b: g.names.w } }); };

  const moves = (
    <div className="stack fill">
      <div className="opening-name">{opening ? <><span className="eco num">{opening[0]}</span>{opening[1]}</> : g.moves.length ? 'Your own path' : 'Starting position'}</div>
      {error && <div className="inline-error" role="alert"><Icon name="warn" /><p>{opponentName(g)} couldn’t move because the engine didn’t start.</p><button className="btn small" onClick={() => setAttempt((n) => n + 1)}>Try again</button></div>}
      <MoveList tree={tree} current={node.id} onSelect={(id) => setPly(line.findIndex((n) => n.id === id))} result={g.result} empty="Make the first move. White starts." />
      <TypeMove disabled={over || engineSide} onMove={(san) => { try { commit(new Chess(end.fen).move(san).lan); return true; } catch { return false; } }} />
    </div>
  );
  const board = (
    <Board fen={node.fen} orientation={orient} lastMove={node.uci} arrows={arrows} badge={badge} movable={over || paused || at !== g.moves.length ? null : g.mode === 'pass' ? 'both' : g.you} onMove={commit}>
      {!over && at !== g.moves.length && <button className="back-to-live" onClick={steps.last}>Back to the game</button>}
      {paused && <button className="paused" onClick={() => setPaused(false)}><Icon name="clock" size={32} />Paused. Tap to resume</button>}
    </Board>
  );
  const coachBubbles = g.coach && (
    <div className="rv-say coachline" aria-live="polite"><BotFace bot={BOTS[3]} size={56} mood="glad" /><div className="bubbles">{said.length ? said.map((t) => <p key={t} className="bubble">{t}</p>) : <p className="bubble">Let me think about that.</p>}</div><VoiceButtons lines={said} /></div>
  );
  const resign = () => { setOptions(false); setConfirm('resign'); };
  const nameFields = g.mode === 'pass' && <NameFields names={g.names ?? { w: '', b: '' }} onChange={(names) => setGame({ names })} onDone={saveOpponent} />;
  const talk = (
    <div className="stack fill">
      {bot && <div className="bot-card"><BotFace bot={bot} size={56} mood={mood} /><div><b>{bot.name}, {bot.title.toLowerCase()} level</b><p>{bot.bio}</p></div></div>}
      {nameFields}
      <div className="talk" aria-live="polite">{chat.slice(-6).map((c, i) => <p key={i} className={c.who}>{c.text}</p>)}{g.mode === 'pass' && <p className="bot">Two players, one screen. Pass the device after each move.</p>}</div>
      <dl className="facts"><div><dt>Time control</dt><dd className="num">{tcName(g.tc)}</dd></div><div><dt>Moves played</dt><dd className="num">{Math.ceil(g.moves.length / 2)}</dd></div>{g.mode === 'pass' && <div><dt>Turn board each move</dt><dd><button role="switch" aria-checked={passFlip} aria-label="Turn board each move" className="switch" onClick={() => setPassFlip(!passFlip)}><i /></button></dd></div>}</dl>
    </div>
  );
  return (
    <>
      {phone ? (
        <Focus title={g.coach ? 'Play coach' : g.mode === 'pass' ? 'Pass and play' : opponentName(g)} onBack={() => go('home')}
          action={<button className="iconbtn" aria-label="Flip board" onClick={steps.flip}><Icon name="flip" /></button>}
          top={<>{g.coach && <EvalBar score={evals[end.fen]?.score} orientation={orient} />}{coachBubbles}
            {error && <div className="inline-error" role="alert"><Icon name="warn" /><p>The engine didn’t start.</p><button className="btn small" onClick={() => setAttempt((n) => n + 1)}>Try again</button></div>}</>}
          above={g.coach ? undefined : bar(orient === 'w' ? 'b' : 'w')} board={board} below={g.coach ? undefined : bar(orient)}
          under={<>
            <button className="iconbtn" aria-label="Previous move" disabled={at === 0} onClick={steps.prev}><Icon name="prev" /></button>
            <div>{g.moves.length ? line.slice(1).map((n, i) => <button key={n.id} aria-current={i + 1 === at || undefined} onClick={() => setPly(i + 1)}>{i % 2 === 0 && <i className="num">{i / 2 + 1}.</i>}{n.san}</button>).slice(Math.max(0, at - 5), at + 3) : <span className="dim">{opening?.[1] ?? 'White starts'}</span>}</div>
            <button className="iconbtn" aria-label="Next move" disabled={at === g.moves.length} onClick={steps.next}><Icon name="next" /></button>
          </>}
          tools={<>
            <Tool icon="more" name="Options" onClick={() => setOptions(true)} />
            {over ? <><Tool icon="retry" name="Rematch" onClick={rematch} /><Tool icon="insights" name="Review game" primary disabled={g.moves.length < 2} onClick={review} /></>
              : g.mode === 'pass' ? <><Tool icon="clock" name={paused ? 'Resume' : 'Pause'} on={paused} disabled={!timed || !g.moves.length} onClick={() => setPaused(!paused)} /><Tool icon="undo" name="Undo" disabled={!canUndo} onClick={takeBack} /><Tool icon="flag" name="Resign" onClick={resign} /></>
                : <><Tool icon="flag" name="Resign" onClick={resign} /><Tool icon="bulb" name="Hint" on={!!hintMove} disabled={engineSide || at !== g.moves.length} onClick={showHint} /><Tool icon="undo" name="Undo" disabled={!canUndo} onClick={takeBack} /></>}
          </>} />
      ) : <GameLayout title={`Game against ${opponentName(g)}`} top={bar(orient === 'w' ? 'b' : 'w')} bottom={bar(orient)} board={board}
        bar={g.coach ? <EvalBar score={evals[end.fen]?.score} orientation={orient} /> : undefined}
        panel={
          <>
            {coachBubbles}
            {g.coach && !over && <div className="coach-hint"><button className="btn" onClick={showHint} disabled={engineSide}><Icon name="bulb" />Hint</button></div>}
            <SwipeTabs label="Game panel" tabs={[{ id: 'moves', name: 'Moves', body: moves }, { id: 'table', name: 'Table', body: talk }]} />
            <div className="controls">
              <StepButtons s={steps} atStart={at === 0} atEnd={at === g.moves.length} />
              {over ? (
                <div className="acts"><button className="btn primary" onClick={review} disabled={g.moves.length < 2}><Icon name="insights" />Review game</button><button className="btn" onClick={rematch}><Icon name="retry" />Rematch</button></div>
              ) : (
                <div className="acts three"><button className="btn" onClick={takeBack} disabled={!canUndo}><Icon name="undo" />Take back</button><button className="btn" onClick={() => setConfirm('draw')} disabled={asking || g.moves.length < 2}><Icon name="draw" />Draw</button><button className="btn" onClick={() => setConfirm('resign')}><Icon name="flag" />Resign</button></div>
              )}
            </div>
            <p className="sr" aria-live="polite">{end.san && `${turn === 'w' ? 'Black' : 'White'} played ${end.san}`}{myLow && '. You are low on time'}</p>
          </>
        } />}
      <Dialog open={options} onClose={() => setOptions(false)} title="Options" className="sheet">
        <div className="dialog-acts col">
          {!over && <button className="btn" disabled={asking || g.moves.length < 2} onClick={() => { setOptions(false); setConfirm('draw'); }}><Icon name="draw" />{g.mode === 'pass' ? 'Agree a draw' : 'Offer a draw'}</button>}
          {!over && <button className="btn" onClick={resign}><Icon name="flag" />Resign</button>}
          {g.mode === 'pass' && <button className="btn" aria-pressed={passFlip} onClick={() => setPassFlip(!passFlip)}><Icon name="swap" />Turn board each move: {passFlip ? 'on' : 'off'}</button>}
          <button className="btn" onClick={() => go('play')}><Icon name="play" />New game</button>
        </div>
        {!over && nameFields}
        {chat.length > 0 && !g.coach && <div className="talk">{chat.slice(-3).map((c, i) => <p key={i} className={c.who}>{c.text}</p>)}</div>}
      </Dialog>
      <Dialog open={!!confirm} onClose={() => setConfirm(null)} title={confirm === 'resign' ? 'Resign this game?' : g.mode === 'pass' ? 'Call it a draw?' : 'Offer a draw?'}>
        <p>{confirm === 'resign' ? `${g.mode === 'pass' ? sideName(g, turn === 'w' ? 'b' : 'w') : opponentName(g)} wins, and you can review the game straight away.` : g.mode === 'pass' ? 'Both players agree to share the point.' : `${opponentName(g)} will think about the position before answering.`}</p>
        <div className="dialog-acts"><button className="btn" onClick={() => setConfirm(null)}>Keep playing</button>
          {confirm === 'resign' ? <button className="btn danger" onClick={() => { setConfirm(null); const loser = g.mode === 'pass' ? turn : g.you; finish(loser === 'w' ? '0-1' : '1-0', 'resignation'); }}>Resign</button> : <button className="btn primary" onClick={offerDraw}>{g.mode === 'pass' ? 'Agree a draw' : 'Offer draw'}</button>}</div>
      </Dialog>
      <Dialog open={over && showEnd} onClose={() => setShowEnd(false)} className={`ending ${g.mode === 'pass' || won ? 'win' : won === null ? 'draw' : 'loss'}`}
        title={won === null ? 'It’s a draw' : g.mode === 'pass' ? `${sideName(g, g.result === '1-0' ? 'w' : 'b')} wins` : won ? 'You won' : `${opponentName(g)} won`}>
        <div className="ending-art">{bot ? <BotFace bot={g.coach ? BOTS[3] : bot} size={104} mood={mood} /> : <PersonFace initial={g.result === '1/2-1/2' ? '½' : g.result === '1-0' ? 'W' : 'B'} size={104} />}</div>
        <p className="ending-how"><b className="num">{g.result.replace('1/2-1/2', '½–½').replace('-', '–')}</b> {reasonText(g.reason)}, in {plural(Math.ceil(g.moves.length / 2), 'move')}</p>
        {(g.mode === 'pass' || bot && !g.startFen) && g.moves.length > 1 && <p className="ratechange num">{change ? <>{pace} rating <b>{change.now}</b> <em className={change.by >= 0 ? 'up' : 'down'}>{change.by >= 0 ? '+' : '−'}{Math.abs(change.by)}</em></> : g.help ? 'Not rated: you used a hint or take-back.' : ''}</p>}
        {bot && <p className="quote">“{g.coach ? (won ? 'Well played. Let’s look at what you did right.' : 'Good game. Let’s review it and find one thing to improve.') : won === null ? bot.lines.draw : won ? bot.lines.lose : bot.lines.win}”</p>}
        <div className="dialog-acts col"><button className="btn primary big" onClick={review} disabled={g.moves.length < 2}><Icon name="insights" />Review game</button><div className="two"><button className="btn" onClick={rematch}>Rematch</button><button className="btn" onClick={() => go('play')}>New opponent</button></div></div>
      </Dialog>
    </>
  );
}

function TypeMove({ disabled, onMove }: { disabled: boolean; onMove: (san: string) => boolean }) {
  const [v, setV] = useState(''), [bad, setBad] = useState(false);
  return (
    <form className="typemove" onSubmit={(e) => { e.preventDefault(); if (!v.trim()) return; if (onMove(v.trim())) { setV(''); setBad(false); } else setBad(true); }}>
      <label htmlFor="type-move">Type a move</label>
      <input id="type-move" value={v} disabled={disabled} placeholder="Nf3" autoComplete="off" autoCapitalize="off" spellCheck={false} aria-invalid={bad} aria-describedby="type-move-err" onChange={(e) => { setV(e.target.value); setBad(false); }} />
      <span id="type-move-err" role="alert">{bad ? 'Not a legal move here' : ''}</span>
    </form>
  );
}
export { formatClock };
