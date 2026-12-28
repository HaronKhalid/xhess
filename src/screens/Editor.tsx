import { useState } from 'react';
import { Board } from '../components/Board';
import { BotFace } from '../components/BotFace';
import { Icon } from '../components/Icon';
import { Piece, PIECE_NAME } from '../components/pieces';
import { BOTS, GROUPS } from '../lib/bots';
import { completeFen, fenProblem, possibleCastling, squareName, toCells, toPlacement } from '../lib/fen';
import { go } from '../lib/route';
import { analysis, settings, startGame } from '../lib/state';
import { createStore } from '../lib/store';
import { newTree, START_FEN } from '../lib/tree';
import type { PieceType } from '../lib/types';
import { useCopy } from './Analysis';

export const editor = createStore<{ fen: string }>('xhess.editor', { fen: START_FEN }, (s) => s.fen.split(' ').length === 6 && toCells(s.fen.split(' ')[0]).length === 64);
const EMPTY = '8/8/8/8/8/8/8/8';
const TOOLS = ['K', 'Q', 'R', 'B', 'N', 'P', 'k', 'q', 'r', 'b', 'n', 'p'];
const nameOf = (c: string) => `${c === c.toUpperCase() ? 'white' : 'black'} ${PIECE_NAME[c.toLowerCase() as PieceType]}`;

export function Editor() {
  const { fen } = editor.use(), look = settings.use();
  const [placement, turn, rights] = fen.split(' ');
  const cells = toCells(placement);
  const [tool, setTool] = useState('move'), [from, setFrom] = useState<number | null>(null), [flip, setFlip] = useState(false), [level, setLevel] = useState(3);
  const [typed, setTyped] = useState<string | null>(null);
  const [copied, copy] = useCopy();
  const allowed = possibleCastling(cells);
  const problem = fenProblem(fen);

  const write = (next: string[], side = turn, castle = rights) => {
    const can = possibleCastling(next), kept = [...'KQkq'].filter((r) => castle.includes(r) && can.includes(r)).join('');
    setTyped(null);
    editor.set({ fen: `${toPlacement(next)} ${side} ${kept || '-'} - 0 1` });
  };
  const tap = (i: number) => {
    const next = [...cells];
    if (tool === 'erase') next[i] = '';
    else if (tool !== 'move') next[i] = next[i] === tool ? '' : tool;
    else if (from === null) { if (next[i]) setFrom(i); return; }
    else { if (from !== i) { next[i] = next[from]; next[from] = ''; } setFrom(null); }
    write(next);
  };
  const load = () => {
    const full = completeFen(typed ?? fen);
    if (fenProblem(full)) return;
    editor.set({ fen: full }); setTyped(null);
  };
  const typedProblem = typed === null ? null : fenProblem(completeFen(typed));
  const analyse = () => { analysis.set({ tree: newTree(fen), current: 'n0', labels: {}, headers: {}, title: 'Set-up position', result: '*', flipped: flip }); go('analysis'); };
  const playIt = () => { startGame({ mode: 'bot', level, you: turn as 'w' | 'b', tc: 'none', startFen: fen }); go('game'); };
  const order = Array.from({ length: 64 }, (_, i) => (flip ? 63 - i : i));

  return (
    <main className="page editor" id="main">
      <header className="page-head"><button className="iconbtn" aria-label="Back" onClick={() => go('analysis')}><Icon name="prev" /></button><h1>Board editor</h1><button className="iconbtn" aria-label="Flip board" onClick={() => setFlip(!flip)}><Icon name="flip" /></button></header>
      <div className="split">
        <div className="split-board">
          <Board fen={fen} orientation={flip ? 'b' : 'w'} label="Position being set up">
            <div className="editgrid">{order.map((i) => <button key={i} aria-label={`${squareName(i)}, ${cells[i] ? nameOf(cells[i]) : 'empty'}`} aria-pressed={from === i || undefined} onClick={() => tap(i)} />)}</div>
          </Board>
        </div>
        <div className="split-side">
          <div className="palette" role="group" aria-label="What a tap does">
            {TOOLS.map((c) => <button key={c} aria-label={`Place ${nameOf(c)}`} aria-pressed={tool === c} onClick={() => { setTool(c); setFrom(null); }}><Piece type={c.toLowerCase() as PieceType} color={c === c.toUpperCase() ? 'w' : 'b'} set={look.pieces} style={look.style} /></button>)}
            <button className="word" aria-pressed={tool === 'move'} onClick={() => setTool('move')}><Icon name="swap" />Move</button>
            <button className="word" aria-pressed={tool === 'erase'} onClick={() => { setTool('erase'); setFrom(null); }}><Icon name="close" />Erase</button>
          </div>
          <div className="two"><button className="btn" onClick={() => write(toCells(START_FEN.split(' ')[0]), 'w', 'KQkq')}>Start position</button><button className="btn" onClick={() => write(toCells(EMPTY), 'w', '-')}>Empty board</button></div>
          <fieldset className="choice"><legend>To move</legend><div className="seg">{([['w', 'White'], ['b', 'Black']] as const).map(([v, t]) => <label key={v}><input type="radio" name="turn" checked={turn === v} onChange={() => write(cells, v)} /><span>{t}</span></label>)}</div></fieldset>
          <fieldset className="choice"><legend>Castling</legend><div className="checks">{([['K', 'White short'], ['Q', 'White long'], ['k', 'Black short'], ['q', 'Black long']] as const).map(([r, t]) => <label key={r}><input type="checkbox" checked={rights.includes(r)} disabled={!allowed.includes(r)} onChange={(e) => write(cells, turn, e.target.checked ? rights + r : rights.replace(r, ''))} />{t}</label>)}</div></fieldset>
          <label className="field" htmlFor="fen-in"><span>FEN</span><input id="fen-in" className="num" value={typed ?? fen} spellCheck={false} autoCapitalize="off" aria-invalid={!!typedProblem} onChange={(e) => setTyped(e.target.value)} /></label>
          {typed !== null && <p className={typedProblem ? 'field-error' : 'field-ok'} role="status">{typedProblem ?? 'Looks good.'}</p>}
          <div className="two"><button className="btn" disabled={typed === null || !!typedProblem} onClick={load}>Load FEN</button><button className="btn" onClick={() => copy(fen, 'fen')}><Icon name={copied === 'fen' ? 'check' : 'copy'} />{copied === 'fen' ? 'Copied' : 'Copy FEN'}</button></div>
          {problem && <p className="field-error" role="alert">{problem}</p>}
          <button className="btn primary big" disabled={!!problem} onClick={analyse}><Icon name="analyse" />Analyse this position</button>
          <div className="playfrom">
            <span className="tile-art"><BotFace bot={BOTS[level - 1]} size={44} /></span>
            <label className="select"><span className="sr">Opponent</span><select value={level} onChange={(e) => setLevel(Number(e.target.value))}>{GROUPS.map((g) => <optgroup key={g} label={g}>{BOTS.filter((b) => b.group === g).map((b) => <option key={b.level} value={b.level}>{b.name}, {b.rating}</option>)}</optgroup>)}</select><Icon name="down" size={18} /></label>
            <button className="btn" disabled={!!problem} onClick={playIt}>Play from here</button>
          </div>
          <p className="hint-text">You play the side to move. Games from a set-up position don’t count towards your rating.</p>
        </div>
      </div>
    </main>
  );
}
