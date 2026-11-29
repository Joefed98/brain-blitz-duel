/**
 * Charge rings (lane B, 29 Nov 2026): the 3-2-1's rings round the digit, one lit a second, outermost first, all lit at 1.
 * Display only; decorative (the digit announces itself). Transforms and opacity only; a ring that is lit rests lit.
 * Kept here, beside the countdown, until the motifs' owner wants it in `@/design/motifs`.
 */
const RADII = [48, 41, 34] as const;

/** How many of the rings are lit with `secondsLeft` on the clock (3 → 1, 2 → 2, 1 → 3). */
export function ringsLit(secondsLeft: number, steps = RADII.length): number {
  return Math.max(0, Math.min(steps, steps + 1 - secondsLeft));
}

export function ChargeRings({ secondsLeft }: { secondsLeft: number }) {
  const lit = ringsLit(secondsLeft);
  return (
    <svg className="countdown-rings" viewBox="0 0 100 100" aria-hidden="true" data-lit-count={lit}>
      {RADII.map((r, i) => (
        <circle key={r} className="countdown-ring" cx="50" cy="50" r={r} data-lit={i < lit ? "" : undefined} />
      ))}
    </svg>
  );
}
