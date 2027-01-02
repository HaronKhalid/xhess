import { useRef, useState } from 'react';
import { Path, type Step } from '../components/Path';
import { PieceFace } from '../components/BotFace';
import { Icon } from '../components/Icon';
import { Piece } from '../components/pieces';
import { Dialog } from '../components/Dialog';
import { CoachTip, JumpBack, useCurrentStep } from '../components/Trail';
import { LearnBar, Tile } from '../components/Train';
import { COURSES, DRILLS } from '../lib/lessons';
import { go } from '../lib/route';
import { zoneAt } from '../lib/zones';
import { training, usePlan } from '../lib/training';
import { settings } from '../lib/state';

export function Learn() {
  const { t, lesson } = usePlan(), solved = DRILLS.filter((d) => t.drills.includes(d.id)).length, box = useRef<HTMLDivElement>(null), look = settings.use();
  const [list, setList] = useState(false), { away, back } = useCurrentStep(box, lesson?.id, 0.42);
  return (
    <main className="page journey" id="main">
      <header className="page-head"><h1>Learn</h1></header>
      <div className="journey-grid">
        <section className="trail learn-trail" aria-label="Your lesson path">
          <div className="trail-scroll" ref={box}>{COURSES.map((c, ci) => {
            const n = c.lessons.filter((l) => t.lessons.includes(l.id)).length, at = c.lessons.find((l) => !t.lessons.includes(l.id)) ?? c.lessons[0];
            const steps: Step[] = c.lessons.map((l) => ({ key: l.id, zone: zoneAt(ci).id, mark: <Piece type={l.piece} color="w" set={look.pieces} style="3d" />, name: l.id === lesson?.id ? `Next: ${l.name}` : l.name, state: t.lessons.includes(l.id) ? 'done' : l.id === lesson?.id ? 'now' : 'todo', onClick: () => go('lesson', l.id) }));
            return (
              <section key={c.id} id={`unit-${c.id}`} className={`unit zone-${zoneAt(ci).id}${c.lessons.length % 2 ? '' : ' even'}`} aria-labelledby={`c-${c.id}`}>
                <header><PieceFace piece={at.piece} size={52} /><div><h2 id={`c-${c.id}`}>{c.name}</h2><small>{c.note}</small></div><span className="num">{n}/{c.lessons.length}</span></header>
                {lesson?.course.id === c.id && <CoachTip coach={c.coach}>{t.lessons.length ? <>Welcome back. <b>{lesson.name}</b> is next.</> : <>Let’s begin with <b>{lesson.name}</b>. It takes about two minutes.</>}</CoachTip>}
                <Path steps={steps} label={c.name} dense />
                <div className="unit-foot">{c.theme && <button className="btn" onClick={() => go('solve', c.theme)}><Icon name="target" />Practise with puzzles</button>}</div>
              </section>
            );
          })}</div>
          <JumpBack away={away} back={back} label="Back to your next lesson" />
          <div className="trail-foot"><div className="foot-row">
            <button className="btn listbtn" onClick={() => setList(true)} aria-label="All courses"><Icon name="list" size={26} /></button>
            {lesson ? <button className="btn primary big" onClick={() => go('lesson', lesson.id)}>{t.lessons.length ? 'Continue' : 'Start'}: {lesson.name}</button> : <button className="btn primary big" onClick={() => go('endgames')}>All lessons done. Try the endgames</button>}
          </div></div>
        </section>
        <div className="journey-side">
          <LearnBar />
          <div className="modes">
            <Tile icon="play" name="Endgame practice" note={`${solved} of ${DRILLS.length} solved against the engine`} to="endgames" />
            <Tile icon="target" name="Practise a theme" note="Forks, pins, mates and more" to="puzzles" />
            <Tile icon="coach" name="Coaches" note="Advice from your own games" to="coaches" />
          </div>
        </div>
      </div>
      <Dialog open={list} onClose={() => setList(false)} title="Courses">
        <ul className="jumplist">{COURSES.map((c, ci) => { const n = c.lessons.filter((l) => t.lessons.includes(l.id)).length; return (
          <li key={c.id}><button className={`zone-${zoneAt(ci).id}`} onClick={() => { setList(false); document.getElementById(`unit-${c.id}`)?.scrollIntoView({ block: 'start' }); }}>
            <img src={`scenery/tile-${zoneAt(ci).id}.webp`} width={56} height={56} alt="" /><span><b>{c.name}</b><small>{c.note}</small></span><span className="num">{n}/{c.lessons.length}</span></button></li>); })}</ul>
      </Dialog>
    </main>
  );
}

const WORD = ['', 'Easy', 'Medium', 'Hard'];
export function Endgames() {
  const { drills } = training.use();
  return (
    <main className="page" id="main">
      <header className="page-head"><h1>Endgame practice</h1><button className="btn" onClick={() => go('solve', 'endgame')}><Icon name="puzzle" />Endgame puzzles</button></header>
      <p className="lead">Play these out against full-strength Stockfish. Every one can be done.</p>
      <div className="tiles big">{DRILLS.map((d) => <Tile key={d.id} piece={d.piece} tag={`${WORD[d.level]}, ${d.goal === 'hold' ? 'hold the draw' : d.goal === 'promote' ? 'promote' : 'checkmate'}`} name={d.name} note={d.note} to="drill" param={d.id} done={drills.includes(d.id)} />)}</div>
    </main>
  );
}
