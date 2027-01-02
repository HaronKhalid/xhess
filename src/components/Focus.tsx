import { useSyncExternalStore, type ReactNode } from 'react';
import { Icon } from './Icon';

const phone = matchMedia('(max-width: 820px) and (min-height: 501px)');
export const usePhone = () => useSyncExternalStore((f) => { phone.addEventListener('change', f); return () => phone.removeEventListener('change', f); }, () => phone.matches);

/** The phone screen for playing and solving: nothing but the board, what is said about it, and a toolbar. */
export function Focus({ title, onBack, action, top, above, board, below, under, tools }: { title: ReactNode; onBack: () => void; action?: ReactNode; top?: ReactNode; above?: ReactNode; board: ReactNode; below?: ReactNode; under?: ReactNode; tools: ReactNode }) {
  return (
    <main className="focus" id="main">
      <header><button className="iconbtn" aria-label="Back" onClick={onBack}><Icon name="prev" /></button><h1>{title}</h1><span>{action}</span></header>
      <div className="focus-top">{top}</div>
      <div className="focus-board">{above}{board}{below}</div>
      {/* Always there: it takes the same room as the top, which keeps the board in the middle of the screen. */}
      <div className="focus-under">{under}</div>
      <nav className="focus-tools" aria-label="Actions">{tools}</nav>
    </main>
  );
}
export function Tool({ icon, name, onClick, disabled, on, primary }: { icon: string; name: string; onClick: () => void; disabled?: boolean; on?: boolean; primary?: boolean }) {
  return <button className={primary ? 'main' : undefined} aria-pressed={on} disabled={disabled} onClick={onClick}><Icon name={icon} size={24} /><span>{name}</span></button>;
}
