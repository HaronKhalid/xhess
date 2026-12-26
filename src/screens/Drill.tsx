import { useEffect, useMemo, useRef, useState } from 'react';
import { Board } from '../components/Board';
import { BotFace } from '../components/BotFace';
import { Focus, Tool, usePhone } from '../components/Focus';
import { BOTS } from '../lib/bots';
import { GameLayout, useStepKeys } from '../components/GameLayout';
import { Icon } from '../components/Icon';
import { MoveList } from '../components/MoveList';
import { Empty } from '../components/States';
import { judge, sideOf } from '../lib/drill';
import { engine } from '../lib/engine';
import { DRILLS, findDrill, type Drill as Exercise } from '../lib/lessons';
import { go, useParam } from '../lib/route';
import { play, soundFor } from '../lib/sound';
import { finishDrill } from '../lib/training';
import { VoiceButtons } from '../components/VoiceButtons';
import { CHEERS, NUDGES } from '../lib/speech';
import { useSpoken } from '../lib/voice';
import { mainline, treeFromMoves } from '../lib/tree';

export function Drill() {
  const id = useParam(), d = findDrill(id);
  if (!d) return <main className="page center" id="main"><Empty icon="play" title="That exercise isn’t here" text="It may have been renamed."><button className="btn primary" onClick={() => go('endgames')}>All endgames</button></Empty></main>;
  return <Table key={id} d={d} />;
}

function Table({ d }: { d: Exercise }) {
  const phone = usePhone();
  const [moves, setMoves] = useState<string[]>([]), [failed, setFailed] = useState(false), [attempt, setAttempt] = useState(0), [flip, setFlip] = useState(false);
  const tree = useMemo(() => treeFromMoves(moves, d.fen), [moves, d]), line = useMemo(() => mainline(tree), [tree]), end = line[line.length - 1];
  const you = sideOf(d.fen), turn = sideOf(end.fen), verdict = useMemo(() => judge(d, moves), [d, moves]), theirs = turn !== you && !verdict;
  const push = (uci: string) => setMoves((m) => [...m, uci]);
  useEffect(() => { if (end.san) play(verdict ? (verdict.ok ? 'win' : 'loss') : soundFor(end.san)); }, [moves.length]);
  const counted = useRef(false);
  useEffect(() => { if (verdict?.ok && !counted.current) { counted.current = true; finishDrill(d.id); } }, [verdict]);
  useEffect(() => {
    if (!theirs) return;
    const ac = new AbortController(); setFailed(false);
    const pause = new Promise((r) => setTimeout(r, 450));
    engine.run({ fen: end.fen, history: { startFen: d.fen, moves }, limit: 'movetime 350', signal: ac.signal }).then(async (r) => { await pause; if (!ac.signal.aborted && r.best) push(r.best); }).catch(() => { if (!ac.signal.aborted) setFailed(true); });
    return () => ac.abort();
  }, [theirs, end.fen, attempt]);
  const restart = () => { counted.current = false; setMoves([]); }, back = () => setMoves((m) => m.slice(0, -(turn === you ? 2 : 1)));
  useStepKeys({ first: () => {}, prev: () => {}, next: () => {}, last: () => {}, flip: () => setFlip(!flip) });
  const next = DRILLS[DRILLS.indexOf(d) + 1], name = you === 'w' ? 'White' : 'Black';
  const goal = d.goal === 'mate' ? 'Give checkmate.' : d.goal === 'promote' ? 'Get your pawn home safely.' : `Don’t lose for ${d.hold} moves.`;
  const aloud = verdict ? [verdict.ok ? CHEERS[DRILLS.indexOf(d) % CHEERS.length] : NUDGES[DRILLS.indexOf(d) % NUDGES.length], verdict.text] : [goal, d.tip];
  useSpoken(aloud);
  const board = <Board fen={end.fen} orientation={(you === 'w') !== flip ? 'w' : 'b'} lastMove={end.uci} movable={!verdict && turn === you ? you : null} onMove={push} />;
  const canBack = moves.length >= (turn === you ? 2 : 1);
  if (phone) return (
    <Focus title={d.name} onBack={() => go('endgames')} action={<button className="iconbtn" aria-label="Flip board" onClick={() => setFlip(!flip)}><Icon name="flip" /></button>}
      top={<>{failed && <div className="inline-error" role="alert"><Icon name="warn" /><p>The engine didn’t start.</p><button className="btn small" onClick={() => setAttempt((n) => n + 1)}>Try again</button></div>}
        <div className="rv-say coachline" aria-live="polite"><BotFace bot={BOTS[3]} size={56} mood="glad" /><section className={`bubble${verdict ? (verdict.ok ? ' ok' : ' bad') : ''}`}><header>{!verdict && <i className={`turn-sq ${you}`} />}<h2>{verdict ? (verdict.ok ? 'Solved' : 'Not this time') : goal}</h2><VoiceButtons lines={aloud} /></header><p>{verdict ? verdict.text : d.tip}</p></section></div></>}
      board={board}
      under={<div className="focus-score"><small>You play {name}</small>{theirs && !failed && <span className="thinking"><i /><i /><i />thinking</span>}<small className="num">Move {Math.floor(moves.length / 2) + 1}</small></div>}
      tools={<><Tool icon="undo" name="Take back" disabled={!canBack} onClick={back} /><Tool icon="retry" name="Restart" disabled={!moves.length} onClick={restart} />{verdict?.ok && next && <Tool icon="next" name="Next" primary onClick={() => go('drill', next.id)} />}</>} />
  );
  return (
    <GameLayout title={`Endgame: ${d.name}`}
      top={<div className="puzzle-top"><button className="textbtn" onClick={() => go('endgames')}>Endgame practice</button>{theirs && !failed && <span className="thinking"><i /><i /><i />thinking</span>}</div>}
      bottom={<div className="puzzle-top"><span className={`turn ${you}`}><i />You play {name}</span><button className="iconbtn" aria-label="Flip board (F)" onClick={() => setFlip(!flip)}><Icon name="flip" /></button></div>}
      board={board}
      panel={<div className="stack puzzle-panel">
        <div className="lesson-head"><h2>{d.name}</h2><VoiceButtons lines={aloud} /></div>
        <section className={`verdict ${verdict ? (verdict.ok ? 'solved' : 'wrong') : ''}`} aria-live="polite"><Icon name={verdict ? (verdict.ok ? 'check' : 'close') : 'target'} size={28} /><div><h2>{verdict ? (verdict.ok ? 'Solved' : 'Not this time') : goal}</h2><p>{verdict ? verdict.text : d.tip}</p></div></section>
        {failed && <div className="inline-error" role="alert"><Icon name="warn" /><p>The engine didn’t start.</p><button className="btn small" onClick={() => setAttempt((n) => n + 1)}>Try again</button></div>}
        <MoveList tree={tree} current={end.id} onSelect={() => {}} empty="Make your first move." />
        <div className="acts-col">{verdict?.ok && next && <button className="btn primary" onClick={() => go('drill', next.id)}>Next: {next.name}</button>}
          <div className="two"><button className="btn" onClick={back} disabled={moves.length < (turn === you ? 2 : 1)}><Icon name="undo" />Take back</button><button className={`btn${verdict && !verdict.ok ? ' primary' : ''}`} onClick={restart} disabled={!moves.length}><Icon name="retry" />Restart</button></div></div>
      </div>} />
  );
}
