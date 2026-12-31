import { useMemo, useState } from 'react';
import { Dialog } from '../components/Dialog';
import { GameRow, outcomeFor, reviewOf } from '../components/GameRow';
import { Icon } from '../components/Icon';
import { Empty, LoadError } from '../components/States';
import { download } from '../lib/download';
import { detailsOf, gameToPgn, movesOf, parsePgn, splitGames } from '../lib/pgn';
import { shownName } from '../lib/profile';
import { sideOf } from '../lib/rating';
import { go } from '../lib/route';
import { saveGame, useLibrary } from '../lib/db';
import { reviewing, useGames, useOpenings } from '../lib/state';
import type { GameRecord } from '../lib/types';

const FILTERS = [['all', 'All'], ['win', 'Won'], ['loss', 'Lost'], ['draw', 'Drawn'], ['classic', 'Classics']] as const;

export function Library() {
  const { games, error, retry } = useGames();
  const book = useOpenings().data, { unsaved } = useLibrary();
  const [q, setQ] = useState(''), [f, setF] = useState<(typeof FILTERS)[number][0]>('all'), [sort, setSort] = useState('date'), [open, setOpen] = useState(false);
  const shown = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    const list = (games || []).filter((g) => (f === 'all' || (f === 'classic' ? g.source === 'classic' : outcomeFor(g) === f && g.source !== 'classic'))
      && words.every((w) => `${g.white} ${g.black} ${reviewOf(g, book)?.opening?.name ?? ''} ${reviewOf(g, book)?.opening?.eco ?? ''} ${g.timeControl}`.toLowerCase().includes(w)));
    const acc = (g: GameRecord) => reviewOf(g, book)?.accuracy[g.you ?? 'w'] ?? -1;
    return sort === 'accuracy' ? [...list].sort((a, b) => acc(b) - acc(a)) : sort === 'length' ? [...list].sort((a, b) => b.moves.length - a.moves.length) : list;
  }, [games, q, f, sort, book]);
  return (
    <main className="page library" id="main">
      <header className="page-head"><h1>Games library</h1><div className="row-acts"><button className="btn" disabled={!shown.length} onClick={() => download('xhess-games.pgn', shown.map((g) => gameToPgn({ ...g, white: shownName(g.white), black: shownName(g.black) })).join('\n'), 'application/x-chess-pgn')}><Icon name="copy" />Export PGN ({shown.length})</button><button className="btn primary" onClick={() => setOpen(true)}><Icon name="import" />Import games</button></div></header>
      {unsaved && <p className="field-error" role="alert">Your browser isn’t letting Xhess save games. New games will be lost when you close this page.</p>}
      <div className="filters">
        <label className="searchbox" htmlFor="lib-search"><Icon name="search" /><span className="sr">Search games</span><input id="lib-search" type="search" placeholder="Opponent or opening" value={q} onChange={(e) => setQ(e.target.value)} /></label>
        <div className="seg" role="group" aria-label="Filter by result">{FILTERS.map(([id, n]) => <button key={id} aria-pressed={f === id} onClick={() => setF(id)}>{n}</button>)}</div>
        <label className="select" htmlFor="lib-sort"><span className="sr">Sort by</span><select id="lib-sort" value={sort} onChange={(e) => setSort(e.target.value)}><option value="date">Newest first</option><option value="accuracy">Best accuracy</option><option value="length">Longest</option></select><Icon name="down" size={18} /></label>
      </div>
      {error ? <LoadError text={error} retry={retry} /> : !games ? <div className="rows" role="status" aria-label="Loading games">{[0, 1, 2, 3, 4, 5].map((i) => <div key={i} className="skeleton rowsk" />)}</div>
        : !games.length ? <Empty icon="library" title="No games yet" text="Play a game or import a PGN and it will be kept here, on this device."><div className="row-acts"><button className="btn primary" onClick={() => go('play')}>Play a game</button></div></Empty>
          : !shown.length ? <Empty icon="search" title="Nothing matches" text={`No games found${q ? ` for “${q}”` : ' with this filter'}.`}><button className="btn" onClick={() => { setQ(''); setF('all'); }}>Clear search</button></Empty>
            : <><div className="rows">{shown.map((g) => <GameRow key={g.id} g={g} />)}</div></>}
      <ImportDialog open={open} onClose={() => setOpen(false)} />
    </main>
  );
}

function ImportDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [text, setText] = useState(''), [err, setErr] = useState(''), [me, setMe] = useState<'w' | 'b' | ''>('');
  const add = (raw: string) => {
    const parts = splitGames(raw);
    if (!parts.length) { setErr('Paste a PGN or open a file first.'); return; }
    let n = 0, first = '';
    for (const p of parts.slice(0, 200)) {
      try {
        const { headers: h, tree, result } = parsePgn(p), moves = movesOf(tree);
        const d = /^(\d{4})\.(\d\d)\.(\d\d)$/.exec(h.Date || ''), id = 'i' + Date.now().toString(36) + n;
        const white = h.White || (me === 'w' ? 'You' : 'White'), black = h.Black || (me === 'b' ? 'You' : 'Black');
        // Your own name marks your side, whatever was picked below.
        const named = sideOf({ white, black, source: 'imported' } as GameRecord);
        const you = named ?? (me || undefined);
        saveGame({ id, date: d ? new Date(+d[1], +d[2] - 1, +d[3]).getTime() : Date.now(), white: named === 'w' ? 'You' : white, black: named === 'b' ? 'You' : black, you, ...detailsOf(h), result, reason: 'agreement', moves, startFen: h.FEN, source: 'imported' });
        first ||= id; n++;
      } catch (e) { if (parts.length === 1) { setErr((e as Error).message); return; } }
    }
    if (!n) { setErr('None of those games could be read.'); return; }
    setText(''); setErr(''); onClose();
    if (n === 1) { reviewing.set({ id: first, ply: 0 }); go('review'); }
  };
  return (
    <Dialog open={open} onClose={onClose} title="Import games">
      <label className="field" htmlFor="lib-pgn"><span>Paste one or more PGN games</span><textarea id="lib-pgn" rows={7} value={text} spellCheck={false} aria-invalid={!!err} aria-describedby="lib-err" placeholder={'[White "You"]\n[Black "Moss"]\n\n1. e4 e5 2. Nf3 Nc6'} onChange={(e) => { setText(e.target.value); setErr(''); }} /></label>
      <p id="lib-err" className="field-error" role="alert">{err}</p>
      <fieldset className="choice"><legend>Did you play in it?</legend><div className="seg">{([['', 'No'], ['w', 'As White'], ['b', 'As Black']] as const).map(([v, n]) => <label key={v}><input type="radio" name="imp-me" checked={me === v} onChange={() => setMe(v)} /><span>{n}</span></label>)}</div></fieldset>
      <p className="hint-text">A game with your name from Settings is yours, and counts toward your rating.</p>
      <div className="dialog-acts"><label className="btn filebtn">Open a file<input id="lib-file" type="file" accept=".pgn,.txt" onChange={async (e) => { const f = e.target.files?.[0]; if (f) { const t = await f.text(); setText(t.slice(0, 20000)); add(t.slice(0, 2_000_000)); } e.target.value = ''; }} /></label><button className="btn primary" onClick={() => add(text)}>Import</button></div>
    </Dialog>
  );
}
