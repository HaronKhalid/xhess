import { createStore } from './store';

export const NAME_MAX = 20;
/** Your name, and the people you play on this device. */
export const profile = createStore<{ name: string; opponents: string[]; welcomed: boolean }>('xhess.profile', { name: '', opponents: [], welcomed: false }, (p) => p.opponents.every((o) => typeof o === 'string'));

/** Games store the person using the app as "You". This is how it is written on screen. */
export const shownName = (name: string) => (name === 'You' && profile.get().name.trim()) || name;
export const cleanName = (name: string) => name.replace(/\s+/g, ' ').trim().slice(0, NAME_MAX);

/** The saved list with this name first. Placeholders and your own name are not opponents. */
export function withOpponent(list: string[], name: string, own = ''): string[] {
  const n = cleanName(name), low = n.toLowerCase();
  if (!n || ['white', 'black', 'you', own.trim().toLowerCase()].includes(low)) return list;
  return [n, ...list.filter((o) => o.toLowerCase() !== low)].slice(0, 30);
}
export const saveOpponent = (name: string) => profile.set((p) => ({ opponents: withOpponent(p.opponents, name, p.name) }));
export const removeOpponent = (name: string) => profile.set((p) => ({ opponents: p.opponents.filter((o) => o !== name) }));
