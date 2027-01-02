/**
 * Iron Wall's River Valley (bastionRev 8, 22 Dec 2026; docs/arcade-standard/bastion.md "bastionRev 8") in its signed look
 * (the December 2026 looks build): the muddy front line rendered on the sim's own roads, river and bridge, the tanks in
 * three builds, each of its three target areas filling exactly the sim's rectangle (`valleyTankRects`), the gun, its
 * shields and the shells left in the rack, the crosshair with the reload beside it, and the base's health top left.
 * The pictures are bastionField.renderer.ts's; before they arrive (and in the checks) the same things are drawn plainly.
 *
 * Display only: drawn from the state, never read by the sim or the server replay.
 */
import { cutSince } from "./demoFeed";
import { reducedMotion } from "./art.renderer";
import { arcadeFx, type ArcadeFxSpec } from "./arcadeFx.renderer";
import type { ArenaSceneView } from "./arenaScene.renderer";
import {
  boom,
  castLamps,
  debris,
  facing,
  fieldArtVersion,
  fieldCast,
  fieldImage,
  fieldMuzzle,
  flame,
  glow,
  kitPiece,
  paintFieldFlash,
  paintFieldGun,
  paintFieldShell,
  paintFieldShields,
  paintFieldTread,
  rustKit,
  smoke,
  sparks,
  FIELD_GUN,
} from "./bastionField.renderer";
import { BASTION_KIT } from "./bastionField.data";
import { bastionBreachShown, bastionOutcome, forgetBreach, paintBastionFinish, BASTION_FINISH_MS, type FinishTank } from "./bastionFinish.renderer";
import { BASTION_FX } from "./bastionTank.renderer";
import { bastionSnapLit, BT_END_HOLD_MS } from "./bastionLook";
import { BT2_MAG, type BastionLadderLevel } from "./bastionTank";
import {
  bastionValleyGames,
  valleyCharge,
  valleyNeedle,
  valleyPlan,
  valleyRects,
  valleyTankRects,
  valleyWave,
  BASTION_REV_VALLEY,
  ROAD_BRIDGE,
  VALLEY,
  VALLEY_BRIDGE,
  VALLEY_H,
  VALLEY_HORIZON_Y,
  VALLEY_K,
  VALLEY_KINDS,
  VALLEY_RIVER,
  VALLEY_ROUTES,
  VALLEY_W,
  VALLEY_WALL_Y,
  VALLEY_WAVES,
  type ValleyRects,
  type ValleyState,
  type ValleyTank,
  BASTION_REV_ARMOUR,
  BASTION_REV_PARTS,
  valleyArmourOf,
  valleyOpenTakes,
  valleySet,
  bastionArmourGames,
  bastionPartsGames,
  valleyFlight,
  valleyOpen,
  valleyStep,
  valleyStruck,
} from "./bastionValley";
import { deviceLayer } from "./cache.renderer";
import type { CanvasSize } from "./engine";
import { hudInWorld, noteHud } from "./hudPlacement";
import { arcadeReducedEffects } from "@/lib/fx/lowEnd";
import { roundEndNow } from "@/lib/roundEnd/moment";
import { livesSlot } from "@/lib/gameFrame/placement";
import { finishLength, type RoundOutcome } from "@/lib/roundEnd/types";

const W = VALLEY_W;
const H = VALLEY_H;
const FONT = "'Archivo', system-ui, sans-serif";
export const VALLEY_ART_BG = "#1B1A17";
const RED = "#FF6B5B";
const GOLD = "#E2C07A";
/** Plain hull, its shade and the turret by type (drawn only until the pictures arrive). */
const PAINT = [
  { hull: "#8C9160", shade: "#5B5F3E", turret: "#9CA06E" },
  { hull: "#6E7A4E", shade: "#48512F", turret: "#7E8A5B" },
  { hull: "#59633D", shade: "#3A4127", turret: "#69744A" },
] as const;

type Ctx = CanvasRenderingContext2D;
interface Extent {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

/* ---------------------------------------------------------------- valley */

const at = (x: number, z: number, h = 0): [number, number] => {
  const s = VALLEY_K / (VALLEY_K + Math.max(0, z));
  return [W / 2 + x * s, VALLEY_HORIZON_Y + (VALLEY_WALL_Y - VALLEY_HORIZON_Y) * s - h * s];
};
function poly(ctx: Ctx, points: readonly (readonly [number, number])[], fill: string): void {
  ctx.fillStyle = fill;
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fill();
}
/** A road's strip `half` units wide each side, from node `from` to node `to`, dropped `drop` units. */
function strip(ctx: Ctx, road: number, half: number, fill: string, from = 0, to = VALLEY_ROUTES[road]!.length - 1, drop = 0): void {
  const nodes = VALLEY_ROUTES[road]!;
  const left: [number, number][] = [];
  const right: [number, number][] = [];
  for (let i = from; i <= to; i++) {
    const [x, z, h] = nodes[i]!;
    const a = nodes[Math.max(0, i - 1)]!;
    const b = nodes[Math.min(nodes.length - 1, i + 1)]!;
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const nx = ((b[1] - a[1]) / len) * half;
    const nz = (-(b[0] - a[0]) / len) * half;
    left.push(at(x - nx, z - nz, Math.max(0, h - drop)));
    right.push(at(x + nx, z + nz, Math.max(0, h - drop)));
  }
  poly(ctx, [...left, ...right.reverse()], fill);
}

function paintPlainValley(ctx: Ctx, e: Extent): void {
  const sky = ctx.createLinearGradient(0, Math.min(0, e.y0), 0, VALLEY_HORIZON_Y);
  sky.addColorStop(0, "#5B6168");
  sky.addColorStop(1, "#A3A49C");
  ctx.fillStyle = sky;
  ctx.fillRect(e.x0, e.y0, e.x1 - e.x0, VALLEY_HORIZON_Y + 2 - e.y0);
  for (const [colour, high, step, phase] of [["#8E8C82", 34, 90, 20], ["#77705F", 18, 70, 55]] as const) {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.moveTo(e.x0, VALLEY_HORIZON_Y + 2);
    for (let x = e.x0; x <= e.x1 + 6; x += 6) ctx.lineTo(x, VALLEY_HORIZON_Y - high * (0.55 + 0.45 * Math.sin((x + phase) / step)));
    ctx.lineTo(e.x1, VALLEY_HORIZON_Y + 2);
    ctx.fill();
  }
  const grass = ctx.createLinearGradient(0, VALLEY_HORIZON_Y, 0, VALLEY_WALL_Y);
  grass.addColorStop(0, "#75695A");
  grass.addColorStop(1, "#4A3A2B");
  ctx.fillStyle = grass;
  ctx.fillRect(e.x0, VALLEY_HORIZON_Y, e.x1 - e.x0, e.y1 - VALLEY_HORIZON_Y);
  // The hillside: the ground banked up to the climbing road.
  for (const road of VALLEY_ROUTES)
    for (let i = 1; i < road.length; i++) {
      const [a, b] = [road[i - 1]!, road[i]!];
      if (a[2] + b[2] === 0) continue;
      poly(ctx, [at(a[0] - 190, a[1]), at(a[0], a[1], a[2] + 4), at(b[0], b[1], b[2] + 4), at(b[0] + 210, b[1] - 40), at(b[0] - 170, b[1] - 60)], "#5B4835");
    }
  poly(ctx, [...VALLEY_RIVER.map(([x, , far]) => at(x, far)), ...[...VALLEY_RIVER].reverse().map(([x, near]) => at(x, near))], "#5F6259");
  poly(ctx, [...VALLEY_RIVER.map(([x, near, far]) => at(x, near + (far - near) * 0.62)), ...[...VALLEY_RIVER].reverse().map(([x, near, far]) => at(x, near + (far - near) * 0.5))], "#74776C");
  VALLEY_ROUTES.forEach((_, road) => strip(ctx, road, 50, "#4B3A2A"));
  VALLEY_ROUTES.forEach((_, road) => strip(ctx, road, 42, "#B49A6E"));
  // The stone bridge: its face to the water, its deck and its parapets.
  const [from, to] = VALLEY_BRIDGE;
  strip(ctx, ROAD_BRIDGE, 58, "#5D5A52", from, to, -0);
  strip(ctx, ROAD_BRIDGE, 44, "#9C988B", from, to);
  const nodes = VALLEY_ROUTES[ROAD_BRIDGE]!;
  for (const side of [-51, 51]) {
    const [ax, ay] = at(nodes[from]![0] + side, nodes[from]![1]);
    const [bx, by] = at(nodes[to]![0] + side, nodes[to]![1]);
    ctx.strokeStyle = "#B9B4A5";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(ax, ay - 3);
    ctx.lineTo(bx, by - 4);
    ctx.stroke();
  }
}

/** The field and the wall: the rendered pictures (the wide one only where the screen shows past the first), else plain. */
function paintField(ctx: Ctx, e: Extent): void {
  const field = fieldImage("field");
  if (!field) {
    paintPlainValley(ctx, e);
    const wall = ctx.createLinearGradient(0, VALLEY_WALL_Y - 12, 0, VALLEY_WALL_Y + 60);
    wall.addColorStop(0, "#9A8A62");
    wall.addColorStop(0.3, "#7E7050");
    wall.addColorStop(0.32, "#5E5C52");
    wall.addColorStop(1, "#4C4B43");
    ctx.fillStyle = wall;
    ctx.fillRect(e.x0, VALLEY_WALL_Y - 12, e.x1 - e.x0, Math.max(0, e.y1 - VALLEY_WALL_Y + 12));
    return;
  }
  const wide = e.x0 < -83 || e.x1 > 473 ? fieldImage("wide") : null;
  if (wide) {
    ctx.drawImage(wide, -600, 0, 1590, 812);
    // Past the picture's own edges (a very wide screen), its last column runs on.
    if (e.x0 < -600) ctx.drawImage(wide, 0, 0, 1, 812, e.x0, 0, -600 - e.x0 + 1, 812);
    if (e.x1 > 990) ctx.drawImage(wide, 1589, 0, 1, 812, 989, 0, e.x1 - 989, 812);
  } else if (e.x0 < -85 || e.x1 > 475) {
    ctx.drawImage(field, 0, 0, 1, 1624, e.x0, 0, -85 - e.x0 + 1, 812);
    ctx.drawImage(field, 1119, 0, 1, 1624, 474, 0, e.x1 - 474, 812);
  }
  ctx.drawImage(field, 0, 0, 1120, 1624, -85, 0, 560, 812);
  if (e.y0 < 0) {
    ctx.fillStyle = "#565C64";
    ctx.fillRect(e.x0, e.y0, e.x1 - e.x0, 1 - e.y0);
  }
  if (e.y1 > 811) {
    ctx.fillStyle = "#2A2923";
    ctx.fillRect(e.x0, 811, e.x1 - e.x0, e.y1 - 811);
  }
}

/** The play screen's scenery beyond the world: the same field, and the gun's shields carried on past the edges. */
export function valleyScene(ctx: Ctx, view: ArenaSceneView, state?: ValleyState): void {
  const e: Extent = { x0: view.left - 2, x1: view.right + 2, y0: Math.min(view.top, 0) - 2, y1: view.bottom + 2 };
  ctx.fillStyle = VALLEY_ART_BG;
  ctx.fillRect(e.x0, e.y0, e.x1 - e.x0, e.y1 - e.y0);
  paintField(ctx, e);
  if (state && bastionBreachShown(state)) {
    paintBastionFinish(ctx, state, bastionOutcome(state), 0, { tanks: [], sites: [], still: true, scenery: true });
    return;
  }
  paintFieldShields(ctx);
  if (view.bottom > 711) paintFieldTread(ctx, e.y1);
}
/** Repainted once as each picture arrives, and once when the wall is blown in. */
export const valleySceneKey = (state?: ValleyState): string => `valley${fieldArtVersion()}${state && bastionBreachShown(state) ? "x" : ""}`;

/* ----------------------------------------------------------------- tanks */

const box = (r: readonly number[]) => [r[0]!, r[1]!, r[2]! - r[0]!, r[3]! - r[1]!] as const;
interface TankLook {
  tracks: number;
  gun: number;
  armed: boolean;
  flash: number;
}

/** A tank on its three areas, plainly (until the pictures arrive, and in the reveal's small rows). */
function paintPlainTank(ctx: Ctx, r: ValleyRects, kind: number, look: TankLook): void {
  const c = PAINT[kind]!;
  const k = r.size / 256;
  const [x, y, w, h] = box(r.tracks);
  ctx.fillStyle = look.tracks ? "#2A2721" : "#5A3B28";
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, Math.min(h / 2, 7 * k));
  ctx.fill();
  const wheels = kind + 4;
  ctx.fillStyle = look.tracks ? "#5C584C" : "#8A684A";
  for (let i = 0; i < wheels; i++) {
    ctx.beginPath();
    ctx.arc(x + (w * (i + 0.5)) / wheels, y + h / 2, h * 0.26, 0, Math.PI * 2);
    ctx.fill();
  }
  if (!look.tracks) paintGap(ctx, x, y, w, h, k);
  const [hx, hy, hw, hh] = box(r.hull);
  ctx.fillStyle = c.shade;
  ctx.fillRect(hx, hy, hw, hh);
  ctx.fillStyle = c.hull;
  ctx.beginPath();
  ctx.moveTo(hx, hy);
  ctx.lineTo(hx + hw, hy);
  ctx.lineTo(hx + hw - 5 * k, hy + hh * 0.72);
  ctx.lineTo(hx + 5 * k, hy + hh * 0.72);
  ctx.fill();
  const [tx, ty, tw, th] = box(r.turret);
  const dead = look.armed && !look.gun;
  ctx.fillStyle = dead ? "#3A3630" : c.turret;
  ctx.beginPath();
  ctx.roundRect(tx, ty, tw, th, [6 * k, 6 * k, 2, 2]);
  ctx.fill();
  if (look.armed) {
    ctx.fillStyle = "#23221F";
    ctx.beginPath();
    ctx.arc(r.cx, ty + th * (dead ? 0.7 : 0.5), th * 0.27, 0, Math.PI * 2);
    ctx.fill();
  }
}
/** A cut track: the break in it. */
function paintGap(ctx: Ctx, x: number, y: number, w: number, h: number, k: number): void {
  ctx.strokeStyle = "#1A0F0A";
  ctx.lineWidth = Math.max(2, 3.5 * k);
  ctx.beginPath();
  ctx.moveTo(x + w * 0.4, y + 1);
  ctx.lineTo(x + w * 0.52, y + h * 0.5);
  ctx.lineTo(x + w * 0.44, y + h - 1);
  ctx.stroke();
}

/** The hull's picture for how far side-on it stands. */
const hullPicture = (kind: number, side: number) => `h${kind}${Math.max(0, Math.min(4, Math.round(side / 50)))}`;

/** A tank on its three areas. */
export function paintValleyTank(ctx: Ctx, r: ValleyRects, kind: number, look: TankLook): void {
  if (!fieldImage("kit")) return paintPlainTank(ctx, r, kind, look);
  const k = r.size / 256;
  const flip = r.dir < 0;
  const hull = hullPicture(kind, r.side);
  facing(r.side, r.dir);
  const [x, y0, w] = [r.hull[0], r.hull[1], r.hull[2] - r.hull[0]];
  const h = r.ground - y0;
  kitPiece(ctx, hull, x, y0, w, h, flip);
  if (!look.tracks) {
    // Its track cut: the running gear rusted black, the band split and its loose end down in the mud.
    const from = (r.tracks[1] - y0) / h;
    kitPiece(ctx, hull, x, r.tracks[1], w, h * (1 - from), flip, rustKit(), from);
    const [tx, ty, tw, th] = box(r.tracks);
    const at = flip ? tx + tw * 0.7 : tx + tw * 0.06;
    ctx.fillStyle = "#17110D";
    for (let i = 0; i < 6; i++) ctx.fillRect(at + i * tw * 0.045, ty + th * (0.72 + 0.03 * Math.min(i, 3)), tw * 0.036, th * 0.16);
    ctx.fillStyle = "#8C6A4C";
    for (let i = 0; i < 6; i++) ctx.fillRect(at + i * tw * 0.045, ty + th * (0.72 + 0.03 * Math.min(i, 3)), tw * 0.036, Math.max(0.6, th * 0.05));
  }
  const [tx, ty, tw, th] = box(r.turret);
  const dead = look.armed && !look.gun;
  kitPiece(ctx, `${dead ? "d" : "t"}${kind}`, tx, ty, tw, th + Math.min(2, 2 * k), flip);
  if (look.flash > 0) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = Math.min(0.8, 0.09 * look.flash);
    kitPiece(ctx, hull, x, y0, w, h, flip);
    kitPiece(ctx, `${dead ? "d" : "t"}${kind}`, tx, ty, tw, th, flip);
    ctx.restore();
  }
}
/** A live turret's muzzle. */
export function valleyMuzzle(r: ValleyRects, kind: number): { x: number; y: number } {
  const p = BASTION_KIT[`t${kind}`]!;
  const u = r.dir < 0 ? 1 - p[4]! : p[4]!;
  return { x: r.turret[0] + (r.turret[2] - r.turret[0]) * u, y: r.turret[1] + (r.turret[3] - r.turret[1]) * p[5]! };
}
/** The shade a tank throws on the road. */
function paintShade(ctx: Ctx, r: ValleyRects): void {
  if (fieldCast()) return; // the live model throws its own
  const w = r.hull[2] - r.hull[0];
  ctx.fillStyle = "rgba(24,16,10,0.34)";
  ctx.beginPath();
  ctx.ellipse(r.cx + w * 0.07, r.ground - w * 0.03, w * 0.56, w * 0.105, 0, 0, Math.PI * 2);
  ctx.fill();
}
/** What a hurt tank gives off: smoke, thicker with every hit; and a cannon drawing up its shot. */
function paintSigns(ctx: Ctx, state: ValleyState, t: ValleyTank, r: ValleyRects, still: boolean, thin: boolean): void {
  const k = r.size / 256;
  const lost = 1 - t.hp / valleyArmourOf(t.kind, state.rev);
  const dead = !t.gun && VALLEY_KINDS.shot[t.kind]! > 0;
  if (lost > 0 || dead) smoke(ctx, r.cx - r.dir * 8 * k, r.turret[1] + 5 * k, still ? 300 : state.tick + t.i * 37, { r: (7 + 8 * lost) * k, rise: (36 + 30 * lost) * k, every: thin ? 16 : 9, life: 62, alpha: 0.28 + 0.4 * lost });
  if (!t.tracks) smoke(ctx, r.tracks[0] + (r.tracks[2] - r.tracks[0]) * 0.2, r.ground - 4 * k, still ? 300 : state.tick + t.i * 11, { r: 6 * k, rise: 22 * k, every: 20, life: 54, alpha: 0.26, dark: false });
  const charge = valleyCharge(state, t) / 256;
  if (charge > 0) paintCharge(ctx, valleyMuzzle(r, t.kind), Math.max(0.5, k), charge);
}

/* ------------------------------------------------------- bastionRev 9: parts */

/** Each part's own colour, wherever it is named or lit. */
const PART_LOOK = {
  turret: { name: "CANNON", color: "#FF8A4C" },
  hull: { name: "HULL", color: "#FFE08A" },
  tracks: { name: "TRACKS", color: "#7FD6FF" },
} as const;
type PartName = keyof typeof PART_LOOK;
interface Aimed {
  i: number;
  part: PartName;
}
const aimedNow = new WeakMap<ValleyState, Aimed | null>();
/** What a shell sent now would strike when it lands: the sim's own steps run ahead on a copy (reads only). */
export function valleyAimed(state: ValleyState): Aimed | null {
  const kept = aimedNow.get(state);
  if (kept !== undefined) return kept;
  let on: Aimed | null = null;
  if (state.acted > 0 && state.ended === 0 && state.tanks.length) {
    let s: ValleyState = { ...state, shells: [], early: null };
    for (let n = valleyFlight(state.aimY) + 1; n > 0 && s.ended === 0; n--) s = valleyStep(s, null);
    const hit = valleyStruck(s, state.aimX, state.aimY);
    if (hit) on = { i: hit.tank.i, part: hit.part };
  }
  aimedNow.set(state, on);
  return on;
}
/** A part's edge, on the very box a shell is tested against. */
function partEdge(ctx: Ctx, b: readonly number[], color: string, w: number, alpha: number): void {
  const [x, y, bw, h] = box(b);
  ctx.save();
  ctx.globalAlpha = alpha;
  for (const [c, lw] of [["rgba(10,8,6,0.8)", w + 2], [color, w]] as const) {
    ctx.strokeStyle = c;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.roundRect(x + 0.5, y + 0.5, bw - 1, h - 1, 3);
    ctx.stroke();
  }
  ctx.restore();
}
/** bastionRev 10: a weak spot not yet broken, in its four corners, on the very box a shell is tested against. */
function partCorners(ctx: Ctx, b: readonly number[], color: string): void {
  const [x, y, w, h] = box(b);
  const a = Math.min(6, w / 4, h / 2.5);
  ctx.save();
  ctx.lineCap = "round";
  for (const [c, lw] of [["rgba(10,8,6,0.75)", 3.4], [color, 1.6]] as const) {
    ctx.strokeStyle = c;
    ctx.lineWidth = lw;
    ctx.beginPath();
    for (const [px, py, sx, sy] of [[x + 1, y + 1, 1, 1], [x + w - 1, y + 1, -1, 1], [x + 1, y + h - 1, 1, -1], [x + w - 1, y + h - 1, -1, -1]] as const) {
      ctx.moveTo(px + sx * a, py);
      ctx.lineTo(px, py);
      ctx.lineTo(px, py + sy * a);
    }
    ctx.stroke();
  }
  ctx.restore();
}
/** bastionRev 10: a tank's weak spots in their corners, a broken one framed in gold with what a shell through it takes, and its plates
 *  of armour over it: a shell through a gap takes a whole plate, one on closed armour a third of one. */
function paintWeakSpots(ctx: Ctx, state: ValleyState, t: ValleyTank, r: ValleyRects, still: boolean, aim: Aimed | null): void {
  const beat = still ? 0.8 : 0.65 + 0.35 * Math.sin(state.tick / 7 + t.i);
  const lit = aim?.i === t.i;
  const all = valleyArmourOf(t.kind, state.rev), takes = valleyOpenTakes(state.rev);
  for (const part of ["tracks", "turret"] as const) {
    if (part === "turret" && VALLEY_KINDS.shot[t.kind] === 0) continue;
    if (!valleyOpen(t, part)) {
      if (all > 1 && !(lit && aim.part === part)) partCorners(ctx, r[part], PART_LOOK[part].color);
      continue;
    }
    const [x, y, w, h] = box(r[part]);
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const g = ctx.createRadialGradient(x + w / 2, y + h / 2, 0, x + w / 2, y + h / 2, w * 0.55);
    g.addColorStop(0, `rgba(255,214,120,${0.9 * beat})`);
    g.addColorStop(0.45, `rgba(255,150,40,${0.7 * beat})`);
    g.addColorStop(1, "rgba(255,90,20,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w, h);
    ctx.restore();
    partEdge(ctx, r[part], "#FFD45E", 2.4, 0.7 + 0.3 * beat);
    if (all > 1) outlined(ctx, `×${takes}`, x + w / 2, y + h / 2 + 0.5, "#FFF3C4", Math.max(10, Math.min(16, h * 0.9)));
  }
  if (lit) {
    const [x, y, w, h] = box(r[aim.part]);
    const color = valleyOpen(t, aim.part) ? "#FFD45E" : PART_LOOK[aim.part].color;
    ctx.save();
    ctx.globalAlpha = 0.24;
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
    ctx.restore();
    partEdge(ctx, r[aim.part], color, 2.4, 1);
  }
  if (all <= 1) return;
  const plates = Math.ceil(all / takes), pw = Math.max(7, Math.min(12, (r.hull[2] - r.hull[0]) / plates - 2));
  const wide = plates * (pw + 2) - 2, x0 = r.cx - wide / 2, y = r.turret[1] - 12;
  ctx.fillStyle = "rgba(10,8,6,0.82)";
  ctx.beginPath();
  ctx.roundRect(x0 - 3, y - 3, wide + 6, 12, 3);
  ctx.fill();
  for (let i = 0; i < plates; i++) {
    ctx.fillStyle = "#5B4D3C";
    ctx.fillRect(x0 + i * (pw + 2), y, pw, 6);
    ctx.fillStyle = "#FFE08A";
    ctx.fillRect(x0 + i * (pw + 2), y, (pw * Math.max(0, Math.min(takes, t.hp - i * takes))) / takes, 6);
  }
}
/** Words that read over any ground, kept on the screen. */
function outlined(ctx: Ctx, text: string, x: number, y: number, color: string, size: number, alpha = 1): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = `800 ${size}px ${FONT}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const half = ctx.measureText(text).width / 2 + 6;
  const cx = Math.max(half, Math.min(W - half, x));
  ctx.lineJoin = "round";
  ctx.lineWidth = 4;
  ctx.strokeStyle = "rgba(10,8,6,0.9)";
  ctx.strokeText(text, cx, y);
  ctx.fillStyle = color;
  ctx.fillText(text, cx, y);
  ctx.restore();
}
/** bastionRev 10's words: how to open a tank (until one is), where to shoot then, what a shell sent now would do, and what each one did. */
function paintWeakWords(ctx: Ctx, state: ValleyState, aim: Aimed | null): void {
  if (state.ended !== 0) return;
  const takes = valleyOpenTakes(state.rev), opened = state.cut + state.silenced;
  const tough = state.tanks.filter((t) => valleyArmourOf(t.kind, state.rev) > 1);
  const gap = tough.find((t) => valleyOpen(t, "tracks") || valleyOpen(t, "turret"));
  const near = tough.reduce<ValleyTank | null>((a, b) => (!a || valleyTankRects(b).z < valleyTankRects(a).z ? b : a), null);
  const beside = opened === 0 ? near : opened <= 2 ? (gap ?? null) : null;
  if (beside) {
    const r = valleyTankRects(beside);
    const right = r.cx < W / 2, x = right ? r.hull[2] + 54 : r.hull[0] - 54, middle = (r.hull[1] + r.hull[3]) / 2;
    // The sight and the words keep clear of each other.
    const y = Math.abs(state.aimX - x) < 80 && Math.abs(state.aimY - middle) < 52 ? middle + (state.aimY <= middle ? 54 : -54) : middle;
    if (opened === 0) {
      outlined(ctx, "Break the cannon", x, y - 18, PART_LOOK.turret.color, 12);
      outlined(ctx, "or the tracks", x, y, PART_LOOK.tracks.color, 12);
      outlined(ctx, "to open it up", x, y + 18, "#FFD45E", 12);
    } else {
      outlined(ctx, "It’s open!", x, y - 9, "#FFD45E", 14);
      outlined(ctx, `Shoot the gap ×${takes}`, x, y + 9, "#FFFFFF", 12);
    }
  }
  if (aim && !beside) {
    const t = state.tanks.find((q) => q.i === aim.i);
    if (t) {
      const open = valleyOpen(t, aim.part), hull = aim.part === "hull" || (aim.part === "turret" && VALLEY_KINDS.shot[t.kind] === 0);
      const text = valleyArmourOf(t.kind, state.rev) === 1 ? "One hit" : open ? `Gap: ${takes} armour` : hull ? "Hull: 1 armour" : aim.part === "tracks" ? "Tracks: stops it" : "Cannon: silences it";
      outlined(ctx, text, state.aimX, state.aimY + 32, open ? "#FFD45E" : PART_LOOK[hull ? "hull" : aim.part].color, 12);
    }
  }
  for (const [i, m] of state.marks.entries()) {
    const age = state.tick - m.t;
    // A newer shell's word takes the place of the one before it.
    if (age > 54 || state.marks.some((n, j) => j > i && n.r > 0 && Math.abs(n.x - m.x) < 80 && Math.abs(n.y - m.y) < 50)) continue;
    const [text, sub, color] =
      m.r === 2 ? ["TRACKS CUT", "it can’t move", PART_LOOK.tracks.color] : m.r === 3 ? ["CANNON OUT", "it can’t fire", PART_LOOK.turret.color] : m.r === 7 ? [`−${takes} ARMOUR`, null, "#FFD45E"] : m.r === 1 ? ["−1 armour", null, "#E8DCC4"] : [null, null, ""];
    if (!text) continue;
    const y = m.y - 30 - Math.min(16, age * 0.8), alpha = Math.min(1, (55 - age) / 14);
    outlined(ctx, text, m.x, y, color, m.r === 1 ? 12 : 15, alpha);
    if (sub) outlined(ctx, sub, m.x, y + 15, "#FFFFFF", 12, alpha);
  }
}
/** A tank's parts: knocked-out ones glow open, the one the shell would strike is lit, and its armour left stands over it. */
function paintParts(ctx: Ctx, state: ValleyState, t: ValleyTank, r: ValleyRects, still: boolean, aim: Aimed | null): void {
  const beat = still ? 0.8 : 0.65 + 0.35 * Math.sin(state.tick / 7 + t.i);
  for (const part of ["tracks", "turret"] as const) {
    if (!valleyOpen(t, part)) continue;
    const [x, y, w, h] = box(r[part]);
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    const g = ctx.createRadialGradient(x + w / 2, y + h / 2, 0, x + w / 2, y + h / 2, w * 0.55);
    g.addColorStop(0, `rgba(255,232,170,${0.95 * beat})`);
    g.addColorStop(0.35, `rgba(255,120,40,${0.8 * beat})`);
    g.addColorStop(1, "rgba(255,70,20,0)");
    ctx.globalCompositeOperation = "lighter";
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w, h);
    ctx.restore();
    partEdge(ctx, r[part], "#FFB25E", 1.6, 0.9);
  }
  const lit = aim?.i === t.i;
  // The nearest tank wears its three parts' edges faintly at all times, and boldly until two shells have struck.
  const near = state.tanks.every((q) => q.i === t.i || valleyTankRects(q).z >= r.z);
  if (near) for (const part of ["tracks", "hull", "turret"] as const) if (!valleyOpen(t, part) && !(lit && aim.part === part)) partEdge(ctx, r[part], PART_LOOK[part].color, 1.2, state.hits < 2 ? 0.95 : 0.4);
  if (lit) {
    const [x, y, w, h] = box(r[aim.part]);
    ctx.save();
    ctx.globalAlpha = 0.24;
    ctx.fillStyle = PART_LOOK[aim.part].color;
    ctx.fillRect(x, y, w, h);
    ctx.restore();
    partEdge(ctx, r[aim.part], PART_LOOK[aim.part].color, 2.2, 1);
  }
  // Its armour, a plate a point: full ones bright, spent ones dark.
  const all = VALLEY_KINDS.armour[t.kind]!;
  if (all > 1 && (lit || t.hp < all)) {
    const pw = Math.max(5, Math.min(9, (r.hull[2] - r.hull[0]) / (all + 1)));
    const x0 = r.cx - (all * (pw + 1.5) - 1.5) / 2;
    const y = r.turret[1] - 11;
    ctx.fillStyle = "rgba(10,8,6,0.78)";
    ctx.beginPath();
    ctx.roundRect(x0 - 2.5, y - 2.5, all * (pw + 1.5) + 3.5, 10, 3);
    ctx.fill();
    for (let i = 0; i < all; i++) {
      ctx.fillStyle = i < t.hp ? "#FFE08A" : "#5B4D3C";
      ctx.fillRect(x0 + i * (pw + 1.5), y, pw, 5);
    }
  }
}
/** The part under the crosshair, by name, and what each shell did where it landed. */
function paintWords(ctx: Ctx, state: ValleyState, aim: Aimed | null): void {
  const say = (text: string, x: number, y: number, color: string, size: number, alpha = 1) => {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = `800 ${size}px ${FONT}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const half = ctx.measureText(text).width / 2 + 6;
    const cx = Math.max(half, Math.min(W - half, x));
    ctx.lineJoin = "round";
    ctx.lineWidth = 4;
    ctx.strokeStyle = "rgba(10,8,6,0.9)";
    ctx.strokeText(text, cx, y);
    ctx.fillStyle = color;
    ctx.fillText(text, cx, y);
    ctx.restore();
  };
  if (state.ended !== 0) return;
  if (state.hits < 2 && state.tanks.length) {
    // The key: the nearest tank's parts named beside it, on the side with room.
    const t = state.tanks.reduce((a, b) => (valleyTankRects(b).z < valleyTankRects(a).z ? b : a));
    const r = valleyTankRects(t);
    const right = r.cx < W / 2;
    const x = right ? r.hull[2] + 58 : r.hull[0] - 58;
    const middle = (r.hull[1] + r.hull[3]) / 2;
    // The sight extends 23 units and the three labels span 54. Keep the
    // crosshair clear when the player leads a tank into the key.
    const crowded = Math.abs(state.aimX - x) < 80 && Math.abs(state.aimY - middle) < 52;
    const y = crowded ? middle + (state.aimY <= middle ? 54 : -54) : middle;
    if (VALLEY_KINDS.shot[t.kind]! > 0) say("Silence cannon", x, y - 18, PART_LOOK.turret.color, 12);
    say("Damage hull", x, y, PART_LOOK.hull.color, 12);
    say("Cut tracks", x, y + 18, PART_LOOK.tracks.color, 12);
  } else if (aim) {
    const t = state.tanks.find((q) => q.i === aim.i);
    if (t) say(valleyOpen(t, aim.part) ? "OPEN ×2" : aim.part === "turret" && VALLEY_KINDS.shot[t.kind] === 0 ? "HULL" : PART_LOOK[aim.part].name, state.aimX, state.aimY + 32, valleyOpen(t, aim.part) ? "#FFB25E" : PART_LOOK[aim.part].color, 13);
  }
  for (const m of state.marks) {
    const age = state.tick - m.t;
    if (age > 44) continue;
    const text = m.r === 2 ? "TRACKS CUT" : m.r === 3 ? "CANNON OUT" : m.r === 7 ? "DOUBLE" : null;
    if (text) say(text, m.x, m.y - 26 - Math.min(16, age * 0.8), m.r === 2 ? PART_LOOK.tracks.color : m.r === 3 ? PART_LOOK.turret.color : "#FFFFFF", 15, Math.min(1, (45 - age) / 14));
  }
}
/** A cannon about to fire: light drawn in to the muzzle, its ring closing and whitening to the shot. */
function paintCharge(ctx: Ctx, m: { x: number; y: number }, k: number, charge: number): void {
  glow(ctx, m.x, m.y, 46 * k, "255,74,18", 0.3 + 0.45 * charge);
  glow(ctx, m.x, m.y, 25 * k, "255,138,38", 0.5 + 0.45 * charge);
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.lineCap = "round";
  for (let i = 0; i < 11; i++) {
    const a = i * 2.4;
    const d = (10 + ((i * 7 + (1 - charge) * 60) % 15)) * k;
    ctx.strokeStyle = `rgba(255,178,96,${0.25 + 0.4 * charge})`;
    ctx.lineWidth = 0.8 + (i % 3) * 0.4;
    ctx.beginPath();
    ctx.moveTo(m.x + Math.cos(a) * d, m.y + Math.sin(a) * d);
    ctx.lineTo(m.x + Math.cos(a) * (d + 7 * k), m.y + Math.sin(a) * (d + 7 * k));
    ctx.stroke();
  }
  ctx.strokeStyle = charge > 0.75 ? "rgba(255,240,205,0.98)" : "rgba(255,176,84,0.95)";
  ctx.lineWidth = Math.max(1.3, 1.8 * k);
  ctx.beginPath();
  ctx.arc(m.x, m.y, (8 + 12 * (1 - charge)) * k, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  glow(ctx, m.x, m.y, 11 * k, "255,236,196", 0.5 + 0.5 * charge);
}

/* ----------------------------------------------------------------- frame */

/** What a canvas has seen of the run it is drawing: each tank's last place (so its wreck burns where it stood), the
 *  wrecks, and when the run ended. Display memory only. */
interface Seen {
  seed: number;
  tick: number;
  last: Map<number, FinishTank>;
  wrecks: FinishTank[];
  /** The run's end, in performance time (−1: running). */
  end: number;
}
const seen = new WeakMap<object, Seen>();
const now = () => (typeof performance !== "undefined" ? performance.now() : 0);

function look(ctx: Ctx, state: ValleyState): Seen {
  let s = seen.get(ctx);
  if (!s || cutSince(s) || s.seed !== state.seed || state.tick < s.tick) seen.set(ctx, (s = { seed: state.seed, tick: state.tick, last: new Map(), wrecks: [], end: -1 }));
  const here = new Set(state.tanks.map((t) => t.i));
  for (const [i, t] of s.last) {
    if (here.has(i)) continue;
    s.last.delete(i);
    if (!state.through.includes(i)) s.wrecks.push({ ...t, at: state.tick });
  }
  for (const t of state.tanks) s.last.set(t.i, { r: valleyTankRects(t), kind: t.kind, i: t.i, at: state.tick });
  if (s.wrecks.length > 6) s.wrecks.splice(0, s.wrecks.length - 6);
  s.tick = state.tick;
  if (state.ended === 0) s.end = -1;
  else if (s.end < 0) s.end = now();
  return s;
}

/** A destroyed tank: the blast, its turret thrown, then the wreck burning out where it stood. */
const WRECK_TICKS = 150;
function paintWreck(ctx: Ctx, t: FinishTank, age: number, still: boolean, thin: boolean): void {
  if (age >= WRECK_TICKS) return;
  const { r } = t;
  const k = r.size / 256;
  const w = r.hull[2] - r.hull[0];
  const p = BASTION_KIT[`w${t.kind}`]!;
  const gone = Math.min(1, (WRECK_TICKS - age) / 40);
  facing(r.side, r.dir);
  const ww = (w * p[2]!) / BASTION_KIT[`h${t.kind}0`]![2]!;
  ctx.save();
  ctx.globalAlpha = gone;
  kitPiece(ctx, `w${t.kind}`, r.cx - ww / 2, r.ground - (ww * p[3]!) / p[2]!, ww, (ww * p[3]!) / p[2]!, r.dir < 0);
  if (!still) flame(ctx, r.cx, r.hull[1] + 6 * k, 38 * k, age + t.i * 9, gone * Math.min(1, age / 20));
  ctx.restore();
  smoke(ctx, r.cx, r.hull[1], still ? 60 : age, { r: 20 * k, rise: 109 * k, every: thin ? 14 : 7, life: 70, alpha: 0.56, until: WRECK_TICKS - 66 });
  if (still) return;
  const c = { x: r.cx, y: r.ground - 8 * k };
  boom(ctx, c.x, c.y, w * 1.65, age / 52);
  sparks(ctx, c.x, c.y - 20 * k, age / 30, 92 * k, thin ? 8 : 18, t.i);
  debris(ctx, c.x, c.y - 16 * k, age / 56, { names: ["bit0", "bit1", "bit2"], n: thin ? 4 : 8, size: 17 * k, out: 88 * k, up: 78 * k, seed: t.i });
}

/** The base's health, top left: five gold plates, twenty to a plate, the last draining first. */
function paintHealth(ctx: Ctx, state: ValleyState): void {
  const slot = livesSlot(0), [w, h, gap] = [slot.size, 14, 6], [x0, y0] = [slot.x - w / 2, slot.y - h / 2];
  const hurt = state.hurtAt > 0 && state.ended === 0 ? Math.max(0, 1 - (state.tick - state.hurtAt) / 30) : 0;
  ctx.save();
  ctx.fillStyle = "rgba(12,13,10,0.62)";
  ctx.beginPath();
  ctx.roundRect(x0 - 5, y0 - 5, 5 * w + 4 * gap + 10, h + 10, 5);
  ctx.fill();
  for (let i = 0; i < 5; i++) {
    const x = livesSlot(i).x - w / 2;
    const left = Math.max(0, Math.min(1, (state.health - i * 20) / 20));
    ctx.fillStyle = hurt > 0 && left < 1 ? `rgba(255,120,80,${0.25 + 0.6 * hurt})` : "#3B4036";
    ctx.beginPath();
    ctx.roundRect(x, y0, w, h, 2.5);
    ctx.fill();
    if (left <= 0) continue;
    const g = ctx.createLinearGradient(0, y0, 0, y0 + h);
    g.addColorStop(0, "#FFF0C4");
    g.addColorStop(0.35, "#FFCF72");
    g.addColorStop(1, "#E08A28");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.roundRect(x, y0, Math.max(3, w * left), h, 2.5);
    ctx.fill();
  }
  ctx.restore();
}
/** The five waves' lamps on the left shield: the one on now alight, those past bronze. */
export function paintLamps(ctx: Ctx, wave: number): void {
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `800 12px ${FONT}`;
  for (let i = 0; i < VALLEY_WAVES; i++) {
    const x = 17 + i * 19.5;
    const y = 667 - i * 3.7;
    const on = i === wave;
    if (on) glow(ctx, x, y, 22, "255,176,74", 0.75);
    ctx.fillStyle = "#0B0D0A";
    ctx.beginPath();
    ctx.arc(x, y, 9.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = on ? "#FFD673" : i < wave ? "#8A5A26" : "#2B322D";
    ctx.beginPath();
    ctx.arc(x, y, 8.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = on ? "#1A130A" : i < wave ? "#F4E2BF" : "#A9AFA2";
    ctx.fillText(`${i + 1}`, x, y + 0.6);
  }
  ctx.restore();
}
/** The crosshair, small and open, and the reload running down beside it to the green. */
function paintMark(ctx: Ctx, state: ValleyState): void {
  const { aimX: x, aimY: y } = state;
  ctx.save();
  ctx.lineCap = "round";
  ctx.globalAlpha = state.reloadAt < 0 && state.mag > 0 ? 1 : 0.6;
  for (const [c, w] of [["rgba(7,10,14,0.6)", 5], ["#FFFFFF", 2.1]] as const) {
    ctx.strokeStyle = c;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.arc(x, y, 12.5, 0, Math.PI * 2);
    for (const [ax, ay] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      ctx.moveTo(x + ax * 9, y + ay * 9);
      ctx.lineTo(x + ax * 20, y + ay * 20);
    }
    ctx.stroke();
  }
  ctx.fillStyle = "#FFE14A";
  ctx.beginPath();
  ctx.arc(x, y, 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  const needle = valleyNeedle(state);
  if (needle >= 0) {
    // On the crosshair's right, or its left where the right has no room.
    const side = x > W - 66 ? -1 : 1;
    ctx.translate(x, y);
    ctx.scale(side, 1);
    const r = 53;
    const a = (k: number) => -0.8 + 1.6 * k;
    const arc = (k0: number, k1: number, w: number, c: string, cap: CanvasLineCap = "butt") => {
      ctx.lineCap = cap;
      ctx.lineWidth = w;
      ctx.strokeStyle = c;
      ctx.beginPath();
      ctx.arc(0, 0, r, a(k0), a(k1));
      ctx.stroke();
    };
    const t = needle / 1000;
    const [z0, z1] = [state.zone / 1000, Math.min(1, (state.zone + valleySet(state.lvl, state.rev).zoneW) / 1000)];
    arc(0, 1, 13, "rgba(7,10,14,0.8)", "round");
    arc(0, 1, 8, "#36414B", "round");
    arc(0, t, 8, "#FFD58A", "round");
    if (state.reloadTap !== 1) {
      const missed = state.reloadTap === 2;
      arc(z0, z1, 9, missed ? "#7A4A42" : "#1FD873");
      if (!missed) arc(z0, z1, 3, "#C9FFDF");
    }
    const q = a(t);
    ctx.lineCap = "round";
    for (const [c, w] of [["#070A0E", 7], ["#FFFFFF", 3.6]] as const) {
      ctx.strokeStyle = c;
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(Math.cos(q) * (r - 9), Math.sin(q) * (r - 9));
      ctx.lineTo(Math.cos(q) * (r + 9), Math.sin(q) * (r + 9));
      ctx.stroke();
    }
  }
  ctx.restore();
}
/** The gun plainly, until its picture arrives. */
function paintPlainGun(ctx: Ctx, m: { x: number; y: number }): void {
  ctx.save();
  ctx.lineCap = "round";
  for (const [c, w] of [["#23261D", 34], ["#4A5139", 27], ["#5B6347", 11]] as const) {
    ctx.strokeStyle = c;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(FIELD_GUN.x, FIELD_GUN.y);
    ctx.lineTo(m.x, m.y);
    ctx.stroke();
  }
  ctx.fillStyle = "#3C4330";
  ctx.beginPath();
  ctx.arc(FIELD_GUN.x, FIELD_GUN.y, 44, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#1D2120";
  ctx.beginPath();
  ctx.arc(FIELD_GUN.x, FIELD_GUN.y, 31, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
/** The shells left: they lift out one by one as they are fired and stand back in their cups as the reload ends. */
function paintRack(ctx: Ctx, state: ValleyState, still: boolean): void {
  const reloading = state.reloadAt >= 0;
  const snap = bastionSnapLit(state, BT2_MAG);
  const n = reloading ? 0 : snap === null ? state.mag : Math.min(snap, state.mag);
  if (fieldImage("kit")) {
    for (let i = 0; i < n; i++) paintFieldShell(ctx, i, !still && snap !== null && i === snap - 1 ? 5 : 0);
    return;
  }
  for (let i = 0; i < BT2_MAG; i++) {
    ctx.fillStyle = i < n ? "#D9A763" : "#23261D";
    ctx.beginPath();
    ctx.roundRect(258 + i * 15, 624, 11, 60, [6, 6, 2, 2]);
    ctx.fill();
  }
}

function drawWorld(ctx: Ctx, state: ValleyState): void {
  const still = reducedMotion();
  const thin = arcadeReducedEffects();
  const memory = look(ctx, state);
  const live = fieldCast();
  if (live) live.field = live.base.multiply(ctx.getTransform());
  else
    deviceLayer(ctx, `bastion-valley${fieldArtVersion()}`, (c) => {
      paintField(c, { x0: 0, x1: W, y0: 0, y1: H });
    });
  const aim = state.ended === 0 && state.rev >= BASTION_REV_PARTS ? valleyAimed(state) : null;
  const front: { z: number; i: number; paint: () => void }[] = [];
  for (const t of state.tanks) {
    const r = valleyTankRects(t);
    // Ruts in the road, never on a tank. Sample the route behind the treads
    // at fixed road intervals so the prints stay put while the vehicle advances.
    if (!thin && !still && !state.ended && t.tracks && !t.way && t.d > 0) {
      const step = 12 * 256;
      ctx.save();
      ctx.fillStyle = "rgba(38,23,13,.36)";
      for (let i = 0, d = t.d - t.d % step; i < 8 && d >= 0; i++, d -= step) {
        const q = valleyRects(t.kind, t.road, d);
        const w = (q.tracks[2] - q.tracks[0]) * 0.14;
        ctx.globalAlpha = 1 - i / 8;
        ctx.fillRect(q.cx - w * 2.5, q.ground, w, 1);
        ctx.fillRect(q.cx + w * 1.5, q.ground, w, 1);
      }
      ctx.restore();
    }
    front.push({
      z: r.z,
      i: t.i,
      paint: () => {
        if (fieldImage("kit")) paintShade(ctx, r);
        paintValleyTank(ctx, r, t.kind, { tracks: t.tracks, gun: t.gun, armed: VALLEY_KINDS.shot[t.kind]! > 0, flash: t.flash });
        if (state.ended === 0) paintSigns(ctx, state, t, r, still, thin);
        if (state.ended === 0 && state.rev >= BASTION_REV_PARTS) (state.rev >= BASTION_REV_ARMOUR ? paintWeakSpots : paintParts)(ctx, state, t, r, still, aim);
      },
    });
  }
  if (state.ended === 0) for (const w of memory.wrecks) front.push({ z: w.r.z + 0.5, i: w.i, paint: () => paintWreck(ctx, w, state.tick - w.at, still, thin) });
  front.sort((a, b) => b.z - a.z || b.i - a.i);

  const finish = bastionFinishNow(state, memory);
  const view = {
    tanks: [...memory.last.values()],
    sites: memory.wrecks,
    still: finish?.still ?? false,
    front: (gone: ReadonlySet<number>) => front.forEach((f) => gone.has(f.i) || f.paint()),
    gun: (aim: { x: number; y: number }, recoil: number) => paintGun(ctx, state, aim, recoil, still),
  };
  if (finish && paintBastionFinish(ctx, state, finish.outcome, finish.ms, view)) {
    softenSides(ctx);
    noteHud({ label: "WAVE", value: `${valleyWave(state) + 1} / ${VALLEY_WAVES}` });
    noteHud({ label: "BASE", value: `${state.health}` });
    if (hudInWorld()) paintHealth(ctx, state);
    return;
  }
  for (const f of front) f.paint();
  paintMarks(ctx, state, still, thin);

  const last = state.shells[state.shells.length - 1];
  const shot = last ? state.tick - last.from : 99;
  for (const sh of state.shells) {
    const u = Math.min(1, (state.tick - sh.from) / Math.max(1, sh.at - sh.from));
    const ease = 1 - (1 - u) * (1 - u);
    const from = fieldMuzzle(sh.x, sh.y);
    const at = (e: number) => [from.x + (sh.x - from.x) * e, from.y + (sh.y - from.y) * e - Math.sin(Math.PI * e) * 14] as const;
    const [x, y] = at(ease);
    const [bx, by] = at(Math.max(0, ease - 0.1 * (1 - u)));
    ctx.lineCap = "round";
    for (const [c, w] of [["rgba(255,168,70,0.55)", 6 - 3 * u], ["#FFF3D2", 3 - 1.4 * u]] as const) {
      ctx.strokeStyle = c;
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(x, y);
      ctx.stroke();
    }
  }
  paintGun(ctx, state, { x: state.aimX, y: state.aimY }, !still && shot < 14 ? 13 * (1 - shot / 14) ** 2 : 0, still, shot, thin);
  paintMark(ctx, state);
  if (state.rev >= BASTION_REV_PARTS) (state.rev >= BASTION_REV_ARMOUR ? paintWeakWords : paintWords)(ctx, state, aim);
  noteHud({ label: "WAVE", value: `${valleyWave(state) + 1} / ${VALLEY_WAVES}` });
  noteHud({ label: "BASE", value: `${state.health}` });
  if (hudInWorld()) paintHealth(ctx, state);
}

/** The finish's fire and smoke thin out at the world's sides, where the play screen carries the same field on past them. */
function softenSides(ctx: Ctx): void {
  const node = (ctx as { canvas?: { clientWidth?: number; closest?: (q: string) => { clientWidth: number } | null } }).canvas;
  const play = node?.closest?.("[data-arcade-play]");
  // Nothing past them where the world is as wide as the screen.
  if (!play || (node?.clientWidth ?? 0) >= play.clientWidth - 2) return;
  ctx.save();
  ctx.globalCompositeOperation = "destination-out";
  for (const [x0, x1] of [[0, 44], [W, W - 44]] as const) {
    const g = ctx.createLinearGradient(x0, 0, x1, 0);
    g.addColorStop(0, "rgba(0,0,0,1)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(Math.min(x0, x1), 0, 44, H);
  }
  ctx.restore();
}

/** The gun with everything round it, laid on a point. */
function paintGun(ctx: Ctx, state: ValleyState, aim: { x: number; y: number }, recoil: number, still: boolean, shot = 99, thin = false): void {
  const m = fieldMuzzle(aim.x, aim.y);
  const muzzle = { ...m, x: m.x - m.ux * recoil, y: m.y - m.uy * recoil };
  if (!still && shot < 9) paintFieldFlash(ctx, muzzle, shot / 9);
  if (!still && shot < 48) smoke(ctx, m.x, m.y, shot, { r: 11, rise: 44, every: thin ? 6 : 3, life: 34, alpha: 0.5, dark: false, until: 12 });
  paintFieldShields(ctx);
  paintRack(ctx, state, still);
  if (!castLamps(valleyWave(state))) paintLamps(ctx, valleyWave(state));
  if (!paintFieldGun(ctx, aim.x, aim.y, recoil)) paintPlainGun(ctx, muzzle);
  paintFieldTread(ctx, H);
}

/** Where shells land and cannons strike. A kill's blast is its wreck's (paintWreck). */
function paintMarks(ctx: Ctx, state: ValleyState, still: boolean, thin: boolean): void {
  for (const m of state.marks) {
    const age = state.tick - m.t;
    const k = Math.max(0.42, Math.min(1, (m.y - VALLEY_HORIZON_Y) / (VALLEY_WALL_Y - VALLEY_HORIZON_Y)));
    if (m.r === 5) {
      // A cannon fired on the wall: its flash, then the wall struck below it.
      if (age < 12) {
        glow(ctx, m.x, m.y + 6, 46 * k, "255,190,90", 1 - age / 12);
        glow(ctx, m.x, m.y + 6, 18 * k, "255,250,230", 1 - age / 12);
      }
      const x = Math.max(40, Math.min(W - 40, m.x));
      if (age > 5) smoke(ctx, x, VALLEY_WALL_Y - 14, age - 5, { r: 13, rise: 46, every: 6, life: 44, alpha: 0.5, until: 14 });
      if (!still) {
        boom(ctx, x, VALLEY_WALL_Y + 6, 74, (age - 5) / 40);
        debris(ctx, x, VALLEY_WALL_Y - 6, (age - 5) / 48, { names: ["bit3", "bit5", "bit6"], n: thin ? 3 : 6, size: 15, out: 62, up: 60, seed: m.t });
      }
    } else if (m.r === 6) {
      smoke(ctx, m.x, VALLEY_WALL_Y - 30, age, { r: 24, rise: 90, every: 6, life: 50, alpha: 0.6, until: 10 });
      if (!still) {
        boom(ctx, m.x, VALLEY_WALL_Y + 8, 170, age / 52);
        debris(ctx, m.x, VALLEY_WALL_Y - 4, age / 56, { names: ["bit3", "bit6", "bit4", "bit7"], n: thin ? 5 : 10, size: 24, out: 120, up: 110, seed: m.t });
      }
    } else if (m.r === 0) {
      // A miss: mud thrown up.
      if (!still) debris(ctx, m.x, m.y, age / 30, { names: ["dust0"], n: thin ? 3 : 6, size: 12 * k, out: 24 * k, up: 34 * k, seed: m.t });
      if (age < 34) for (let i = 0; i < 3; i++) dust(ctx, m.x + (i - 1) * 7 * k, m.y, age / 34, 13 * k);
    } else if (m.r !== 4 && !still) {
      // A hull hit rings: sparks and a short flash. A cut track throws links; a turret knocked out bursts.
      glow(ctx, m.x, m.y, (23 + Math.min(9, age)) * k, "255,228,167", 0.98 * (1 - age / 9));
      sparks(ctx, m.x, m.y, age / 20, 49 * k, thin ? 6 : 13, m.t);
      if (m.r === 2) debris(ctx, m.x, m.y, age / 40, { names: ["bit1", "bit2"], n: thin ? 3 : 7, size: 11 * k, out: 43 * k, up: 42 * k, seed: m.t });
      if (m.r === 3) boom(ctx, m.x, m.y + 12 * k, 62 * k, age / 40);
    }
  }
}
function dust(ctx: Ctx, x: number, y: number, u: number, r: number): void {
  if (u < 0 || u >= 1) return;
  ctx.save();
  ctx.globalAlpha = 0.7 * (1 - u);
  const s = r * (0.8 + 1.4 * u);
  if (!kitPiece(ctx, "dust0", x - s, y - s - u * 16, s * 2, s * 2)) {
    ctx.fillStyle = "#7D6B53";
    ctx.beginPath();
    ctx.arc(x, y - u * 16, s * 0.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** The play screen's drawing (the shared Action effects round it: no words, the field shows it all). */
const FIELD_FX: ArcadeFxSpec<ValleyState> = {
  ...(BASTION_FX as unknown as ArcadeFxSpec<ValleyState>),
  events: [],
  misses: [],
};
export function drawValley(ctx: Ctx, state: ValleyState, size: CanvasSize): void {
  arcadeFx(ctx, FIELD_FX, state, () => drawWorld(ctx, state), size);
}

/**
 * The finish as it stands, ms since it began (running on past its length, so the fires still burn behind the box): the
 * shared moment's, else (until the shared sequence plays it) the ended run's own clock.
 */
function bastionFinishNow(state: ValleyState, memory: Seen): { outcome: RoundOutcome; ms: number; still: boolean } | null {
  if (state.ended === 0) {
    if (memory.end < 0) forgetBreach();
    return null;
  }
  const end = roundEndNow("bastion");
  if (!end) return { outcome: bastionOutcome(state), ms: reducedMotion() ? finishLength(BASTION_FINISH_MS, bastionOutcome(state)) : now() - memory.end, still: reducedMotion() };
  const whole = finishLength(BASTION_FINISH_MS, end.outcome);
  return { outcome: end.outcome, ms: end.still ? whole : now() - end.startedAt + (end.phase === "finish" ? 0 : whole), still: end.still };
}

const artGame = (level: BastionLadderLevel) => ({ ...bastionValleyGames[level], draw: drawValley });
const armourArt = (level: BastionLadderLevel) => ({ ...bastionArmourGames[level], draw: drawValley });
const partsArt = (level: BastionLadderLevel) => ({ ...bastionPartsGames[level], draw: drawValley });
/** bastionRev 10's games with their art. */
export const bastionArmourArtGames = { easy: armourArt("easy"), normal: armourArt("normal"), hard: armourArt("hard"), expert: armourArt("expert") } as const;
/** bastionRev 9's games with their art. */
export const bastionPartsArtGames = { easy: partsArt("easy"), normal: partsArt("normal"), hard: partsArt("hard"), expert: partsArt("expert") } as const;
export const bastionValleyArtGames = { easy: artGame("easy"), normal: artGame("normal"), hard: artGame("hard"), expert: artGame("expert") };

/* -------------------------------------------------- the reveal's picture */

export const VALLEY_SUMMARY_W = 360;
const ROW = 52;
export const VALLEY_SUMMARY_H = 8 + (VALLEY_WAVES + 1) * ROW + 30;

/** What became of each of the attack's tanks: 0 still out (or not yet on), 1 destroyed, 2 through to the wall. */
export function valleyFates(state: ValleyState): number[] {
  return valleyPlan(state.seed, state.lvl, state.rev).map((_, i) => (state.through.includes(i) ? 2 : i >= state.nextSpawn || state.tanks.some((t) => t.i === i) ? 0 : 1));
}
/** The rows in words (screen readers and checks). */
export function valleySummaryRows(state: ValleyState): string[] {
  const plan = valleyPlan(state.seed, state.lvl, state.rev);
  const fates = valleyFates(state);
  const rows = Array.from({ length: VALLEY_WAVES }, (_, w) => {
    const mine = plan.flatMap((p, i) => (p.wave === w ? [fates[i]!] : []));
    return `WAVE ${w + 1} ${mine.filter((x) => x === 1).length} / ${mine.length}`;
  });
  return [...rows, `BASE ${state.health} / ${VALLEY.health}`];
}

/** The run in one picture: each wave's tanks in the order they came (faded: still out, on red: through), and the base. */
export function paintValleySummary(ctx: Ctx, state: ValleyState): void {
  const plan = valleyPlan(state.seed, state.lvl, state.rev);
  const fates = valleyFates(state);
  const rows = valleySummaryRows(state);
  ctx.save();
  ctx.textBaseline = "middle";
  rows.forEach((row, n) => {
    const y = 8 + n * ROW;
    ctx.fillStyle = "rgba(14,20,38,0.78)";
    ctx.beginPath();
    ctx.roundRect(0, y + 3, VALLEY_SUMMARY_W, ROW - 6, 10);
    ctx.fill();
    const cut = n < VALLEY_WAVES ? 2 : 1;
    ctx.font = `800 14px ${FONT}`;
    ctx.textAlign = "left";
    ctx.fillStyle = GOLD;
    ctx.fillText(row.split(" ").slice(0, cut).join(" "), 12, y + ROW / 2);
    ctx.font = `800 19px ${FONT}`;
    ctx.textAlign = "right";
    ctx.fillStyle = n === VALLEY_WAVES && state.ended === 2 ? RED : "#F3F1EC";
    ctx.fillText(row.split(" ").slice(cut).join(" "), VALLEY_SUMMARY_W - 12, y + ROW / 2);
    if (n === VALLEY_WAVES) {
      ctx.fillStyle = "#26304D";
      ctx.fillRect(82, y + 20, 170, 12);
      ctx.fillStyle = state.health > 40 ? "#8FD6A0" : RED;
      ctx.fillRect(82, y + 20, (170 * state.health) / VALLEY.health, 12);
      return;
    }
    plan.map((p, i) => ({ p, i })).filter(({ p }) => p.wave === n).forEach(({ p, i }, k) => {
      const cx = 95 + k * 22;
      const fate = fates[i]!;
      if (fate === 2) {
        ctx.fillStyle = "rgba(255,107,91,0.45)";
        ctx.fillRect(cx - 10, y + 9, 20, ROW - 18);
      }
      ctx.save();
      if (fate === 0) ctx.globalAlpha = 0.3;
      icon(ctx, cx, y + 35, p.kind);
      ctx.restore();
    });
  });
  ctx.font = `600 13px ${FONT}`;
  ctx.textAlign = "left";
  ctx.fillStyle = "#C9CEDA";
  ctx.fillText("Bright: destroyed. Faded: left. Red: reached the wall.", 6, 8 + rows.length * ROW + 14);
  ctx.restore();
}
/** A tank 18 px wide standing at (cx, ground). */
function icon(ctx: Ctx, cx: number, ground: number, kind: number): void {
  const k = (13 + kind * 2.5) / VALLEY_KINDS.width[kind]!;
  const half = (VALLEY_KINDS.width[kind]! / 2) * k;
  const t = VALLEY_KINDS.tracks[kind]! * k;
  const h = VALLEY_KINDS.hull[kind]! * k;
  const u = VALLEY_KINDS.turret[kind]! * k;
  const tw = (VALLEY_KINDS.turretW[kind]! / 2) * k;
  const r: ValleyRects = { cx, ground, size: Math.round(256 * k), side: 0, dir: 1, z: 0, tracks: [cx - half, ground - t, cx + half, ground], hull: [cx - half, ground - t - h, cx + half, ground - t], turret: [cx - tw, ground - t - h - u, cx + tw, ground - t - h] };
  paintValleyTank(ctx, r, kind, { tracks: 1, gun: 1, armed: VALLEY_KINDS.shot[kind]! > 0, flash: 0 });
}

/** How long the stage holds an ended run before it submits (the end card). */
export const valleyEndHoldMs = (state: Pick<ValleyState, "ended">): number => (state.ended !== 0 ? BT_END_HOLD_MS : 0);
export { BASTION_REV_VALLEY };
