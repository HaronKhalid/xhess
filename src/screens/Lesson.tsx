import { useMemo, useState } from 'react';
import { Board, type Arrow } from '../components/Board';
import { BotFace } from '../components/BotFace';
import { GameLayout, useStepKeys } from '../components/GameLayout';
import { Icon } from '../components/Icon';
import { Empty } from '../components/States';
import { BOTS } from '../lib/bots';
import { findLesson, LESSONS } from '../lib/lessons';
import { go, useParam } from '../lib/route';
import { play } from '../lib/sound';
import { stepFens, fenAfter } from '../lib/lessonRun';
import { finishLesson } from '../lib/training';
import type { Color } from '../lib/types';

export function Lesson() {
  const id = useParam(), l = findLesson(id);
  if (!l) return <main className="page center" id="main"><Empty icon="learn" title="That lesson isn’t here" text="It may have been renamed."><button className="btn primary" onClick={() => go('learn')}>All lessons</button></Empty></main>;
  return <Teach key={id} l={l} />;
}

function Teach({ l }: { l: (typeof LESSONS)[number] }) {
  const fens = useMemo(() => stepFens(l), [l]), coach = BOTS[l.course.coach - 1];
  const [i, setI] = useState(0), [state, setState] = useState<'ask' | 'right' | 'wrong'>('ask'), [uci, setUci] = useState<string>(), [hint, setHint] = useState(false), [flip, setFlip] = useState(false), [end, setEnd] = useState(false);
  const step = l.steps[i], fen = fens[i], side = fen.split(' ')[1] as Color, last = i === l.steps.length - 1;
  const read = !step.moves, solved = read || state === 'right';
  const next = () => { if (last) { finishLesson(l.id); play('win'); setEnd(true); } else { setI(i + 1); setState('ask'); setUci(undefined); setHint(false); } };
  const back = () => { if (i) { setI(i - 1); setState('ask'); setUci(undefined); setHint(false); setEnd(false); } };
  const onMove = (m: string) => { const ok = step.moves!.includes(m); setUci(m); setState(ok ? 'right' : 'wrong'); play(ok ? 'right' : 'wrong'); };
  useStepKeys({ first: () => {}, prev: back, next: () => { if (solved && !end) next(); }, last: () => {}, flip: () => setFlip(!flip) });
  const shown = uci ? fenAfter(fen, uci) : fen, carried = step.fen ? undefined : l.steps[i - 1]?.reply;
  const at = LESSONS.findIndex((x) => x.id === l.id), after = LESSONS[at + 1];
  const best = step.moves?.[0], arrows: Arrow[] = hint && best && !uci ? [{ from: best.slice(0, 2), to: best.slice(2, 4), kind: 'best' }] : [];
  return (
    <GameLayout title={`${l.course.name}: ${l.name}`}
      top={<div className="puzzle-top"><button className="textbtn" onClick={() => go('learn')}>{l.course.name}</button><span className="num dim">Step {i + 1} of {l.steps.length}</span></div>}
      bottom={<div className="puzzle-top"><span className={`turn ${side}`}><i />You play {side === 'w' ? 'White' : 'Black'}</span><button className="iconbtn" aria-label="Flip board (F)" onClick={() => setFlip(!flip)}><Icon name="flip" /></button></div>}
      board={<div className={`shaker ${state}`}><Board fen={shown} orientation={(side === 'w') !== flip ? 'w' : 'b'} movable={state === 'ask' && !read ? side : null} onMove={onMove} lastMove={uci ?? carried} arrows={arrows} badge={uci && state !== 'ask' ? { square: uci.slice(2, 4), label: state === 'right' ? 'best' : 'mistake' } : null} /></div>}
      panel={<div className="stack puzzle-panel">
        <div className="lesson-head"><BotFace bot={coach} size={56} mood={state === 'wrong' ? 'sad' : 'glad'} /><div><h2>{l.name}</h2><small>with {coach.name}</small></div></div>
        <div className="track" role="progressbar" aria-label="Lesson progress" aria-valuemin={0} aria-valuemax={l.steps.length} aria-valuenow={i + (solved ? 1 : 0)}><i className="hot" style={{ width: `${((i + (solved ? 1 : 0)) / l.steps.length) * 100}%` }} /></div>
        <section className={`verdict ${end || state === 'right' ? 'solved' : state === 'wrong' ? 'wrong' : ''}`} aria-live="polite"><div>{end ? <><h2>Lesson finished</h2><p>{after ? `Next up: ${after.name}.` : 'That was the last one. Well done.'}</p></> : <p className="teach">{state === 'right' ? step.done : state === 'wrong' ? 'Not that one. Read the task again and have another go.' : step.text}</p>}</div></section>
        <div className="acts-col">
          {end ? <>{after && <button className="btn primary big" onClick={() => go('lesson', after.id)}>Next lesson</button>}{l.course.theme && <button className="btn" onClick={() => go('solve', l.course.theme)}><Icon name="target" />Practise with puzzles</button>}<button className="btn" onClick={() => go('learn')}>All lessons</button></>
            : state === 'wrong' ? <button className="btn primary big" onClick={() => { setState('ask'); setUci(undefined); }}><Icon name="retry" />Try again</button>
              : solved ? <button className="btn primary big" onClick={next}>{last ? 'Finish' : 'Continue'}</button>
                : <button className="btn" onClick={() => setHint(true)} disabled={hint}><Icon name="bulb" />Show me</button>}
        </div>
      </div>} />
  );
}
