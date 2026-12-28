import { useState } from 'react';
import { Icon } from '../components/Icon';
import { NameFields } from '../components/NameFields';
import { PersonFace } from '../components/BotFace';
import { go } from '../lib/route';
import { cleanName, profile, removeOpponent, saveOpponent, shownName } from '../lib/profile';
import { startGame, useGames } from '../lib/state';
import type { GameRecord } from '../lib/types';
import { TimeControl } from '../components/TimeControl';

/** Your wins, draws and losses against someone, from games where the names match. */
function score(games: GameRecord[], me: string, them: string): [number, number, number] {
  const out: [number, number, number] = [0, 0, 0], a = me.toLowerCase(), b = them.toLowerCase();
  for (const g of games) {
    if (g.you || g.result === '*') continue;
    const w = g.white.toLowerCase(), k = g.black.toLowerCase();
    const mine = w === a && k === b ? '1-0' : k === a && w === b ? '0-1' : null;
    if (mine) out[g.result === '1/2-1/2' ? 1 : g.result === mine ? 0 : 2]++;
  }
  return out;
}

export function Friend() {
  const { name, opponents } = profile.use(), { games } = useGames();
  const [tc, setTc] = useState('none'), [names, setNames] = useState({ w: name, b: opponents[0] ?? '' });
  const me = cleanName(name);
  const start = () => {
    const w = cleanName(names.w), b = cleanName(names.b);
    saveOpponent(w); saveOpponent(b);
    startGame({ mode: 'pass', level: 1, you: 'w', tc, names: { w, b } }); go('game');
  };
  return (
    <main className="page friend" id="main">
      <h1>Play a friend</h1>
      <div className="friend-grid">
        <section className="card"><h2>On this screen</h2><p>Share one device and pass it after each move.</p>
          <NameFields names={names} onChange={setNames} />
          <div className="tcline"><span>Clock</span><TimeControl tc={tc} onTc={setTc} /></div>
          <button className="btn primary big" onClick={start}><Icon name="swap" />Pass and play</button></section>
        <section className="card"><h2>Local opponents</h2>
          {opponents.length ? <ul className="rivals">{opponents.map((o) => {
            const [w, d, l] = score(games ?? [], me || 'White', o);
            return <li key={o}><button className="rival" onClick={() => setNames({ w: me, b: o })}><PersonFace initial={o[0]} tone="b" /><span><b>{o}</b><small className="num">{me && w + d + l ? `${shownName('You')}: ${w} won, ${d} drawn, ${l} lost` : 'Tap to play them'}</small></span></button>
              <button className="iconbtn" aria-label={`Remove ${o}`} onClick={() => removeOpponent(o)}><Icon name="close" /></button></li>;
          })}</ul> : <p className="empty-note">People you play on this device are saved here.</p>}
          {!me && <button className="btn" onClick={() => go('preferences')}>Add your name to keep scores</button>}
          <p className="hint-text">Online rooms with a code need a game server, which is not ready yet.</p></section>
      </div>
    </main>
  );
}
