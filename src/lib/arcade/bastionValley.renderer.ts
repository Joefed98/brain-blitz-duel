/**
 * Iron Wall's River Valley (bastionRev 8, 22 Dec 2026; docs/arcade-standard/bastion.md "bastionRev 8"), drawn plainly for
 * the later look pass: the valley, its river, roads and bridge once per canvas size; then the tanks, each of its three
 * target areas filling exactly the sim's rectangle (`valleyTankRects`), what is broken on it, its armour pips and its
 * charging cannon; then the shells, bastionRev 7's gun and panel, the crosshair, the HUD and the end card.
 *
 * Display only: drawn from the state, never read by the sim or the server replay.
 */
import { drawActionHud } from "./actionHud.renderer";
import { reducedMotion } from "./art.renderer";
import { arcadeFx, type ArcadeFxSpec } from "./arcadeFx.renderer";
import type { ArenaSceneView } from "./arenaScene.renderer";
import { bastionBigMuzzle, BASTION_FX, paintBastionBigGun, paintBastionBrick, paintBastionMount, paintBigPanel, paintRiser, BT2_PANEL_Y } from "./bastionTank.renderer";
import { BT_END_HOLD_MS } from "./bastionLook";
import type { BastionLadderLevel } from "./bastionTank";
import {
  bastionValleyGames,
  valleyArmour,
  valleyCharge,
  valleyPlan,
  valleyTankCount,
  valleyTankRects,
  valleyWave,
  BASTION_REV_VALLEY,
  ROAD_BRIDGE,
  VALLEY,
  VALLEY_ARMOUR_MAX,
  VALLEY_BRIDGE,
  VALLEY_H,
  VALLEY_HORIZON_Y,
  VALLEY_K,
  VALLEY_KINDS,
  VALLEY_LEVELS,
  VALLEY_RIVER,
  VALLEY_ROUTES,
  VALLEY_W,
  VALLEY_WALL_Y,
  VALLEY_WAVES,
  type ValleyRects,
  type ValleyState,
  type ValleyTank,
} from "./bastionValley";
import { deviceLayer } from "./cache.renderer";
import type { CanvasSize } from "./engine";

const W = VALLEY_W;
const H = VALLEY_H;
const FONT = "'Archivo', system-ui, sans-serif";
export const VALLEY_ART_BG = "#14171D";
const RED = "#FF6B5B";
const AMBER = "#FFB547";
const GOLD = "#E2C07A";
/** Hull, its shade and the turret by type. */
const PAINT = [
  { hull: "#7C8A55", shade: "#59643C", turret: "#93A268" },
  { hull: "#5F7450", shade: "#435339", turret: "#748B62" },
  { hull: "#96543F", shade: "#6C3B2C", turret: "#AF6A52" },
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

function paintValley(ctx: Ctx, e: Extent): void {
  const sky = ctx.createLinearGradient(0, Math.min(0, e.y0), 0, VALLEY_HORIZON_Y);
  sky.addColorStop(0, "#5C86AE");
  sky.addColorStop(1, "#CFE0E6");
  ctx.fillStyle = sky;
  ctx.fillRect(e.x0, e.y0, e.x1 - e.x0, VALLEY_HORIZON_Y + 2 - e.y0);
  for (const [colour, high, step, phase] of [["#8FA7AE", 34, 90, 20], ["#6F8F78", 18, 70, 55]] as const) {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.moveTo(e.x0, VALLEY_HORIZON_Y + 2);
    for (let x = e.x0; x <= e.x1 + 6; x += 6) ctx.lineTo(x, VALLEY_HORIZON_Y - high * (0.55 + 0.45 * Math.sin((x + phase) / step)));
    ctx.lineTo(e.x1, VALLEY_HORIZON_Y + 2);
    ctx.fill();
  }
  const grass = ctx.createLinearGradient(0, VALLEY_HORIZON_Y, 0, VALLEY_WALL_Y);
  grass.addColorStop(0, "#7E9B68");
  grass.addColorStop(1, "#4D6B41");
  ctx.fillStyle = grass;
  ctx.fillRect(e.x0, VALLEY_HORIZON_Y, e.x1 - e.x0, e.y1 - VALLEY_HORIZON_Y);
  // The hillside: the ground banked up to the climbing road.
  for (const road of VALLEY_ROUTES)
    for (let i = 1; i < road.length; i++) {
      const [a, b] = [road[i - 1]!, road[i]!];
      if (a[2] + b[2] === 0) continue;
      poly(ctx, [at(a[0] - 190, a[1]), at(a[0], a[1], a[2] + 4), at(b[0], b[1], b[2] + 4), at(b[0] + 210, b[1] - 40), at(b[0] - 170, b[1] - 60)], "#668556");
    }
  poly(ctx, [...VALLEY_RIVER.map(([x, , far]) => at(x, far)), ...[...VALLEY_RIVER].reverse().map(([x, near]) => at(x, near))], "#4F86A8");
  poly(ctx, [...VALLEY_RIVER.map(([x, near, far]) => at(x, near + (far - near) * 0.62)), ...[...VALLEY_RIVER].reverse().map(([x, near, far]) => at(x, near + (far - near) * 0.5))], "#6FA3C0");
  VALLEY_ROUTES.forEach((_, road) => strip(ctx, road, 50, "#8A7450"));
  VALLEY_ROUTES.forEach((_, road) => strip(ctx, road, 42, "#B49C72"));
  // The stone bridge: its face to the water, its deck and its parapets.
  const [from, to] = VALLEY_BRIDGE;
  strip(ctx, ROAD_BRIDGE, 58, "#6E6A62", from, to, -0);
  strip(ctx, ROAD_BRIDGE, 44, "#A7A297", from, to);
  const nodes = VALLEY_ROUTES[ROAD_BRIDGE]!;
  for (const side of [-51, 51]) {
    const [ax, ay] = at(nodes[from]![0] + side, nodes[from]![1]);
    const [bx, by] = at(nodes[to]![0] + side, nodes[to]![1]);
    ctx.strokeStyle = "#D3CDBF";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(ax, ay - 3);
    ctx.lineTo(bx, by - 4);
    ctx.stroke();
  }
}

/** The play screen's scenery beyond the world: the same valley, and the wall carried on down. */
export function valleyScene(ctx: Ctx, view: ArenaSceneView): void {
  const e: Extent = { x0: view.left - 2, x1: view.right + 2, y0: Math.min(view.top, 0) - 2, y1: view.bottom + 2 };
  ctx.fillStyle = VALLEY_ART_BG;
  ctx.fillRect(e.x0, e.y0, e.x1 - e.x0, e.y1 - e.y0);
  deviceLayer(ctx, `bastion-valley-scene:${e.x0},${e.x1},${e.y0},${e.y1}`, (c) => (paintValley(c, e), paintBastionBrick(c, e.x0, e.x1, e.y1)));
  if (view.bottom > H) paintBastionMount(ctx, e.y1, H);
}
export const valleySceneKey = (): string => "valley";

/* ----------------------------------------------------------------- tanks */

const box = (r: readonly number[]) => [r[0]!, r[1]!, r[2]! - r[0]!, r[3]! - r[1]!] as const;

/** A tank on its three areas. */
export function paintValleyTank(ctx: Ctx, r: ValleyRects, kind: number, look: { tracks: number; gun: number; armed: boolean; flash: number }): void {
  const c = PAINT[kind]!;
  const k = r.size / 256;
  // Tracks: a dark band with its wheels; cut, rust brown with a gap.
  const [x, y, w, h] = box(r.tracks);
  ctx.fillStyle = look.tracks ? "#1E2024" : "#6B4A33";
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, Math.min(h / 2, 7 * k));
  ctx.fill();
  const wheels = kind + 4;
  ctx.fillStyle = look.tracks ? "#5B606A" : "#A9825F";
  for (let i = 0; i < wheels; i++) {
    ctx.beginPath();
    ctx.arc(x + (w * (i + 0.5)) / wheels, y + h / 2, h * 0.26, 0, Math.PI * 2);
    ctx.fill();
  }
  if (!look.tracks) {
    ctx.strokeStyle = "#1A0F0A";
    ctx.lineWidth = Math.max(2, 3.5 * k);
    ctx.beginPath();
    ctx.moveTo(x + w * 0.4, y + 1);
    ctx.lineTo(x + w * 0.52, y + h * 0.5);
    ctx.lineTo(x + w * 0.44, y + h - 1);
    ctx.stroke();
  }
  // Hull.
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
  // Turret: its dome, and its barrel inside the same area (across it side-on, a muzzle front-on).
  const [tx, ty, tw, th] = box(r.turret);
  const dead = look.armed && !look.gun;
  ctx.fillStyle = dead ? "#3A3936" : c.turret;
  const across = look.armed && r.side > 110;
  const dome = across ? tw * 0.62 : tw;
  ctx.beginPath();
  ctx.roundRect(across && r.dir < 0 ? tx + tw - dome : tx, ty, dome, th, [6 * k, 6 * k, 2, 2]);
  ctx.fill();
  if (look.armed) {
    ctx.fillStyle = dead ? "#23221F" : "#23272E";
    if (across) ctx.fillRect(r.dir < 0 ? tx : tx + dome - 1, dead ? ty + th * 0.62 : ty + th * 0.3, tw - dome + 1, th * 0.28);
    else {
      ctx.beginPath();
      ctx.arc(r.cx, ty + th * (dead ? 0.68 : 0.5), th * 0.27, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (dead) {
    ctx.strokeStyle = RED;
    ctx.lineWidth = Math.max(1.6, 2.4 * k);
    ctx.beginPath();
    ctx.moveTo(tx + tw * 0.3, ty + th * 0.2);
    ctx.lineTo(tx + tw * 0.7, ty + th * 0.8);
    ctx.moveTo(tx + tw * 0.7, ty + th * 0.2);
    ctx.lineTo(tx + tw * 0.3, ty + th * 0.8);
    ctx.stroke();
  }
  if (look.flash > 0) {
    ctx.fillStyle = `rgba(255,255,255,${0.07 * look.flash})`;
    ctx.fillRect(hx, ty, hw, r.ground - ty);
  }
}

/** Where a tank's armour pips and its cannon's warning sit, above its turret. */
export function valleyBadges(r: ValleyRects): { pipsY: number; warn: { x: number; y: number; r: number } } {
  return { pipsY: r.turret[1] - 7, warn: { x: r.cx, y: r.turret[1] - 21, r: 9 } };
}

function paintBadges(ctx: Ctx, state: ValleyState, t: ValleyTank, r: ValleyRects): void {
  const b = valleyBadges(r);
  const most = VALLEY_KINDS.armour[t.kind]!;
  const pw = 5;
  const x0 = r.cx - (most * (pw + 2) - 2) / 2;
  ctx.fillStyle = "rgba(0,0,0,0.6)";
  ctx.fillRect(x0 - 2, b.pipsY - 2, most * (pw + 2) + 2, 7);
  for (let i = 0; i < most; i++) {
    ctx.fillStyle = i < t.hp ? "#FF7A3C" : "#33373F";
    ctx.fillRect(x0 + i * (pw + 2), b.pipsY, pw, 3);
  }
  const charge = valleyCharge(state, t);
  if (charge > 0) {
    // The cannon charging: a red ring that fills to the shot.
    const { x, y, r: rad } = b.warn;
    ctx.fillStyle = "rgba(20,8,8,0.8)";
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = charge > 190 ? "#FFFFFF" : RED;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, rad - 1.5, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * charge) / 256);
    ctx.stroke();
    ctx.fillStyle = "#FFFFFF";
    ctx.font = `900 12px ${FONT}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("!", x, y + 0.5);
  } else if (t.way !== 0 || t.wait > VALLEY.divert / 2) {
    // Held up and about to find another way, or on it: an amber arrow.
    const { x, y } = b.warn;
    ctx.strokeStyle = "rgba(0,0,0,0.7)";
    ctx.lineJoin = "round";
    for (const [colour, width] of [["rgba(0,0,0,0.7)", 6], [AMBER, 3]] as const) {
      ctx.strokeStyle = colour;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(x - 8, y + 5);
      ctx.quadraticCurveTo(x - 7, y - 4, x + 4, y - 3);
      ctx.moveTo(x, y - 8);
      ctx.lineTo(x + 6, y - 3);
      ctx.lineTo(x, y + 2);
      ctx.stroke();
    }
  }
}

/* ----------------------------------------------------------------- frame */

/** When each canvas saw its run end (the end card's clock). */
const ends = new WeakMap<object, { seed: number; at: number }>();
const now = () => (typeof performance !== "undefined" ? performance.now() : 0);

function drawWorld(ctx: Ctx, state: ValleyState): void {
  const still = reducedMotion();
  deviceLayer(ctx, "bastion-valley", (c) => (paintValley(c, { x0: 0, x1: W, y0: 0, y1: H }), paintBastionBrick(c, 0, W, H)));
  const drawn = state.tanks.map((t) => ({ t, r: valleyTankRects(t) })).sort((a, b) => b.r.z - a.r.z || b.t.i - a.t.i);
  for (const { t, r } of drawn) paintValleyTank(ctx, r, t.kind, { tracks: t.tracks, gun: t.gun, armed: VALLEY_KINDS.shot[t.kind]! > 0, flash: t.flash });
  for (const { t, r } of drawn) paintBadges(ctx, state, t, r);

  const each = VALLEY_ARMOUR_MAX / valleyArmour(state.lvl);
  for (const m of state.marks) {
    const age = state.tick - m.t;
    if (m.r === 5) {
      if (age < 10) {
        ctx.fillStyle = `rgba(255,190,80,${1 - age / 10})`;
        ctx.beginPath();
        ctx.arc(m.x, m.y + 6, 14, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (m.r !== 6) {
      if (age < 16) {
        ctx.fillStyle = m.r === 0 ? `rgba(120,100,70,${0.7 * (1 - age / 16)})` : `rgba(255,${m.r === 4 ? 150 : 215},90,${1 - age / 16})`;
        ctx.beginPath();
        ctx.arc(m.x, m.y, (m.r === 4 ? 22 : m.r === 0 ? 7 : 11) * (0.5 + age / 20), 0, Math.PI * 2);
        ctx.fill();
      }
      const words = ["", "HIT", "STOPPED", "SILENCED", `+${Math.round(each * VALLEY_KINDS.armour[Math.max(0, m.kind)]!)}`][m.r]!;
      if (words) paintRiser(ctx, words, Math.max(44, Math.min(W - 44, m.x)), m.y - 20, age, 40, still, m.r === 4 ? "#FFFFFF" : m.r === 1 ? AMBER : "#BFE6FF", m.r === 4 ? 20 : 13);
    }
  }
  for (const sh of state.shells) {
    const u = Math.min(1, (state.tick - sh.from) / Math.max(1, sh.at - sh.from));
    const ease = 1 - (1 - u) * (1 - u);
    const from = bastionBigMuzzle(sh.x, sh.y);
    ctx.fillStyle = "#FFE3A1";
    ctx.beginPath();
    ctx.arc(from.x + (sh.x - from.x) * ease, from.y + (sh.y - from.y) * ease, 4.8 - 2.6 * u, 0, Math.PI * 2);
    ctx.fill();
  }
  const last = state.shells[state.shells.length - 1];
  const shot = last ? state.tick - last.from : 99;
  paintBastionBigGun(ctx, state.aimX, state.aimY, !still && shot < 10 ? 14 * (1 - shot / 10) : 0, shot < 6 ? 1 - shot / 6 : 0);

  // The crosshair.
  ctx.save();
  ctx.globalAlpha = state.reloadAt < 0 && state.mag > 0 ? 1 : 0.55;
  for (const [colour, width] of [["rgba(0,0,0,0.55)", 4], ["#FFFFFF", 2]] as const) {
    ctx.strokeStyle = colour;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.arc(state.aimX, state.aimY, 15, 0, Math.PI * 2);
    for (const [ax, ay] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      ctx.moveTo(state.aimX + ax * 9, state.aimY + ay * 9);
      ctx.lineTo(state.aimX + ax * 22, state.aimY + ay * 22);
    }
    ctx.stroke();
  }
  ctx.fillStyle = AMBER;
  ctx.beginPath();
  ctx.arc(state.aimX, state.aimY, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const since = state.tick - state.hurtAt;
  if (state.hurtAt > 0 && since < 36) {
    const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.7);
    g.addColorStop(0, "rgba(255,40,40,0)");
    g.addColorStop(1, `rgba(255,40,40,${(1 - since / 36) * 0.5})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }
  const wave = valleyWave(state);
  const age = state.tick - VALLEY.waveStart[wave]!;
  if (age >= 0 && age < 80 && state.ended === 0) {
    ctx.save();
    ctx.globalAlpha = still ? 1 : Math.min(1, (80 - age) / 20, age / 8);
    words(ctx, wave === VALLEY_WAVES - 1 ? "FINAL WAVE" : `WAVE ${wave + 1}`, W / 2, 92, 28, "#FFFFFF");
    ctx.restore();
  }
  drawActionHud(ctx, W, [
    {
      left: [{ label: "WAVE", value: `${wave + 1} / ${VALLEY_WAVES}`, pulse: { id: "bastion", tick: state.tick } }],
      right: [{ label: "BASE", value: `${state.health}`, tone: state.health > 40 ? "good" : "bad" }],
    },
  ]);
  paintBigPanel(ctx, state, null, still, { zoneW: VALLEY_LEVELS[state.lvl].zoneW, missed: "Missed: normal reload" });
  if (state.ended !== 0) paintEnd(ctx, state, still);
}

function words(ctx: Ctx, text: string, x: number, y: number, size: number, colour: string): void {
  ctx.font = `900 ${size}px ${FONT}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineWidth = 5;
  ctx.lineJoin = "round";
  ctx.strokeStyle = "rgba(10,12,16,0.85)";
  ctx.strokeText(text, x, y);
  ctx.fillStyle = colour;
  ctx.fillText(text, x, y);
}

function paintEnd(ctx: Ctx, state: ValleyState, still: boolean): void {
  let end = ends.get(ctx);
  if (!end || end.seed !== state.seed) ends.set(ctx, (end = { seed: state.seed, at: now() }));
  const k = still ? 1 : Math.min(1, (now() - end.at) / 300);
  const held = state.ended !== 2;
  ctx.save();
  ctx.fillStyle = `rgba(8,11,22,${0.66 * k})`;
  ctx.fillRect(0, 0, W, BT2_PANEL_Y);
  ctx.globalAlpha = k;
  words(ctx, held ? "WALL HELD" : "BASE DOWN", W / 2, 250, 38, held ? GOLD : RED);
  words(ctx, `Armour ${state.destroyedHp} of ${valleyArmour(state.lvl)}`, W / 2, 312, 20, "#FFFFFF");
  words(ctx, `Tanks ${state.kills} of ${valleyTankCount(state.lvl)}`, W / 2, 344, 20, "#FFFFFF");
  words(ctx, `Base health ${state.health}`, W / 2, 376, 20, "#FFFFFF");
  ctx.restore();
}

/** The play screen's drawing (the shared Action effects round it). */
export function drawValley(ctx: Ctx, state: ValleyState, size: CanvasSize): void {
  if (state.ended === 0) ends.delete(ctx);
  arcadeFx(ctx, BASTION_FX as unknown as ArcadeFxSpec<ValleyState>, state, () => drawWorld(ctx, state), size);
}

const artGame = (level: BastionLadderLevel) => ({ ...bastionValleyGames[level], draw: drawValley });
export const bastionValleyArtGames = { easy: artGame("easy"), normal: artGame("normal"), hard: artGame("hard"), expert: artGame("expert") };

/* -------------------------------------------------- the reveal's picture */

export const VALLEY_SUMMARY_W = 360;
const ROW = 52;
export const VALLEY_SUMMARY_H = 8 + (VALLEY_WAVES + 1) * ROW + 30;

/** What became of each of the attack's tanks: 0 still out (or not yet on), 1 destroyed, 2 through to the wall. */
export function valleyFates(state: ValleyState): number[] {
  return valleyPlan(state.seed, state.lvl).map((_, i) => (state.through.includes(i) ? 2 : i >= state.nextSpawn || state.tanks.some((t) => t.i === i) ? 0 : 1));
}
/** The rows in words (screen readers and checks). */
export function valleySummaryRows(state: ValleyState): string[] {
  const plan = valleyPlan(state.seed, state.lvl);
  const fates = valleyFates(state);
  const rows = Array.from({ length: VALLEY_WAVES }, (_, w) => {
    const mine = plan.flatMap((p, i) => (p.wave === w ? [fates[i]!] : []));
    return `WAVE ${w + 1} ${mine.filter((x) => x === 1).length} / ${mine.length}`;
  });
  return [...rows, `BASE ${state.health} / ${VALLEY.health}`];
}

/** The run in one picture: each wave's tanks in the order they came (faded: still out, on red: through), and the base. */
export function paintValleySummary(ctx: Ctx, state: ValleyState): void {
  const plan = valleyPlan(state.seed, state.lvl);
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
