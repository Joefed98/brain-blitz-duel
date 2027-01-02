/**
 * Where each ranked race's state has its player (rules.ts has what the numbers are), one export a game and no sim imported, so a
 * game's screen loads its own reading and nothing else. Read only: nothing here is written to a state, a log or a score. Each
 * gives null for a state of an older shape. Vertigo's is in readVertigo.ts, as it needs the course laid out.
 */
import type { RivalPlace, RivalRead } from "./rules";

type Bag = Readonly<Record<string, unknown>>;
const num = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

function place(raw: unknown, keys: readonly string[], of: (...v: number[]) => RivalPlace): RivalPlace | null {
  const s = raw as Bag | null;
  const v = keys.map((k) => s?.[k]);
  return v.every(num) ? (of(...(v as number[])).map(Math.round) as unknown as RivalPlace) : null;
}

/** hoverRev 17 keeps its place along the course in `x`; every older round in `distance`. */
export const hover: RivalRead = (s) => place(s, [(s as Bag | null)?.["skim17"] ? "x" : "distance", "y"], (x, y) => [x, y, 0, x]);
/** With how high he is off the snow, in the race that has jumps. */
export const downhill: RivalRead = (s) => place(s, ["px", "py"], (x, y) => [x, y, (s as { ski?: { h?: number } }).ski?.h ?? 0, y]);
export const slipstream: RivalRead = (s) => place(s, ["pos", "lat", "height"], (p, lat, h) => [p, lat, h, p]);
export const racing: RivalRead = (s) => place(s, ["s", "x"], (d, x) => [d, x, 0, d]);
/** With the ring he holds, counted from 1 (0: none), for the rope his ghost swings on (`rope`; `ring` in swingRev 24's forest). */
export const swing: RivalRead = (s) => place(s, ["x", "y", (s as Bag | null)?.["gr"] ? "ring" : "rope"], (x, y, ring) => [x, y, ring + 1, x]);
export const ricochet: RivalRead = (s) => place(s, ["x", "y"], (x, y) => [x, y, 0, y]);
/** The sun is up the picture: y falls on the way there. */
export const orbit: RivalRead = (s) => place(s, ["x", "y"], (x, y) => [x, y, 0, -y]);
/** The race keeps 1/65536 m; a sixteenth of a centimetre is more than a picture needs. */
export const swerve: RivalRead = (s) => place(s, ["x", "y", "z", "along"], (x, y, z, along) => [x / 256, y / 256, z / 256, along]);
