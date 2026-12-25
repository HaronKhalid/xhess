import { useSyncExternalStore } from 'react';

/** A tiny persisted store. Storage can be missing or full, so every access is guarded. */
export function createStore<T extends object>(key: string, initial: T) {
  let state = initial;
  try { const raw = localStorage.getItem(key); if (raw) state = { ...initial, ...JSON.parse(raw) }; } catch { /* start fresh */ }
  const subs = new Set<() => void>();
  const get = () => state;
  const set = (patch: Partial<T> | ((s: T) => Partial<T>)) => {
    state = { ...state, ...(typeof patch === 'function' ? patch(state) : patch) };
    try { localStorage.setItem(key, JSON.stringify(state)); } catch { /* keep working in memory */ }
    subs.forEach((f) => f());
  };
  const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
  const use = () => useSyncExternalStore(subscribe, get);
  return { get, set, use };
}
