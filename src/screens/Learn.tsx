import { useEffect, useRef } from 'react';
import { Path, type Step } from '../components/Path';
import { BotFace } from '../components/BotFace';
import { Icon } from '../components/Icon';
import { LearnBar, Tile } from '../components/Train';
import { BOTS } from '../lib/bots';
import { COURSES, DRILLS } from '../lib/lessons';
import { go } from '../lib/route';
import { zoneAt } from '../lib/zones';
import { training, usePlan } from '../lib/training';

export function Learn() {
  const { t, lesson } = usePlan(), solved = DRILLS.filter((d) => t.drills.includes(d.id)).length, box = useRef<HTMLDivElement>(null);
  useEffect(() => { const b = box.current, c = b?.querySelector<HTMLElement>('.now'); if (b && c && t.lessons.length) b.scrollTop += c.getBoundingClientRect().top - b.getBoundingClientRect().top - b.clientHeight / 3; }, []);
  return (
    <main className="page journey" id="main">
      <header className="page-head"><h1>Learn</h1></header>
      <div className="journey-grid">
        <section className="trail learn-trail" aria-label="Your lesson path">
          <div className="trail-scroll" ref={box}>{COURSES.map((c, ci) => {
            const n = c.lessons.filter((l) => t.lessons.includes(l.id)).length;
            const steps: Step[] = c.lessons.map((l, i) => ({ key: l.id, zone: zoneAt(ci).id, mark: i + 1, name: l.name, state: t.lessons.includes(l.id) ? 'done' : l.id === lesson?.id ? 'now' : 'todo', flag: l.id === lesson?.id ? 'Next' : undefined, onClick: () => go('lesson', l.id) }));
            return (
              <section key={c.id} className={`unit zone-${zoneAt(ci).id}`} aria-labelledby={`c-${c.id}`}>
                <header><BotFace bot={BOTS[c.coach - 1]} size={52} /><div><h2 id={`c-${c.id}`}>{c.name}</h2><small>{c.note}</small></div><span className="num">{n}/{c.lessons.length}</span></header>
                <Path steps={steps} label={c.name} dense />
                {c.theme && <button className="btn" onClick={() => go('solve', c.theme)}><Icon name="target" />Practise with puzzles</button>}
              </section>
            );
          })}</div>
          {lesson && <div className="trail-foot"><button className="btn primary big" onClick={() => go('lesson', lesson.id)}>{t.lessons.length ? 'Continue' : 'Start'}: {lesson.name}</button></div>}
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
      <div className="tiles big">{DRILLS.map((d) => <Tile key={d.id} icon={d.goal === 'hold' ? 'draw' : d.goal === 'promote' ? 'flag' : 'play'} tag={`${WORD[d.level]}, ${d.goal === 'hold' ? 'hold the draw' : d.goal === 'promote' ? 'promote' : 'checkmate'}`} name={d.name} note={d.note} to="drill" param={d.id} done={drills.includes(d.id)} />)}</div>
    </main>
  );
}
