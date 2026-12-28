/** A raised square stone seen from above and in front. Its colours come from CSS. */
export function TileStone({ done }: { done: boolean }) {
  return (
    <svg className="tile3d" viewBox="0 0 80 64" aria-hidden="true">
      <ellipse className="t-shadow" cx="43" cy="50" rx="38" ry="12" />
      <path className="t-left" d="M5 24L40 44V58L9 40.500Q5 38 5 34z" />
      <path className="t-right" d="M75 24L40 44V58L71 40.500Q75 38 75 34z" />
      <path className="t-top" d="M34 6Q40 2.500 46 6L72 21Q77 24 72 27L46 42Q40 45.500 34 42L8 27Q3 24 8 21z" />
      <path className="t-face" d="M36 11.500Q40 9.500 44 11.500L63 22.500Q66 24 63 25.500L44 36.500Q40 38.500 36 36.500L17 25.500Q14 24 17 22.500z" />
      {done && <path className="t-check" d="M27 23L37 30L55 19" />}
    </svg>
  );
}
