import { useMemo } from 'react';
import { Icon } from '../components/Icon';
import { RatingLine } from '../components/RatingLine';
import { StatTiles } from '../components/StatTiles';
import { Recommended } from '../components/Train';
import { longestStreak } from '../lib/achievements';
import { awards, useAwards } from '../lib/awards';
import { daily, dailyStreak } from '../lib/daily';
import { LESSONS } from '../lib/lessons';
import { go } from '../lib/route';
import { puzzleStats } from '../lib/state';
import { dayKey, dayStreak, training } from '../lib/training';
import { plural } from '../lib/words';

/** The last `weeks` weeks as day keys, starting on a Monday and ending this week. */
function calendar(weeks: number): (string | null)[] {
  const now = new Date(), monday = (now.getDay() + 6) % 7;
  return Array.from({ length: weeks * 7 }, (_, i) => {
    const back = (weeks - 1) * 7 + monday - i;
    return back < 0 ? null : dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - back, 12));
  });
}
const shade = (n: number) => (!n ? 0 : n < 3 ? 1 : n < 6 ? 2 : 3);
const GROUPS = ['Games', 'Puzzles', 'Learning', 'Habit'] as const;

export function Progress() {
  const t = training.use(), p = puzzleStats.use(), d = daily.use(), list = useAwards(), { got } = awards.use();
  const points = useMemo(() => p.history.map(([date, rating]) => ({ date, rating })), [p.history]);
  const earned = list?.filter((a) => a.value >= a.goal).length ?? 0;
  const next = list?.filter((a) => a.value < a.goal).sort((a, b) => b.value / b.goal - a.value / a.goal)[0];
  return (
    <main className="page progress" id="main">
      <header className="page-head"><h1>Your progress</h1><button className="btn" onClick={() => go('insights')}><Icon name="insights" />Game stats</button></header>
      <StatTiles />
      <Recommended />
      <div className="cards">
        <section className="card wide"><h2>Activity</h2>
          <div className="heat" role="img" aria-label={`${plural(Object.keys(t.days).length, 'day')} with training or a finished game. Current streak ${dayStreak(t.days)}, longest ${longestStreak(t.days)}.`}>{calendar(16).map((k, i) => <i key={k ?? i} className={k ? `s${shade(t.days[k] ?? 0)}` : 'none'} title={k ? `${k}: ${t.days[k] ?? 0}` : undefined} />)}</div>
          <p className="num note-line">Streak {dayStreak(t.days)}, longest {longestStreak(t.days)}. {t.lessons.length} of {LESSONS.length} lessons done, {plural(p.done.length, 'puzzle')} solved.</p></section>
        <section className="card wide"><h2>Puzzle rating</h2>
          {points.length > 1 ? <><p className="bigrating"><b className="num">{p.rating}</b><span className="num">highest {Math.max(...points.map((x) => x.rating))}</span></p><RatingLine points={points} /></> : <p className="note-line">Solve a few rated puzzles and your rating line starts here.</p>}
          <button className="btn" onClick={() => go('solve')}>Solve puzzles</button></section>
        <section className="card wide"><h2>Daily puzzles</h2>
          <div className="heat days" role="img" aria-label={`${Object.keys(d.solved).length} daily puzzles solved. Current streak ${dailyStreak()}.`}>{calendar(5).map((k, i) => <i key={k ?? i} className={k ? (d.solved[k] ? 's3' : 's0') : 'none'} title={k ?? undefined}>{k ? Number(k.slice(8)) : ''}</i>)}</div>
          <p className="num note-line">Streak {dailyStreak()}, longest {longestStreak(d.solved)}.</p>
          <button className="btn" onClick={() => go('daily')}>Today’s puzzle</button></section>
      </div>
      <section aria-labelledby="awards-h" className="awards-sec">
        <h2 id="awards-h">Achievements</h2>
        {list && <p className="num dim">{earned} of {list.length} earned{next ? `. Closest: ${next.name}, ${next.value} of ${next.goal}` : ''}</p>}
        {list && GROUPS.map((group) => <div key={group}><h3>{group}</h3><ul className="awards">{list.filter((a) => a.group === group).map((a) => {
          const done = a.value >= a.goal;
          return <li key={a.id} className={done ? 'done' : ''}><Icon name={done ? 'trophy' : 'target'} size={28} /><div><b>{a.name}</b><small>{a.note}</small>
            {done ? <small className="num">Earned{got[a.id] ? ` ${new Date(got[a.id]).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}` : ''}</small>
              : <><span className="track" aria-hidden="true"><i className="hot" style={{ width: `${(a.value / a.goal) * 100}%` }} /></span><small className="num">{a.value} of {a.goal}</small></>}</div></li>;
        })}</ul></div>)}
      </section>
    </main>
  );
}
