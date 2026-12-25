import { useState } from 'react';
import { Board } from '../components/Board';
import { Dialog } from '../components/Dialog';
import { Piece, PIECE_SETS } from '../components/pieces';
import { play } from '../lib/sound';
import { training } from '../lib/training';
import { clearGames } from '../lib/db';
import { BOARDS, puzzleStats, settings, type Settings } from '../lib/state';

function Toggle({ id, name, note, on, set }: { id: string; name: string; note?: string; on: boolean; set: (v: boolean) => void }) {
  return <div className="setrow"><span id={id}><b>{name}</b>{note && <small>{note}</small>}</span><button role="switch" aria-checked={on} aria-labelledby={id} className="switch" onClick={() => set(!on)}><i /></button></div>;
}
function Seg<K extends keyof Settings>({ k, name, opts }: { k: K; name: string; opts: [Settings[K], string][] }) {
  const s = settings.use();
  return <fieldset className="choice"><legend>{name}</legend><div className="seg">{opts.map(([v, t]) => <label key={String(v)}><input type="radio" name={k} checked={s[k] === v} onChange={() => settings.set({ [k]: v } as Partial<Settings>)} /><span>{t}</span></label>)}</div></fieldset>;
}
const A = 'r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4', B = 'r1bqkb1r/pppp1ppp/2n2n2/4p1N1/2B1P3/8/PPPP1PPP/RNBQK2R b KQkq - 5 4';
export function Preferences() {
  const s = settings.use();
  const [demo, setDemo] = useState(false), [ask, setAsk] = useState(false);
  return (
    <main className="page prefs" id="main">
      <h1>Settings</h1>
      <div className="prefs-grid">
        <div className="prefs-preview"><Board fen={demo ? B : A} lastMove={demo ? 'f3g5' : 'g8f6'} label="Preview of your board" /><button className="btn" onClick={() => { setDemo(!demo); play('move'); }}>Try a move</button></div>
        <div className="prefs-list">
          <Seg k="theme" name="Theme" opts={[['dark', 'Dark'], ['light', 'Light'], ['device', 'Match device']]} />
          <fieldset className="choice"><legend>Board</legend><div className="swatches">{BOARDS.map((b) => <label key={b.id}><input type="radio" name="board" checked={s.board === b.id} onChange={() => settings.set({ board: b.id })} /><span><i className="sw" data-board={b.id} />{b.name}</span></label>)}</div></fieldset>
          <Seg k="style" name="Piece style" opts={[['2d', '2D'], ['3d', '3D']]} />
          <fieldset className="choice"><legend>Piece set</legend><div className="swatches sets">{PIECE_SETS.map((p) => <label key={p.id}><input type="radio" name="pieces" checked={s.pieces === p.id} onChange={() => settings.set({ pieces: p.id })} /><span><i className="pcs"><em><Piece type="n" color="w" set={p.id} style={s.style} /></em><em><Piece type="k" color="b" set={p.id} style={s.style} /></em></i>{p.name}<small>{p.note[s.style === '2d' ? 0 : 1]}</small></span></label>)}</div></fieldset>
          <Seg k="speed" name="Piece movement" opts={[['off', 'Off'], ['fast', 'Fast'], ['normal', 'Normal'], ['slow', 'Slow']]} />
          <div className="setgroup">
            <Toggle id="p-sound" name="Sounds" note="Moves, checks and results" on={s.sound} set={(v) => { settings.set({ sound: v }); if (v) play('move'); }} />
            <Toggle id="p-coords" name="Coordinates" note="Letters and numbers along the edge" on={s.coords === 'inside'} set={(v) => settings.set({ coords: v ? 'inside' : 'off' })} />
            <Toggle id="p-dots" name="Show legal moves" note="Dots and capture rings" on={s.dots} set={(v) => settings.set({ dots: v })} />
          </div>
          <section className="keys"><h2>Keyboard</h2><dl><div><dt><kbd>←</kbd> <kbd>→</kbd></dt><dd>Step through moves</dd></div><div><dt><kbd>F</kbd></dt><dd>Flip the board</dd></div><div><dt><kbd>Enter</kbd></dt><dd>On the board, choose squares with the arrow keys</dd></div></dl></section>
          <section className="keys"><h2>Your data</h2><p>Games, ratings and settings stay in this browser.</p><div className="row-acts"><button className="btn" onClick={() => setAsk(true)}>Clear my data</button></div></section>
          <p className="hint-text">All piece sets were drawn and sculpted for Xhess. Analysis by Stockfish 19 (GPLv3), through Stockfish.js. Puzzles and opening names from Lichess (CC0).</p>
        </div>
      </div>
      <Dialog open={ask} onClose={() => setAsk(false)} title="Clear your data?"><p>This removes every game, puzzle result, lesson and record from this browser. It can’t be undone.</p><div className="dialog-acts"><button className="btn" onClick={() => setAsk(false)}>Keep them</button><button className="btn danger" onClick={() => { clearGames(); puzzleStats.set({ rating: 1200, streak: 0, best: 0, done: [], log: [], themes: {} }); training.set({ lessons: [], drills: [], runs: [], days: {} }); setAsk(false); }}>Clear everything</button></div></Dialog>
    </main>
  );
}
