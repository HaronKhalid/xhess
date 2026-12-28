import { useEffect, useId, useRef, type ReactNode } from 'react';
import { Icon } from './Icon';

/** A modal built on the native dialog element, so focus is trapped and Escape closes it. */
export function Dialog({ open, onClose, title, children, wide = false, className = '' }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean; className?: string }) {
  const ref = useRef<HTMLDialogElement>(null), id = useId();
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      d.showModal();
      // The browser focuses the close button, which rings it as if it were the thing to press; focus the dialog instead.
      if (document.activeElement?.getAttribute('aria-label') === 'Close') { d.tabIndex = -1; d.focus(); }
    }
    if (!open && d.open) d.close();
  }, [open]);
  if (!open) return null;
  return (
    <dialog ref={ref} className={`dialog${wide ? ' wide' : ''} ${className}`} aria-labelledby={id} onCancel={(e) => { e.preventDefault(); onClose(); }}
      onPointerDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="dialog-in">
        <header><h2 id={id}>{title}</h2><button className="iconbtn" aria-label="Close" onClick={onClose}><Icon name="close" /></button></header>
        {children}
      </div>
    </dialog>
  );
}
