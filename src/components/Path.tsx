import type { CSSProperties, ReactNode } from 'react';
import { TileStone } from './Tile';
import { Scenery } from './Scenery';

export interface Step { key: string; mark: ReactNode; name?: string; state: 'done' | 'now' | 'todo'; flag?: string; onClick?: () => void; zone: string; /** The highest step of its zone. */ top?: boolean }
/** Sideways steps, in half squares of the ground. Every tile lands exactly on a square. */
const BENDS = [0, 1, 2, 1, 0, -1, -2, -1], GENTLE = [0, 1, 0, -1];

/** Jewelled tiles that wind over a checkered ground. */
export function Path({ steps, label, from = 0, dense }: { steps: Step[]; label: string; from?: number; dense?: boolean }) {
  return (
    <ol className={`path${dense ? ' dense' : ''}`} aria-label={label}>
      {steps.map((s, i) => {
        const row = i + from, x = dense ? GENTLE[row % 4] : BENDS[row % 8];
        const inner = <>{s.flag && <span className="flag">{s.flag}</span>}<span className="stone"><TileStone zone={s.zone} state={s.state} /><span className="mark">{s.mark}</span></span>{s.name && <span className="stone-name">{s.name}</span>}</>;
        return <li key={s.key} className={`${s.state} zone-${s.zone}${s.top ? ' zone-top' : ''}${x > 0 ? ' east' : ''}${row % 2 ? ' odd' : ''}`} style={{ '--x': x } as CSSProperties}>
          <Scenery zone={s.zone} row={row} x={x} dense={dense} />
          {s.onClick ? <button onClick={s.onClick} aria-current={s.state === 'now' ? 'step' : undefined}>{inner}{s.state === 'done' && <span className="sr">, done</span>}</button> : <div>{inner}{s.state === 'done' && <span className="sr">, done</span>}</div>}</li>;
      })}
    </ol>
  );
}
