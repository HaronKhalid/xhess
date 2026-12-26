import { useEffect, useMemo, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import { BotFace } from '../components/BotFace';
import { BOTS } from '../lib/bots';
import { Board, type Arrow } from '../components/Board';
import { Dialog } from '../components/Dialog';
import { EvalBar } from '../components/EvalBar';
import { useStepKeys } from '../components/GameLayout';
import { Icon } from '../components/Icon';
import { LabelBadge } from '../components/LabelBadge';
import { MoveList } from '../components/MoveList';
import { PlayerBar } from '../components/PlayerBar';
import { WinGraph } from '../components/WinGraph';
import { reviewOf } from '../components/GameRow';
import { Face } from '../components/Face';
import { explain, isError, LABEL_ORDER, LABELS, phaseLabel, verdict } from '../lib/coach';
import { engine, evaluateGame, pvToSan } from '../lib/engine';
import { reviewGame } from '../lib/review';
import { go } from '../lib/route';
import { formatScore, winFor } from '../lib/score';
import { play, soundFor } from '../lib/sound';
import { deleteGame, saveGame, useLibrary } from '../lib/db';
import { reviewing, useGames, useOpenings } from '../lib/state';
import { addMove, mainline, splitUci, treeFromMoves } from '../lib/tree';
import type { Color, GameRecord, GameReview, Label } from '../lib/types';
import { openInAnalysis } from './Analysis';
import { download } from '../lib/download';
import { gameToPgn } from '../lib/pgn';
import { shownName } from '../lib/profile';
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
const SHOWN: Label[] = ['brilliant', 'great', 'best', 'mistake', 'miss', 'blunder'];
const PHASES = ['opening', 'middlegame', 'endgame'] as const;
type Retry = { state: 'try' | 'checking' | 'right' | 'wrong' | 'shown'; uci?: string; san?: string; fen?: string };

function Reviewed({ g, book }: { g: GameRecord; book: Record<string, [string, string]> }) {
  const review: GameReview = useMemo(() => reviewOf(g, book)!, [g, book]);
  const tree = useMemo(() => treeFromMoves(g.moves, g.startFen), [g]);
  const line = useMemo(() => mainline(tree), [tree]);
  const stored = reviewing.use().ply;
  const ply = Math.min(stored, g.moves.length);
  const [flipped, setFlipped] = useState(g.you === 'b');
  const [view, setView] = useState<'summary' | 'moves'>(ply ? 'moves' : 'summary');
  const [all, setAll] = useState(false);
  const [retry, setRetry] = useState<null | Retry>(null);
  /** Looking at the engine's choice, or playing through what it expects next. */
  const [peek, setPeek] = useState<null | 'best' | number>(null);
  const token = useRef(0), strip = useRef<HTMLDivElement>(null);
  const { mine } = useLibrary(), [ask, setAsk] = useState(false);
  const node = line[ply], m = ply ? review.moves[ply - 1] : undefined;
  const e = review.evals[ply];
  const labels = useMemo(() => Object.fromEntries(review.moves.map((x) => [line[x.ply].id, x.label])) as Record<string, Label>, [review, line]);
  const to = (p: number) => { const n = Math.max(0, Math.min(g.moves.length, p)); token.current++; setRetry(null); setPeek(null); setView('moves'); if (n !== ply && line[n].san) play(soundFor(line[n].san)); reviewing.set({ id: g.id, ply: n }); };
  const steps = { first: () => to(0), prev: () => to(ply - 1), next: () => to(ply + 1), last: () => to(g.moves.length), flip: () => setFlipped((f) => !f) };
  useStepKeys(steps);
  useEffect(() => { const b = strip.current, c = b?.querySelector<HTMLElement>('[aria-current]'); if (b && c) b.scrollLeft = c.offsetLeft - b.clientWidth / 2 + c.clientWidth / 2; }, [ply, view]);

  const follow = useMemo(() => {
    const c = new Chess(node.fen), out: { fen: string; uci: string; san: string }[] = [];
    for (const u of e?.pv.slice(0, 5) ?? []) { try { const mv = c.move(splitUci(u)); out.push({ fen: c.fen(), uci: u, san: mv.san }); } catch { break; } }
    return out;
  }, [node, e]);
  useEffect(() => {
    if (typeof peek !== 'number' || peek >= follow.length) return;
    const t = window.setTimeout(() => { setPeek(peek + 1); play(soundFor(follow[peek].san)); }, 750);
    return () => clearTimeout(t);
  }, [peek, follow]);

  const key = review.moves.filter((x) => (g.you ? x.color === g.you || x.label === 'brilliant' : true) && (isError(x.label) ? x.label !== 'inaccuracy' : x.label === 'brilliant' || x.label === 'great'));
  const nextKey = key.find((x) => x.ply > ply);
  const wrong = !!m && isError(m.label);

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
  const seen = typeof peek === 'number' && peek > 0 ? follow[peek - 1] : null;
  const shownFen = retry ? (trying || retry.state === 'shown' ? line[ply - 1].fen : retry.fen!) : peek === 'best' && m ? line[ply - 1].fen : seen ? seen.fen : node.fen;
  const bestArrow: Arrow[] = m?.bestUci ? [{ from: m.bestUci.slice(0, 2), to: m.bestUci.slice(2, 4), kind: 'best' }] : [];
  // After a mistake, also point at the reply that punishes it.
  const threat: Arrow[] = wrong && e?.pv[0] ? [{ from: e.pv[0].slice(0, 2), to: e.pv[0].slice(2, 4), kind: 'bad' }] : [];
  const arrows: Arrow[] = view === 'summary' || seen ? [] : retry ? (retry.state === 'shown' ? bestArrow : []) : peek === 'best' ? bestArrow : wrong ? [...bestArrow, ...threat] : [];
  const orient: Color = flipped ? 'b' : 'w';
  const face = (c: Color, size: number) => <Face name={c === 'w' ? g.white : g.black} label={shownName(c === 'w' ? g.white : g.black)} level={g.you && c !== g.you ? g.botLevel : undefined} color={c} size={size} />;
  const bar = (c: Color) => <PlayerBar name={shownName(c === 'w' ? g.white : g.black)} color={c} fen={shownFen} face={face(c, 40)} clock={<span className="acc num" aria-label={`Accuracy ${pctText(review.accuracy[c])}`}>{pctText(review.accuracy[c])}</span>} />;
  const count = (l: Label, c: Color) => review.moves.filter((x) => x.label === l && x.color === c).length;
  const coachFace = <BotFace bot={BOTS[3]} size={64} mood="glad" />;

  const summary = (
    <div className="rv-summary">
      <div className="rv-say">{coachFace}<p className="bubble">{verdict(review, g.you, g.result)}</p></div>
      <WinGraph review={review} ply={ply} height={84} onPick={to} />
      <div className="rv-players">
        <span />{(['w', 'b'] as Color[]).map((c) => <div key={c}>{face(c, 52)}<b>{shownName(c === 'w' ? g.white : g.black)}</b></div>)}
        <span className="rv-k">Accuracy</span>{(['w', 'b'] as Color[]).map((c) => <b key={c} className={`rv-acc num ${c}`}>{pctText(review.accuracy[c])}</b>)}
      </div>
      <p className="opening-line">{review.opening ? <><span className="eco num">{review.opening.eco}</span><b>{review.opening.name}</b></> : 'No named opening'}</p>
      <table className="rv-counts"><caption className="sr">Moves by label</caption><thead className="sr"><tr><th>Label</th><th>White</th><th>Kind</th><th>Black</th></tr></thead>
        <tbody>{(all ? LABEL_ORDER : SHOWN).map((l) => <tr key={l}><th scope="row">{LABELS[l].name}</th><td className={`num c-${l}`}>{count(l, 'w')}</td><td><LabelBadge label={l} size={26} /></td><td className={`num c-${l}`}>{count(l, 'b')}</td></tr>)}</tbody>
      </table>
      <button className="textbtn" aria-expanded={all} onClick={() => setAll(!all)}>{all ? 'Show fewer' : 'Show every move type'}</button>
      <table className="rv-counts phases"><caption>How each part went</caption><thead className="sr"><tr><th>Part</th><th>White</th><th>Black</th></tr></thead>
        <tbody>{PHASES.map((p) => <tr key={p}><th scope="row">{p[0].toUpperCase() + p.slice(1)}</th>{(['w', 'b'] as Color[]).map((c) => { const v = review.phases[c][p]; return <td key={c} colSpan={c === 'w' ? 2 : 1}>{v === null ? <span className="dim">–</span> : <span className="rv-phase"><LabelBadge label={phaseLabel(v)} size={24} /><small className="num">{Math.round(v)}</small></span>}</td>; })}</tr>)}</tbody>
      </table>
      <div className="row-acts rv-extra"><button className="btn" onClick={() => openInAnalysis(g, ply, review.moves.map((x) => x.label))}><Icon name="analyse" />Analyse</button>
        <button className="btn" onClick={() => download('xhess-game.pgn', gameToPgn({ ...g, white: shownName(g.white), black: shownName(g.black) }), 'application/x-chess-pgn')}><Icon name="copy" />PGN</button>
        {mine.some((x) => x.id === g.id) && g.source !== 'classic' && <button className="textbtn" onClick={() => setAsk(true)}>Delete this game</button>}</div>
    </div>
  );

  const head = (label: Label | null, text: string, score?: string) => <header>{label && <LabelBadge label={label} size={28} />}<h2>{text}</h2>{score && <span className="chip num">{score}</span>}</header>;
  const say = retry ? (
    <>{head(null, retry.state === 'try' ? `Find a better move than ${m!.san}` : retry.state === 'checking' ? `Checking ${retry.san}` : retry.state === 'right' ? `${retry.san} works` : retry.state === 'wrong' ? `${retry.san} isn’t it` : `${m!.bestSan} was the move`)}
      <p>{retry.state === 'try' ? `${m!.color === 'w' ? 'White' : 'Black'} to move. Play it on the board.` : retry.state === 'checking' ? 'Asking the engine about your idea.' : retry.state === 'right' ? (retry.uci === m!.bestUci ? 'That’s the engine’s first choice too.' : `As good as the engine’s own ${m!.bestSan}.`) : retry.state === 'wrong' ? 'It gives away too much. Look for checks, captures and threats first.' : `The idea is ${pvToSan(line[ply - 1].fen, review.evals[ply - 1].pv, 3).join(' ')}.`}</p></>
  ) : !m ? <>{head(null, 'Starting position')}<p>Press Next to walk through the game, move by move.</p></>
    : peek === 'best' ? <>{head('best', `${m.bestSan} was best`, formatScore(review.evals[ply - 1].score))}<p>Instead of {m.san}, the engine wanted {pvToSan(line[ply - 1].fen, review.evals[ply - 1].pv, 4).join(' ')}.</p></>
      : typeof peek === 'number' ? <>{head(null, 'What comes next', formatScore(e.score))}<p className="num">{follow.map((f, i) => <span key={i} className={`rv-pv${i === peek - 1 ? ' on' : ''}`}>{f.san}</span>)}</p></>
        : <>{head(m.label, `${m.san} ${LABELS[m.label].verb}`, formatScore(e.score))}<p>{explain(m, review, line[ply - 1], node)}</p></>;

  const end = ply === g.moves.length;
  const tool = (icon: string, name: string, on: boolean, disabled: boolean, f: () => void) => <button className="rv-tool" aria-pressed={on} disabled={disabled} onClick={f}><Icon name={icon} size={24} /><span>{name}</span></button>;

  return (<>
    <main className={`game with-bar review at-${view}`} id="main">
      <h1 className="sr">{`Review of ${shownName(g.white)} against ${shownName(g.black)}`}</h1>
      <header className="rv-head">
        <button className="iconbtn" aria-label={view === 'moves' ? 'Back to summary' : 'Back to library'} onClick={() => (view === 'moves' ? setView('summary') : go('library'))}><Icon name="prev" /></button>
        <b>Game review</b>
        <button className="iconbtn" aria-label="Flip board (F)" onClick={steps.flip}><Icon name="flip" /></button>
      </header>
      <div className="stage"><div className="table">{bar(orient === 'w' ? 'b' : 'w')}<div className="boardrow"><EvalBar score={retry || peek === 'best' ? review.evals[ply - 1]?.score : e?.score} orientation={orient} />
        <Board fen={shownFen} orientation={orient} lastMove={retry ? retry.uci : peek === 'best' ? undefined : seen ? seen.uci : node.uci} arrows={arrows} movable={trying ? m!.color : null} onMove={attempt} badge={!retry && peek === null && m && view === 'moves' ? { square: m.uci.slice(2, 4), label: m.label } : null} /></div>{bar(orient)}</div></div>
      <aside className="panel" aria-label="Game panel">
        {view === 'summary' ? <>
          <div className="rv-scroll">{summary}</div>
          <div className="rv-cta"><button className="btn primary big" onClick={() => to(key[0]?.ply ?? 1)}>Start review</button></div>
        </> : <>
          <div className="rv-say coachline">{coachFace}<section className={`bubble${retry?.state === 'right' ? ' ok' : retry?.state === 'wrong' ? ' bad' : ''}`} aria-label="Coach" aria-live="polite">{say}
            {retry ? <div className="actions">{retry.state === 'wrong' && <button className="btn small primary" onClick={() => setRetry({ state: 'try' })}>Try again</button>}{(retry.state === 'try' || retry.state === 'wrong') && <button className="btn small" onClick={() => { token.current++; setRetry({ state: 'shown' }); }}>Show the move</button>}<button className="btn small" onClick={() => { token.current++; setRetry(null); }}>Back to review</button></div>
              : nextKey && <div className="actions"><button className="textbtn" onClick={() => to(nextKey.ply)}>Next key moment</button></div>}
          </section></div>
          <WinGraph review={review} ply={ply} height={70} onPick={to} />
          <MoveList tree={tree} current={node.id} onSelect={(id) => to(line.findIndex((n) => n.id === id))} labels={labels} result={g.result} />
          <div className="rv-strip">
            <button className="iconbtn" aria-label="Previous move (left arrow)" disabled={!ply} onClick={steps.prev}><Icon name="prev" /></button>
            <div ref={strip}>{review.moves.map((x) => <button key={x.ply} aria-current={x.ply === ply || undefined} onClick={() => to(x.ply)}>{x.color === 'w' && <i className="num">{Math.ceil(x.ply / 2)}.</i>}{(isError(x.label) || x.label === 'brilliant' || x.label === 'great') && <LabelBadge label={x.label} size={16} />}{x.san}</button>)}</div>
            <button className="iconbtn" aria-label="Next move (right arrow)" disabled={end} onClick={steps.next}><Icon name="next" /></button>
          </div>
          <div className="rv-bar">
            {tool('eye', 'Show', typeof peek === 'number', !!retry || !follow.length, () => setPeek(typeof peek === 'number' ? null : 0))}
            {tool('target', 'Best', peek === 'best', !!retry || !m?.bestUci || m.uci === m.bestUci, () => setPeek(peek === 'best' ? null : 'best'))}
            {tool('retry', 'Retry', !!retry, !wrong, () => { setPeek(null); setRetry({ state: 'try' }); })}
            <button className="btn primary big" onClick={() => (end ? setView('summary') : steps.next())}>{end ? 'Summary' : 'Next'}</button>
          </div>
        </>}
      </aside>
    </main>
    <Dialog open={ask} onClose={() => setAsk(false)} title="Delete this game?"><p>The game and its review are removed from this browser. It can’t be undone.</p><div className="dialog-acts"><button className="btn" onClick={() => setAsk(false)}>Keep it</button><button className="btn danger" onClick={() => { reviewing.set({ id: null, ply: 0 }); deleteGame(g.id); go('library'); }}>Delete</button></div></Dialog>
  </>);
}
