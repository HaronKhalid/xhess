import { useEffect } from 'react';
import { lineId, spoken } from './speech';
import { settings } from './state';

/** Names of the recordings in public/voice, filled in at build time. */
declare const __VOICE_FILES__: string[];
const recorded = new Map(__VOICE_FILES__.map((f) => [f.replace(/\.\w+$/, ''), f]));

export interface Tone { pitch?: number; rate?: number }
let turn = 0, queue: Promise<void> = Promise.resolve(), audio: HTMLAudioElement | null = null;
const synth = () => (typeof speechSynthesis === 'undefined' ? null : speechSynthesis);

function englishVoice() {
  const all = synth()?.getVoices().filter((v) => v.lang.startsWith('en')) ?? [];
  return all.find((v) => /natural|neural|google/i.test(v.name)) ?? all.find((v) => v.default) ?? all[0];
}
const say = (text: string, tone: Tone) => new Promise<void>((done) => {
  const s = synth();
  if (!s) return done();
  const u = new SpeechSynthesisUtterance(spoken(text)), v = englishVoice();
  if (v) u.voice = v;
  u.lang = v?.lang ?? 'en-US'; u.pitch = tone.pitch ?? 1; u.rate = tone.rate ?? 1;
  // Some phones never report the end, so a long stop-gap keeps the queue moving.
  const t = setTimeout(done, 3000 + text.length * 90);
  u.onend = u.onerror = () => { clearTimeout(t); done(); };
  s.speak(u);
});
const playFile = (file: string, fallback: () => Promise<void>) => new Promise<void>((done) => {
  audio = new Audio('voice/' + file);
  audio.onended = () => done();
  audio.onerror = () => { void fallback().then(done); };
  audio.play().catch(() => done());
});

export function stopVoice() { turn++; audio?.pause(); audio = null; synth()?.cancel(); queue = Promise.resolve(); }

/** Reads lines in order. A recording is used when there is one, otherwise the device's own voice. */
export function speak(lines: string[], tone: Tone = {}, after = false) {
  if (!settings.get().voice || !lines.length || !navigator.userActivation?.hasBeenActive) return;
  if (!after) stopVoice();
  const mine = turn;
  for (const text of lines) queue = queue.then(() => {
    if (mine !== turn) return;
    const file = recorded.get(lineId(text));
    return file ? playFile(file, () => say(text, tone)) : say(text, tone);
  });
}

/** Reads the lines each time they change, and falls quiet when the screen is left. */
export function useSpoken(lines: string[], tone?: Tone) {
  const { voice } = settings.use(), key = lines.join('\n');
  useEffect(() => { speak(lines, tone); return stopVoice; }, [key, voice]);
}
