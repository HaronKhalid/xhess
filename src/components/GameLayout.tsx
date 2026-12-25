import { useEffect, type ReactNode } from 'react';
import { Icon } from './Icon';

/** The board always fits: its size comes from the space left over, never from the content beside it. */
export function GameLayout({ top, bottom, board, bar, panel, title }: { top: ReactNode; bottom: ReactNode; board: ReactNode; bar?: ReactNode; panel: ReactNode; title: string }) {
  return (
    <main className={`game${bar ? ' with-bar' : ''}`} id="main">
      <h1 className="sr">{title}</h1>
      <div className="stage"><div className="table">{top}<div className="boardrow">{bar}{board}</div>{bottom}</div></div>
      <aside className="panel" aria-label="Game panel">{panel}</aside>
    </main>
  );
}

export interface Steps { first: () => void; prev: () => void; next: () => void; last: () => void; flip: () => void }
/** Left and right step through moves, Home and End jump, F flips. Ignored while typing or in a dialog. */
export function useStepKeys(s: Steps) {
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test(t.tagName) || document.querySelector('dialog[open]')) return;
      const act = { ArrowLeft: s.prev, ArrowRight: s.next, Home: s.first, End: s.last, f: s.flip, F: s.flip }[e.key];
      if (act) { e.preventDefault(); act(); }
    };
    addEventListener('keydown', f);
    return () => removeEventListener('keydown', f);
  });
}
export function StepButtons({ s, atStart, atEnd, children }: { s: Steps; atStart: boolean; atEnd: boolean; children?: ReactNode }) {
  return (
    <div className="steps" role="group" aria-label="Step through moves">
      <button className="iconbtn" aria-label="First move" disabled={atStart} onClick={s.first}><Icon name="first" /></button>
      <button className="iconbtn" aria-label="Previous move (left arrow)" disabled={atStart} onClick={s.prev}><Icon name="prev" /></button>
      <button className="iconbtn" aria-label="Next move (right arrow)" disabled={atEnd} onClick={s.next}><Icon name="next" /></button>
      <button className="iconbtn" aria-label="Last move" disabled={atEnd} onClick={s.last}><Icon name="last" /></button>
      <button className="iconbtn" aria-label="Flip board (F)" title="Flip board (F)" onClick={s.flip}><Icon name="flip" /></button>
      {children}
    </div>
  );
}
