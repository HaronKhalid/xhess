/** Original flat drawings that stand beside the stepping stones. */
const ART: Record<string, React.ReactNode> = {
  pine: <><path fill="#6b4a2f" d="M27 50h8v12h-8z" /><path fill="#2f7d4a" d="M31 4l18 24H13z" /><path fill="#38925a" d="M31 16l22 28H9z" /><path fill="#43a367" d="M31 30l24 24H7z" /></>,
  oak: <><path fill="#7a5233" d="M28 36h8v26h-8z" /><circle cx="22" cy="28" r="15" fill="#3f9457" /><circle cx="42" cy="28" r="15" fill="#4aa862" /><circle cx="32" cy="18" r="15" fill="#5cba72" /></>,
  flowers: <><path fill="#3f9457" d="M4 62c6-16 20-14 26-6 6-12 24-12 30 6z" /><g fill="#ffd76a"><circle cx="18" cy="48" r="4" /><circle cx="44" cy="46" r="4" /></g><g fill="#ff8fab"><circle cx="30" cy="54" r="4" /><circle cx="52" cy="55" r="3" /></g></>,
  cactus: <><path fill="#4f8f55" d="M26 62V14a7 7 0 0114 0v48z" /><path fill="none" stroke="#4f8f55" strokeWidth="8" strokeLinecap="round" d="M26 40H16V26M40 34h11V18" /></>,
  mesa: <><path fill="#b8743a" d="M4 62l10-34h24l10 34z" /><path fill="#d18f4c" d="M26 62l10-24h16l10 24z" /><path fill="#e3a862" d="M14 28h24l2 6H12z" /></>,
  sun: <><circle cx="32" cy="32" r="14" fill="#ffcf5c" /><path stroke="#ffcf5c" strokeWidth="4" strokeLinecap="round" d="M32 6v7M32 51v7M6 32h7M51 32h7M14 14l5 5M45 45l5 5M14 50l5-5M45 19l5-5" /></>,
  boat: <><path fill="#f2f0ec" d="M30 8v34H10z" /><path fill="#e0667a" d="M34 16v26h18z" /><path fill="#8a5a36" d="M6 44h52l-9 12H15z" /><path fill="none" stroke="#7fc4e8" strokeWidth="4" d="M2 60q8-6 15 0t15 0t15 0t15 0" /></>,
  fish: <><path fill="#ff9f5a" d="M10 30c10-16 30-14 38 0-8 14-28 16-38 0zm36 0l14-11v22z" /><circle cx="21" cy="27" r="3" fill="#1c1d1f" /><g fill="#bfe6fb"><circle cx="12" cy="10" r="4" /><circle cx="22" cy="4" r="2.500" /></g></>,
  coral: <><path fill="none" stroke="#e87a8f" strokeWidth="6" strokeLinecap="round" d="M32 62V26M32 46L18 34V20M32 38l13-10V12M18 30l-9-5" /><path fill="#c9a86a" d="M6 62c12-9 40-9 52 0z" /></>,
  peak: <><path fill="#7d9cc0" d="M2 62L26 16l24 46z" /><path fill="#9db9d8" d="M24 62l20-34 18 34z" /><path fill="#fff" d="M26 16l10 19-6-3-5 5-5-4-4 3zM44 28l7 13-5-2-4 4-4-4z" /></>,
  snowpine: <><path fill="#6b4a2f" d="M28 50h8v12h-8z" /><path fill="#3d6e70" d="M32 6l24 48H8z" /><path fill="#fff" d="M32 6l9 18-9-4-9 4zM20 34l-5 10 9-4 8 5 8-5 9 4-5-10z" /></>,
  igloo: <><path fill="#e8f2fb" d="M6 60c0-38 52-38 52 0z" /><path fill="none" stroke="#9db9d8" strokeWidth="2" d="M10 46h44M20 36h24M24 46v14M44 46v14M32 36v10" /><path fill="#35506e" d="M26 60c0-13 14-13 14 0z" /></>,
  volcano: <><path fill="#5a2b28" d="M2 62l20-36h20l20 36z" /><path fill="#ff7a3d" d="M22 26h20l-4 12-4-6-3 14-5-16z" /><g fill="#8b7b80" opacity=".8"><circle cx="30" cy="16" r="7" /><circle cx="40" cy="9" r="6" /></g></>,
  deadtree: <path fill="none" stroke="#8c6a5c" strokeWidth="6" strokeLinecap="round" d="M32 62V20M32 40L16 26V14M32 32l15-10V8M16 22L8 18" />,
  flame: <><path fill="#ff7a3d" d="M32 6c4 16 20 20 18 36-2 24-36 24-36 0 0-10 8-14 9-22 6 4 6 9 6 12 6-6 6-16 3-26z" /><path fill="#ffcf5c" d="M32 34c10 10 12 24 0 26-12-2-8-16 0-26z" /></>,
  moon: <path fill="#f4e7b2" d="M42 8a26 26 0 1016 40A22 22 0 0142 8z" />,
  stars: <g fill="#f4e7b2"><path d="M20 8l3 10 10 3-10 3-3 10-3-10-10-3 10-3zM46 32l2 8 8 2-8 2-2 8-2-8-8-2 8-2z" /><circle cx="48" cy="12" r="2.500" /><circle cx="14" cy="50" r="2" /></g>,
  castle: <><path fill="#6d5fa8" d="M10 62V26h6v-8h6v8h5v-8h10v8h5v-8h6v8h6v36z" /><path fill="#ffcf5c" d="M19 36h6v8h-6zM39 36h6v8h-6z" /><path fill="#2a2349" d="M26 62V52c0-8 12-8 12 0v10z" /></>,
};
const SETS: Record<string, string[]> = {
  meadow: ['pine', 'oak', 'flowers'], desert: ['cactus', 'mesa', 'sun'], ocean: ['boat', 'fish', 'coral'],
  ice: ['peak', 'snowpine', 'igloo'], ember: ['volcano', 'deadtree', 'flame'], night: ['moon', 'stars', 'castle'],
};

/** One drawing near the edge away from the stone, and a smaller one further in on wide screens. */
export function Scenery({ zone, i, x }: { zone: string; i: number; x: number }) {
  const set = SETS[zone] ?? SETS.meadow, side = x > 0 ? -1 : x < 0 ? 1 : i % 2 ? 1 : -1;
  const draw = (name: string, cls: string, s: number) => <svg className={`deco ${cls}`} style={{ ['--side' as string]: s }} viewBox="0 0 64 64" aria-hidden="true">{ART[name]}</svg>;
  return <>{draw(set[i % 3], 'edge-art', side)}{draw(set[(i + 1) % 3], 'far-art', i % 3 ? side : -side)}{x === 0 && draw(set[(i + 2) % 3], 'edge-art', -side)}</>;
}
