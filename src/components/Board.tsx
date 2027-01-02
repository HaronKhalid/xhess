import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { Chess, type Square } from 'chess.js';
import type { Color, Label, PieceType } from '../lib/types';
import { BOARDS, settings } from '../lib/state';
import { START_FEN } from '../lib/tree';
import { LabelBadge } from './LabelBadge';
import { Piece, PIECE_NAME, type PieceSet } from './pieces';

export interface Arrow { from: string; to: string; kind?: 'best' | 'second' | 'third' | 'mine' | 'bad' }
export interface BoardProps {
  fen: string;
  orientation?: Color;
  /** Which side may be moved here. Leave out for a board that is only looked at. */
  movable?: Color | 'both' | null;
  onMove?: (uci: string) => void;
  lastMove?: string;
  arrows?: Arrow[];
  badge?: { square: string; label: Label } | null;
  /** Squares to point out, for example a puzzle hint. */
  hints?: string[];
  coords?: boolean;
  pieces?: PieceSet;
  dots?: boolean;
  label?: string;
  children?: ReactNode;
}
interface Pc { id: number; type: PieceType; color: Color; sq: string }

const FILES = 'abcdefgh';
let nextId = 1;
const readFen = (fen: string): Omit<Pc, 'id'>[] => fen.split(' ')[0].split('/').flatMap((row, r) => {
  let f = 0; const out: Omit<Pc, 'id'>[] = [];
  for (const ch of row) {
    if (/\d/.test(ch)) { f += Number(ch); continue; }
    out.push({ type: ch.toLowerCase() as PieceType, color: ch === ch.toUpperCase() ? 'w' : 'b', sq: FILES[f++] + (8 - r) });
  }
  return out;
});
const dist = (a: string, b: string) => Math.abs(a.charCodeAt(0) - b.charCodeAt(0)) + Math.abs(a.charCodeAt(1) - b.charCodeAt(1));

/** Keeps each piece's identity between positions, so it slides instead of being redrawn. */
function track(prev: Pc[], fen: string): { list: Pc[]; moved: number } {
  const next = readFen(fen), free = [...prev], out: (Pc | null)[] = next.map((n) => {
    const i = free.findIndex((p) => p.sq === n.sq && p.type === n.type && p.color === n.color);
    return i < 0 ? null : free.splice(i, 1)[0];
  });
  let moved = 0;
  next.forEach((n, k) => {
    if (out[k]) return;
    moved++;
    const pool = free.filter((p) => p.color === n.color && (p.type === n.type || p.type === 'p' || n.type === 'p'))
      .sort((a, b) => Number(b.type === n.type) - Number(a.type === n.type) || dist(a.sq, n.sq) - dist(b.sq, n.sq));
    if (pool[0]) free.splice(free.indexOf(pool[0]), 1);
    out[k] = { ...n, id: pool[0]?.id ?? nextId++ };
  });
  return { list: (out as Pc[]).sort((a, b) => a.id - b.id), moved };
}

export function Board({ fen, orientation = 'w', movable = null, onMove, lastMove, arrows = [], badge, hints = [], coords, pieces, dots, label, children }: BoardProps) {
  const s = settings.use();
  const set = pieces ?? s.pieces, showCoords = coords ?? s.coords !== 'off', showDots = dots ?? s.dots;
  const el = useRef<HTMLDivElement>(null);
  const hintId = useId(), arrowId = useId().replace(/[^\w]/g, '');
  const [selected, setSelected] = useState<string | null>(null);
  const [drag, setDrag] = useState<{ from: string; x: number; y: number; on: boolean; touch: boolean; reselect: boolean } | null>(null);
  const [promo, setPromo] = useState<{ from: string; to: string } | null>(null);
  const [mine, setMine] = useState<Arrow[]>([]);
  const [draw, setDraw] = useState<{ from: string; to: string } | null>(null);
  const [cursor, setCursor] = useState<string | null>(null);
  const [say, setSay] = useState('');
  const start = useRef({ x: 0, y: 0 });
  const dropped = useRef<string | null>(null);

  const [tracked, setTracked] = useState(() => ({ fen, ...track([], fen) }));
  let view = tracked;
  if (tracked.fen !== fen) { view = { fen, ...track(tracked.list, fen) }; setTracked(view); }

  const chess = useMemo(() => { try { return new Chess(fen); } catch { return new Chess(START_FEN); } }, [fen]);
  const turn = chess.turn();
  const canMove = movable === 'both' || movable === turn;
  const targets = useMemo(() => {
    const m = new Map<string, { capture: boolean; promotion: boolean }>();
    if (selected && canMove) chess.moves({ square: selected as Square, verbose: true }).forEach((x) => m.set(x.to, { capture: !!x.captured, promotion: !!x.promotion }));
    return m;
  }, [selected, chess, canMove]);
  const checkSq = useMemo(() => (chess.inCheck() ? view.list.find((p) => p.type === 'k' && p.color === turn)?.sq : undefined), [chess, view, turn]);

  useEffect(() => { setSelected(null); setPromo(null); setMine([]); setDrag(null); }, [fen]);
  useLayoutEffect(() => { dropped.current = null; });

  const flip = orientation === 'b';
  const xy = (sq: string) => { const f = FILES.indexOf(sq[0]), r = 8 - Number(sq[1]); return { x: flip ? 7 - f : f, y: flip ? 7 - r : r }; };
  const at = (x: number, y: number) => FILES[flip ? 7 - x : x] + (flip ? y + 1 : 8 - y);
  const locate = (e: { clientX: number; clientY: number }) => {
    const b = el.current!.getBoundingClientRect();
    const x = ((e.clientX - b.left) / b.width) * 8, y = ((e.clientY - b.top) / b.height) * 8;
    return { x, y, sq: x >= 0 && x < 8 && y >= 0 && y < 8 ? at(Math.floor(x), Math.floor(y)) : null };
  };
  const own = (sq: string) => { const p = chess.get(sq as Square); return !!p && p.color === turn && canMove; };
  const tryMove = (from: string, to: string, byDrag = false) => {
    const t = from === selected ? targets.get(to) : undefined;
    if (!t) return false;
    if (t.promotion) { setPromo({ from, to }); return true; }
    if (byDrag) dropped.current = to;
    setSelected(null);
    onMove?.(from + to);
    return true;
  };

  const down = (e: PointerEvent) => {
    if (promo) return;
    const p = locate(e);
    if (!p.sq) return;
    if (e.button === 2) { setDraw({ from: p.sq, to: p.sq }); el.current!.setPointerCapture(e.pointerId); return; }
    if (e.button !== 0) return;
    setMine([]); setCursor(null);
    if (!movable) return;
    if (selected && selected !== p.sq && tryMove(selected, p.sq)) return;
    if (own(p.sq)) {
      start.current = { x: e.clientX, y: e.clientY };
      setDrag({ from: p.sq, x: p.x, y: p.y, on: false, touch: e.pointerType === 'touch', reselect: selected === p.sq });
      setSelected(p.sq);
      el.current!.setPointerCapture(e.pointerId);
    } else setSelected(null);
  };
  const move = (e: PointerEvent) => {
    if (draw) { const p = locate(e); if (p.sq && p.sq !== draw.to) setDraw({ ...draw, to: p.sq }); return; }
    if (!drag) return;
    const p = locate(e);
    setDrag({ ...drag, x: p.x, y: p.y, on: drag.on || Math.hypot(e.clientX - start.current.x, e.clientY - start.current.y) > 4 });
  };
  const up = (e: PointerEvent) => {
    if (draw) {
      setMine((a) => { const same = a.filter((x) => x.from !== draw.from || x.to !== draw.to); return same.length < a.length ? same : [...a, { ...draw, kind: 'mine' }]; });
      setDraw(null); return;
    }
    if (!drag) return;
    const p = locate(e);
    if (drag.on) { if (p.sq && p.sq !== drag.from) { if (!tryMove(drag.from, p.sq, true)) setSelected(null); } }
    else if (drag.reselect) setSelected(null);
    setDrag(null);
  };

  const describe = (sq: string) => {
    const p = chess.get(sq as Square), t = targets.get(sq);
    return `${sq}, ${p ? (p.color === 'w' ? 'white ' : 'black ') + PIECE_NAME[p.type] : 'empty'}${t ? ', legal move' : ''}`;
  };
  const key = (e: KeyboardEvent) => {
    if (promo) { if (e.key === 'Escape') { setPromo(null); e.stopPropagation(); } return; }
    if (!movable) return;
    if (!cursor) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); const c = selected ?? (lastMove?.slice(2, 4) || (flip ? 'e7' : 'e2')); setCursor(c); setSay(describe(c)); }
      return;
    }
    const step: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    if (step[e.key]) {
      const { x, y } = xy(cursor), c = at(Math.min(7, Math.max(0, x + step[e.key][0])), Math.min(7, Math.max(0, y + step[e.key][1])));
      setCursor(c); setSay(describe(c));
    } else if (e.key === 'Enter' || e.key === ' ') {
      if (selected && targets.has(cursor)) tryMove(selected, cursor);
      else if (own(cursor)) { setSelected(cursor); setSay(`${describe(cursor)}, selected`); } else setSelected(null);
    } else if (e.key === 'Escape') { setCursor(null); setSelected(null); setSay('Square cursor off'); }
    else return;
    e.preventDefault(); e.stopPropagation();
  };

  const over = drag?.on ? at(Math.min(7, Math.max(0, Math.floor(drag.x))), Math.min(7, Math.max(0, Math.floor(drag.y)))) : null;
  const box = (sq: string) => { const { x, y } = xy(sq); return { left: `${x * 12.5}%`, top: `${y * 12.5}%` }; };
  const allArrows = [...arrows, ...mine, ...(draw && draw.from !== draw.to ? [{ ...draw, kind: 'mine' as const }] : [])];
  const promoAt = promo && xy(promo.to);

  // A framed board has its letters on the frame, left and below. A flat one has them small in the corner squares.
  const flat = BOARDS.find((b) => b.id === s.board)?.flat;
  const ranks = Array.from({ length: 8 }, (_, i) => at(0, i)[1]), files = Array.from({ length: 8 }, (_, i) => at(i, 7)[0]);
  return (
    <div className={`framed${flat ? ' flat' : ''}`}>
    {showCoords && !flat && <div className="rim" aria-hidden="true">{([['left', ranks], ['bottom', files]] as const).map(([k, v]) => <span key={k} className={k}>{v.map((c) => <b key={c}>{c}</b>)}</span>)}</div>}
    <div
      ref={el} className={`board${movable ? ' live' : ''}${view.moved > 6 ? ' jump' : ''}${drag?.on ? ' dragging' : ''}`}
      role={movable ? 'application' : 'img'} tabIndex={movable ? 0 : undefined}
      aria-label={label ?? `Chess board, ${turn === 'w' ? 'White' : 'Black'} to move`} aria-describedby={movable ? hintId : undefined}
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { setDrag(null); setDraw(null); }}
      onContextMenu={(e) => e.preventDefault()} onKeyDown={key} onBlur={() => setCursor(null)}
    >
      <div className="squares" aria-hidden="true">
        {Array.from({ length: 64 }, (_, i) => {
          const x = i % 8, y = i >> 3, sq = at(x, y), dark = (x + y) % 2 === 1;
          const last = lastMove && (lastMove.slice(0, 2) === sq || lastMove.slice(2, 4) === sq);
          const t = showDots ? targets.get(sq) : undefined;
          return (
            <div key={i} className={`sq ${dark ? 'dark' : 'light'}${last ? ' last' : ''}${last && badge?.square === lastMove!.slice(2, 4) ? ' tinted' : ''}${selected === sq ? ' sel' : ''}${over === sq ? ' over' : ''}${checkSq === sq ? ' check' : ''}${hints.includes(sq) ? ' hint' : ''}${cursor === sq ? ' cursor' : ''}`}
              style={last && badge ? { ['--tint' as string]: `var(--l-${badge.label})` } : undefined}>
              {flat && showCoords && x === 0 && <span className="co rank">{sq[1]}</span>}
              {flat && showCoords && y === 7 && <span className="co file">{sq[0]}</span>}
              {t && <span className={t.capture ? 'ring' : 'dot'} />}
            </div>
          );
        })}
      </div>
      <div className="men" aria-hidden="true">
        {view.list.map((p) => {
          const dragging = drag?.on && drag.from === p.sq, q = xy(p.sq);
          const pos = dragging ? { x: drag.x - 0.5, y: drag.y - (drag.touch ? 1 : 0.5) } : q;
          return (
            <div key={p.id} className={`man${dragging ? ' held' : ''}${dragging && drag.touch ? ' touch' : ''}${dropped.current === p.sq ? ' snap' : ''}`} style={{ transform: `translate(${pos.x * 100}%, ${pos.y * 100}%)`, zIndex: dragging ? 20 : q.y + 1 }}>
              <Piece type={p.type} color={p.color} set={set} style={s.style} />
            </div>
          );
        })}
      </div>
      {allArrows.length > 0 && (
        <svg className="arrows" viewBox="0 0 8 8" aria-hidden="true">
          <defs>{['best', 'second', 'third', 'mine', 'bad'].map((k) => (
            <marker key={k} id={`${arrowId}-${k}`} viewBox="0 0 10 10" refX="4" refY="5" markerWidth="2.700" markerHeight="2.700" orient="auto"><path className={`tip ${k}`} d="M0 0 10 5 0 10z" /></marker>
          ))}</defs>
          {allArrows.map((a, i) => {
            const p = xy(a.from), q = xy(a.to), k = a.kind ?? 'best';
            if (a.from === a.to) return <circle key={i} className={`spot ${k}`} cx={p.x + 0.5} cy={p.y + 0.5} r=".440" />;
            const dx = q.x - p.x, dy = q.y - p.y, len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len;
            return <line key={i} className={`shaft ${k}`} x1={p.x + 0.5 + ux * 0.25} y1={p.y + 0.5 + uy * 0.25} x2={q.x + 0.5 - ux * 0.3} y2={q.y + 0.5 - uy * 0.3} markerEnd={`url(#${arrowId}-${k})`} />;
          })}
        </svg>
      )}
      {badge && <div className={`board-badge${xy(badge.square).x === 7 ? ' edge-r' : ''}${xy(badge.square).y === 0 ? ' edge-t' : ''}`} style={box(badge.square)} key={badge.square + badge.label}><LabelBadge label={badge.label} size={32} /></div>}
      {promo && promoAt && (
        <>
          <div className="promo-scrim" onPointerDown={(e) => { e.stopPropagation(); setPromo(null); setSelected(null); }} />
          <div className="promo" role="dialog" aria-label="Choose a promotion piece" onPointerDown={(e) => e.stopPropagation()}
            style={{ left: `${promoAt.x * 12.5}%`, ...(promoAt.y === 0 ? { top: 0 } : { bottom: 0, flexDirection: 'column-reverse' as const }) }}>
            {(['q', 'n', 'r', 'b'] as PieceType[]).map((t, i) => (
              <button key={t} autoFocus={i === 0} aria-label={PIECE_NAME[t]} onClick={() => { const m = promo; setPromo(null); setSelected(null); onMove?.(m.from + m.to + t); }}><Piece type={t} color={turn} set={set} style={s.style} /></button>
            ))}
          </div>
        </>
      )}
      {children}
      {movable && <><span id={hintId} className="sr">Press Enter, then use the arrow keys to choose squares. Escape stops.</span><span className="sr" aria-live="assertive">{say}</span></>}
    </div>
    </div>
  );
}
