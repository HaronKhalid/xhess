import { useEffect } from 'react';
import { isNative } from './native';
import { lineId, spoken } from './speech';
import { settings } from './state';

/** Names of the recordings in public/voice, filled in at build time. */
declare const __VOICE_FILES__: string[];
const recorded = new Map(__VOICE_FILES__.map((f) => [f.replace(/\.\w+$/, ''), f]));

export interface Tone { pitch?: number; rate?: number }
let turn = 0, queue: Promise<void> = Promise.resolve(), audio: HTMLAudioElement | null = null;
// Settles when the voice is stopped, as a stopped line may never report its end.
let halt = () => {}, halted = new Promise<void>((r) => { halt = r; });
const synth = () => (typeof speechSynthesis === 'undefined' ? null : speechSynthesis);

function englishVoice() {
  const all = synth()?.getVoices().filter((v) => v.lang.startsWith('en')) ?? [];
  return all.find((v) => /natural|neural|google/i.test(v.name)) ?? all.find((v) => v.default) ?? all[0];
}
/** Android's web view has no speech of its own, so the app asks the phone's. */
const phoneVoice = () => import('@capacitor-community/text-to-speech').then((m) => m.TextToSpeech);
const sayOnPhone = (text: string, tone: Tone) => phoneVoice().then((t) => t.speak({ text: spoken(text), lang: 'en-US', pitch: tone.pitch ?? 1, rate: tone.rate ?? 1 })).catch(() => {});
/** The longest a line can take to read. Some phones never report the end, so nothing waits longer than this. */
const longest = (text: string) => 3000 + text.length * 90;
const say = (text: string, tone: Tone) => isNative() ? Promise.race([sayOnPhone(text, tone), new Promise<void>((done) => setTimeout(done, longest(text)))]) : new Promise<void>((done) => {
  const s = synth();
  if (!s) return done();
  const u = new SpeechSynthesisUtterance(spoken(text)), v = englishVoice();
  if (v) u.voice = v;
  u.lang = v?.lang ?? 'en-US'; u.pitch = tone.pitch ?? 1; u.rate = tone.rate ?? 1;
  const t = setTimeout(done, longest(text));
  u.onend = u.onerror = () => { clearTimeout(t); done(); };
  s.speak(u);
});
const playFile = (file: string, fallback: () => Promise<void>) => new Promise<void>((done) => {
  audio = new Audio('voice/' + file);
  audio.onended = () => done();
  audio.onerror = () => { void fallback().then(done); };
  audio.play().catch(() => done());
});

export function stopVoice() { turn++; audio?.pause(); audio = null; synth()?.cancel(); if (isNative()) void phoneVoice().then((t) => t.stop()).catch(() => {}); queue = Promise.resolve(); halt(); halted = new Promise((r) => { halt = r; }); }

/** Calls back once nothing is being read, following on if the reading is started again. */
function whenQuiet(done: () => void) {
  let on = true;
  const wait = () => { const q = queue; void Promise.race([q, halted]).then(() => { if (!on) return; if (q === queue) done(); else wait(); }); };
  wait();
  return () => { on = false; };
}

/** Reads lines in order. A recording is used when there is one, otherwise the device's own voice. */
export function speak(lines: string[], tone: Tone = {}, after = false) {
  if (!settings.get().voice || !lines.length || !(isNative() || navigator.userActivation?.hasBeenActive)) return;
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

/** Moves on once the words have had time to be read, and heard. */
export function useMoveOn(on: boolean, words: string, move: () => void) {
  const { voice } = settings.use();
  useEffect(() => {
    if (!on) return;
    let drop = () => {}, cap = 0, t = window.setTimeout(() => {
      drop = whenQuiet(() => { clearTimeout(cap); t = window.setTimeout(move, 400); });
      cap = window.setTimeout(move, longest(words));
    }, 1200 + words.length * 50);
    return () => { clearTimeout(t); clearTimeout(cap); drop(); };
  }, [on, words, voice]);
}
