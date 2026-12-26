import { useMemo } from 'react';
import { Chess } from 'chess.js';
import { Board } from '../components/Board';
import { Icon } from '../components/Icon';
import { LoadError, Loading } from '../components/States';
import { choices, myMoves, type Book } from '../lib/explorer';
import { epd } from '../lib/review';
import { go } from '../lib/route';
import { play, soundFor } from '../lib/sound';
import { analysis, useFile, useGames, useOpenings } from '../lib/state';
import { createStore } from '../lib/store';
import { splitUci, treeFromMoves } from '../lib/tree';

export const explorer = createStore<{ moves: string[]; flipped: boolean }>('xhess.explorer', { moves: [], flipped: false }, (s) => { treeFromMoves(s.moves); return true; });

export function Explorer() {
  const { moves, flipped } = explorer.use(), book = useFile<Book>('explorer.json'), names = useOpenings(), { games } = useGames();
  const mine = useMemo(() => myMoves(games ?? []), [games]);
  const line = useMemo(() => {
    const c = new Chess(), sans: string[] = [];
    let name: [string, string] | undefined;
    for (const uci of moves) { sans.push(c.move(splitUci(uci)).san); name = names.data?.[epd(c.fen())] ?? name; }
    return { fen: c.fen(), sans, name };
  }, [moves, names.data]);
  const list = useMemo(() => (book.data && names.data ? choices(line.fen, book.data, names.data, mine) : []), [line.fen, book.data, names.data, mine]);
  const error = book.error || names.error;
  if (error) return <main className="page center" id="main"><LoadError text={error} retry={() => { book.retry(); names.retry(); }} /></main>;
  if (!book.data || !names.data) return <main className="page center" id="main"><Loading text="Opening the books" /></main>;
  const add = (uci: string) => { const c = new Chess(line.fen); try { const m = c.move(splitUci(uci)); play(soundFor(m.san)); explorer.set({ moves: [...moves, m.lan] }); } catch { /* not a legal move */ } };
  const analyse = () => { const tree = treeFromMoves(moves); analysis.set({ tree, current: 'n' + moves.length, labels: {}, headers: {}, title: line.name?.[1] ?? 'Opening', result: '*', flipped }); go('analysis'); };
  const top = Math.max(1, ...list.map((x) => x.lines));

  return (
    <main className="page explorer" id="main">
      <header className="page-head"><button className="iconbtn" aria-label="Back" onClick={() => go('analysis')}><Icon name="prev" /></button><h1>Opening explorer</h1><button className="iconbtn" aria-label="Flip board" onClick={() => explorer.set({ flipped: !flipped })}><Icon name="flip" /></button></header>
      <div className="split">
        <div className="split-board">
          <Board fen={line.fen} orientation={flipped ? 'b' : 'w'} movable="both" lastMove={moves[moves.length - 1]} onMove={add} />
        </div>
        <div className="split-side">
          <div className="opening-name">{line.name ? <><span className="eco num">{line.name[0]}</span>{line.name[1]}</> : moves.length ? 'No named opening' : 'Starting position'}</div>
          <p className="num dim line-text">{line.sans.length ? line.sans.map((s, i) => (i % 2 ? s : `${i / 2 + 1}. ${s}`)).join(' ') : 'Choose a first move.'}</p>
          <div className="two"><button className="btn" disabled={!moves.length} onClick={() => explorer.set({ moves: moves.slice(0, -1) })}><Icon name="undo" />Back one</button><button className="btn" disabled={!moves.length} onClick={() => explorer.set({ moves: [] })}><Icon name="first" />Start again</button></div>
          {list.length ? <ul className="openlist">{list.map((x) => {
            const [w, d, l] = x.mine ?? [0, 0, 0], n = w + d + l;
            return <li key={x.uci}><button onClick={() => add(x.uci)}>
              <b className="num">{x.san}</b>
              <span><span>{x.name?.[1] ?? line.name?.[1] ?? 'Unnamed line'}</span><i className="share" aria-hidden="true"><i style={{ width: `${(x.lines / top) * 100}%` }} /></i>{n > 0 && <small className="num">You: {w} won, {d} drawn, {l} lost</small>}</span>
              <em className="num">{x.lines ? `${x.lines} ${x.lines === 1 ? 'line' : 'lines'}` : 'yours'}</em>
            </button></li>;
          })}</ul> : <p className="empty-note">The book ends here. Carry on in analysis.</p>}
          <button className="btn primary" onClick={analyse}><Icon name="analyse" />Analyse from here</button>
          <p className="hint-text">“Lines” counts the named openings that go through a move, not how often it is played or how well it scores.</p>
        </div>
      </div>
    </main>
  );
}
