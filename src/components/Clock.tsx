import { Icon } from './Icon';

export function formatClock(ms: number): string {
  const t = Math.max(0, ms);
  if (t < 20000) return `0:${(Math.floor(t / 100) / 10).toFixed(1).padStart(4, '0')}`;
  const s = Math.ceil(t / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
/** `ms` is the time left. `low` adds an icon as well as a colour, so it never relies on colour alone. */
export function Clock({ ms, active = false, low = false, label }: { ms: number; active?: boolean; low?: boolean; label: string }) {
  return (
    <div className={`clock${active ? ' active' : ''}${low ? ' low' : ''}`} role="timer" aria-label={`${label}: ${formatClock(ms)}${low ? ', low on time' : ''}`}>
      {low && <Icon name="clock" size={18} />}<span>{formatClock(ms)}</span>
    </div>
  );
}
