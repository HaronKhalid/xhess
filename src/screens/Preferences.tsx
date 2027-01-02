import { useState } from 'react';
import { applyBackup, makeBackup, readBackup, wipeData } from '../lib/backup';
import { download } from '../lib/download';
import { speak, stopVoice } from '../lib/voice';
import { NAME_MAX, profile } from '../lib/profile';
import { PersonFace } from '../components/BotFace';
import { go } from '../lib/route';
import { Board } from '../components/Board';
import { Dialog } from '../components/Dialog';
import { Icon } from '../components/Icon';
import { Piece, PIECE_SETS } from '../components/pieces';
import { play } from '../lib/sound';
import { BOARDS, settings, type Settings } from '../lib/state';

function Toggle({ id, name, note, on, set }: { id: string; name: string; note?: string; on: boolean; set: (v: boolean) => void }) {
  return <div className="setrow"><span id={id}><b>{name}</b>{note && <small>{note}</small>}</span><button role="switch" aria-checked={on} aria-labelledby={id} className="switch" onClick={() => set(!on)}><i /></button></div>;
}
function Seg<K extends keyof Settings>({ k, name, opts }: { k: K; name: string; opts: [Settings[K], string][] }) {
  const s = settings.use();
  return <fieldset className="choice"><legend>{name}</legend><div className="seg">{opts.map(([v, t]) => <label key={String(v)}><input type="radio" name={k} checked={s[k] === v} onChange={() => settings.set({ [k]: v } as Partial<Settings>)} /><span>{t}</span></label>)}</div></fieldset>;
}
const A = 'r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4', B = 'r1bqkb1r/pppp1ppp/2n2n2/4p1N1/2B1P3/8/PPPP1PPP/RNBQK2R b KQkq - 5 4';
export function Preferences() {
  const s = settings.use(), who = profile.use();
  const [demo, setDemo] = useState(false), [ask, setAsk] = useState(false);
  const [found, setFound] = useState<ReturnType<typeof readBackup> | null>(null), [failed, setFailed] = useState('');
  const open = async (file?: File) => { setFailed(''); if (!file) return; try { setFound(readBackup(await file.text())); } catch (e) { setFailed((e as Error).message); } };
  const restoreIt = async () => { try { await applyBackup(found!); location.reload(); } catch { setFound(null); setFailed('Your browser wouldn’t store the backup. Nothing was changed if storage is blocked or full.'); } };
  return (
    <main className="page prefs" id="main">
      <h1>Settings</h1>
      <div className="prefs-grid">
        <div className="prefs-preview"><Board fen={demo ? B : A} lastMove={demo ? 'f3g5' : 'g8f6'} label="Preview of your board" /><button className="btn" onClick={() => { setDemo(!demo); play('move'); }}>Try a move</button></div>
        <div className="prefs-list">
          <section className="profile"><PersonFace initial={(who.name.trim() || 'You')[0].toUpperCase()} size={56} tone="you" />
            <label className="field" htmlFor="my-name"><span>Your name</span><input id="my-name" value={who.name} maxLength={NAME_MAX} placeholder="You" autoComplete="nickname" onChange={(e) => profile.set({ name: e.target.value })} /></label></section>
          <Seg k="theme" name="Theme" opts={[['dark', 'Dark'], ['light', 'Light'], ['device', 'Match device']]} />
          {([['Board with a frame', false], ['Flat board', true]] as const).map(([name, flat]) => <fieldset key={name} className="choice"><legend>{name}</legend><div className={`swatches${flat ? ' four' : ''}`}>{BOARDS.filter((b) => !!b.flat === flat).map((b) => <label key={b.id}><input type="radio" name="board" checked={s.board === b.id} onChange={() => settings.set({ board: b.id })} /><span><i className="sw" data-board={b.id} />{b.name}</span></label>)}</div></fieldset>)}
          <Seg k="style" name="Piece style" opts={[['2d', '2D'], ['3d', '3D']]} />
          <fieldset className="choice"><legend>Piece set</legend><div className="swatches sets">{PIECE_SETS.map((p) => <label key={p.id}><input type="radio" name="pieces" checked={s.pieces === p.id} onChange={() => settings.set({ pieces: p.id })} /><span><i className="pcs"><em><Piece type="n" color="w" set={p.id} style={s.style} /></em><em><Piece type="k" color="b" set={p.id} style={s.style} /></em></i>{p.name}<small>{p.note[s.style === '2d' ? 0 : 1]}</small></span></label>)}</div></fieldset>
          <Seg k="speed" name="Piece movement" opts={[['off', 'Off'], ['fast', 'Fast'], ['normal', 'Normal'], ['slow', 'Slow']]} />
          <div className="setgroup">
            <Toggle id="p-voice" name="Voice" note="Lessons, the coach and your welcome are read aloud" on={s.voice} set={(v) => { stopVoice(); settings.set({ voice: v }); if (v) speak(['Hello! I will read your lessons to you.']); }} />
            <Toggle id="p-sound" name="Sounds" note="Moves, checks and results" on={s.sound} set={(v) => { settings.set({ sound: v }); if (v) play('move'); }} />
            <Toggle id="p-coords" name="Coordinates" note="Letters and numbers along the edge" on={s.coords === 'inside'} set={(v) => settings.set({ coords: v ? 'inside' : 'off' })} />
            <Toggle id="p-dots" name="Show legal moves" note="Dots and capture rings" on={s.dots} set={(v) => settings.set({ dots: v })} />
          </div>
          <section className="keys"><h2>Keyboard</h2><dl><div><dt><kbd>←</kbd> <kbd>→</kbd></dt><dd>Step through moves</dd></div><div><dt><kbd>F</kbd></dt><dd>Flip the board</dd></div><div><dt><kbd>Enter</kbd></dt><dd>On the board, choose squares with the arrow keys</dd></div></dl></section>
          <section className="keys"><h2>Your data</h2><p>Games, ratings and settings stay in this browser. Save a backup to keep them safe or move them to another device.</p>
            <div className="row-acts"><button className="btn" onClick={async () => download(`xhess-backup-${new Date().toISOString().slice(0, 10)}.json`, await makeBackup(), 'application/json')}><Icon name="copy" />Save a backup</button><label className="btn filebtn"><Icon name="import" />Restore a backup<input type="file" accept=".json,application/json" onChange={(e) => { void open(e.target.files?.[0]); e.target.value = ''; }} /></label><button className="btn" onClick={() => setAsk(true)}>Clear my data</button></div>
            <p className="field-error" role="alert">{failed}</p></section>
          <p className="hint-text">All piece sets were drawn and sculpted for Xhess. Analysis by Stockfish 19 (GPLv3), through Stockfish.js. Puzzles and opening names from Lichess (CC0). <button className="textbtn" onClick={() => go('licences')}>Licences</button></p>
        </div>
      </div>
      <Dialog open={ask} onClose={() => setAsk(false)} title="Clear your data?"><p>This removes every game, puzzle result, lesson and record from this browser. It can’t be undone.</p><div className="dialog-acts"><button className="btn" onClick={() => setAsk(false)}>Keep them</button><button className="btn danger" onClick={async () => { await wipeData(); location.reload(); }}>Clear everything</button></div></Dialog>
      <Dialog open={!!found} onClose={() => setFound(null)} title="Restore this backup?"><p>{found?.games.length} {found?.games.length === 1 ? 'game is' : 'games are'} added to the ones here. Ratings, progress and settings are replaced by the backup’s.{found?.skipped ? ` ${found.skipped} damaged ${found.skipped === 1 ? 'game is' : 'games are'} left out.` : ''}</p><div className="dialog-acts"><button className="btn" onClick={() => setFound(null)}>Cancel</button><button className="btn primary" onClick={restoreIt}>Restore</button></div></Dialog>
    </main>
  );
}
