import { useEffect, useMemo, useState } from 'react';
import { Board, type Arrow } from '../components/Board';
import { PieceFace } from '../components/BotFace';
import { Focus, Tool, usePhone } from '../components/Focus';
import { GameLayout, useStepKeys } from '../components/GameLayout';
import { Icon } from '../components/Icon';
import { Empty } from '../components/States';
import { BOTS } from '../lib/bots';
import { findLesson, LESSONS } from '../lib/lessons';
import { go, useParam } from '../lib/route';
import { play } from '../lib/sound';
import { VoiceButtons } from '../components/VoiceButtons';
import { CHEERS, LESSON_DONE, NUDGES } from '../lib/speech';
import { useMoveOn, useSpoken } from '../lib/voice';
import { stepFens, fenAfter } from '../lib/lessonRun';
import { finishLesson } from '../lib/training';
import type { Color } from '../lib/types';

export function Lesson() {
  const id = useParam(), l = findLesson(id);
  if (!l) return <main className="page center" id="main"><Empty icon="learn" title="That lesson isn’t here" text="It may have been renamed."><button className="btn primary" onClick={() => go('learn')}>All lessons</button></Empty></main>;
  return <Teach key={id} l={l} />;
}

function Teach({ l }: { l: (typeof LESSONS)[number] }) {
  const phone = usePhone();
  const fens = useMemo(() => stepFens(l), [l]), coach = BOTS[l.course.coach - 1];
  const [i, setI] = useState(0), [state, setState] = useState<'ask' | 'right' | 'wrong'>('ask'), [uci, setUci] = useState<string>(), [hint, setHint] = useState(false), [flip, setFlip] = useState(false), [end, setEnd] = useState(false);
  const step = l.steps[i], fen = fens[i], side = fen.split(' ')[1] as Color, last = i === l.steps.length - 1;
  const read = !step.moves, solved = read || state === 'right';
  const next = () => { if (last) { finishLesson(l.id); play('win'); setEnd(true); } else { setI(i + 1); setState('ask'); setUci(undefined); setHint(false); } };
  const back = () => { if (i) { setI(i - 1); setState('ask'); setUci(undefined); setHint(false); setEnd(false); } };
  const onMove = (m: string) => { const ok = step.moves!.includes(m); setUci(m); setState(ok ? 'right' : 'wrong'); play(ok ? 'right' : 'wrong'); };
  useStepKeys({ first: () => {}, prev: back, next: () => { if (solved && !end) next(); }, last: () => {}, flip: () => setFlip(!flip) });
  // After a right move the answer is played straight away, so the next move is there to be found.
  const [answered, setAnswered] = useState(false);
  useEffect(() => {
    setAnswered(false);
    if (state !== 'right' || !step.reply) return;
    const t = setTimeout(() => { setAnswered(true); play('move'); }, 500);
    return () => clearTimeout(t);
  }, [i, state]);
  const reply = answered && state === 'right' ? step.reply : undefined;
  const moved = uci ? fenAfter(fen, uci) : fen, shown = reply ? fenAfter(moved, reply) : moved, carried = step.fen ? undefined : l.steps[i - 1]?.reply;
  /** The next step carries on in this position, so there is nothing to wait for. */
  const flows = !!l.steps[i + 1] && !l.steps[i + 1].fen;
  const praise = !step.fen ? l.steps[i - 1]?.done : undefined;
  const at = LESSONS.findIndex((x) => x.id === l.id), after = LESSONS[at + 1];
  const best = step.moves?.[0], arrows: Arrow[] = hint && best && !uci ? [{ from: best.slice(0, 2), to: best.slice(2, 4), kind: 'best' }] : [];
  const board = <div className={`shaker ${state}`}><Board fen={shown} orientation={(side === 'w') !== flip ? 'w' : 'b'} movable={state === 'ask' && !read ? side : null} onMove={onMove} lastMove={reply ?? uci ?? carried} arrows={arrows} badge={uci && state !== 'ask' && !reply ? { square: uci.slice(2, 4), label: state === 'right' ? 'best' : 'mistake' } : null} /></div>;
  const words = end ? (after ? `Next up: ${after.name}.` : 'That was the last one. Well done.') : state === 'right' ? step.done : state === 'wrong' ? 'Not that one. Read the task again and have another go.' : praise ? `${praise} ${step.text}` : step.text;
  const retry = () => { setState('ask'); setUci(undefined); };
  const aloud = end ? [LESSON_DONE] : state === 'right' ? [CHEERS[i % CHEERS.length], step.done ?? ''].filter(Boolean) : state === 'wrong' ? [NUDGES[i % NUDGES.length]] : praise ? [praise, step.text] : [step.text];
  const tone = { pitch: l.course.coach < 3 ? 1.25 : 1, rate: 0.95 };
  useSpoken(aloud, tone);
  // A right move carries on by itself. Only a step that is just read waits for a button.
  useMoveOn(state === 'right' && !end && !flows, step.done ?? '', next);
  useEffect(() => {
    if (!flows || state !== 'right' || (step.reply && !answered)) return;
    const t = setTimeout(next, 700);
    return () => clearTimeout(t);
  }, [flows, state, answered]);
  if (phone) return (
    <Focus title={l.name} onBack={() => go('learn')} action={<button className="iconbtn" aria-label="Flip board" onClick={() => setFlip(!flip)}><Icon name="flip" /></button>}
      top={<div className="rv-say coachline" aria-live="polite"><PieceFace piece={l.piece} size={56} /><section className={`bubble${end || state === 'right' ? ' ok' : state === 'wrong' ? ' bad' : ''}`}><header>{!end && !solved && <i className={`turn-sq ${side}`} />}<h2>{end ? 'Lesson finished' : state === 'right' ? 'Correct' : state === 'wrong' ? 'Try again' : read ? l.name : `${side === 'w' ? 'White' : 'Black'} to move`}</h2><VoiceButtons lines={aloud} tone={tone} /></header><p>{words}</p></section></div>}
      board={board}
      under={<div className="focus-score"><span className="track" role="progressbar" aria-label="Lesson progress" aria-valuemin={0} aria-valuemax={l.steps.length} aria-valuenow={i + (solved ? 1 : 0)}><i className="hot" style={{ width: `${((i + (solved ? 1 : 0)) / l.steps.length) * 100}%` }} /></span><small className="num">Step {i + 1} of {l.steps.length}</small></div>}
      tools={end ? <><Tool icon="learn" name="All lessons" onClick={() => go('learn')} />{l.course.theme && <Tool icon="target" name="Practise" onClick={() => go('solve', l.course.theme)} />}{after && <Tool icon="next" name="Next lesson" primary onClick={() => go('lesson', after.id)} />}</>
        : state === 'wrong' ? <Tool icon="retry" name="Try again" primary onClick={retry} />
          : <><Tool icon="prev" name="Back" disabled={!i} onClick={back} />{read ? <Tool icon="next" name={last ? 'Finish' : 'Continue'} primary onClick={next} /> : !solved && <Tool icon="bulb" name="Show me" on={hint} disabled={hint} onClick={() => setHint(true)} />}</>} />
  );
  return (
    <GameLayout title={`${l.course.name}: ${l.name}`}
      top={<div className="puzzle-top"><button className="textbtn" onClick={() => go('learn')}>{l.course.name}</button><span className="num dim">Step {i + 1} of {l.steps.length}</span></div>}
      bottom={<div className="puzzle-top"><span className={`turn ${side}`}><i />You play {side === 'w' ? 'White' : 'Black'}</span><button className="iconbtn" aria-label="Flip board (F)" onClick={() => setFlip(!flip)}><Icon name="flip" /></button></div>}
      board={board}
      panel={<div className="stack puzzle-panel">
        <div className="lesson-head"><PieceFace piece={l.piece} size={56} /><div><h2>{l.name}</h2><small>with {coach.name}</small></div><VoiceButtons lines={aloud} tone={tone} /></div>
        <div className="track" role="progressbar" aria-label="Lesson progress" aria-valuemin={0} aria-valuemax={l.steps.length} aria-valuenow={i + (solved ? 1 : 0)}><i className="hot" style={{ width: `${((i + (solved ? 1 : 0)) / l.steps.length) * 100}%` }} /></div>
        <section className={`verdict ${end || state === 'right' ? 'solved' : state === 'wrong' ? 'wrong' : ''}`} aria-live="polite"><div>{end ? <><h2>Lesson finished</h2><p>{words}</p></> : <p className="teach">{words}</p>}</div></section>
        <div className="acts-col">
          {end ? <>{after && <button className="btn primary big" onClick={() => go('lesson', after.id)}>Next lesson</button>}{l.course.theme && <button className="btn" onClick={() => go('solve', l.course.theme)}><Icon name="target" />Practise with puzzles</button>}<button className="btn" onClick={() => go('learn')}>All lessons</button></>
            : state === 'wrong' ? <button className="btn primary big" onClick={retry}><Icon name="retry" />Try again</button>
              : read ? <button className="btn primary big" onClick={next}>{last ? 'Finish' : 'Continue'}</button>
                : !solved && <button className="btn" onClick={() => setHint(true)} disabled={hint}><Icon name="bulb" />Show me</button>}
        </div>
      </div>} />
  );
}
