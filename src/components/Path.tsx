import { Icon } from './Icon';

export interface Step { key: string; mark: React.ReactNode; name?: string; state: 'done' | 'now' | 'todo'; flag?: string; onClick?: () => void }
const SWAY = [0, 46, 72, 46, 0, -46, -72, -46];

/** Stepping stones that wind down the page. */
export function Path({ steps, label, from = 0 }: { steps: Step[]; label: string; from?: number }) {
  return (
    <ol className="path" aria-label={label}>
      {steps.map((s, i) => {
        const inner = <>{s.flag && <span className="flag">{s.flag}</span>}<span className="stone"><span>{s.state === 'done' ? <Icon name="check" size={26} /> : s.mark}</span></span>{s.name && <span className="stone-name">{s.name}</span>}</>;
        return <li key={s.key} className={s.state} style={{ ['--x' as string]: SWAY[(i + from) % SWAY.length] + 'px' }}>
          {s.onClick ? <button onClick={s.onClick} aria-current={s.state === 'now' ? 'step' : undefined}>{inner}</button> : <div>{inner}</div>}</li>;
      })}
    </ol>
  );
}
