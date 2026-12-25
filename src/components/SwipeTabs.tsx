import { useEffect, useRef, useState, type ReactNode } from 'react';

export interface Tab { id: string; name: string; body: ReactNode }
/** Tabs whose panels sit side by side in a scroller, so a phone can swipe between them. */
export function SwipeTabs({ tabs, label, active, onChange }: { tabs: Tab[]; label: string; active?: string; onChange?: (id: string) => void }) {
  const [own, setOwn] = useState(tabs[0].id);
  const cur = active ?? own, idx = Math.max(0, tabs.findIndex((t) => t.id === cur));
  const box = useRef<HTMLDivElement>(null), bar = useRef<HTMLDivElement>(null), settle = useRef(0), auto = useRef(false);
  const pick = (id: string) => { setOwn(id); onChange?.(id); };
  useEffect(() => {
    const b = box.current; if (!b) return;
    const go = (smooth: boolean) => {
      if (Math.abs(b.scrollLeft - idx * b.clientWidth) < 2) return;
      auto.current = true;
      b.scrollTo({ left: idx * b.clientWidth, behavior: smooth && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'instant' });
    };
    go(true);
    const ro = new ResizeObserver(() => go(false)); ro.observe(b);
    return () => ro.disconnect();
  }, [idx]);
  const onScroll = () => {
    clearTimeout(settle.current);
    settle.current = window.setTimeout(() => {
      const b = box.current; if (!b) return;
      const i = Math.round(b.scrollLeft / b.clientWidth);
      if (auto.current) { auto.current = false; if (i === idx) return; }
      if (tabs[i] && i !== idx) pick(tabs[i].id);
    }, 90);
  };
  return (
    <div className="tabs">
      <div role="tablist" aria-label={label} ref={bar} onKeyDown={(e) => {
        const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (!d) return;
        e.stopPropagation(); e.preventDefault();
        const n = (idx + d + tabs.length) % tabs.length;
        pick(tabs[n].id); bar.current?.querySelectorAll('button')[n].focus();
      }}>
        {tabs.map((t, i) => <button key={t.id} role="tab" id={`tab-${t.id}`} aria-controls={`panel-${t.id}`} aria-selected={i === idx} tabIndex={i === idx ? 0 : -1} onClick={(e) => { pick(t.id); /* After a mouse click, arrow keys go back to stepping through moves. */ if (e.detail) e.currentTarget.blur(); }}>{t.name}</button>)}
      </div>
      <div className="panes" ref={box} onScroll={onScroll}>
        {tabs.map((t, i) => <div key={t.id} role="tabpanel" id={`panel-${t.id}`} aria-labelledby={`tab-${t.id}`} inert={i !== idx}>{t.body}</div>)}
      </div>
    </div>
  );
}
