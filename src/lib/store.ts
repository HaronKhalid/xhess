import { useSyncExternalStore } from 'react';

const kind = (v: unknown) => (Array.isArray(v) ? 'array' : v === null ? 'null' : typeof v);

/** Keeps the saved fields that still have the right shape, so damaged data can't break a screen. */
export function restore<T extends object>(initial: T, raw: string | null, valid?: (s: T) => boolean): T {
  try {
    const saved: unknown = JSON.parse(raw ?? '');
    if (kind(saved) !== 'object') return initial;
    const next = { ...initial } as Record<string, unknown>;
    for (const [k, v] of Object.entries(saved as object)) if (!(k in next) || next[k] === null || kind(next[k]) === kind(v)) next[k] = v;
    return !valid || valid(next as T) ? (next as T) : initial;
  } catch { return initial; }
}

/** A tiny persisted store. Storage can be missing or full, so every access is guarded. */
export function createStore<T extends object>(key: string, initial: T, valid?: (s: T) => boolean) {
  let state = initial;
  try { state = restore(initial, localStorage.getItem(key), valid); } catch { /* storage is blocked */ }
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
