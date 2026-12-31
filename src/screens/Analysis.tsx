import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { Chess } from 'chess.js';
import { Board, type Arrow } from '../components/Board';
import { PersonFace } from '../components/BotFace';
import { EngineLines } from '../components/EngineLines';
import { EvalBar } from '../components/EvalBar';
import { GameLayout, StepButtons, useStepKeys } from '../components/GameLayout';
import { Icon } from '../components/Icon';
import { usePhone } from '../components/Focus';
import { MoveList } from '../components/MoveList';
import { PlayerBar } from '../components/PlayerBar';
import { SwipeTabs } from '../components/SwipeTabs';
import { engine } from '../lib/engine';
import { download } from '../lib/download';
import { shownName } from '../lib/profile';
import { completeFen, fenProblem } from '../lib/fen';
import { saveGame } from '../lib/db';
import { detailsOf, parsePgn, toPgn } from '../lib/pgn';
import { sideOf } from '../lib/rating';
import { GameRow } from '../components/GameRow';
import { epd } from '../lib/review';
import { play, soundFor } from '../lib/sound';
import { analysis, reviewing, settings, useGames, useOpenings, type AnalysisState } from '../lib/state';
import { addMove, lineThrough, mainline, newTree, pathTo, prune, START_FEN } from '../lib/tree';
import type { EngineLine, GameRecord, Label, Score } from '../lib/types';
import { treeFromMoves } from '../lib/tree';
import { go } from '../lib/route';
import { editor } from './Editor';
import { explorer } from './Explorer';

export function openInAnalysis(g: Pick<GameRecord, 'white' | 'black' | 'moves' | 'startFen' | 'result' | 'you'>, ply = 0, labels: Label[] = []) {
  const tree = treeFromMoves(g.moves, g.startFen), line = mainline(tree);
  const map: Record<string, Label> = {}; labels.forEach((l, i) => { if (line[i + 1]) map[line[i + 1].id] = l; });
  wanted = 'moves';
  analysis.set({ tree, current: line[Math.min(ply, line.length - 1)].id, flipped: g.you === 'b', title: `${shownName(g.white)} – ${shownName(g.black)}`, labels: map, headers: { White: shownName(g.white), Black: shownName(g.black) }, result: g.result });
  go('analysis');
}
/** The tab to open on next, when another screen sends a game here. */
let wanted: 'moves' | null = null;
/** Saves a main line as a game and opens the move-by-move report on it. */
function reviewTree(a: Pick<AnalysisState, 'tree' | 'headers' | 'result'>) {
  const main = mainline(a.tree), start = main[0].fen, id = 'a' + Date.now().toString(36);
  const white = a.headers.White || 'White', black = a.headers.Black || 'Black';
  const you = sideOf({ white, black, source: 'imported' } as GameRecord);
  saveGame({ id, date: Date.now(), white: you === 'w' ? 'You' : white, black: you === 'b' ? 'You' : black, you, ...detailsOf(a.headers), reason: 'agreement', result: a.result, moves: main.slice(1).map((n) => n.uci), startFen: start === START_FEN ? undefined : start, source: 'imported' });
  reviewing.set({ id, ply: 0 }); go('review');
}
const seen = new Map<string, { lines: EngineLine[]; depth: number }>();

export function Analysis() {
  const phone = usePhone();
  const a = analysis.use(), s = settings.use();
  const status = useSyncExternalStore(engine.subscribe, engine.getStatus);
  const node = a.tree.nodes[a.current] ?? a.tree.nodes[a.tree.root];
  const [found, setFound] = useState<{ fen: string; lines: EngineLine[]; depth: number }>({ fen: '', lines: [], depth: 0 });
  const [attempt, setAttempt] = useState(0);
  const openings = useOpenings().data;
  const over = useMemo(() => { const c = new Chess(node.fen); return c.isCheckmate() ? `Checkmate. ${c.turn() === 'w' ? 'Black' : 'White'} wins.` : c.isStalemate() ? 'Stalemate. The game is drawn.' : c.isInsufficientMaterial() ? 'Not enough material to win. The game is drawn.' : undefined; }, [node.fen]);

  useEffect(() => {
    if (!s.engineOn || over) return;
    const hit = seen.get(node.fen);
    if (hit) { setFound({ fen: node.fen, ...hit }); if (hit.depth >= s.depth) return; }
    const ac = new AbortController(); let last = 0;
    // A short pause, so stepping quickly through a game does not queue a search for every position.
    const t = setTimeout(() => {
      engine.run({ fen: node.fen, limit: 'depth ' + s.depth, multipv: 3, signal: ac.signal, onLines: (lines, i) => {
        if (i.depth < (hit?.depth ?? 0)) return;
        const now = performance.now(); if (now - last < 90 && i.depth < s.depth) return; last = now;
        const complete = [...lines]; seen.set(node.fen, { lines: complete, depth: i.depth }); setFound({ fen: node.fen, lines: complete, depth: i.depth });
      } }).then((r) => { if (!r.cancelled && r.lines.length) { seen.set(node.fen, { lines: r.lines, depth: s.depth }); setFound({ fen: node.fen, lines: r.lines, depth: s.depth }); } }).catch(() => {});
    }, 120);
    return () => { clearTimeout(t); ac.abort(); };
  }, [node.fen, s.engineOn, s.depth, over, attempt]);

  const lines = found.fen === node.fen && !over ? found.lines : [];
  const lastScore = useRef<Score | undefined>(undefined);
  const score: Score | undefined = !s.engineOn ? undefined : over ? (over.startsWith('Check') ? { mate: over.includes('White') ? 999 : -999 } : { cp: 0 }) : lines[0]?.score ?? lastScore.current;
  lastScore.current = score;
  const arrows: Arrow[] = s.engineOn && s.arrows ? lines.slice(0, 3).map((l, i) => ({ from: l.pv[0].slice(0, 2), to: l.pv[0].slice(2, 4), kind: (['best', 'second', 'third'] as const)[i] })).reverse() : [];
  const orient = a.flipped ? 'b' : 'w';
  const line = lineThrough(a.tree, node.id), i = line.findIndex((n) => n.id === node.id);
  const to = (id: string) => { const n = a.tree.nodes[id]; if (n.san && id !== node.id) play(soundFor(n.san)); analysis.set({ current: id }); };
  const steps = { first: () => to(line[0].id), prev: () => i > 0 && to(line[i - 1].id), next: () => i < line.length - 1 && to(line[i + 1].id), last: () => to(line[line.length - 1].id), flip: () => analysis.set({ flipped: !a.flipped }) };
  useStepKeys(steps);
  // With nothing on the board, the useful thing is to bring a game in.
  const [tab, setTab] = useState(() => { const t = wanted ?? (mainline(a.tree).length > 1 ? 'moves' : 'game'); wanted = null; return t; });
  const playLine = (moves: string[]) => {
    let tree = a.tree, id = node.id;
    for (const m of moves) { const r = addMove(tree, id, m); if (!r) break; tree = r.tree; id = r.id; }
    if (tree.nodes[id].san) play(soundFor(tree.nodes[id].san));
    analysis.set({ tree, current: id });
  };
  const opening = useMemo(() => { if (!openings) return; const p = pathTo(a.tree, node.id); for (let k = Math.min(p.length - 1, 36); k > 0; k--) { const h = openings[epd(p[k].fen)]; if (h) return h; } }, [openings, a.tree, node.id]);
  const setUp = () => { editor.set({ fen: node.fen }); go('editor'); };
  const openExplorer = () => {
    const path = pathTo(a.tree, node.id);
    explorer.set({ moves: path[0].fen === START_FEN ? path.slice(1).map((n) => n.uci) : [], flipped: a.flipped });
    go('explorer');
  };
  const bar = (c: 'w' | 'b') => { const name = a.headers[c === 'w' ? 'White' : 'Black'] || (c === 'w' ? 'White' : 'Black'); return <PlayerBar name={name} color={c} fen={node.fen} active={node.fen.split(' ')[1] === c} face={<PersonFace initial={name[0]} tone={name === shownName('You') ? 'you' : c} />} />; };

  return (
    <GameLayout title="Analysis board" top={phone ? <div className="puzzle-top"><button className="iconbtn" aria-label="Back" onClick={() => go('home')}><Icon name="prev" /></button><b>Analyse</b><span /></div> : bar(orient === 'w' ? 'b' : 'w')} bottom={phone ? null : bar(orient)}
      bar={s.engineOn ? <EvalBar score={score} orientation={orient} /> : undefined}
      board={<Board fen={node.fen} orientation={orient} movable="both" lastMove={node.uci} onMove={(m) => playLine([m])} arrows={arrows} badge={a.labels[node.id] ? { square: node.uci.slice(2, 4), label: a.labels[node.id] } : null} />}
      panel={
        <>
          <SwipeTabs label="Analysis panel" active={tab} onChange={setTab} tabs={[
            { id: 'game', name: 'Game', body: <ImportPane onLoaded={() => setTab('moves')} /> },
            { id: 'moves', name: 'Moves', body: (
              <div className="stack fill">
                <div className="an-tools"><button className="btn small" disabled={mainline(a.tree).length < 3} onClick={() => reviewTree(a)}><Icon name="insights" />Full report</button><button className="btn small" onClick={openExplorer}><Icon name="learn" />Openings</button><button className="btn small" onClick={setUp}><Icon name="swap" />Set up</button></div>
                <EngineLines fen={node.fen} lines={lines} count={3} depth={found.fen === node.fen ? found.depth : 0} target={s.depth} on={s.engineOn} status={status} over={over} onToggle={() => settings.set({ engineOn: !s.engineOn })} onPlay={playLine} onRetry={() => setAttempt((n) => n + 1)} />
                <div className="opening-name">{opening ? <><span className="eco num">{opening[0]}</span>{opening[1]}</> : a.title}</div>
                <MoveList tree={a.tree} current={node.id} onSelect={to} labels={a.labels} result={a.result} empty="Move a piece to start, or bring in a game from the Game tab." />
              </div>) },
            { id: 'options', name: 'Options', body: (
              <div className="stack">
                <fieldset className="choice"><legend>Search depth</legend><div className="seg">{[14, 18, 22].map((d) => <label key={d}><input type="radio" name="depth" checked={s.depth === d} onChange={() => settings.set({ depth: d })} /><span>{d === 14 ? 'Quick' : d === 18 ? 'Normal' : 'Deep'} <small className="num">{d}</small></span></label>)}</div></fieldset>
                <div className="setrow"><span id="arrows-l">Show best-move arrows</span><button role="switch" aria-checked={s.arrows} aria-labelledby="arrows-l" className="switch" onClick={() => settings.set({ arrows: !s.arrows })}><i /></button></div>
                <p className="hint-text">Right-click and drag on the board to draw your own arrows. Right-click a square to mark it.</p>
                <button className="btn" disabled={!node.parent} onClick={() => { const p = node.parent!; analysis.set({ tree: prune(a.tree, node.id), current: p }); }}><Icon name="close" />Delete from {node.san || 'here'} onwards</button>
                <button className="btn" onClick={() => analysis.set({ tree: newTree(), current: 'n0', labels: {}, headers: {}, title: 'New analysis', result: '*' })}><Icon name="retry" />Clear the board</button>
              </div>) },
          ]} />
          <div className="controls"><StepButtons s={steps} atStart={i === 0} atEnd={i === line.length - 1} /></div>
        </>
      } />
  );
}

export function useCopy() {
  const [done, setDone] = useState<string | null>(null);
  const copy = async (text: string, what: string) => {
    try { await navigator.clipboard.writeText(text); setDone(what); } catch { setDone('failed'); }
    setTimeout(() => setDone(null), 2200);
  };
  return [done, copy] as const;
}

function ImportPane({ onLoaded }: { onLoaded: () => void }) {
  const a = analysis.use();
  const [text, setText] = useState(''), [error, setError] = useState(''), [ok, setOk] = useState('');
  const [copied, copy] = useCopy();
  const node = a.tree.nodes[a.current];
  const { games } = useGames(), recent = (games ?? []).filter((g) => g.source !== 'classic').slice(0, 5);
  /** Puts the text on the board, or with `full` goes straight to the move-by-move report. */
  const load = (raw: string, full = false) => {
    const t = raw.trim(); setOk(''); setError('');
    if (!t) { setError('Paste a PGN or a FEN first.'); return; }
    if (/^([pnbrqk1-8]+\/){7}[pnbrqk1-8]+(\s|$)/i.test(t)) {
      const fen = completeFen(t), problem = fenProblem(fen);
      if (problem) { setError(problem); return; }
      analysis.set({ tree: newTree(fen), current: 'n0', labels: {}, headers: {}, title: 'Imported position', result: '*' }); onLoaded(); return;
    }
    try {
      const p = parsePgn(t);
      analysis.set({ tree: p.tree, current: 'n0', labels: {}, headers: p.headers, result: p.result, title: p.headers.White ? `${p.headers.White} – ${p.headers.Black || '?'}` : 'Imported game' });
      if (full) reviewTree(p); else onLoaded();
    } catch (e) { setError((e as Error).message); }
  };
  return (
    <div className="stack">
      <label className="field" htmlFor="import-text"><span>Paste a game (PGN) or a position (FEN)</span>
        <textarea id="import-text" rows={4} value={text} spellCheck={false} aria-invalid={!!error} aria-describedby="import-msg" placeholder="1. e4 e5 2. Nf3 Nc6 3. Bb5" onChange={(e) => { setText(e.target.value); setError(''); }} /></label>
      {(error || ok) && <p id="import-msg" className={error ? 'field-error' : 'field-ok'} role={error ? 'alert' : 'status'}>{error || ok}</p>}
      <button className="btn primary big" onClick={() => load(text, true)}><Icon name="insights" />Analyse game</button>
      <div className="two"><button className="btn" onClick={() => load(text)}>Show on board</button><label className="btn filebtn">Open a file<input id="pgn-file" type="file" accept=".pgn,.txt,.fen" onChange={async (e) => { const f = e.target.files?.[0]; if (f) { const t = await f.text(); setText(t.slice(0, 20000)); load(t); } e.target.value = ''; }} /></label></div>
      {recent.length > 0 && <><h3>Or pick one of your games</h3><div className="rows">{recent.map((g) => <GameRow key={g.id} g={g} />)}</div></>}
      <hr />
      <div className="two"><button className="btn" onClick={() => copy(toPgn(a.tree, a.headers, a.result), 'pgn')}><Icon name={copied === 'pgn' ? 'check' : 'copy'} />{copied === 'pgn' ? 'Copied' : 'Copy PGN'}</button><button className="btn" onClick={() => copy(node.fen, 'fen')}><Icon name={copied === 'fen' ? 'check' : 'copy'} />{copied === 'fen' ? 'Copied' : 'Copy FEN'}</button></div>
      <button className="btn" onClick={() => download('xhess-analysis.pgn', toPgn(a.tree, a.headers, a.result), 'application/x-chess-pgn')}><Icon name="import" />Download PGN</button>
      <p className="fen num" aria-label="Current FEN">{node.fen}</p>
      {copied === 'failed' && <p className="field-error" role="alert">Copying was blocked. Select the FEN above and copy it by hand.</p>}
    </div>
  );
}
