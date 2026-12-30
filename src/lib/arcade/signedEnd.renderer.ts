/**
 * The end of a Retro run as the signed December 2026 pictures show it: the game's own finish, then a small RUN BANKED
 * sign over it, which stays up behind the performance box. Display only.
 *
 * Which part is showing comes from the shared round end (lib/roundEnd/moment.ts). Where nothing has set that (a preview,
 * or a stage that holds its own end), the same finish and sign play on this canvas's own clock from the run's last tick.
 */
import { finishLength, type FinishLengths, type RoundOutcome } from "@/lib/roundEnd/types";
import { roundEndNow, roundEndProgress } from "@/lib/roundEnd/moment";
import { ROUND_END_MARQUEE_MS } from "@/lib/roundEnd/timing";
import { arcadeReducedEffects } from "@/lib/fx/lowEnd";
import { lightRails } from "./marqueeLights.renderer";
import { reducedMotion } from "./art.renderer";
import { RETRO_FONT } from "./retro.renderer";
import { retroEndAge } from "./retroFx.renderer";

type Ctx = CanvasRenderingContext2D;

export interface SignedEnd {
  outcome: RoundOutcome;
  won: boolean;
  /** The loss's cause ("" on a win). */
  cause: string;
  /** The finish, 0 to 1, and in ms. */
  k: number;
  ms: number;
  /** The RUN BANKED sign, 0 to 1; null before it. */
  sign: number | null;
  /** The performance box is up: the sign moves above it. */
  box: boolean;
  still: boolean;
}

/** The canvases that have drawn the run being played: any other shows the end alone (the answer reveal's picture). */
const played = new WeakMap<object, Set<string>>();

/** The end as it stands on this canvas, or null while the run is played. */
export function signedEnd(ctx: object, type: string, ended: boolean, tick: number, outcome: () => RoundOutcome, lengths: FinishLengths, saved = false): SignedEnd | null {
  // A saved run can share a page with this game's live result or reuse a canvas after seeking.
  // It always shows its own last picture and never advances either live clock.
  if (saved && !ended) return null;
  const age = saved ? 0 : retroEndAge(ctx, `${type}-signed`, ended, tick);
  if (age === null) {
    const seen = played.get(ctx) ?? new Set();
    played.set(ctx, seen.add(type));
    return null;
  }
  const shared = saved ? null : roundEndNow(type);
  const came = shared?.outcome ?? outcome();
  const length = finishLength(lengths, came);
  const base = { outcome: came, won: came.result === "win", cause: came.result === "loss" ? came.cause : "" };
  if (shared) {
    const p = roundEndProgress(shared, performance.now());
    const k = shared.phase === "finish" ? p : 1;
    return { ...base, k, ms: k * length, sign: shared.phase === "finish" ? null : shared.phase === "marquee" ? p : 1, box: shared.phase === "box", still: shared.still };
  }
  // A canvas that never drew the play: the finish's settled last frame, with no sign over it.
  if (saved || !played.get(ctx)?.has(type)) return { ...base, k: 1, ms: length, sign: null, box: false, still: true };
  const still = reducedMotion();
  const k = still ? 1 : Math.min(1, age / length);
  return { ...base, k, ms: k * length, sign: still ? 1 : age < length ? null : Math.min(1, (age - length) / ROUND_END_MARQUEE_MS), box: false, still };
}

/** How long a stage that holds its own end keeps the run: the finish and the sign. Reduced motion: the sign's time. */
export function signedEndHoldMs(outcome: RoundOutcome, lengths: FinishLengths): number {
  return (reducedMotion() ? 0 : finishLength(lengths, outcome)) + ROUND_END_MARQUEE_MS;
}

const GOLD = "#FFD84A";
const RED = "#FF3B5C";

/** The RUN BANKED sign: a small board of bulbs, gold for a win and red for a loss. `w` and `h` are the play area's; `at`
 * is how far down it hangs until the box is up. */
export function bankedSign(c: Ctx, end: SignedEnd, w: number, h: number, at = 0.126): void {
  if (end.sign === null) return;
  const u = Math.min(w / 390, 1.4);
  const ink = end.won ? GOLD : RED;
  const t = end.sign * ROUND_END_MARQUEE_MS;
  const open = end.still ? 1 : 1 - (1 - Math.min(1, t / 260)) ** 3;
  const cy = end.box ? h / 2 - 212 * u + Math.max(0, (792 - h) * 0.082) : h * at;
  const bw = 190 * u * open;
  const bh = 30 * u;
  const x = w / 2 - bw / 2;
  const y = cy - bh / 2;
  c.save();
  c.fillStyle = end.won ? "rgba(26,16,6,0.92)" : "rgba(38,6,18,0.86)";
  c.fillRect(x, y, bw, bh);
  c.fillStyle = ink;
  c.fillRect(x, y, bw, 2);
  c.fillRect(x, y + bh - 2, bw, 2);
  const chase = end.still ? 0 : Math.floor(performance.now() / 140);
  for (let i = 0, bx = x + 3; bx < x + bw - 2; bx += 8 * u, i++) {
    c.globalAlpha = (i + chase) % 3 === 0 ? 1 : 0.4;
    c.fillRect(bx, y - 4, 2, 2);
    c.fillRect(bx, y + bh + 2, 2, 2);
  }
  c.globalAlpha = 1;
  lightRails(c, w / 2, cy, bw, bh, t, ink, end.still);
  if (open > 0.96) {
    c.font = `${15 * u}px ${RETRO_FONT}`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    if (!arcadeReducedEffects()) {
      c.shadowColor = ink;
      c.shadowBlur = 8;
    }
    c.fillStyle = ink;
    c.fillText("RUN BANKED", w / 2 + u, cy + u);
    c.shadowBlur = 0;
    const sweep = (t - 260) / 520;
    if (!end.still && sweep > 0 && sweep < 1 && typeof c.createRadialGradient === "function") {
      const sx = x + bw * sweep;
      const g = c.createRadialGradient(sx, cy, 0, sx, cy, 26 * u);
      g.addColorStop(0, "rgba(255,255,255,0.85)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      c.globalCompositeOperation = "lighter";
      c.fillStyle = g;
      c.fillRect(Math.max(x, sx - 26 * u), y, Math.min(52 * u, x + bw - Math.max(x, sx - 26 * u)), bh);
    }
  }
  c.restore();
}

/** The world a little darker behind the box, as signed. */
export function boxDim(c: Ctx, end: SignedEnd, w: number, h: number): void {
  if (!end.box) return;
  c.fillStyle = "rgba(4,3,14,0.2)";
  c.fillRect(0, 0, w, h);
}
