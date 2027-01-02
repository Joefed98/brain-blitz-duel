/**
 * Iron Wall's two finishes on the play screen (docs/design/signed-dec-2026/bastion/finish), from the run as it ended and
 * the same camera. Held: the gun's last shot, the last tank's turret blown off, the others' ammunition going one after
 * another, then fires and black smoke. Breached: the wall blown in, bags and blocks thrown, a heavy tank over the heap and
 * the gun on its side. Display only: it reads the ended state and what the canvas last drew, and writes nothing.
 */
import type { FinishLengths, RoundOutcome } from "@/lib/roundEnd/types";

import { arcadeReducedEffects } from "@/lib/fx/lowEnd";
import { debris, endPiece, facing, fieldImage, fieldMuzzle, glow, kitPiece, kitSpin, paintFieldBreach, scatter } from "./bastionField.renderer";
import { BT2_RUN_TICKS } from "./bastionTank";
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

/* ------------------------------------------------------------------ fire */

/** A soft round of one colour, made once: smoke is many of them. */
const rounds = new Map<string, CanvasImageSource | null>();
function round(rgb: string): CanvasImageSource | null {
  let c = rounds.get(rgb);
  if (c === undefined) {
    const el = typeof document === "undefined" ? null : document.createElement("canvas");
    if (el) el.width = el.height = 64;
    const g = el?.getContext("2d");
    if (g) {
      const f = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      for (const [u, a] of [[0, 1], [0.4, 0.78], [0.72, 0.28], [1, 0]] as const) f.addColorStop(u, `rgba(${rgb},${a})`);
      g.fillStyle = f;
      g.fillRect(0, 0, 64, 64);
    }
    rounds.set(rgb, (c = g ? el : null));
  }
  return c;
}
interface Column {
  /** A puff's radius at the foot, how far it climbs and leans, and the most it hides. */
  r: number;
  rise: number;
  lean: number;
  alpha: number;
  /** Its colours, by turns, and the puff picture over them. */
  body: readonly string[];
  curl: "puff0" | "puff1" | "steam0";
  curls: number;
  every: number;
  life: number;
}
const OIL = { body: ["27,24,29", "50,28,31", "33,27,31"], curl: "puff1", curls: 0.2 } as const;
const WHITE = { body: ["240,243,244", "222,227,229"], curl: "steam0", curls: 0.3 } as const;
/** A column of smoke from a point, `t` ticks since it began. */
function column(ctx: Ctx, x: number, y: number, t: number, o: Column): void {
  const every = arcadeReducedEffects() ? o.every * 2 : o.every;
  ctx.save();
  const a0 = ctx.globalAlpha;
  for (let i = Math.max(0, Math.ceil((t - o.life) / every)); i <= Math.floor(t / every); i++) {
    const u = (t - i * every) / o.life;
    if (u < 0 || u >= 1) continue;
    const r = o.r * (0.6 + 0.9 * u), a = o.alpha * Math.min(1, u * 9) * (1 - u) ** 0.8;
    const px = x + (scatter(i, 1) - 0.5) * o.r * (0.5 + u) + u * o.rise * o.lean, py = y - u * o.rise, img = round(o.body[i % o.body.length]!);
    ctx.globalAlpha = a0 * a;
    if (img) ctx.drawImage(img, px - r, py - r, r * 2, r * 2);
    ctx.globalAlpha = a0;
    kitSpin(ctx, o.curl, px, py, r * 1.7, scatter(i, 2) * 6 + u, a * o.curls);
  }
  ctx.restore();
}
/** A drop of orange fire standing on a point, its light round it. */
function fire(ctx: Ctx, x: number, y: number, h: number, t: number, alpha: number): void {
  if (alpha <= 0) return;
  glow(ctx, x, y - h * 0.32, h * 1.25, "255,112,34", 0.62 * alpha);
  const f = Math.floor(t / 7), u = (t / 7) % 1;
  ctx.save();
  ctx.globalAlpha *= alpha;
  endPiece(ctx, `fire${f % 3}`, x, y - h * (0.46 + 0.02 * Math.sin(t * 0.21)), h * 1.1, 0, f % 2 === 1);
  ctx.globalAlpha *= u;
  endPiece(ctx, `fire${(f + 1) % 3}`, x, y - h * 0.46, h * 1.1, 0, f % 2 === 0);
  ctx.restore();
}
/** Bright splinters thrown out from a blast, white and orange, each a tapered streak. */
function streaks(ctx: Ctx, x: number, y: number, u: number, reach: number, n: number, seed: number): void {
  if (u <= 0 || u >= 1) return;
  ctx.save();
  ctx.globalAlpha *= Math.min(1, (1 - u) * 2.4);
  for (const orange of [false, true]) {
    ctx.fillStyle = orange ? "#FF9A45" : "#FFF6DF";
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      if ((i % 4 === 3) !== orange) continue;
      const a = ((i + scatter(i, seed)) / n) * Math.PI * 2, far = reach * (0.34 + 0.8 * scatter(i, seed + 7)), d = far * (0.2 + 0.8 * (1 - (1 - u) ** 2.2));
      const len = reach * (0.13 + 0.17 * scatter(i, seed + 2)) * (1 - u * 0.55), [c, s] = [Math.cos(a), Math.sin(a) * 0.9], w = 1.35, fall = 46 * u * u;
      ctx.moveTo(x + c * d, y + s * d + fall);
      ctx.lineTo(x + c * (d + len) - s * w, y + s * (d + len) + c * w + fall);
      ctx.lineTo(x + c * (d + len) + s * w, y + s * (d + len) - c * w + fall);
      ctx.closePath();
    }
    ctx.fill();
  }
  ctx.restore();
}
/** A shell going up: a white heart in orange light. `wall`: the wall's own blast, dust in its heart and a yellow edge. */
function burst(ctx: Ctx, x: number, y: number, r: number, a: number, wall = false): void {
  if (a <= 0 || r <= 0) return;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  const stops = wall ? [[0, "226,220,208", 1], [0.2, "240,232,204", 1], [0.32, "252,236,142", 0.96], [0.44, "255,190,78", 0.84], [0.66, "255,130,50", 0.46], [1, "255,104,32", 0]] as const : [[0, "255,244,222", 1], [0.16, "255,218,166", 0.96], [0.36, "255,168,90", 0.86], [0.62, "255,122,50", 0.48], [1, "255,100,32", 0]] as const;
  for (const [u, c, k] of stops) g.addColorStop(u, `rgba(${c},${k * a})`);
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}
/** The ball of fire a tank's own shells make: red at its shoulders, pale at its heart. */
function fireball(ctx: Ctx, x: number, y: number, r: number, t: number, a: number): void {
  if (a <= 0 || r <= 0) return;
  ctx.save();
  ctx.globalAlpha *= a;
  const puff = (px: number, py: number, q: number, c0: string, c1: string, c2: string, soft: number) => {
    const g = ctx.createRadialGradient(px, py + q * 0.25, 0, px, py, q);
    g.addColorStop(0, `rgb(${c0})`);
    g.addColorStop(soft * 0.72, `rgb(${c1})`);
    g.addColorStop(soft, `rgba(${c2},0.9)`);
    g.addColorStop(1, `rgba(${c2},0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(px, py, q, 0, Math.PI * 2);
    ctx.fill();
  };
  const w = (n: number) => 1 + 0.05 * Math.sin(t * 0.16 + n * 2.1);
  for (const [n, [dx, dy, q]] of ([[-0.66, -0.36, 0.44], [0.64, -0.38, 0.42], [-0.3, -0.68, 0.42], [0.32, -0.66, 0.4], [0.86, 0.02, 0.32], [-0.86, 0.04, 0.32]] as const).entries()) puff(x + dx * r, y + dy * r, r * q * w(n), "255,122,48", "246,92,38", "230,70,32", 0.9);
  for (const [n, [dx, dy, q]] of ([[-0.46, 0.08, 0.6], [0.46, 0.08, 0.6], [-0.16, -0.26, 0.62], [0.2, -0.22, 0.6], [0, 0.16, 0.82]] as const).entries()) puff(x + dx * r, y + dy * r, r * q * w(n + 3), "255,236,200", "255,206,134", "255,164,76", 0.62);
  ctx.restore();
}
/** The heavy tank's own gun going off: a ball of amber. */
function shellBurst(ctx: Ctx, x: number, y: number, r: number, t: number, a: number): void {
  glow(ctx, x, y, r * 2, "255,140,40", 0.6 * a);
  ctx.save();
  ctx.globalAlpha *= a;
  for (const [grow, c] of [[1.04, "#E8861E"], [1, "#F9A32A"], [0.62, "#FFB944"]] as const) {
    ctx.fillStyle = c;
    ctx.beginPath();
    for (let i = 0; i < 9; i++) {
      const v = i * 0.7 + 0.02 * t, q = r * grow * (0.36 + 0.06 * scatter(i, 4));
      ctx.moveTo(x + Math.cos(v) * r * grow * 0.62 + q, y + Math.sin(v) * r * grow * 0.58);
      ctx.arc(x + Math.cos(v) * r * grow * 0.62, y + Math.sin(v) * r * grow * 0.58, q, 0, Math.PI * 2);
    }
    ctx.moveTo(x + r * grow * 0.7, y);
    ctx.arc(x, y, r * grow * 0.7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
/** The field goes grey under the smoke (the signed finishes' light), but not the gun and the wall in front of it. */
function overcast(ctx: Ctx, k: number): void {
  if (k <= 0) return;
  const g = ctx.createLinearGradient(0, 0, 0, 640);
  for (const [u, a] of [[0, 0.16], [0.3, 0.3], [0.62, 0.24], [1, 0]] as const) g.addColorStop(u, `rgba(86,87,92,${a * k})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VALLEY_W, 640);
}

/** The finish `ms` in. False while its pictures are on their way (the caller draws the field as it was). */
export function paintBastionFinish(ctx: Ctx, state: ValleyState, outcome: RoundOutcome, ms: number, view: FinishView): boolean {
  if (!fieldImage("kit") || !fieldImage("ends")) return false;
  if (outcome.result === "win") return paintHeld(ctx, ms, view);
  if (!fieldImage("breach")) return false;
  const heldLate = !view.still && state.tick >= BT2_RUN_TICKS * 0.9;
  return paintBreach(ctx, state, heldLate ? ms - 240 * Math.sin(Math.PI * Math.min(1, ms / 3000)) : ms, view);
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
  // The last tank first, then the others, one at a time.
  const at = (n: number) => [FALL_MS, 990, 1630][n] ?? Math.min(2500, 2100 + (n - 3) * 130);
  const gone = new Set(list.filter((_, n) => ms >= at(n)).map((t) => t.i));
  overcast(ctx, view.still ? 1 : Math.min(1, ms / 420));
  view.front?.(gone);
  const order = list.map((t, n) => ({ t, n })).sort((a, b) => b.t.r.z - a.t.r.z);
  const burning = order.filter(({ n }) => ms >= at(n));
  const of = ({ t, n }: (typeof order)[number]) => {
    const { r } = t, since = view.still ? 1e4 : ms - at(n);
    // A tank far off still burns large enough to read.
    return { r, since, k: Math.max(0.62, r.size / 256), w: Math.max(62, r.hull[2] - r.hull[0]), hold: n === 0 ? 1080 : 330, grow: Math.min(1, since / 700) };
  };
  for (const q of burning) {
    const { r, since, w, hold, grow } = of(q), { t, n } = q;
    glow(ctx, r.cx, r.ground - 4, w * 1.7, "255,112,30", 0.5 * grow);
    facing(r.side, r.dir);
    const own = r.hull[2] - r.hull[0];
    if (n === 0) {
      // Its turret is off: the hull alone, burning from the ring.
      const h = r.ground - r.hull[1];
      kitPiece(ctx, `h${t.kind}${Math.max(0, Math.min(4, Math.round(r.side / 50)))}`, r.hull[0], r.hull[1], own, h, r.dir < 0);
      ctx.save();
      ctx.globalAlpha = 0.72;
      ctx.fillStyle = "#1C130D";
      ctx.beginPath();
      ctx.ellipse(r.cx, r.hull[1] + h * 0.36, own * 0.47, h * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else {
      const p = BASTION_KIT[`w${t.kind}`]!, ww = (own * p[2]!) / BASTION_KIT[`h${t.kind}0`]![2]!;
      kitPiece(ctx, `w${t.kind}`, r.cx - ww / 2, r.ground - (ww * p[3]!) / p[2]!, ww, (ww * p[3]!) / p[2]!, r.dir < 0);
    }
    glow(ctx, r.cx, r.ground - 8, w * 0.8, "255,96,26", 0.5 * grow);
    // Its smoke waits for the fireball.
    const smoke = since - hold * 0.62;
    if (smoke > 0) column(ctx, r.cx, r.hull[1] - 2, view.still ? 400 : ticks(smoke), { ...OIL, r: Math.max(54, w * 0.6), rise: 240 + 70 * r.size / 256, lean: r.cx > 250 ? -0.12 : 0.06, alpha: 0.92, every: 7, life: 126 });
  }
  for (const q of burning) {
    const { r, since, k, w, hold, grow } = of(q), { n } = q, y = r.hull[1] + (r.ground - r.hull[1]) * 0.3;
    if (since > hold * 0.7) fire(ctx, r.cx, y + 10 * k, 78 * Math.max(0.8, k) * (0.6 + 0.4 * grow), ticks(view.still ? 400 : since) + n * 13, Math.min(1, (since - hold * 0.7) / 160));
    if (view.still) continue;
    const up = Math.min(1, since / 130), off = Math.max(0, Math.min(1, (hold + 260 - since) / 260));
    if (n === 0) {
      burst(ctx, r.cx, y, w * 1.25 * (0.6 + 0.4 * up), 0.8 * off);
      fireball(ctx, r.cx, y - w * 0.12, w * 0.6 * (0.55 + 0.45 * ease(up)) * (1 + since / 9000), ticks(since), off);
    } else burst(ctx, r.cx, y, w * 1.3 * (0.55 + 0.45 * ease(up)), off);
    streaks(ctx, r.cx, y, since / (n === 0 ? 1150 : 760), (n === 0 ? 168 : 124) * Math.max(0.85, k), n === 0 ? 44 : 34, n + 3);
    debris(ctx, r.cx, y, since / 1050, { names: ["bit0", "bit1", "bit2"], n: 7, size: 17 * k, out: 120 * k, up: 110 * k, seed: n });
  }
  // The first turret, blown off side on: up over the field, turning, and down beside its hull.
  const first = list[0]!, fly = view.still ? 1 : Math.min(1, (ms - at(0)) / 1420);
  if (fly >= 0) {
    const { r, kind } = first, side = r.cx > VALLEY_W / 2 + 24 ? -1 : 1, rest = Math.max(128, (r.hull[2] - r.hull[0]) * 1.5);
    const between = (keys: readonly (readonly [number, number])[]) => {
      const i = Math.max(1, keys.findIndex(([u]) => fly <= u)), [u0, v0] = keys[i - 1]!, [u1, v1] = keys[i]!, u = (fly - u0) / (u1 - u0);
      return v0 + (v1 - v0) * u * u * (3 - 2 * u);
    };
    const size = rest * between([[0, 0.8], [0.24, 1.3], [0.66, 0.82], [1, 1]]), turn = between([[0, -0.75], [0.24, -0.27], [0.66, 0.6], [1, 2.42]]);
    const land = Math.max(74, rest * 0.56), top = Math.max(96, r.hull[1] - 108);
    endPiece(ctx, `turret${kind}`, r.cx + side * between([[0, 0], [0.24, 12], [0.66, 26], [1, land]]), between([[0, r.hull[1]], [0.24, top], [0.62, top - 4], [1, r.ground + 4]]), size, side * turn, side < 0);
  }
  const aim = { x: first.r.cx, y: (first.r.turret[1] + first.r.ground) / 2 }, shot = ms - 70, m = fieldMuzzle(aim.x, aim.y);
  if (!view.still && shot >= 0 && shot < FALL_MS - 70) {
    const u = ease(shot / (FALL_MS - 70));
    ctx.strokeStyle = "#FFF3D2";
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(m.x + (aim.x - m.x) * Math.max(0, u - 0.12), m.y + (aim.y - m.y) * Math.max(0, u - 0.12));
    ctx.lineTo(m.x + (aim.x - m.x) * u, m.y + (aim.y - m.y) * u);
    ctx.stroke();
  }
  if (shot >= 0) column(ctx, m.x - 4, m.y - 6, view.still ? 300 : ticks(shot - 60), { ...WHITE, r: 19, rise: 172, lean: -0.32, alpha: 0.86, every: 3, life: 78 });
  if (!view.still && shot >= 0 && shot < 420) {
    // The muzzle's flash: a flat ring of fire behind it, and dust blown out to both sides.
    const u = shot / 420, a = Math.min(1, (1 - u) * 2.2), hot = Math.max(0, 1 - shot / 300);
    for (const d of [-1, 1]) for (const [x, y, q] of [[52, 12, 25], [68, 20, 20], [38, 6, 18]] as const) kitSpin(ctx, "steam0", m.x + d * x * (0.5 + 0.9 * ease(u)), m.y + y - 12 * u, q * (1.4 + 0.9 * u), d * (x + u), a * 0.85);
    if (hot > 0) {
      glow(ctx, m.x, m.y, 88, "255,150,50", 0.8 * hot);
      for (const [w, h, c] of [[50, 27, "245,146,34"], [40, 21, "255,190,52"], [28, 14, "255,232,140"]] as const) {
        ctx.fillStyle = `rgba(${c},${Math.min(1, hot * 1.6)})`;
        ctx.beginPath();
        ctx.ellipse(m.x, m.y + 6, w * (0.8 + 0.25 * u), h * (0.8 + 0.25 * u), 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  view.gun?.(aim, view.still || shot < 0 ? 0 : 16 * Math.max(0, 1 - shot / 320) ** 2);
  return true;
}

function paintBreach(ctx: Ctx, state: ValleyState, ms: number, view: FinishView): boolean {
  const since = ms - BLAST_MS;
  const open = view.still || since >= 70;
  if (view.scenery) return paintFieldBreach(ctx, 1);
  overcast(ctx, view.still ? 1 : Math.min(1, ms / 420));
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
  const lit = view.still ? 1 : Math.max(0, Math.min(1, (since - 700) / 700));
  for (const [x, y, h, n] of [[95, 586, 38, 0], [318, 582, 44, 1]] as const) {
    if (lit <= 0) continue;
    const t = view.still ? 400 + n * 20 : ticks(since) + n * 20;
    column(ctx, x, y - 22, view.still ? 400 : ticks(since - 700), { ...OIL, r: 30, rise: 165, lean: -0.42, alpha: 0.95, every: 7, life: 112 });
    fire(ctx, x, y, h * (0.5 + 0.5 * lit), t, lit);
  }
  // One more lies along the gun, where the wall stood.
  if (lit > 0) column(ctx, 168, 614, view.still ? 400 : ticks(since - 640), { ...OIL, r: 30, rise: 92, lean: -0.5, alpha: 0.7 * lit, every: 9, life: 104 });
  // Bags thrown down over the gun, torn.
  const fall = view.still ? 1 : Math.min(1, since / 1300);
  if (fall > 0)
    for (const [i, [x, y, size, turn]] of ([[2, 628, 78, -0.42], [20, 672, 80, -1.18], [48, 718, 80, -2.13], [305, 614, 82, 0.03], [334, 655, 80, -0.88], [361, 698, 80, -1.66]] as const).entries())
      endPiece(ctx, `torn${i % 2}`, 195 + (x - 195) * fall, 600 + (y - 600) * fall - 4 * (190 + 26 * (i % 3)) * fall * (1 - fall), size * (1.12 - 0.12 * fall), turn + (1 - fall) * (i % 2 ? 5 : -5), false, true);
  if (view.still) return true;
  // The wall's own blast, held a moment, then its dust.
  const up = Math.min(1, since / 150), off = Math.max(0, Math.min(1, (1240 - since) / 330));
  if (since > 0) {
    burst(ctx, 200, 566, 158 * (0.5 + 0.5 * ease(up)), off, true);
    // Dust turning in its heart.
    const dust = round("128,122,108");
    ctx.save();
    ctx.globalAlpha *= 0.26 * off;
    if (dust) for (const [i, [x, y, q]] of ([[-36, 10, 24], [2, 26, 30], [34, -4, 22], [-10, -22, 20], [18, 14, 18]] as const).entries()) ctx.drawImage(dust, 200 + x * up + 5 * Math.sin(since / 260 + i) - q, 566 + y * up - since / 60 - q, q * 2, q * 1.7);
    ctx.restore();
    if (since > 200 && since < 760) shellBurst(ctx, 258, 386, 46 * Math.min(1, (since - 200) / 110), ticks(since), Math.min(1, (760 - since) / 260));
  }
  if (since >= 0 && since < 200) {
    const flash = ctx.createRadialGradient(200, 540, 40, 200, 540, 250);
    flash.addColorStop(0, `rgba(255,246,222,${0.7 * (1 - since / 200)})`);
    flash.addColorStop(1, "rgba(255,246,222,0)");
    ctx.fillStyle = flash;
    ctx.fillRect(0, 0, VALLEY_W, 720);
  }
  streaks(ctx, 200, 566, since / 900, 205, 52, 2);
  streaks(ctx, 200, 566, (since - 520) / 900, 185, 38, 5);
  debris(ctx, 200, 580, since / 1500, { names: ["bag0", "bag1", "block0", "bag2", "bag1"], n: 12, size: 56, out: 300, up: 330, seed: 4 });
  return true;
}
