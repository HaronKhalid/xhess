import { BotFace } from '../components/BotFace';
import { Icon } from '../components/Icon';
import { LearnBar, Tile } from '../components/Train';
import { BOTS } from '../lib/bots';
import { COURSES, DRILLS } from '../lib/lessons';
import { go } from '../lib/route';
import { training, usePlan } from '../lib/training';

export function Learn() {
  const { t, lesson } = usePlan(), solved = DRILLS.filter((d) => t.drills.includes(d.id)).length;
  return (
    <main className="page" id="main">
      <header className="page-head"><h1>Learn</h1>{lesson && <button className="btn primary" onClick={() => go('lesson', lesson.id)}>{t.lessons.length ? 'Continue' : 'Start'}: {lesson.name}</button>}</header>
      <LearnBar />
      <div className="tiles big">
        <Tile icon="play" name="Endgame practice" note={`${solved} of ${DRILLS.length} solved against the engine`} to="endgames" />
        <Tile icon="target" name="Practise a theme" note="Forks, pins, mates and more" to="puzzles" />
        <Tile icon="coach" name="Coaches" note="Advice from your own games" to="coaches" />
      </div>
      <h2>Courses</h2>
      <div className="courses">{COURSES.map((c) => {
        const n = c.lessons.filter((l) => t.lessons.includes(l.id)).length;
        return (
          <section key={c.id} className="card course" aria-labelledby={`c-${c.id}`}>
            <header><BotFace bot={BOTS[c.coach - 1]} size={52} /><div><h3 id={`c-${c.id}`}>{c.name}</h3><small>{c.note}</small></div><span className="num dim">{n}/{c.lessons.length}</span></header>
            <div className="track" aria-hidden="true"><i className="hot" style={{ width: `${(n / c.lessons.length) * 100}%` }} /></div>
            <ul>{c.lessons.map((l) => { const done = t.lessons.includes(l.id); return <li key={l.id}><button onClick={() => go('lesson', l.id)}><span className={`mark${done ? ' on' : ''}`} role="img" aria-label={done ? 'Finished' : 'Not finished'}>{done && <Icon name="check" size={14} />}</span><span>{l.name}</span><Icon name="next" size={16} /></button></li>; })}</ul>
            {c.theme && <button className="btn" onClick={() => go('solve', c.theme)}><Icon name="target" />Practise with puzzles</button>}
          </section>
        );
      })}</div>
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
