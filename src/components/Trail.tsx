import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { BOTS } from '../lib/bots';
import { BotFace } from './BotFace';
import { Icon } from './Icon';

const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Keeps the current step in view when the path opens or changes size, and says where it is once you scroll away. */
export function useCurrentStep(box: RefObject<HTMLDivElement | null>, at: unknown, share = 0.55) {
  const [away, setAway] = useState<'up' | 'down' | null>(null), moved = useRef(false);
  const find = useCallback(() => {
    const b = box.current, c = b?.querySelector<HTMLElement>('.now');
    if (!b || !c) return null;
    const r = c.getBoundingClientRect(), o = b.getBoundingClientRect();
    // The first step of a course opens at the top of the course, so its title and the coach are in view.
    const unit = c.previousElementSibling ? null : c.closest('.unit');
    return { b, top: r.top - o.top, bottom: r.bottom - o.top, to: b.scrollTop + (unit ? unit.getBoundingClientRect().top - o.top : r.top - o.top - b.clientHeight * share) };
  }, [box, share]);
  useLayoutEffect(() => {
    const b = box.current;
    if (!b) return;
    moved.current = false;
    const centre = () => { const f = find(); if (f && !moved.current) b.scrollTop = f.to; };
    centre();
    const watch = new ResizeObserver(centre), user = () => { moved.current = true; };
    watch.observe(b);
    b.addEventListener('wheel', user, { passive: true }); b.addEventListener('touchmove', user, { passive: true }); b.addEventListener('keydown', user);
    return () => { watch.disconnect(); b.removeEventListener('wheel', user); b.removeEventListener('touchmove', user); b.removeEventListener('keydown', user); };
  }, [box, find, at]);
  useEffect(() => {
    const b = box.current;
    if (!b) return;
    const look = () => { const f = find(); setAway(!f ? null : f.bottom < 20 ? 'up' : f.top > b.clientHeight - 20 ? 'down' : null); };
    look();
    b.addEventListener('scroll', look, { passive: true });
    return () => b.removeEventListener('scroll', look);
  }, [box, find, at]);
  const back = () => { const f = find(); if (f) f.b.scrollTo({ top: f.to, behavior: still() ? 'auto' : 'smooth' }); };
  return { away, back };
}

/** The round button that brings you back to your own step. */
export function JumpBack({ away, back, label }: { away: 'up' | 'down' | null; back: () => void; label: string }) {
  return away && <button className="jump-back" onClick={back} aria-label={label}><span className={away}><Icon name="down" size={26} /></span></button>;
}

/** A coach who says one thing about what comes next. */
export function CoachTip({ coach, children }: { coach: number; children: ReactNode }) {
  return <div className="coach-tip"><BotFace bot={BOTS[coach - 1]} size={56} mood="glad" /><p className="bubble">{children}</p></div>;
}
