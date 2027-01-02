import type { ReactNode } from 'react';
import { BOTS } from '../lib/bots';
import { LESSONS } from '../lib/lessons';
import { go, type Route } from '../lib/route';
import { THEMES } from '../lib/themes';
import { daily } from '../lib/daily';
import { reviewing } from '../lib/state';
import { bestOf, DAY_GOAL, dayKey, dayStreak, training, usePlan } from '../lib/training';
import type { PieceType } from '../lib/types';
import { BotFace, PieceFace } from './BotFace';
import { Icon } from './Icon';

export function Tile({ icon, piece, level, name, note, tag, to, param, done }: { icon?: string; piece?: PieceType; level?: number; name: string; note: ReactNode; tag?: string; to: Route; param?: string; done?: boolean }) {
  return (
    <button className={`tile${done ? ' done' : ''}`} onClick={() => go(to, param)}>
      <span className="tile-art">{level ? <BotFace bot={BOTS[level - 1]} size={44} /> : piece ? <PieceFace piece={piece} size={44} /> : <Icon name={icon!} size={26} />}</span>
      <span className="tile-text">{tag && <em>{tag}</em>}<b>{name}</b><small>{note}</small></span>
      {done && <span className="tick" aria-label="Done"><Icon name="check" size={16} /></span>}
    </button>
  );
}

/** Lessons finished, today's goal and the day streak. */
export function LearnBar() {
  const t = training.use(), done = LESSONS.filter((l) => t.lessons.includes(l.id)).length, today = t.days[dayKey()] ?? 0, streak = dayStreak(t.days);
  const pct = Math.round((done / LESSONS.length) * 100);
  return (
    <section className="learnbar" aria-label="Your learning">
      <div className="lb-main"><div className="bar-h"><span>Lessons</span><span className="num">{done} of {LESSONS.length}</span></div>
        <div className="track" role="progressbar" aria-label="Lessons finished" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}><i className="hot" style={{ width: pct + '%' }} /></div></div>
      <div className="lb-day"><span className="goal" role="img" aria-label={`${Math.min(today, DAY_GOAL)} of ${DAY_GOAL} done today`}>{Array.from({ length: DAY_GOAL }, (_, i) => <i key={i} className={i < today ? 'on' : ''} />)}</span><span>{today >= DAY_GOAL ? 'Daily goal met' : 'Today’s goal'}</span></div>
      <div className="lb-day"><b className="num"><Icon name="flame" size={22} />{streak}</b><span>day streak</span></div>
    </section>
  );
}

export function Recommended() {
  const { t, p, mistake, lesson, drill, weak, unreviewed } = usePlan();
  const theme = mistake?.theme ?? weak, rush = bestOf(t.runs, '3'), today = !!daily.use().solved[dayKey()];
  return (
    <section className="recommend" aria-labelledby="rec-h">
      <h2 id="rec-h">Recommended for you</h2>
      <div className="tiles strip">
        {!today && <Tile icon="target" tag="Today" name="Daily puzzle" note="Keep your streak going" to="daily" />}
        {unreviewed && <button className="tile" onClick={() => { reviewing.set({ id: unreviewed.id, ply: 0 }); go('review'); }}><span className="tile-art"><Icon name="insights" size={26} /></span><span className="tile-text"><em>Review</em><b>Your last game</b><small>Find the move that mattered</small></span></button>}
        {lesson && <Tile icon="learn" tag="Next lesson" name={lesson.name} note={lesson.course.name} to="lesson" param={lesson.id} />}
        <Tile icon="puzzle" tag="Puzzles" name="Your level" note={`Rated ${p.rating}`} to="solve" />
        {theme && <Tile icon="target" tag="Weak spot" name={THEMES[theme]} note={mistake ? `From your games: ${mistake.name.toLowerCase()}` : 'You miss these most'} to="solve" param={theme} />}
        <Tile icon="bolt" tag="Puzzle rush" name="Three minutes" note={rush ? `Your best is ${rush}` : 'How many can you solve?'} to="rush" />
        <Tile icon="swords" tag="Puzzle battle" name="Race a bot" note="Same clock, most solved wins" to="battle" />
        {drill && <Tile piece={drill.piece} tag="Endgame" name={drill.name} note={drill.note} to="drill" param={drill.id} />}
        <Tile icon="coach" tag="Coaches" name="Ask a coach" note={unreviewed ? 'You have a game to review' : 'Advice from your own play'} to="coaches" />
        <Tile icon="trophy" tag="Leaderboard" name="Your records" note="Best runs and bot ladder" to="leaders" />
      </div>
    </section>
  );
}
