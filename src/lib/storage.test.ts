import { describe, expect, it, vi } from 'vitest';

const box = new Map<string, string>();
let full = false;
vi.stubGlobal('localStorage', { getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => { if (full) throw new Error('full'); box.set(k, v); }, removeItem: (k: string) => { box.delete(k); } });
const { createStore, restore } = await import('./store');
const { isGame } = await import('./db');
const { readBackup } = await import('./backup');

const initial = { n: 1, list: [] as string[], map: {} as Record<string, number>, game: null as null | { id: string } };
describe('saved data', () => {
  it('comes back after a reload', () => {
    createStore('t.a', initial).set({ n: 5, list: ['x'] });
    expect(createStore('t.a', initial).get()).toMatchObject({ n: 5, list: ['x'] });
  });
  it.each(['not json', '7', 'null', '[1]', ''])('starts fresh from %j', (raw) => { expect(restore(initial, raw)).toBe(initial); });
  it('keeps good fields and drops ones with the wrong shape', () => {
    expect(restore(initial, '{"n":"9","list":{},"map":{"a":2},"game":{"id":"g"}}')).toEqual({ n: 1, list: [], map: { a: 2 }, game: { id: 'g' } });
  });
  it('starts fresh when a check fails or throws', () => {
    expect(restore(initial, '{"n":9}', () => false)).toBe(initial);
    expect(restore(initial, '{"n":9}', () => { throw new Error('broken'); })).toBe(initial);
  });
  it('keeps working in memory when storage is full', () => {
    const s = createStore('t.b', { n: 0 });
    full = true; s.set({ n: 2 }); full = false;
    expect(s.get().n).toBe(2);
  });
});

const game = { id: 'g1', date: 1, white: 'You', black: 'Moss', result: '1-0', reason: 'checkmate', timeControl: 'none', moves: ['e2e4'] };
describe('backups', () => {
  it('reads games and only its own settings, leaving out damaged games', () => {
    const b = readBackup(JSON.stringify({ app: 'xhess', version: 1, games: [game, { ...game, id: 'g2', moves: ['e2e5'] }, { id: 3 }], data: { 'xhess.puzzles': '{}', other: 'x' } }));
    expect(b.games.map((g) => g.id)).toEqual(['g1']);
    expect(b.skipped).toBe(2);
    expect(Object.keys(b.data)).toEqual(['xhess.puzzles']);
  });
  it('refuses other files', () => {
    expect(() => readBackup('1. e4')).toThrow(/backup/);
    expect(() => readBackup('{"app":"else"}')).toThrow(/backup/);
  });
  it('rejects records without their basics', () => { expect(isGame(game)).toBe(true); expect(isGame({ ...game, moves: 'e2e4' })).toBe(false); });
});
