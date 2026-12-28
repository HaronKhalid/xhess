import { useState } from 'react';
import { BotFace } from '../components/BotFace';
import { outcomeFor, when } from '../components/GameRow';
import { Icon } from '../components/Icon';
import { BOTS } from '../lib/bots';
import { go } from '../lib/route';
import { useGames } from '../lib/state';
import { training, type RunMode } from '../lib/training';

const MODES: [RunMode, string][] = [['3', '3 min'], ['5', '5 min'], ['survival', 'Survival'], ['battle', 'Battle']];
export function Leaders() {
  const { runs } = training.use(), { games } = useGames(), [mode, setMode] = useState<RunMode>('3');
  const top = runs.filter((r) => r.mode === mode).sort((a, b) => b.score - a.score || a.date - b.date).slice(0, 10);
  return (
    <main className="page" id="main">
      <header className="page-head"><h1>Leaderboard</h1></header>
      <p className="lead">Your records on this device. Comparing with players worldwide needs accounts, which Xhess doesn’t have yet.</p>
      <div className="cards">
        <section className="card"><h2>Best runs</h2>
          <div className="seg" role="group" aria-label="Mode">{MODES.map(([id, n]) => <button key={id} aria-pressed={mode === id} onClick={() => setMode(id)}>{n}</button>)}</div>
          {top.length ? <ol className="ranks">{top.map((r, i) => <li key={r.date}><span className="num dim">{i + 1}</span><b className="num">{r.score}</b><span>{r.mode === 'battle' ? `${r.score > r.botScore! ? 'Beat' : r.score === r.botScore ? 'Tied' : 'Lost to'} ${BOTS[r.level! - 1].name}, ${r.score}–${r.botScore}` : 'solved'}</span><small>{when(r.date)}</small></li>)}</ol>
            : <p className="empty-note">No runs yet in this mode.</p>}
          <button className="btn primary" onClick={() => go(mode === 'battle' ? 'battle' : 'rush')}>{mode === 'battle' ? 'Start a battle' : 'Start a rush'}</button></section>
        <section className="card"><h2>Bot ladder</h2><p className="dim">The first eight, and everyone else you have played.</p>
          <ol className="ladder">{BOTS.filter((b) => b.level <= 8 || (games ?? []).some((x) => x.botLevel === b.level && x.source === 'played')).map((b) => {
            const g = (games ?? []).filter((x) => x.botLevel === b.level && x.source === 'played').map(outcomeFor), n = (o: string) => g.filter((x) => x === o).length;
            return <li key={b.level}><BotFace bot={b} size={36} /><span><b>{b.name}</b><small className="num">{g.length ? `${n('win')} won, ${n('draw')} drawn, ${n('loss')} lost` : 'Not played yet'}</small></span>{n('win') > 0 && <span className="outcome win"><Icon name="trophy" size={16} />Beaten</span>}</li>;
          })}</ol>
          <button className="btn" onClick={() => go('play')}>Play a bot</button></section>
      </div>
    </main>
  );
}
