import { COURSES, DRILLS } from './lessons';

export const CHEERS = ['Well done!', 'Brilliant!', 'That’s the one!', 'Lovely move!', 'You’ve got it!'];
export const NUDGES = ['Not that one. Have another go.', 'So close! Look again.', 'Oops! Try a different move.', 'Hmm, not quite. You can do this.'];
export const WELCOME = 'Welcome to Xhess, from Haroon.';
export const LESSON_DONE = 'Lesson finished. Great work!';

const PIECES: Record<string, string> = { K: 'king', Q: 'queen', R: 'rook', B: 'bishop', N: 'knight' };
/** Writes chess notation the way a person would say it. */
export function spoken(text: string): string {
  return text
    .replace(/\bO-O-O\b[+#]?/g, 'castles long').replace(/\bO-O\b[+#]?/g, 'castles short')
    .replace(/\b([KQRBN])([a-h]?[1-8]?)(x?)([a-h][1-8])(?![a-z0-9])([+#]?)/g, (_, p, from, x, to, end) => `${PIECES[p]} ${from ? from + ' ' : ''}${x ? 'takes ' : ''}${to}${end === '+' ? ', check' : end === '#' ? ', checkmate' : ''}`)
    .replace(/\b([a-h])x([a-h][1-8])/g, '$1 takes $2')
    .replace(/=([QRBN])/g, (_, p) => ` becomes a ${PIECES[p]}`)
    .replace(/([a-h][1-8])\+/g, '$1, check').replace(/([a-h][1-8])#/g, '$1, checkmate')
    .replace(/[“”]/g, '');
}

/** A short file name for a sentence, so a recording can be matched to the words it says. */
export function lineId(text: string): string {
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.codePointAt(0)!, 16777619);
  return (h >>> 0).toString(16).padStart(8, '0');
}

/** Every sentence that never changes, which is what can be recorded ahead of time. */
export function fixedLines(): string[] {
  const lessons = COURSES.flatMap((c) => c.lessons.flatMap((l) => l.steps.flatMap((s) => [s.text, s.done ?? ''])));
  return [...new Set([WELCOME, LESSON_DONE, ...CHEERS, ...NUDGES, ...lessons, ...DRILLS.map((d) => d.tip)].filter(Boolean))];
}
