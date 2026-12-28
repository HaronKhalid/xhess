import { useSyncExternalStore } from 'react';

export const ROUTES = ['home', 'play', 'game', 'analysis', 'review', 'puzzles', 'solve', 'daily', 'playcoach', 'rush', 'battle', 'leaders', 'learn', 'lesson', 'endgames', 'drill', 'coaches', 'insights', 'library', 'friend', 'preferences', 'editor', 'explorer', 'progress', 'puzzlestats', 'licences'] as const;
export type Route = (typeof ROUTES)[number];
const parts = () => location.hash.slice(1).split('/');
const read = (): Route => { const h = parts()[0] as Route; return ROUTES.includes(h) ? h : 'home'; };
const readParam = () => parts()[1] ?? '';
const subscribe = (f: () => void) => { addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); };
export const go = (r: Route, param?: string) => { location.hash = param ? `${r}/${param}` : r; };
export const useRoute = () => useSyncExternalStore(subscribe, read);
/** The part after the slash, for example the lesson in #lesson/fork. */
export const useParam = () => useSyncExternalStore(subscribe, readParam);
