/** A flat cartoon face drawn from a name, so every character looks like itself and nobody else. */
const SKIN = ['#f6d3b3', '#eab893', '#d29a6f', '#b07a52', '#8a5a3b', '#f2c6a0'];
const HAIR = ['#2a1d17', '#4a2f1f', '#7a4a26', '#b5792f', '#d9b25f', '#8e8f94', '#a83b2b', '#1c1c22'];
const SHIRT = ['#b5304f', '#3f7cc4', '#4f8f5e', '#8a5bb8', '#d08a2e', '#37808a', '#5a6270', '#c2527e'];
const BACK = ['#31343b', '#2f3b46', '#3b3244', '#2f4038', '#443530', '#38352c'];

// Characters the dice would give a beard that doesn’t suit them.
const BEARDLESS = new Set(['Yuki', 'Queen Bee']);

function seed(name: string) { let h = 2166136261; for (const c of name) h = Math.imul(h ^ c.codePointAt(0)!, 16777619); return h >>> 0; }

export function Avatar({ name, size = 40, className = '' }: { name: string; size?: number; className?: string }) {
  let h = seed(name);
  const pick = <T,>(a: T[]) => { h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0; h = (h ^ (h >>> 13)) >>> 0; return a[(h >>> 8) % a.length]; };
  const skin = pick(SKIN), hair = pick(HAIR), shirt = pick(SHIRT), back = pick(BACK);
  const cut = pick([0, 1, 2, 3, 4, 5]), drawn = pick([0, 0, 0, 1, 1, 2, 3]), mouth = pick([0, 1, 2]);
  const extra = drawn === 2 && BEARDLESS.has(name) ? 0 : drawn;
  return (
    <svg className={`bot-face avatar ${className}`} width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <rect width="64" height="64" fill={back} />
      {cut === 1 && <path d="M14 30c0-30 36-30 36 0v22H14z" fill={hair} />}
      {cut === 5 && <path d="M15 28c-6 26 2 28 6 28h22c4 0 12-2 6-28z" fill={hair} />}
      <path d="M10 64c1-12 9-17 22-17s21 5 22 17z" fill={shirt} />
      <rect x="27" y="39" width="10" height="11" rx="4" fill={skin} />
      <ellipse cx="32" cy="29" rx="15" ry="16.500" fill={skin} />
      <circle cx="17" cy="31" r="3" fill={skin} /><circle cx="47" cy="31" r="3" fill={skin} />
      {cut === 0 && <path d="M17 26c0-19 30-19 30 0-3-5-6-7-9-7-6 4-14 3-18 1-1 1-2 3-3 6z" fill={hair} />}
      {cut === 1 && <path d="M17 27c1-18 29-18 30 0-8-1-14-5-17-9-3 5-8 8-13 9z" fill={hair} />}
      {cut === 2 && <g fill={hair}>{[[20, 19], [27, 14], [35, 14], [43, 19], [17, 26], [47, 26], [31, 16]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="6" />)}</g>}
      {cut === 3 && <><circle cx="32" cy="9" r="6" fill={hair} /><path d="M17 27c0-19 30-19 30 0-4-8-10-10-15-10s-11 2-15 10z" fill={hair} /></>}
      {cut === 4 && <path d="M18 24c1-15 27-15 28 0-5-4-23-4-28 0z" fill={hair} />}
      {cut === 5 && <path d="M17 28c0-20 30-20 30 0-2-6-5-9-7-10-6 5-15 7-23 10z" fill={hair} />}
      <circle cx="26" cy="30" r="1.900" fill="#22242a" /><circle cx="38" cy="30" r="1.900" fill="#22242a" />
      <path d="M22.500 26.500q3.500-2 7 0M34.500 26.500q3.500-2 7 0" fill="none" stroke={hair} strokeWidth="1.400" strokeLinecap="round" />
      <path d={['M26 37q6 5 12 0', 'M27 38h10', 'M26 37q6 8 12 0z'][mouth]} fill={mouth === 2 ? '#fff' : 'none'} stroke="#7a3b35" strokeWidth="1.600" strokeLinecap="round" />
      {extra === 1 && <g fill="none" stroke="#1d1f24" strokeWidth="1.500"><circle cx="26" cy="30" r="5" /><circle cx="38" cy="30" r="5" /><path d="M31 30h2" /></g>}
      {extra === 2 && <path d="M19 34c1 17 25 17 26 0-4 4-8 2-13 2s-9 2-13-2z" fill={hair} opacity=".95" />}
      {extra === 3 && <><path d="M15 22c2-18 32-18 34 0z" fill={shirt} /><path d="M14 22h36v3H14z" fill="#1d1f24" opacity=".35" /></>}
    </svg>
  );
}
