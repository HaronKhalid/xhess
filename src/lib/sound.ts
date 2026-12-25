import { settings } from './state';

let ctx: AudioContext | null = null;
/** Short synthesised wood and bell sounds, so there are no audio files to load. */
function tap(freq: number, dur: number, gain: number, at = 0, type: OscillatorType = 'triangle') {
  if (!ctx) return;
  const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(freq * 0.6, t + dur);
  g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dur);
}
export type Sound = 'move' | 'capture' | 'check' | 'win' | 'loss' | 'draw' | 'right' | 'wrong' | 'low';
export function play(s: Sound) {
  // Browsers block audio until the first tap or key press.
  if (!settings.get().sound || !navigator.userActivation?.hasBeenActive) return;
  try {
    ctx ||= new AudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
    if (s === 'move') tap(320, 0.07, 0.25);
    if (s === 'capture') { tap(260, 0.06, 0.3); tap(180, 0.1, 0.3, 0.035); }
    if (s === 'check') { tap(320, 0.07, 0.25); tap(760, 0.16, 0.12, 0.05, 'sine'); }
    if (s === 'win' || s === 'right') [523, 659, 784].forEach((f, i) => tap(f, 0.3, 0.12, i * 0.09, 'sine'));
    if (s === 'loss') [392, 330, 262].forEach((f, i) => tap(f, 0.35, 0.12, i * 0.13, 'sine'));
    if (s === 'draw') [440, 440].forEach((f, i) => tap(f, 0.25, 0.1, i * 0.16, 'sine'));
    if (s === 'wrong') tap(170, 0.2, 0.25);
    if (s === 'low') tap(900, 0.09, 0.1, 0, 'sine');
  } catch { /* audio is optional */ }
}
export const soundFor = (san: string): Sound => (/[+#]/.test(san) ? 'check' : san.includes('x') ? 'capture' : 'move');
