import { TileStone } from './Tile';
import { Scenery } from './Scenery';

export interface Step { key: string; mark: React.ReactNode; name?: string; state: 'done' | 'now' | 'todo'; flag?: string; onClick?: () => void; zone?: string; /** The highest step of its zone. */ top?: boolean }
const SWAY = [0, 42, 80, 42, 0, -42, -80, -42];

/** Stepping stones that wind down the page. */
export function Path({ steps, label, from = 0, dense }: { steps: Step[]; label: string; from?: number; dense?: boolean }) {
  return (
    <ol className="path" aria-label={label}>
      {steps.map((s, i) => {
        const inner = <>{s.flag && <span className="flag">{s.flag}</span>}<span className="stone"><TileStone done={s.state === 'done'} />{s.state !== 'done' && <span>{s.mark}</span>}</span>{s.name && <span className="stone-name">{s.name}</span>}</>;
        const x = SWAY[(i + from) % SWAY.length];
        return <li key={s.key} className={`${s.state}${s.zone ? ` zone-${s.zone}` : ''}${s.top ? ' zone-top' : ''}${x > 0 ? ' east' : ''}`} style={{ ['--x' as string]: x + 'px' }}>
          {s.zone && <Scenery zone={s.zone} i={i + from} x={x} dense={dense} />}
          {s.onClick ? <button onClick={s.onClick} aria-current={s.state === 'now' ? 'step' : undefined}>{inner}</button> : <div>{inner}</div>}</li>;
      })}
    </ol>
  );
}
