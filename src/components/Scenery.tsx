/** The realistic props in the bends of the path. The pictures are rendered by design/3d/world.py. */
const PER_ZONE = 6;

function Prop({ zone, n, side, cls }: { zone: string; n: number; side: number; cls: string }) {
  return <img className={`deco ${cls}`} style={{ ['--side' as string]: side }} src={`scenery/${zone}-${((n % PER_ZONE) + PER_ZONE) % PER_ZONE}.webp`} width={384} height={384} alt="" loading="lazy" draggable={false} />;
}

/** `row` counts steps from the top. `dense` is the lesson path, whose rows are three times as tall. */
export function Scenery({ zone, row, x, dense }: { zone: string; row: number; x: number; dense?: boolean }) {
  const away = x > 0 ? -1 : 1;
  if (dense) return x ? <><Prop zone={zone} n={(row - 1) / 2} side={away} cls="near" /><Prop zone={zone} n={(row - 1) / 2 + 3} side={-away} cls="far" /></> : null;
  // One large prop in every bend, where the path is furthest away, and one behind it on wide screens.
  if (Math.abs(x) === 2) return <><Prop zone={zone} n={(row - 2) / 4} side={away} cls="near" /><Prop zone={zone} n={(row - 2) / 4 + 3} side={-away} cls="far" /></>;
  return null;
}
