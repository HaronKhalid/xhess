import { useState } from 'react';
import { Icon } from '../components/Icon';
import { go } from '../lib/route';
import { startGame } from '../lib/state';
import { TimePicker } from './PlaySetup';

export function Friend() {
  const [tc, setTc] = useState('none');
  return (
    <main className="page friend" id="main">
      <h1>Play a friend</h1>
      <div className="friend-grid">
        <section className="card"><h2>On this screen</h2><p>Share one device and pass it after each move.</p><TimePicker tc={tc} onTc={setTc} />
          <button className="btn primary big" onClick={() => { startGame({ mode: 'pass', level: 1, you: 'w', tc }); go('game'); }}><Icon name="swap" />Pass and play</button></section>
        <section className="card"><h2>Online, with a code</h2><p>Rooms you can share with a friend are not ready yet. They need a game server, which is the next big step for Xhess.</p></section>
      </div>
    </main>
  );
}
