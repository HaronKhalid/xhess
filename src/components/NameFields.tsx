import { useId } from 'react';
import { Icon } from './Icon';
import { NAME_MAX, profile } from '../lib/profile';

export interface Names { w: string; b: string }

/** Who is playing White and Black. Saved opponents are offered as you type. */
export function NameFields({ names, onChange, onDone }: { names: Names; onChange: (n: Names) => void; onDone?: (name: string) => void }) {
  const { name, opponents } = profile.use(), list = useId();
  return (
    <div className="names">
      {(['w', 'b'] as const).map((c) => (
        <label key={c} className="field"><span><i className={`turn-sq ${c}`} />{c === 'w' ? 'White' : 'Black'}</span>
          <input value={names[c]} list={list} maxLength={NAME_MAX} placeholder={c === 'w' ? 'White' : 'Black'} autoComplete="off" onChange={(e) => onChange({ ...names, [c]: e.target.value })} onBlur={(e) => onDone?.(e.target.value)} /></label>
      ))}
      <button type="button" className="btn small" onClick={() => onChange({ w: names.b, b: names.w })}><Icon name="swap" />Swap colours</button>
      <datalist id={list}>{[name.trim(), ...opponents].filter(Boolean).map((o) => <option key={o} value={o} />)}</datalist>
    </div>
  );
}
