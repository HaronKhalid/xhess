/** The 3D props beside the path. The images are rendered by tools/scenery/render.mjs from original models. */
const PER_ZONE = 6;

function Prop({ zone, n, side, cls }: { zone: string; n: number; side: number; cls: string }) {
  return <img className={`deco ${cls}`} style={{ ['--side' as string]: side }} src={`scenery/${zone}-${n % PER_ZONE}.webp`} width={128} height={128} alt="" loading="lazy" draggable={false} />;
}

/** `dense` is the lesson path, whose rows are tall enough for something beside every step. */
export function Scenery({ zone, i, x, dense }: { zone: string; i: number; x: number; dense?: boolean }) {
  const away = x > 0 ? -1 : x < 0 ? 1 : i % 8 < 4 ? -1 : 1;
  if (dense) return <Prop zone={zone} n={i} side={away} cls="edge-art" />;
  return i % 2 ? <Prop zone={zone} n={(i + 3) >> 1} side={i % 4 === 1 ? 1 : -1} cls="far-art" /> : <Prop zone={zone} n={i >> 1} side={away} cls="edge-art" />;
}
