/**
 * Iron Wall's two finishes on the play screen (docs/design/signed-dec-2026/bastion/finish), from the run as it ended and
 * the same camera. Held: the gun's last shot, the last tank's turret blown off, the others' ammunition going one after
 * another, then fires and black smoke. Breached: the wall blown in, bags and blocks thrown, a heavy tank over the heap and
 * the gun on its side. Display only: it reads the ended state and what the canvas last drew, and writes nothing.
 */
import type { FinishLengths, RoundOutcome } from "@/lib/roundEnd/types";

import { boom, debris, facing, fieldImage, fieldMuzzle, flame, glow, kitPiece, kitSpin, paintFieldBreach, paintFieldFlash, smoke, sparks } from "./bastionField.renderer";
import { BASTION_KIT } from "./bastionField.data";
import { valleyRects, valleySurvived, ROAD_BRIDGE, ROAD_HILL, ROAD_WEST, VALLEY_LENGTH, VALLEY_W, type ValleyRects, type ValleyState } from "./bastionValley";

type Ctx = CanvasRenderingContext2D;

export const BASTION_FINISH_MS: FinishLengths = { win: 3400, loss: 3000 };
/** The page's own rule (outcomes.data.ts): held to the end is a win; the base down is the breach. */
export function bastionOutcome(state: Readonly<Pick<ValleyState, "ended">>): RoundOutcome {
  return valleySurvived(state) ? { result: "win" } : { result: "loss", cause: "breach" };
}

/** A tank as it was last drawn. */
export interface FinishTank {
  r: ValleyRects;
  kind: number;
  i: number;
  at: number;
}
export interface FinishView {
  /** Tanks still on the field, and where the last ones were destroyed. */
  tanks: readonly FinishTank[];
  sites: readonly FinishTank[];
  /** Reduced motion: the settled picture, nothing moving. */
  still: boolean;
  /** Draws the tanks still on the field, but for these. */
  front?: (gone: ReadonlySet<number>) => void;
  /** Draws the gun and its shields, laid on a point. */
  gun?: (aim: { x: number; y: number }, recoil: number) => void;
  /** The scenery round the world: only what lies past its edges. */
  scenery?: boolean;
}

const BLAST_MS = 260;
const FALL_MS = 340;
/** The run whose wall has been drawn blown in, so the scenery below the world repaints with it. */
let breached = -1;
export function bastionBreachShown(state: Pick<ValleyState, "ended" | "seed">): boolean {
  return state.ended === 2 && breached === state.seed;
}
export function forgetBreach(): void {
  breached = -1;
}

const ease = (u: number) => 1 - (1 - Math.max(0, Math.min(1, u))) ** 3;
const ticks = (ms: number) => ms * 0.06;

/** The finish `ms` in. False while its pictures are on their way (the caller draws the field as it was). */
export function paintBastionFinish(ctx: Ctx, state: ValleyState, outcome: RoundOutcome, ms: number, view: FinishView): boolean {
  if (!fieldImage("kit")) return false;
  if (outcome.result === "win") return paintHeld(ctx, ms, view);
  if (!fieldImage("breach")) return false;
  return paintBreach(ctx, state, ms, view);
}

/** Three places to set alight: the nearest tanks on the field, then where the last ones died, then the roads. */
function targets(view: FinishView): FinishTank[] {
  const spare = ([[ROAD_BRIDGE, 0.62, 1], [ROAD_HILL, 0.5, 2], [ROAD_WEST, 0.58, 0]] as const).map(([road, u, kind], n) => ({ r: valleyRects(kind, road, Math.floor(VALLEY_LENGTH[road]! * 256 * u)), kind, i: -1 - n, at: 0 }));
  const out: FinishTank[] = [];
  const near = [...view.tanks].sort((a, b) => a.r.z - b.r.z);
  const sites = [...view.sites].reverse().filter((t, n) => n === 0 || t.r.size > 130);
  for (const t of [...near, ...sites, ...spare]) {
    if (out.length >= Math.max(3, near.length)) break;
    if (near.includes(t) || out.every((o) => Math.hypot(o.r.cx - t.r.cx, o.r.ground - t.r.ground) > 62)) out.push(t);
  }
  return out;
}

function paintHeld(ctx: Ctx, ms: number, view: FinishView): boolean {
  const list = targets(view);
  const at = (n: number) => (n === 0 ? FALL_MS : 820 + (n - 1) * 430);
  const gone = new Set(list.filter((_, n) => ms >= at(n)).map((t) => t.i));
  view.front?.(gone);
  const order = list.map((t, n) => ({ t, n })).sort((a, b) => b.t.r.z - a.t.r.z);
  for (const { t, n } of order) {
    const { r } = t;
    const since = ms - at(n);
    if (since < 0) continue;
    const k = Math.max(0.5, r.size / 256);
    const w = r.hull[2] - r.hull[0];
    const u = view.still ? 1 : since / 900;
    const age = view.still ? 400 : ticks(since);
    const p = BASTION_KIT[`w${t.kind}`]!;
    const grow = Math.min(1, since / 700);
    glow(ctx, r.cx, r.ground - 4, w * 1.9, "255,112,30", 0.5 * grow);
    facing(r.side, r.dir);
    if (n === 0) {
      // Its turret is off: the hull alone, burning from the ring.
      const h = r.ground - r.hull[1];
      kitPiece(ctx, `h${t.kind}${Math.max(0, Math.min(4, Math.round(r.side / 50)))}`, r.hull[0], r.hull[1], w, h, r.dir < 0);
      ctx.save();
      ctx.globalAlpha = 0.55;
      ctx.fillStyle = "#1C130D";
      ctx.beginPath();
      ctx.ellipse(r.cx, r.hull[1] + h * 0.3, w * 0.44, h * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else {
      const ww = (w * p[2]!) / BASTION_KIT[`h${t.kind}0`]![2]!;
      kitPiece(ctx, `w${t.kind}`, r.cx - ww / 2, r.ground - (ww * p[3]!) / p[2]!, ww, (ww * p[3]!) / p[2]!, r.dir < 0);
    }
    smoke(ctx, r.cx, r.hull[1] - 6 * k, age, { r: 78 * Math.max(0.72, k), rise: 430 * Math.max(0.72, k), every: 5, life: 150, alpha: grow, soot: 0.95, lean: 0.06 });
    flame(ctx, r.cx, r.hull[1] + 9 * k, 112 * k * (0.5 + 0.5 * grow), age + n * 13, grow);
    boom(ctx, r.cx, r.ground - 6 * k, w * (n === 0 ? 2.4 : 2), u);
    if (!view.still) {
      sparks(ctx, r.cx, r.ground - 30 * k, since / 620, 150 * k, 26, n + 3);
      debris(ctx, r.cx, r.ground - 20 * k, since / 1050, { names: ["bit0", "bit1", "bit2"], n: 9, size: 20 * k, out: 130 * k, up: 120 * k, seed: n });
    }
  }
  // The first turret, thrown up over the field and down beside its hull.
  const first = list[0]!;
  const fly = view.still ? 1 : Math.min(1, (ms - at(0)) / 1150);
  if (fly >= 0) {
    const { r, kind } = first;
    const k = Math.max(0.5, r.size / 256);
    const side = r.cx > VALLEY_W / 2 ? -1 : 1;
    const y0 = r.turret[1] + 8;
    const y1 = r.ground + 26 * k;
    const size = (r.turret[2] - r.turret[0]) * 1.35 * (1 + 0.45 * Math.sin(Math.PI * Math.min(1, fly * 1.1)) ** 2 + 0.2 * fly);
    kitSpin(ctx, `d${kind}`, r.cx + side * 66 * k * fly, y0 + (y1 - y0) * fly - 4 * 150 * k * fly * (1 - fly), size, side * (fly < 1 ? fly * 6.9 : 6.9), 1);
  }
  const aim = { x: first.r.cx, y: (first.r.turret[1] + first.r.ground) / 2 };
  const shot = ms - 70;
  const m = fieldMuzzle(aim.x, aim.y);
  if (!view.still && shot >= 0) {
    if (shot < FALL_MS - 70) {
      const u = ease(shot / (FALL_MS - 70));
      ctx.strokeStyle = "#FFF3D2";
      ctx.lineWidth = 3;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(m.x + (aim.x - m.x) * Math.max(0, u - 0.12), m.y + (aim.y - m.y) * Math.max(0, u - 0.12));
      ctx.lineTo(m.x + (aim.x - m.x) * u, m.y + (aim.y - m.y) * u);
      ctx.stroke();
    }
  }
  if (shot >= 0) smoke(ctx, m.x, m.y - 2, view.still ? 300 : ticks(shot), { r: 33, rise: 205, every: 3, life: 76, alpha: 0.95, dark: false, lean: -0.3 });
  if (!view.still && shot >= 0) paintFieldFlash(ctx, m, shot / 190, 1.25);
  view.gun?.(aim, view.still || shot < 0 ? 0 : 16 * Math.max(0, 1 - shot / 320) ** 2);
  return true;
}

function paintBreach(ctx: Ctx, state: ValleyState, ms: number, view: FinishView): boolean {
  const since = ms - BLAST_MS;
  const open = view.still || since >= 70;
  if (view.scenery) return paintFieldBreach(ctx, 1);
  view.front?.(new Set());
  if (!view.still && ms < 420) {
    // Every cannon left fires at once.
    for (const t of view.tanks) {
      if (t.kind === 0) continue;
      const y = (t.r.turret[1] + t.r.turret[3]) / 2;
      glow(ctx, t.r.cx, y, 40 * Math.max(0.5, t.r.size / 256), "255,170,70", 1 - ms / 420);
      glow(ctx, t.r.cx, y, 16, "255,250,225", 1 - ms / 420);
    }
  }
  if (open) {
    breached = state.seed;
    paintFieldBreach(ctx, view.still ? 1 : ease((since - 70) / 1250));
  } else view.gun?.({ x: state.aimX, y: state.aimY }, 0);
  const lit = view.still ? 1 : Math.max(0, Math.min(1, (since - 500) / 900));
  for (const [x, y, h, n] of [[94, 600, 44, 0], [322, 594, 56, 1]] as const) {
    if (lit <= 0) continue;
    const t = view.still ? 400 + n * 20 : ticks(since) + n * 20;
    glow(ctx, x, y, 90, "255,110,34", 0.4 * lit);
    smoke(ctx, x, y - 20, t, { r: 56, rise: 350, every: 5, life: 140, alpha: lit, soot: 0.9, lean: n ? -0.16 : -0.1 });
    flame(ctx, x, y, h * (0.5 + 0.5 * lit), t, lit);
  }
  // The day darkens under the smoke.
  const dusk = ctx.createLinearGradient(0, 420, 0, 716);
  dusk.addColorStop(0, `rgba(20,14,12,${0.2 * lit})`);
  dusk.addColorStop(1, "rgba(20,14,12,0)");
  ctx.fillStyle = dusk;
  ctx.fillRect(0, 0, VALLEY_W, 716);
  // Bags thrown down over the gun.
  const fall = view.still ? 1 : Math.min(1, since / 1300);
  if (fall > 0)
    for (const [x, y, size, turn, name] of [[18, 640, 60, 1.1, "bag0"], [46, 674, 64, 1.7, "bag1"], [330, 628, 66, 0.1, "bag1"], [308, 660, 62, -0.7, "bag0"], [360, 670, 64, 1.5, "bag2"]] as const)
      kitSpin(ctx, name, 195 + (x - 195) * fall, 610 + (y - 610) * fall - 4 * 210 * fall * (1 - fall), size, turn + (1 - fall) * 6, 1);
  if (view.still) return true;
  if (since > 0) smoke(ctx, 195, 640, ticks(since), { r: 62, rise: 210, every: 5, life: 96, alpha: 0.5, until: 26 });
  boom(ctx, 190, 640, 330, since / 900);
  boom(ctx, 262, 668, 230, (since - 280) / 760);
  boom(ctx, 96, 632, 190, (since - 460) / 720);
  if (since >= 0 && since < 260) {
    const flash = ctx.createRadialGradient(195, 480, 40, 195, 480, 238);
    flash.addColorStop(0, `rgba(255,246,222,${0.85 * (1 - since / 260)})`);
    flash.addColorStop(1, "rgba(255,246,222,0)");
    ctx.fillStyle = flash;
    ctx.fillRect(0, 0, VALLEY_W, 720);
  }
  sparks(ctx, 196, 610, since / 820, 260, 44, 2);
  sparks(ctx, 250, 640, (since - 280) / 700, 190, 26, 5);
  debris(ctx, 195, 610, since / 1700, { names: ["bag0", "block0", "bag1", "block1", "bag2"], n: 18, size: 62, out: 270, up: 250, seed: 4 });
  return true;
}
