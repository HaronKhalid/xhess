import { useEffect, useMemo, useRef, useState } from 'react';
import { Board, type Arrow } from '../components/Board';
import { CoachCard } from '../components/CoachCard';
import { Dialog } from '../components/Dialog';
import { EvalBar } from '../components/EvalBar';
import { GameLayout, StepButtons, useStepKeys } from '../components/GameLayout';
import { Icon } from '../components/Icon';
import { LabelBadge } from '../components/LabelBadge';
import { MoveList } from '../components/MoveList';
import { PlayerBar } from '../components/PlayerBar';
import { SwipeTabs } from '../components/SwipeTabs';
import { WinGraph } from '../components/WinGraph';
import { reviewOf } from '../components/GameRow';
import { Face } from '../components/Face';
import { explain, isError, LABEL_ORDER } from '../lib/coach';
import { engine, evaluateGame, pvToSan } from '../lib/engine';
import { reviewGame } from '../lib/review';
import { go } from '../lib/route';
import { formatScore, winFor } from '../lib/score';
import { play, soundFor } from '../lib/sound';
import { deleteGame, saveGame, useLibrary } from '../lib/db';
import { reviewing, useGames, useOpenings } from '../lib/state';
import { addMove, mainline, treeFromMoves } from '../lib/tree';
import type { Color, GameRecord, GameReview, Label } from '../lib/types';
import { openInAnalysis } from './Analysis';
import { LoadError, Loading } from '../components/States';

export function Review() {
  const { id } = reviewing.use();
  const { games, error, retry } = useGames();
  const openings = useOpenings();
  const g = games?.find((x) => x.id === id) ?? (id ? undefined : richest(games, openings.data));
  if (error || openings.error) return <main className="page center" id="main"><LoadError text={(error || openings.error)!} retry={() => { retry(); openings.retry(); }} /></main>;
  if (!games || !openings.data) return <main className="page center" id="main"><Loading text="Opening your game" /></main>;
  if (!g) return <main className="page center" id="main"><div className="blank"><Icon name="insights" size={44} /><h1>No game to review</h1><p>Finish a game or import one, and its review opens here.</p><button className="btn primary" onClick={() => go('library')}>Go to library</button></div></main>;
  return g.evals && g.evals.length === g.moves.length + 1 ? <Reviewed key={g.id} g={g} book={openings.data} /> : <Progress key={g.id} g={g} book={openings.data} />;
}

/** With nothing chosen yet, open one of your games that shows the widest range of labels. */
function richest(games?: GameRecord[], book?: Record<string, [string, string]>) {
  if (!games || !book) return;
  const kinds = (g: GameRecord) => { const r = reviewOf(g, book); return r ? new Set(r.moves.map((m) => m.label)).size + (r.moves.some((m) => m.color === g.you && m.label === 'brilliant') ? 0.5 : 0) : 0; };
  return games.filter((g) => g.evals && g.you).sort((a, b) => kinds(b) - kinds(a))[0];
}

/** Shows the game being read, one position at a time. */
export function Progress({ g, book }: { g: GameRecord; book: Record<string, [string, string]> }) {
  const [done, setDone] = useState(0), [failed, setFailed] = useState(false), [attempt, setAttempt] = useState(0);
  const nodes = useMemo(() => mainline(treeFromMoves(g.moves, g.startFen)), [g]);
  const total = nodes.length;
  useEffect(() => {
    const ac = new AbortController(); setFailed(false);
    evaluateGame(g, (d) => setDone(d), ac.signal).then((evals) => { if (!evals) return; const { evals: _, ...review } = reviewGame(g.moves, evals, book, g.startFen); saveGame({ ...g, evals, review }); reviewing.set({ id: g.id, ply: 0 }); go('review'); }).catch(() => !ac.signal.aborted && setFailed(true));
    return () => ac.abort();
  }, [g, attempt]);
  const at = nodes[Math.min(done, total - 1)], pct = Math.round((done / total) * 100);
  return (
    <main className="page center" id="main">
      <div className="progress-view">
        <div className="mini"><Board fen={at.fen} lastMove={at.uci} orientation={g.you} coords={false} /></div>
        <div>
          <h1>Reading your game</h1>
          <p>{failed ? 'The engine stopped before the end.' : `Checking ${at.san ? `${Math.ceil(at.ply / 2)}${at.ply % 2 ? '.' : '…'} ${at.san}` : 'the start'} against the engine’s best ideas.`}</p>
          <div className="meter" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label="Review progress"><i style={{ width: pct + '%' }} /></div>
          <p className="num dim">{done} of {total} positions</p>
          <div className="row-acts">{failed && <button className="btn primary" onClick={() => setAttempt((n) => n + 1)}>Try again</button>}<button className="btn" onClick={() => go('library')}>Cancel</button></div>
        </div>
      </div>
    </main>
  );
}

const pctText = (n: number) => n.toFixed(1);

function Reviewed({ g, book }: { g: GameRecord; book: Record<string, [string, string]> }) {
  const review: GameReview = useMemo(() => reviewOf(g, book)!, [g, book]);
  const tree = useMemo(() => treeFromMoves(g.moves, g.startFen), [g]);
  const line = useMemo(() => mainline(tree), [tree]);
  const stored = reviewing.use().ply;
  const ply = Math.min(stored, g.moves.length);
  const [flipped, setFlipped] = useState(g.you === 'b');
  const [tab, setTab] = useState(ply ? 'coach' : 'summary');
  const [retry, setRetry] = useState<null | { state: 'try' | 'checking' | 'right' | 'wrong' | 'shown'; uci?: string; san?: string; fen?: string }>(null);
  const token = useRef(0);
  const { mine } = useLibrary(), [ask, setAsk] = useState(false);
  const node = line[ply], m = ply ? review.moves[ply - 1] : undefined;
  const labels = useMemo(() => Object.fromEntries(review.moves.map((x) => [line[x.ply].id, x.label])) as Record<string, Label>, [review, line]);
  const to = (p: number) => { const n = Math.max(0, Math.min(g.moves.length, p)); token.current++; setRetry(null); if (n !== ply && line[n].san) play(soundFor(line[n].san)); reviewing.set({ id: g.id, ply: n }); };
  const steps = { first: () => to(0), prev: () => to(ply - 1), next: () => to(ply + 1), last: () => to(g.moves.length), flip: () => setFlipped((f) => !f) };
  useStepKeys(steps);

  const key = review.moves.filter((x) => (g.you ? x.color === g.you || x.label === 'brilliant' : true) && (isError(x.label) ? x.label !== 'inaccuracy' : x.label === 'brilliant' || x.label === 'great'));
  const nextKey = key.find((x) => x.ply > ply);
  const wrong = m && isError(m.label);

  const attempt = async (uci: string) => {
    if (!m) return;
    const before = line[ply - 1], r = addMove(tree, before.id, uci); if (!r) return;
    const n = r.tree.nodes[r.id], id = ++token.current;
    setRetry({ state: 'checking', uci, san: n.san, fen: n.fen });
    let good = uci === m.bestUci;
    if (!good && uci !== m.uci) {
      try {
        const res = await engine.run({ fen: n.fen, limit: 'depth 13' });
        const after = n.san.endsWith('#') ? 100 : res.lines[0] ? winFor(res.lines[0].score, m.color) : 0;
        good = m.winBefore - after < 5;
      } catch { good = false; }
    }
    if (id !== token.current) return;
    play(good ? 'right' : 'wrong');
    setRetry({ state: good ? 'right' : 'wrong', uci, san: n.san, fen: n.fen });
  };

  const trying = retry?.state === 'try';
  const shownFen = !retry ? node.fen : trying || retry.state === 'shown' ? line[ply - 1].fen : retry.fen!;
  const arrows: Arrow[] = retry ? (retry.state === 'shown' && m?.bestUci ? [{ from: m.bestUci.slice(0, 2), to: m.bestUci.slice(2, 4), kind: 'best' }] : [])
    : wrong && m.bestUci ? [{ from: m.bestUci.slice(0, 2), to: m.bestUci.slice(2, 4), kind: 'best' }] : [];
  const e = review.evals[ply], orient: Color = flipped ? 'b' : 'w';
  const bar = (c: Color) => { const name = c === 'w' ? g.white : g.black; return <PlayerBar name={name} color={c} fen={shownFen} face={<Face name={name} level={g.you && c !== g.you ? g.botLevel : undefined} color={c} />} clock={<span className="acc num" aria-label={`Accuracy ${pctText(review.accuracy[c])}`}>{pctText(review.accuracy[c])}</span>} />; };
  const count = (l: Label, c: Color) => review.moves.filter((x) => x.label === l && x.color === c).length;
  const phase = (c: Color, p: 'opening' | 'middlegame' | 'endgame') => { const v = review.phases[c][p]; return v === null ? '–' : Math.round(v); };

  const summary = (
    <div className="stack">
      <div className="versus">
        {(['w', 'b'] as Color[]).map((c) => <div key={c}><Face name={c === 'w' ? g.white : g.black} level={g.you && c !== g.you ? g.botLevel : undefined} color={c} size={40} /><b className="big num">{pctText(review.accuracy[c])}</b><span>{c === 'w' ? g.white : g.black}</span></div>)}
        <span className="mid">accuracy</span>
      </div>
      <p className="opening-line">{review.opening ? <><span className="eco num">{review.opening.eco}</span><b>{review.opening.name}</b></> : 'No named opening'}</p>
      <table className="counts"><caption className="sr">Moves by label</caption><thead className="sr"><tr><th>Label</th><th>White</th><th>Black</th></tr></thead>
        <tbody>{LABEL_ORDER.map((l) => <tr key={l}><th scope="row"><LabelBadge label={l} size={22} named /></th><td className={`num${count(l, 'w') ? '' : ' zero'}`}>{count(l, 'w')}</td><td className={`num${count(l, 'b') ? '' : ' zero'}`}>{count(l, 'b')}</td></tr>)}</tbody>
        <tbody className="phases">{(['opening', 'middlegame', 'endgame'] as const).map((p) => <tr key={p}><th scope="row">{p[0].toUpperCase() + p.slice(1)} accuracy</th><td className="num">{phase('w', p)}</td><td className="num">{phase('b', p)}</td></tr>)}</tbody>
      </table>
      <button className="btn primary big" onClick={() => { setTab('coach'); to(key[0]?.ply ?? 1); }}>{key.length ? `Walk through ${key.length} key moment${key.length > 1 ? 's' : ''}` : 'Walk through the game'}</button>
      {mine.some((x) => x.id === g.id) && g.source !== 'classic' && <button className="textbtn" onClick={() => setAsk(true)}>Delete this game</button>}
    </div>
  );

  const pv = e?.pv.length ? pvToSan(node.fen, e.pv, 5).join(' ') : '';
  const coach = (
    <div className="stack fill">
      {!m ? <CoachCard><p>This is the starting position. Step forward, or jump to the first moment that mattered.</p>{nextKey && <div className="actions"><button className="btn primary" onClick={() => to(nextKey.ply)}>First key moment</button></div>}</CoachCard>
        : retry ? (
          <CoachCard tone={retry.state === 'right' ? 'ok' : retry.state === 'wrong' ? 'bad' : undefined} actions={<>
            {retry.state === 'wrong' && <button className="btn primary" onClick={() => setRetry({ state: 'try' })}><Icon name="retry" />Try again</button>}
            {(retry.state === 'try' || retry.state === 'wrong') && <button className="btn" onClick={() => { token.current++; setRetry({ state: 'shown' }); }}><Icon name="eye" />Show the move</button>}
            {(retry.state === 'right' || retry.state === 'shown') && nextKey && <button className="btn primary" onClick={() => to(nextKey.ply)}>Next key moment</button>}
            <button className="btn" onClick={() => { token.current++; setRetry(null); }}>Back to review</button></>}>
            <h2>{retry.state === 'try' ? `Find a better move than ${m.san}` : retry.state === 'checking' ? `Checking ${retry.san}` : retry.state === 'right' ? `${retry.san} works` : retry.state === 'wrong' ? `${retry.san} isn’t it` : `${m.bestSan} was the move`}</h2>
            <p>{retry.state === 'try' ? `${m.color === 'w' ? 'White' : 'Black'} to move. Play it on the board.` : retry.state === 'checking' ? 'Asking the engine about your idea.' : retry.state === 'right' ? (retry.uci === m.bestUci ? 'That’s the engine’s first choice too.' : `As good as the engine’s own ${m.bestSan}.`) : retry.state === 'wrong' ? 'It gives away too much. Look for checks, captures and threats first.' : `The idea is ${pvToSan(line[ply - 1].fen, review.evals[ply - 1].pv, 3).join(' ')}.`}</p>
          </CoachCard>
        ) : (
          <CoachCard label={m.label} move={m.san} score={formatScore(e.score)} actions={<>
            {wrong && <button className="btn primary" onClick={() => setRetry({ state: 'try' })}><Icon name="retry" />Retry this mistake</button>}
            {nextKey && <button className={`btn${wrong ? '' : ' primary'}`} onClick={() => to(nextKey.ply)}>Next key moment</button>}
            <button className="btn" onClick={() => openInAnalysis(g, ply, review.moves.map((x) => x.label))}><Icon name="analyse" />Analyse</button></>}>
            <p>{explain(m, review, line[ply - 1], node)}</p>
            {pv && <p className="cont num"><span>Best from here</span> {pv}</p>}
          </CoachCard>
        )}
      <MoveList tree={tree} current={node.id} onSelect={(id) => to(line.findIndex((n) => n.id === id))} labels={labels} result={g.result} />
    </div>
  );

  return (<>
    <GameLayout title={`Review of ${g.white} against ${g.black}`} top={bar(orient === 'w' ? 'b' : 'w')} bottom={bar(orient)} bar={<EvalBar score={retry ? review.evals[ply - 1].score : e?.score} orientation={orient} />}
      board={<Board fen={shownFen} orientation={orient} lastMove={retry ? retry.uci : node.uci} arrows={arrows} movable={trying ? m!.color : null} onMove={attempt} badge={!retry && m ? { square: m.uci.slice(2, 4), label: m.label } : null} />}
      panel={<>
        <WinGraph review={review} ply={ply} onPick={(p) => { setTab('coach'); to(p); }} />
        <SwipeTabs label="Review panel" active={tab} onChange={setTab} tabs={[{ id: 'summary', name: 'Summary', body: summary }, { id: 'coach', name: 'Coach', body: coach }]} />
        <div className="controls"><StepButtons s={steps} atStart={ply === 0} atEnd={ply === g.moves.length} /></div>
      </>} />
    <Dialog open={ask} onClose={() => setAsk(false)} title="Delete this game?"><p>The game and its review are removed from this browser. It can’t be undone.</p><div className="dialog-acts"><button className="btn" onClick={() => setAsk(false)}>Keep it</button><button className="btn danger" onClick={() => { reviewing.set({ id: null, ply: 0 }); deleteGame(g.id); go('library'); }}>Delete</button></div></Dialog>
  </>);
}
