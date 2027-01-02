/**
 * Outpost's picture for a reveal or a replay, whichever stamp its state is from: outpostRev 3's valleys
 * (outpostValleys.renderer.ts) or the two before (outpost.renderer.ts). Display only.
 */
import type { ArcadeFxSpec } from "./arcadeFx.renderer";
import type { CanvasSize } from "./engine";
import { type OpState } from "./outpost";
import { OUTPOST_FX, outpostRevealArt } from "./outpost.renderer";
import { OUTPOST_REV_VALLEYS, VY_BASE, type VyState } from "./outpostValleys";
import { drawVyStill } from "./outpostValleys.renderer";

export const outpostArt = {
  draw: (ctx: CanvasRenderingContext2D, s: OpState | VyState, size: CanvasSize): void => {
    if (s.rev === OUTPOST_REV_VALLEYS) drawVyStill(ctx, s as VyState, size);
    else outpostRevealArt.draw(ctx, s as OpState, size);
  },
};

/**
 * The success events of either stamp: a wave held, a special (outpostRev 3: a wave sent early and held clean), the outpost
 * held; and the miss: a heart, or the base's health.
 */
const valleys = (s: OpState | VyState): s is VyState => s.rev === OUTPOST_REV_VALLEYS;
const own = (i: number, s: OpState): number => OUTPOST_FX.events[i]!.count(s);
export const OUTPOST_ANY_FX: ArcadeFxSpec<OpState | VyState> = {
  game: "outpost",
  world: "realworld",
  width: 359,
  height: 471,
  fit: "stretch",
  shake: false,
  events: [
    { kind: "pop", count: (s) => (valleys(s) ? s.out.filter((w) => !w[1]).length : own(0, s)), label: () => null },
    { kind: "streak", count: (s) => (valleys(s) ? s.out.filter((w) => w[0] > 0 && !w[1]).length : own(1, s)), label: () => null, neon: true },
    { kind: "final", count: (s) => (s.ended === 1 ? 1 : 0), label: () => "HELD!" },
  ],
  misses: OUTPOST_FX.misses!.map((m) => ({ ...m, count: (s) => (valleys(s) ? VY_BASE - s.hp : m.count(s)), at: (s) => (valleys(s) ? { x: 180, y: 400 } : (m.at as (s: OpState) => { x: number; y: number })(s)) })) as NonNullable<ArcadeFxSpec<OpState | VyState>["misses"]>,
};
