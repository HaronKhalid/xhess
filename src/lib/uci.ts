import type { Color, EngineLine, Score } from './types';

/** Parses one UCI "info" line. Scores come back from White's point of view. */
export function parseInfo(line: string, turn: Color): (EngineLine & { nodes: number; nps: number }) | null {
  if (!line.startsWith('info ') || !line.includes(' pv ') || / (lower|upper)bound /.test(line)) return null;
  const num = (k: string) => { const m = line.match(new RegExp(` ${k} (-?\\d+)`)); return m ? Number(m[1]) : undefined; };
  const sign = turn === 'w' ? 1 : -1;
  const s = line.match(/ score (cp|mate) (-?\d+)/);
  if (!s) return null;
  const score: Score = s[1] === 'cp' ? { cp: Number(s[2]) * sign } : { mate: Number(s[2]) * sign };
  return { rank: num('multipv') ?? 1, depth: num('depth') ?? 0, score, pv: line.split(' pv ')[1].trim().split(' '), nodes: num('nodes') ?? 0, nps: num('nps') ?? 0 };
}
