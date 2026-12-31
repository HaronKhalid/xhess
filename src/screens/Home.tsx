import { useMemo } from 'react';
import { Board } from '../components/Board';
import { BotFace } from '../components/BotFace';
import { Icon } from '../components/Icon';
import { GameRow } from '../components/GameRow';
import { LoadError } from '../components/States';
import { StatTiles } from '../components/StatTiles';
import { daily, dailyStreak } from '../lib/daily';
import { dayKey } from '../lib/training';
import { PER_LEVEL, puzzleLevel } from '../lib/progress';
import { LearnBar, Recommended } from '../components/Train';
import { botById } from '../lib/bots';
import { profile } from '../lib/profile';
import { go, type Route } from '../lib/route';
import { live, puzzleStats, startGame, useGames } from '../lib/state';
import { treeFromMoves, mainline, newTree } from '../lib/tree';
import { analysis } from '../lib/state';
import { formatClock } from '../components/Clock';
import { opponentName } from './LiveGame';

export function Home() {
  const { game: g } = live.use();
  const { games, error, retry } = useGames();
  const p = puzzleStats.use();
  const solvedToday = !!daily.use().solved[dayKey()];
  const on = g && g.result === '*';
  const end = useMemo(() => { const l = g ? mainline(treeFromMoves(g.moves, g.startFen)) : []; return l[l.length - 1]; }, [g]);
  const turn = end?.fen.split(' ')[1], mine = g && (g.mode === 'pass' || turn === g.you);
  const last = games?.find((x) => x.you);
  const acts: { icon: string; name: string; note: string; to: Route; run?: () => void }[] = [
    { icon: 'play', name: 'Play the computer', note: 'Dozens of characters, from first-timer to full engine', to: 'play' },
    { icon: 'swap', name: 'Pass and play', note: 'Two people, one screen', to: 'game', run: () => startGame({ mode: 'pass', level: 1, you: 'w', tc: 'none', names: { w: profile.get().name.trim(), b: '' } }) },
    { icon: 'analyse', name: 'Analyse a position', note: 'Set up a line or paste a PGN', to: 'analysis', run: () => analysis.set({ tree: newTree(), current: 'n0', labels: {}, headers: {}, title: 'New analysis', result: '*' }) },
    { icon: 'puzzle', name: 'Solve puzzles', note: `Rated ${p.rating}, ${p.streak ? `${p.streak} in a row` : 'start a new streak'}`, to: 'puzzles' },
  ];
  return (
    <main className="page home" id="main">
      <StatTiles />
      <section className="hero">
        <button className="hero-board" onClick={() => go(g ? 'game' : 'play')} aria-label={on ? 'Continue your game' : 'Open the board'}>
          <Board fen={end?.fen ?? newTree().nodes.n0.fen} lastMove={end?.uci} orientation={g?.you ?? 'w'} coords={false} />
        </button>
        <div className="hero-side">
          <div className="hero-text">
            {on && g.mode === 'bot' && <BotFace bot={botById(g.level, g.rating)} size={64} mood={mine ? 'calm' : 'think'} />}
            <h1>{on ? (g.mode === 'pass' ? 'Your game is waiting' : mine ? `Your move against ${opponentName(g)}` : `${opponentName(g)} is about to move`) : 'The board is set'}</h1>
            <p className="num">{on ? `Move ${Math.floor(g.moves.length / 2) + 1}${g.clock.length ? `, ${formatClock(g.clock[g.clock.length - 1][g.you] - g.spent)} on your clock` : ', no clock'}` : 'Pick an opponent and play as many games as you like.'}</p>
            <button className="btn primary big" onClick={() => go(on ? 'game' : 'play')}>{on ? 'Continue game' : 'Play now'}</button>
          </div>
          <ul className="acts-list">{acts.map((a) => <li key={a.name}><button onClick={() => { a.run?.(); go(a.to); }}><Icon name={a.icon} size={26} /><span><b>{a.name}</b><small>{a.note}</small></span><Icon name="next" size={18} /></button></li>)}</ul>
        </div>
      </section>
      <section className="puzzle-card" aria-label="Puzzles">
        <div><h2><Icon name="puzzle" size={26} />Puzzles</h2><p className="num">Level {puzzleLevel(p.done.length).level}, rated {p.rating}</p>
          <div className="track" aria-hidden="true"><i style={{ width: `${(puzzleLevel(p.done.length).into / PER_LEVEL) * 100}%` }} /></div></div>
        <button className="btn" onClick={() => go('solve')}>Solve</button>
      </section>
      <button className="daily-card" onClick={() => go('daily')}><Icon name="target" size={28} /><span><b>Daily puzzle</b><small>{solvedToday ? 'Solved today' : 'A new one every day'}</small></span><em className="num"><Icon name="flame" size={18} />{dailyStreak()}</em></button>
      <button className="daily-card" onClick={() => go('progress')}><Icon name="trophy" size={28} /><span><b>Your progress</b><small>Activity, ratings and achievements</small></span><Icon name="next" size={18} /></button>
      <LearnBar />
      <Recommended />
      <section className="recent" aria-labelledby="recent-h">
        <header><h2 id="recent-h">Recent games</h2><button className="textbtn" onClick={() => go('library')}>See all{games ? ` ${games.length}` : ''}</button></header>
        {error ? <LoadError text={error} retry={retry} /> : !games ? <div className="rows">{[0, 1, 2].map((i) => <div key={i} className="skeleton rowsk" />)}</div>
          : last ? <div className="rows">{games.filter((x) => x.source !== 'classic').slice(0, 4).map((x) => <GameRow key={x.id} g={x} />)}</div> : <p className="empty-note">Your finished games will appear here.</p>}
      </section>
      <div className="playbar"><button className="btn primary big" onClick={() => go(on ? 'game' : 'play')}>{on ? 'Continue game' : 'Play'}</button></div>
    </main>
  );
}
