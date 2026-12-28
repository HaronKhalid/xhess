export type Pace = 'Bullet' | 'Blitz' | 'Rapid' | 'Classical' | 'No clock';
export const PACES: Pace[] = ['Bullet', 'Blitz', 'Rapid', 'Classical', 'No clock'];
export const PACE_ICON: Record<Pace, string> = { Bullet: 'target', Blitz: 'bolt', Rapid: 'clock', Classical: 'learn', 'No clock': 'play' };

/** Time controls are written "minutes+increment in seconds", for example "3+2". */
export const PRESETS: { pace: Pace; list: string[] }[] = [
  { pace: 'Bullet', list: ['1+0', '1+1', '2+1'] },
  { pace: 'Blitz', list: ['3+0', '3+2', '5+0', '5+3'] },
  { pace: 'Rapid', list: ['10+0', '10+5', '15+10', '30+0'] },
  { pace: 'Classical', list: ['60+0', '90+30'] },
  { pace: 'No clock', list: ['none'] },
];
export const MAX_MINUTES = 180, MAX_INCREMENT = 60;

export function parseTc(tc: string): { minutes: number; increment: number } | null {
  const m = /^(\d+(?:\.\d+)?)\+(\d+)$/.exec(tc);
  if (!m) return null;
  const minutes = Number(m[1]), increment = Number(m[2]);
  return minutes > 0 && minutes <= MAX_MINUTES && increment <= MAX_INCREMENT ? { minutes, increment } : null;
}

/** Judged by how long one side has for a game of about forty moves. */
export function paceOf(tc: string): Pace {
  const t = parseTc(tc);
  if (!t) return 'No clock';
  const total = t.minutes + (t.increment * 40) / 60;
  return total < 3 ? 'Bullet' : total < 10 ? 'Blitz' : total < 60 ? 'Rapid' : 'Classical';
}

export function tcName(tc: string): string {
  const t = parseTc(tc);
  if (!t) return 'No clock';
  const base = t.minutes < 1 ? `${Math.round(t.minutes * 60)} sec` : `${t.minutes}`;
  return t.increment ? `${base} + ${t.increment}` : t.minutes < 1 ? base : `${base} min`;
}
