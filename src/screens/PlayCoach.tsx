import { useState } from 'react';
import { Board } from '../components/Board';
import { BotFace } from '../components/BotFace';
import { BOTS } from '../lib/bots';
import { COACH_LEVELS } from '../lib/coachplay';
import { go } from '../lib/route';
import { startGame } from '../lib/state';
import { START_FEN } from '../lib/tree';
import type { Color } from '../lib/types';
import { SidePicker } from './PlaySetup';

export function PlayCoach() {
  const [level, setLevel] = useState(2), [side, setSide] = useState<Color | 'random'>('w');
  const start = () => { startGame({ mode: 'bot', coach: true, level, you: side === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : side, tc: 'none' }); go('game'); };
  return (
    <main className="page playcoach" id="main">
      <h1>Play coach</h1>
      <div className="rv-say"><BotFace bot={BOTS[3]} size={72} mood="glad" /><p className="bubble">Let’s play a game and I’ll teach you along the way. Ask for a hint or undo whenever you like.</p></div>
      <div className="coach-board"><Board fen={START_FEN} orientation={side === 'b' ? 'b' : 'w'} coords={false} /></div>
      <fieldset className="choice"><legend>Your level</legend><div className="levels">{COACH_LEVELS.map((l) => <label key={l.level}><input type="radio" name="level" checked={level === l.level} onChange={() => setLevel(l.level)} /><span>{l.name}</span></label>)}</div></fieldset>
      <SidePicker side={side} onSide={setSide} />
      <button className="btn primary big" onClick={start}>Play</button>
    </main>
  );
}
