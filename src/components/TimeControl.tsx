import { useState } from 'react';
import { Dialog } from './Dialog';
import { Icon } from './Icon';
import { MAX_INCREMENT, MAX_MINUTES, PACE_ICON, paceOf, parseTc, PRESETS, tcName } from '../lib/time';

/** One button showing the clock in use; it opens every preset and a custom setting. */
export function TimeControl({ tc, onTc }: { tc: string; onTc: (t: string) => void }) {
  const [open, setOpen] = useState(false);
  const now = parseTc(tc);
  const [min, setMin] = useState(String(now?.minutes ?? 10)), [inc, setInc] = useState(String(now?.increment ?? 0));
  const custom = `${Number(min)}+${Number(inc)}`, ok = min !== '' && inc !== '' && !!parseTc(custom);
  const choose = (t: string) => { onTc(t); setOpen(false); };
  return (
    <>
      <button type="button" className="btn timebtn" aria-haspopup="dialog" onClick={() => setOpen(true)}><Icon name={PACE_ICON[paceOf(tc)]} size={20} /><span className="num">{tcName(tc)}</span><Icon name="down" size={16} /></button>
      <Dialog open={open} onClose={() => setOpen(false)} title="Time control" className="sheet">
        {PRESETS.map((g) => <div key={g.pace} className="tcgroup"><h3><Icon name={PACE_ICON[g.pace]} size={18} />{g.pace}</h3>
          <div>{g.list.map((t) => <button type="button" key={t} className="num" aria-pressed={tc === t} onClick={() => choose(t)}>{tcName(t)}</button>)}</div></div>)}
        <form className="tccustom" onSubmit={(e) => { e.preventDefault(); if (ok) choose(custom); }}>
          <h3>Custom</h3>
          <label className="field"><span>Minutes each</span><input type="number" inputMode="decimal" min="0.25" max={MAX_MINUTES} step="any" value={min} onChange={(e) => setMin(e.target.value)} /></label>
          <label className="field"><span>Seconds added per move</span><input type="number" inputMode="numeric" min="0" max={MAX_INCREMENT} step="1" value={inc} onChange={(e) => setInc(e.target.value)} /></label>
          <button className="btn primary" disabled={!ok}>{ok ? `Use ${tcName(custom)} (${paceOf(custom)})` : `Up to ${MAX_MINUTES} min and ${MAX_INCREMENT} s`}</button>
        </form>
      </Dialog>
    </>
  );
}
