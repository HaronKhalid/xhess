import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { BOTS } from './bots';
import { judge } from './drill';
import { dailyPart, dailyPuzzle } from './daily';
import { PUZZLE_PARTS, PUZZLE_TOTAL } from './puzzleParts';
import { stepFens } from './lessonRun';
import { DRILLS, findDrill, LESSONS } from './lessons';
import { BATTLE_MS, botRace, pickPuzzle, STRIKES, tally } from './race';
import { mainTheme, THEMES } from './themes';
import { dayStreak, weakestTheme } from './training';
import { splitUci } from './tree';
import type { Puzzle } from './types';

describe('lessons', () => {
  it('have unique ids and known themes', () => {
    expect(new Set(LESSONS.map((l) => l.id)).size).toBe(LESSONS.length);
    LESSONS.forEach((l) => l.course.theme && expect(THEMES[l.course.theme]).toBeTruthy());
  });
  it('no lesson position has the side that just moved still in check', () => {
    const wrong = LESSONS.flatMap((l) => stepFens(l).filter((fen) => {
      const [board, side, ...rest] = fen.split(' ');
      return new Chess([board, side === 'w' ? 'b' : 'w', rest[0], '-', 0, 1].join(' '), { skipValidation: true }).inCheck();
    }).map(() => l.id));
    expect(wrong).toEqual([]);
  });
  it('accepts every mate in one when a lesson asks for mate', () => {
    LESSONS.forEach((l) => { const fens = stepFens(l); l.steps.forEach((s, i) => {
      if (!s.moves) return;
      const mates = new Chess(fens[i]).moves({ verbose: true }).filter((m) => m.san.endsWith('#')).map((m) => m.lan);
      if (mates.includes(s.moves[0])) expect([l.id, mates.filter((m) => !s.moves!.includes(m))]).toEqual([l.id, []]);
    }); });
  });
  it.each(LESSONS.map((l) => [l.id, l] as const))('%s: every move and reply is legal', (_, l) => {
    const fens = stepFens(l);
    l.steps.forEach((s, i) => {
      s.moves?.forEach((m) => expect(() => new Chess(fens[i]).move(splitUci(m))).not.toThrow());
      // A step that carries on can only follow one answer.
      if (!l.steps[i + 1]?.fen && l.steps[i + 1]) expect(s.moves).toHaveLength(1);
      if (/^Checkmate\b/.test(s.done ?? '')) { const c = new Chess(fens[i]); c.move(splitUci(s.moves![0])); expect(c.isCheckmate()).toBe(true); }
    });
  });
});

describe('endgame judge', () => {
  it('accepts mate and refuses stalemate', () => {
    const q = { ...findDrill('queen')!, fen: '3k4/8/3K4/8/8/8/8/7Q w - - 0 1' };
    expect(judge(q, ['h1h8'])?.ok).toBe(true);
    expect(judge({ ...q, fen: 'k7/8/1K6/8/8/8/8/2Q5 w - - 0 1' }, ['c1c7'])).toMatchObject({ ok: false });
    expect(judge(q, [])).toBeNull();
  });
  it('waits a move before trusting a new queen', () => {
    const d = { ...findDrill('king-pawn')!, fen: '8/P6k/8/8/8/8/8/K7 w - - 0 1' };
    expect(judge(d, ['a7a8q'])).toBeNull();
    expect(judge(d, ['a7a8q', 'h7g7'])?.ok).toBe(true);
  });
  it('ends a hold after enough moves, or when the pawn queens', () => {
    const d = { ...findDrill('hold-pawn')!, hold: 1 };
    expect(judge(d, ['e8e7', 'e5d5'])?.ok).toBe(true);
    expect(judge({ ...d, hold: 9, fen: '8/P7/8/8/8/8/7k/K7 b - - 0 1' }, ['h2h3', 'a7a8q'])?.ok).toBe(false);
  });
  it('has valid positions', () => DRILLS.forEach((d) => expect(new Chess(d.fen).isGameOver()).toBe(false)));
});

describe('races', () => {
  it('stops a bot at three misses or the end of time, and stronger bots do better', () => {
    const mean = (l: number) => { let n = 0; for (let i = 0; i < 300; i++) { const r = botRace(l), t = tally(r, BATTLE_MS); expect(t.strikes).toBeLessThanOrEqual(STRIKES); expect(r.at(-1)!.at).toBeLessThanOrEqual(BATTLE_MS); n += t.score; } return n / 300; };
    const m = BOTS.slice(0, 8).map((b) => mean(b.level)); for (let i = 1; i < m.length; i++) expect(m[i]).toBeGreaterThan(m[i - 1]);
  });
  it('never repeats a puzzle and runs out cleanly', () => {
    const all = [1, 2].map((n) => ({ id: String(n), rating: n } as Puzzle));
    expect(pickPuzzle(all, 1, new Set(['1']))?.id).toBe('2');
    expect(pickPuzzle(all, 1, new Set(['1', '2']))).toBeUndefined();
  });
});

describe('progress', () => {
  it('counts day streaks, and today does not break one', () => {
    const now = new Date(2026, 2, 1, 9);
    expect(dayStreak({ '2026-02-28': 1, '2026-02-27': 2 }, now)).toBe(2);
    expect(dayStreak({ '2026-03-01': 1, '2026-02-28': 1 }, now)).toBe(2);
    expect(dayStreak({ '2026-02-27': 1 }, now)).toBe(0);
  });
  it('names a weak theme only with enough tries', () => {
    expect(weakestTheme({ fork: [0, 2], pin: [2, 5], skewer: [5, 5] })).toBe('pin');
    expect(weakestTheme({})).toBeUndefined();
  });
});

type Row = [string, string, string, number, string];
const files = import.meta.glob('../../public/puzzles/*.json', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const parts = new Map(Object.entries(files).map(([f, raw]) => [Number(f.match(/(\d+)\.json$/)![1]), JSON.parse(raw) as Row[]]));
it('ships about 30,000 playable puzzles in parts by rating, each with a named theme', () => {
  const rows = [...parts.values()].flat();
  expect([...parts.keys()].sort((a, b) => a - b)).toEqual(PUZZLE_PARTS);
  expect(rows.length).toBe(PUZZLE_TOTAL); expect(rows.length).toBeGreaterThan(29000);
  expect(new Set(rows.map((r) => r[0])).size).toBe(rows.length);
  for (const [n, list] of parts) expect(list.every((r) => Math.floor(r[3] / 100) === n)).toBe(true);
  expect(rows.every((r) => THEMES[mainTheme(r[4].split(' '))] && r[2].split(' ').length % 2 === 0)).toBe(true);
});
it('finds the daily puzzle from its one part, whatever else is loaded', () => {
  const all = [...parts].flatMap(([, l]) => l.map(([id, fen, moves, rating]) => { const [setup, ...solution] = moves.split(' '); return { id, fen, setup, solution, rating, tags: [], theme: '' } as Puzzle; }));
  for (const day of ['2027-01-02', '2027-01-03', '2027-02-28']) {
    const p = dailyPuzzle(all, day);
    expect(p).toBeTruthy(); expect(dailyPuzzle(all.filter((x) => Math.floor(x.rating / 100) === dailyPart(day)), day)).toBe(p);
  }
});

