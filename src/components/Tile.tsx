/** A jewelled square you step on. Passed tiles shine, the next one is gold and the rest are dim. The pictures are rendered by design/3d/world.py. */
export function TileStone({ zone, state }: { zone: string; state: 'done' | 'now' | 'todo' }) {
  return <img className="gem" src={`scenery/tile-${state === 'now' ? 'gold' : zone}.webp`} width={240} height={240} alt="" draggable={false} />;
}
