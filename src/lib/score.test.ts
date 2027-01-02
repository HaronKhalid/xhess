import { describe, expect, it } from 'vitest';
import { levelSize, puzzleLevel } from './progress';
import { puzzlePoints } from './scoring';

describe('puzzle points', () => {
  const clean = { mistakes: 0, hinted: false, shown: false };
  it('reward a clean solve far more than a messy one', () => {
    expect(puzzlePoints(clean)).toBe(100);
    expect(puzzlePoints({ ...clean, hinted: true })).toBe(50);
    expect(puzzlePoints({ ...clean, mistakes: 1 })).toBe(12);
    expect(puzzlePoints({ ...clean, mistakes: 1, hinted: true })).toBe(12);
    expect(puzzlePoints({ ...clean, mistakes: 4 })).toBe(10);
    expect(puzzlePoints({ ...clean, shown: true })).toBe(0);
  });
});
describe('puzzle levels', () => {
  it('start at 1 and need 200 more points each time', () => {
    expect(puzzleLevel(0)).toEqual({ level: 1, into: 0, size: 1000 });
    expect(puzzleLevel(999)).toMatchObject({ level: 1, into: 999 });
    expect(puzzleLevel(1000)).toEqual({ level: 2, into: 0, size: 1200 });
    expect(puzzleLevel(2250)).toEqual({ level: 3, into: 50, size: 1400 });
    expect(levelSize(10)).toBe(2800);
  });
});
