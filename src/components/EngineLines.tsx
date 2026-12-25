import type { Color, EngineLine } from '../lib/types';
import { pvToSan, type EngineStatus } from '../lib/engine';
import { formatScore, winChance } from '../lib/score';
import { Icon } from './Icon';

export interface EngineLinesProps {
  fen: string; lines: EngineLine[]; count: number; depth: number; target: number;
  on: boolean; status: EngineStatus; over?: string;
  onToggle: () => void; onPlay: (moves: string[]) => void; onRetry: () => void;
}
export function EngineLines({ fen, lines, count, depth, target, on, status, over, onToggle, onPlay, onRetry }: EngineLinesProps) {
  const turn = fen.split(' ')[1] as Color, no = Number(fen.split(' ')[5]);
  const thinking = on && !over && status !== 'error' && depth < target;
  return (
    <section className="engine" aria-label="Engine lines">
      <header>
        <button role="switch" aria-checked={on} className="switch" onClick={onToggle}><i /><span>Engine</span></button>
        <span className="depth num" aria-live="off">
          {!on ? 'Off' : over ? 'Game over' : status === 'loading' ? 'Loading engine…' : status === 'error' ? 'Not running' : <>{thinking && <i className="pulse" />}Depth {depth || '–'}<span className="dim"> of {target}</span></>}
        </span>
      </header>
      {on && status === 'error' && (
        <div className="inline-error" role="alert"><Icon name="warn" /><p>The engine didn’t start. You can still move pieces and browse the game.</p><button className="btn small" onClick={onRetry}>Try again</button></div>
      )}
      {on && over && <p className="engine-over">{over}</p>}
      {on && !over && status !== 'error' && (
        <ol>
          {Array.from({ length: count }, (_, i) => {
            const l = lines[i];
            if (!l) return <li key={i} className="skeleton" aria-hidden="true" />;
            const sans = pvToSan(fen, l.pv, 9);
            return (
              <li key={i}>
                <span className={`score num ${winChance(l.score) >= 50 ? 'w' : 'b'}`}>{formatScore(l.score)}</span>
                <span className="pv">
                  {sans.map((s, k) => {
                    const white = (turn === 'w') === (k % 2 === 0), n = no + Math.floor((k + (turn === 'b' ? 1 : 0)) / 2);
                    return <button key={k} onClick={() => onPlay(l.pv.slice(0, k + 1))}>{white ? <small>{n}.</small> : k === 0 ? <small>{n}…</small> : null}{s}</button>;
                  })}
                </span>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
