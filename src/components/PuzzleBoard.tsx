import { useEffect, useMemo, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import { play, soundFor } from '../lib/sound';
import { splitUci } from '../lib/tree';
import type { Color, Puzzle } from '../lib/types';
import { Board } from './Board';

export const solverSide = (p: Puzzle): Color => (p.fen.split(' ')[1] === 'w' ? 'b' : 'w');
/** One puzzle, one try. Used against the clock, so there are no hints. Give it a key per puzzle. */
export function PuzzleBoard({ p, onResult }: { p: Puzzle; onResult: (ok: boolean) => void }) {
  const [moves, setMoves] = useState<string[]>([]), [state, setState] = useState<'wait' | 'solve' | 'right' | 'wrong'>('wait');
  const timers = useRef<number[]>([]), later = (f: () => void, ms: number) => { timers.current.push(window.setTimeout(f, ms)); };
  useEffect(() => { later(() => { setMoves([p.setup]); setState('solve'); }, 250); return () => timers.current.forEach(clearTimeout); }, []);
  const chess = useMemo(() => { const c = new Chess(p.fen); moves.forEach((m) => c.move(splitUci(m))); return c; }, [moves, p]);
  const side = solverSide(p), step = moves.length - 1, last = moves[moves.length - 1];
  const end = (ok: boolean) => { setState(ok ? 'right' : 'wrong'); play(ok ? 'right' : 'wrong'); later(() => onResult(ok), ok ? 300 : 650); };
  const onMove = (uci: string) => {
    const c = new Chess(chess.fen()), m = c.move(splitUci(uci));
    setMoves([...moves, uci]);
    if (uci !== p.solution[step] && !c.isCheckmate()) { end(false); return; }
    if (c.isCheckmate() || step + 1 >= p.solution.length) { end(true); return; }
    play(soundFor(m.san)); setState('wait');
    later(() => { setMoves([...moves, uci, p.solution[step + 1]]); setState('solve'); }, 280);
  };
  return <div className={`shaker ${state}`}><Board fen={chess.fen()} orientation={side} movable={state === 'solve' ? side : null} onMove={onMove} lastMove={last}
    badge={state === 'wrong' || state === 'right' ? { square: last.slice(2, 4), label: state === 'right' ? 'best' : 'mistake' } : null} /></div>;
}
