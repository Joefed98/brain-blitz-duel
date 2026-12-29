/**
 * Charge rings (lane B, 29 Nov 2026; the dial signed Dec 2026): the 3-2-1's rings round the bolt, one lit a second, outermost
 * first, all lit at 1, with a dial's marks inside the outer one and a point of light on each lit ring. Display only;
 * decorative (the digit announces itself). Transforms and opacity only; a ring that is lit rests lit.
 */
const RADII = [48, 43, 38] as const;
/** Where each ring's light sits, in degrees clockwise from the top. */
const LIGHTS = [40, 160, 280] as const;

/** How many of the rings are lit with `secondsLeft` on the clock (3 → 1, 2 → 2, 1 → 3). */
export function ringsLit(secondsLeft: number, steps = RADII.length): number {
  return Math.max(0, Math.min(steps, steps + 1 - secondsLeft));
}

const at = (r: number, deg: number): [number, number] => {
  const a = (deg * Math.PI) / 180;
  return [50 + r * Math.sin(a), 50 - r * Math.cos(a)];
};
const n = (v: number) => v.toFixed(2);
const marks = (degrees: number[], from: number, to: number) =>
  degrees.map((d) => `M${at(from, d).map(n).join(" ")}L${at(to, d).map(n).join(" ")}`).join("");
/** The dial's twelve long marks and the short ones between them. */
const HOURS = marks(Array.from({ length: 12 }, (_, i) => i * 30), 44.4, 46.3);
const MINUTES = marks(Array.from({ length: 60 }, (_, i) => i * 6).filter((d) => d % 30), 45.4, 46.2);

export function ChargeRings({ secondsLeft }: { secondsLeft: number }) {
  const lit = ringsLit(secondsLeft);
  return (
    <svg className="countdown-rings" viewBox="0 0 100 100" aria-hidden="true" data-lit-count={lit}>
      <path className="countdown-marks" d={MINUTES} data-short="" />
      <path className="countdown-marks" d={HOURS} />
      {RADII.map((r, i) => (
        <circle key={r} className="countdown-ring" cx="50" cy="50" r={r} data-lit={i < lit ? "" : undefined} />
      ))}
      {RADII.map((r, i) => {
        const [x, y] = at(r, LIGHTS[i]!);
        return <circle key={r} className="countdown-light" cx={n(x)} cy={n(y)} r="1.4" data-on={i < lit ? "" : undefined} />;
      })}
    </svg>
  );
}
