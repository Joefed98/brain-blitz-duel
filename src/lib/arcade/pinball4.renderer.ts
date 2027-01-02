import { cutSince } from "./demoFeed";
import * as G from "./galleryTable.renderer";
import {light,unlight,portrait,pool as halo} from "./gallery.renderer";
import { chips, finishProgress, bank } from "./retroRound.renderer";
import { pinCallDone, pinCallLetters, pinCallMaxOf, pinCallPoints } from "./pinballCalls";
import type { PIN_CALL_MAX } from "./pinballCallTuning";
import { noteHud } from "./hudPlacement";
import { P12_INSERTS } from "./pinballTallTuning";
import { drawSignedPinball, type SignedCabinet } from "./pinballSigned.renderer";
import { PLUNGER_GLOW, PLUNGER_TWITCH } from "./pinballPlungerTuning";
/**
 * Pinball pinRev 4 art (the world expansion, docs/expansions/e4.md): the taller table in the same Retro
 * look as pinball.renderer.ts (Polish A2: neon rails, chrome, the purple plastics, gold flippers), whose
 * painters it reuses. The lower table is pinRev 1's moved down P4_SHIFT, so its art (aprons, plunger,
 * slingshots, bumpers, targets, spinner and flippers, and their flashes) is drawn by pinball.renderer.ts's
 * own painters under a translate of P4_SHIFT. New here, every solid on its collision shape: the J-O-U-L-Z
 * lanes and letters, the ramp mouths' posts, the jackpot standup, the tilted gate; and, on the ramps' level
 * (no collision: a ball on the playfield passes under them), the two ramps, the plunge rail round the arch
 * and the lock hole with its locked balls. Render only: reads the state, never writes it.
 *
 * Cached: the static table (one layer per device scale) and the ramps (one overlay layer per scale). Per
 * frame: lights, flashes, the balls, the power meter and the HUD. Glows are skipped under reduced effects;
 * reduced motion holds every blink and pulse still.
 */
import type { Level } from "@/lib/levels/levels";
import { arcadeFx, arcadeFxNoteMoment, arcadeFxNow, type ArcadeFxPoint, type ArcadeFxSpec } from "./arcadeFx.renderer";
import { PINBALL_BULBS } from "./arcadeFxGames.renderer";
import { artCanvas, artContext, type ArtCanvas } from "./cache.renderer";
import type { ArenaSceneView } from "./arenaScene.renderer";
import { type ArcadeGame, type ArcadeInputEvent, type CanvasSize } from "./engine";
import {
  pinIsExpanded,
  PIN_BALL_R,
  PIN_MULT_MAX,
  PIN_SLING,
  PIN_TARGET,
  PIN_GATE,
  PIN_WALL_R,
  type PinSegDef,
  type PinState,
} from "./pinball";
import {
  drawBall,
  drawBumperFlash,
  drawBumperPoints,
  drawFlippers,
  drawSlingFlash,
  drawSpinner,
  drawTargets,
  bevelRails,
  capsule,
  chevron,
  chromePost,
  neonRails,
  ovalPath,
  paintAprons,
  paintBumper,
  paintPlunger,
  paintSlingPlastics,
  pinballArtGameFor,
  PIN_COLOURS,
  pool,
  SHADE,
  socket,
  strokeSegs,
  triPath,
} from "./pinball.renderer";
import {
  p4JackpotLit,
  p4PlungeLane,
  p4PowerAt,
  p4RailTicks,
  pinball4Game,
  pinball5Game,
  pinball6Game,
  P4_ARCH, P4_FLIP_PIVOTS,
  P4_BUMPERS,
  P4_COMBO_TICKS,
  P4_JACKPOT,
  P4_JACKPOT_KIND,
  P4_LANE_COUNT,
  P4_LANE_INNER,
  P4_LANE_OUTER,
  P4_LANE_POSTS,
  P4_LANE_POST_BOTTOM,
  P4_LANE_SENSOR_Y,
  P4_LANE_X,
  P4_LEFT_WALL,
  P4_LETTERS,
  P4_LOCK_RIDE_TICKS,
  P4_LOCK_X,
  P4_LOCK_Y,
  P4_MID_X,
  P4_ORBIT_INNER,
  P4_POWER_MAX,
  P4_RAIL,
  P4_RAIL_DROP_Y,
  P4_RAMPS,
  P4_RAMP_PATHS,
  P4_RAMP_POST_BOTTOM,
  P4_RAMP_TICKS,
  P4_RAMP_Y,
  P4_RIDE_LOCK,
  P4_SEGS,
  P4_TABLE,
  P12_TABLE,
  p4TableOf,
  P4_SHIFT,
  P4_SPINNER_Y,
  P4_TARGET_XS,
  P4_TARGET_Y,
  P4_WORLD_H,
  P4_WORLD_W,
  p4IsOver,
  PIN_REV_EXPAND,
  PIN_REV_LONG,
  PIN_REV_STD,
  PIN_REV_JOULZ,
  PIN_REV_SAVE,
  pinball8For,
  pinball9For,
  pinball10For,
  pinFlipLenOf,
  PIN_REV_LADDER,
  PIN_REV_OVERCHARGE,
  PIN_REV_CALLS,
  pinball11For,
  PIN_REV_TALL,
  PIN_REV_PLUNGER,
  PIN_REV_BUILD,
  pinball12For,
  pinball13For,
  pinball14For,
  p4Multiball,
  pinBallsOf,
  pinball7Game,
  type P4Ball,
  type P4Table,
  type Pin4State,
} from "./pinball4";
import { retroBloom, retroClock, retroScreen, retroText, retroTrail } from "./retro.renderer";
import { reducedMotion } from "./art.renderer";
import { fxRing, fxSparks, retroFx } from "./retroFx.renderer";
import { flipperPath } from "./pinball.renderer";
import { PIN_FLIP_PIVOTS, PIN_FLIP_R, PIN_PULL_MAX, pinFlipAngle } from "./pinball";
import { arcadeReducedEffects } from "../fx/lowEnd";

type Ctx = CanvasRenderingContext2D;

const S = P4_SHIFT;
/**
 * The table's palette. Joe's phone notes (27 Oct 2026, a second pass): the original vivid pinks, purples and greens
 * (bumpers, targets, lanes, lights, flippers and accents) on a rich purple playfield, with the smoked ramp tubes, square
 * portals and the LOCK label. The ramps' accents: the left one cyan, the right magenta; the plunge rail chrome; the lock gold.
 */
const TABLE_TOP = "#3A1468";
const TABLE_MID = "#25094A";
const TABLE_BOTTOM = "#13052A";
const RAMP_COLOURS = ["#3DFFE0", "#FF4DFF"] as const;
/** The ramps' accents as "r,g,b" (for translucent pools and edges). */
const RAMP_RGB = ["61,255,224", "255,77,255"] as const;
const LOCK_GOLD = "#FFD84A";
const LETTER_ON = "#4BFF7A";

/* ============================ The static table ============================ */

const SEG_WALLS = P4_SEGS.filter((s) => s.kind !== PIN_TARGET && s.kind !== PIN_SLING && s.kind !== PIN_GATE && s.kind !== P4_JACKPOT_KIND);
const SEG_SLINGS = P4_SEGS.filter((s) => s.kind === PIN_SLING);
const SEG_GATE = P4_SEGS.filter((s) => s.kind === PIN_GATE);

/** The playfield outline (inside the arch and side walls, shooter lane included). */
function playfieldPath(c: Ctx): void {
  c.beginPath();
  c.ellipse(P4_ARCH.cx, P4_ARCH.cy, P4_ARCH.rx - PIN_WALL_R, P4_ARCH.ry - PIN_WALL_R, 0, Math.PI, Math.PI * 2);
  c.lineTo(P4_LANE_OUTER - PIN_WALL_R, P4_WORLD_H);
  c.lineTo(P4_LEFT_WALL + PIN_WALL_R, P4_WORLD_H);
  c.closePath();
}

/** The deep purple glow behind the table (pinball.renderer's, centred on the taller table). */
export function paintTable4Glow(c: Ctx, x: number, y: number, w: number, h: number): void {
  const g = c.createRadialGradient(P4_MID_X, 420, 40, P4_MID_X, 420, 640);
  g.addColorStop(0, "rgba(120,36,200,0.55)");
  g.addColorStop(0.45, "rgba(84,24,150,0.32)");
  g.addColorStop(1, "rgba(48,12,96,0)");
  c.save();
  c.globalCompositeOperation = "lighter";
  c.fillStyle = g;
  c.fillRect(x, y, w, h);
  c.restore();
}

function paintPlayfield(c: Ctx, detail: boolean): void {
  c.fillStyle = "#000000";
  c.fillRect(0, 0, P4_WORLD_W, P4_WORLD_H);
  paintTable4Glow(c, 0, 0, P4_WORLD_W, P4_WORLD_H);
  c.save();
  playfieldPath(c);
  c.clip();
  const g = c.createLinearGradient(0, 40, 0, P4_WORLD_H);
  g.addColorStop(0, TABLE_TOP);
  g.addColorStop(0.5, TABLE_MID);
  g.addColorStop(1, TABLE_BOTTOM);
  c.fillStyle = g;
  c.fillRect(0, 0, P4_WORLD_W, P4_WORLD_H);

  // Stage 2 of the Retro overhaul (Joe: "a clear lift that stays pixel and retro"): the classic playfield sunburst, rays
  // of two violets fanning out from the bumper cluster under everything, fading towards the table's edge.
  {
    const cx = 190, cy = 228 + S;
    const rays = 22;
    for (let i = 0; i < rays; i++) {
      if (i % 2) continue;
      const a0 = (i / rays) * Math.PI * 2;
      const a1 = ((i + 1) / rays) * Math.PI * 2;
      const burst = c.createRadialGradient(cx, cy, 30, cx, cy, 460);
      burst.addColorStop(0, "rgba(150,70,230,0.2)");
      burst.addColorStop(0.55, "rgba(110,50,200,0.1)");
      burst.addColorStop(1, "rgba(110,50,200,0)");
      c.fillStyle = burst;
      c.beginPath();
      c.moveTo(cx, cy);
      c.lineTo(cx + Math.cos(a0) * 700, cy + Math.sin(a0) * 700);
      c.lineTo(cx + Math.cos(a1) * 700, cy + Math.sin(a1) * 700);
      c.closePath();
      c.fill();
    }
  }
  // Pools of colour: the lanes, the ramps, the bumpers, the target bank and the flippers (twice as strong since stage 2).
  pool(c, 186, 110, 110, "rgba(75,255,122,A)", 0.12);
  pool(c, 80, 260, 90, "rgba(61,255,224,A)", 0.12);
  pool(c, 306, 250, 90, "rgba(255,77,255,A)", 0.12);
  pool(c, 190, 228 + S, 120, "rgba(255,77,255,A)", 0.2);
  pool(c, 190, 352 + S, 80, "rgba(255,138,60,A)", 0.14);
  pool(c, P4_MID_X, 600 + S, 130, "rgba(255,216,74,A)", 0.1);

  let seed = 0x9e3779b9;
  const rnd = () => ((seed = (Math.imul(seed ^ (seed >>> 15), 0x2c1b3c6d) + 0x6d2b79f5) | 0) >>> 0) / 4294967296;
  for (let i = 0; i < (detail ? 110 : 0); i++) {
    const x = 16 + rnd() * 330, y = 50 + rnd() * 450, a = 0.08 + rnd() * 0.22;
    c.fillStyle = `rgba(220,230,255,${a.toFixed(3)})`;
    c.fillRect(Math.round(x), Math.round(y), 1, 1);
  }

  // The retro horizon grid over the lower table (pinRev 1's, moved down with it).
  const top = 432 + S;
  const fade = c.createLinearGradient(0, top, 0, 540 + S);
  fade.addColorStop(0, "rgba(255,77,255,0)");
  fade.addColorStop(1, "rgba(255,77,255,0.085)");
  c.strokeStyle = fade;
  c.lineWidth = 1;
  c.beginPath();
  for (let i = 0; i <= 9; i++) {
    const y = top + i * i * 3.4;
    c.moveTo(0, Math.round(y) + 0.5);
    c.lineTo(P4_LANE_INNER, Math.round(y) + 0.5);
  }
  const vy = 300 + S;
  for (let j = -7; j <= 7; j++) {
    const xb = P4_MID_X + j * 44;
    const k = (top - vy) / (P4_WORLD_H - vy);
    c.moveTo(P4_MID_X + (xb - P4_MID_X) * k, top);
    c.lineTo(xb, P4_WORLD_H);
  }
  c.stroke();
  if (detail) {
    c.strokeStyle = "rgba(255,255,255,0.022)";
    c.beginPath();
    for (let d = -P4_WORLD_H; d < P4_WORLD_W; d += 5) {
      c.moveTo(d, P4_WORLD_H);
      c.lineTo(d + P4_WORLD_H, 0);
    }
    c.stroke();
  }

  // Shooter lane floor.
  const lg = c.createLinearGradient(P4_LANE_INNER, 0, P4_LANE_OUTER, 0);
  lg.addColorStop(0, "#0E0620");
  lg.addColorStop(0.5, "#1E0E3C");
  lg.addColorStop(1, "#0E0620");
  c.fillStyle = lg;
  c.fillRect(P4_LANE_INNER, 150, P4_LANE_OUTER - P4_LANE_INNER, P4_WORLD_H - 150);

  // Drain.
  const dg = c.createLinearGradient(0, 622 + S, 0, P4_WORLD_H);
  dg.addColorStop(0, "rgba(0,0,0,0)");
  dg.addColorStop(1, "rgba(0,0,0,0.75)");
  c.fillStyle = dg;
  c.fillRect(113, 622 + S, 249 - 113, P4_WORLD_H - 622 - S);

  const vg = c.createRadialGradient(P4_MID_X, 440, 160, P4_MID_X, 440, 520);
  vg.addColorStop(0, "rgba(0,0,0,0)");
  vg.addColorStop(1, "rgba(0,0,0,0.55)");
  c.fillStyle = vg;
  c.fillRect(0, 0, P4_WORLD_W, P4_WORLD_H);
  c.restore();
  // A gold pinstripe just inside the playfield's edge, the lacquered trim of a real table (stage 2).
  c.save();
  playfieldPath(c);
  c.clip();
  c.strokeStyle = "rgba(255,216,74,0.32)";
  c.lineWidth = 2;
  c.setLineDash([]);
  c.save();
  c.translate(P4_MID_X, P4_WORLD_H / 2);
  c.scale(0.965, 0.985);
  c.translate(-P4_MID_X, -P4_WORLD_H / 2);
  playfieldPath(c);
  c.stroke();
  c.restore();
  c.restore();
}

const ORBIT_MID = (P4_LEFT_WALL + P4_ORBIT_INNER) / 2;
const LANE_INSERT_TOP = P4_LANE_POST_BOTTOM + 8;
const LANE_INSERT_BASE = P4_LANE_POST_BOTTOM + 20;
const laneCentre = (lane: number) => (P4_LANE_POSTS[lane]! + P4_LANE_POSTS[lane + 1]!) / 2;
const MULT_Y = 470 + S;
const multX = (m: number) => 181 + (m - 2) * 28 - 42;
const TARGET_INSERT_Y = P4_TARGET_Y + 17;
const SPIN_INSERT_Y = P4_SPINNER_Y + 38;
/** The ramp mouths' arrow inserts and the lock's insert under the right ramp. */
const rampMouthX = (i: number) => (P4_RAMPS[i]!.x0 + P4_RAMPS[i]!.x1) / 2;
const RAMP_INSERT_Y = P4_RAMP_POST_BOTTOM + 14;
const JACKPOT_INSERT_Y = P4_JACKPOT.a[1] - 16;

function paintInlays(c: Ctx): void {
  const groove = (cx: number, cy: number, w: number, h: number, colour: string) => {
    chevron(c, cx + 0.8, cy + 1, w, h, "rgba(0,0,0,0.55)", 2.4);
    chevron(c, cx, cy, w, h, colour, 1.6);
  };
  for (let y = 380 + S; y <= 490 + S; y += 36) groove(ORBIT_MID, y, 14, 7, "rgba(61,255,224,0.22)");
  for (let i = 0; i < 3; i++) groove(P4_MID_X, 392 + S + i * 15, 18, 7, `rgba(255,138,60,${(0.32 - i * 0.08).toFixed(2)})`);
  c.strokeStyle = "rgba(255,77,255,0.14)";
  c.lineWidth = 1.5;
  c.beginPath();
  c.ellipse(190, 226 + S, 86, 64, 0, 0, Math.PI * 2);
  c.stroke();
  // Grooves leading up into each ramp mouth.
  P4_RAMPS.forEach((_, i) => {
    for (let k = 0; k < 2; k++) groove(rampMouthX(i), RAMP_INSERT_Y + 22 + k * 13, 14, 6, `rgba(${RAMP_RGB[i]},0.2)`);
  });

  // Unlit sockets: five letter lanes, the multiplier row, target lights, the spinner arrow, ramp arrows, the jackpot.
  for (let lane = 0; lane < P4_LANE_COUNT; lane++) socket(c, () => triPath(c, laneCentre(lane), LANE_INSERT_TOP, LANE_INSERT_BASE, 8), "#062A13", "rgba(75,255,122,0.32)");
  for (let m = 2; m <= PIN_MULT_MAX; m++) socket(c, () => ovalPath(c, multX(m), MULT_Y + 4.5, 12.5, 8), "#271B04", "rgba(255,216,74,0.32)");
  for (const x of P4_TARGET_XS) socket(c, () => ovalPath(c, x, TARGET_INSERT_Y, 4, 4), "#2A1206", "rgba(255,138,60,0.35)");
  socket(c, () => triPath(c, ORBIT_MID, SPIN_INSERT_Y - 6, SPIN_INSERT_Y + 6, 8), "#2A2004", "rgba(255,216,74,0.32)");
  P4_RAMPS.forEach((_, i) => socket(c, () => triPath(c, rampMouthX(i), RAMP_INSERT_Y - 6, RAMP_INSERT_Y + 6, 9), "#10102A", `rgba(${RAMP_RGB[i]},0.4)`));
  socket(c, () => ovalPath(c, P4_MID_X + 9, JACKPOT_INSERT_Y, 30, 7), "#2A0A26", "rgba(255,77,255,0.35)");
  for (const x of P4_TARGET_XS) {
    c.fillStyle = "rgba(0,0,0,0.6)";
    c.fillRect(x - 8, P4_TARGET_Y - 2, 16, 4);
    c.fillStyle = "rgba(255,138,60,0.22)";
    c.fillRect(x - 8, P4_TARGET_Y + 2, 16, 1);
  }
}

/** The two slingshots' corners (from the sim's kicker faces), for their chrome posts. */
function slingTris(walls: readonly PinSegDef[], slings: readonly PinSegDef[]): [number, number][][] {
  return slings.map((face) => {
  const side = walls.find((s) => s.a[0] === face.a[0] && s.a[1] === face.a[1] && !(s.b[0] === face.b[0] && s.b[1] === face.b[1]));
  const corner: [number, number] = side ? [side.b[0], side.b[1]] : [face.a[0], face.b[1]];
  return [[face.a[0], face.a[1]], corner, [face.b[0], face.b[1]]];
  });
}
const SLING_TRIS: [number, number][][] = slingTris(SEG_WALLS, SEG_SLINGS);

function paintTable(c: Ctx, detail: boolean): void {
  c.save();
  paintPlayfield(c, detail);
  paintInlays(c);
  // pinRev 1's lower table art, drawn where the lower table now sits.
  c.save();
  c.translate(0, S);
  paintAprons(c);
  paintPlunger(c);
  paintSlingPlastics(c);
  c.restore();
  P4_BUMPERS.forEach(([bx, by]) => paintBumper(c, bx, by));
  neonRails(c, SEG_WALLS, PIN_WALL_R);
  strokeSegs(c, SEG_SLINGS, PIN_WALL_R * 2 + 9, "rgba(255,216,74,0.07)");
  strokeSegs(c, SEG_SLINGS, PIN_WALL_R * 2 + 4, "rgba(255,216,74,0.14)");
  bevelRails(c, SEG_SLINGS, PIN_WALL_R, SHADE.slingBody, SHADE.slingLight, SHADE.slingSpec, null);
  for (const tri of SLING_TRIS) for (const [x, y] of tri) chromePost(c, x, y, PIN_WALL_R + 0.5);
  for (const g of SEG_GATE) capsule(c, g.a[0], g.a[1], g.b[0], g.b[1], g.r, "rgba(61,255,224,0.55)");
  for (const x of [P4_LEFT_WALL, P4_ORBIT_INNER]) {
    c.fillStyle = "#E9FFFB";
    c.beginPath();
    c.arc(x, P4_SPINNER_Y, 1.8, 0, Math.PI * 2);
    c.fill();
  }
  // Chrome caps on the lane and ramp-mouth posts (inside their capsules).
  for (const s of SEG_WALLS) if (s.a[0] === s.b[0] && s.b[1] - s.a[1] <= 32) chromePost(c, s.a[0], s.a[1], PIN_WALL_R);
  // The ramps' level over the playfield (painted into the same layer: one image a frame).
  paintRamps(c);
  c.restore();
}

/** Cached layers keyed by device scale (play, reveal, intro). */
function cachedLayer(store: Map<string, ArtCanvas>, ctx: Ctx, w: number, h: number, paint: (c: Ctx) => void): ArtCanvas | null {
  const tr = typeof ctx.getTransform === "function" ? ctx.getTransform() : null;
  if (!tr) return null;
  const ratio = Math.round(Math.min(3, Math.max(1, Math.hypot(tr.a, tr.b))) * 100) / 100;
  const key = String(ratio);
  const old = store.get(key);
  if (old) return old;
  const layer = artCanvas(Math.ceil(w * ratio), Math.ceil(h * ratio));
  const c = layer && artContext(layer);
  if (!layer || !c) return null;
  c.scale(ratio, ratio);
  paint(c as Ctx);
  if (store.size >= 4) store.delete(store.keys().next().value!);
  store.set(key, layer);
  return layer;
}
const tables = new Map<string, ArtCanvas>();

/* =============================== The ramps =============================== */

/** A path along polyline points (world px). */
function linePath(c: Ctx, pts: readonly (readonly [number, number])[]): void {
  c.beginPath();
  pts.forEach(([x, y], i) => (i === 0 ? c.moveTo(x, y) : c.lineTo(x, y)));
}

/** The plunge rail round the inside of the arch: from the shooter lane's top (u 0) to above lane J (u 1). */
const RAIL_A0 = 0.15;
const RAIL_A1 = Math.PI * 0.7;
function railPoint(u: number, table: P4Table = P4_TABLE): [number, number] {
  // 16 px inside the arch, from just above the gate round to over lane J.
  const a = RAIL_A0 + u * (RAIL_A1 - RAIL_A0);
  return [P4_ARCH.cx + (P4_ARCH.rx - 16) * Math.cos(a), table.archCy - (P4_ARCH.ry - 16) * Math.sin(a)];
}

/**
 * The ramps on their raised level, drawn as tunnels (27 Oct 2026, Joe's phone notes: subtler, slicker, squared-off
 * entrances): a smoked-glass tube on the ramp's path with a fine lit edge each side, faint hoops along it and a
 * soft sheen, opening at the playfield in a square portal across the mouth; then the plunge rail as a chrome
 * wire round the arch and the lock hole on the right ramp. Painted once into a layer over the playfield; the
 * tube is translucent, so a ball on the playfield under it still shows. No collision: art only.
 */
function paintRamps(c: Ctx): void {
  P4_RAMP_PATHS.forEach((path, i) => {
    const rgb = RAMP_RGB[i]!;
    c.save();
    c.lineCap = "butt";
    c.lineJoin = "round";
    // A soft drop shadow, then the edges (the full width) with the tube's body over all but their outer 1.5 px.
    c.save();
    c.translate(3, 4);
    linePath(c, path);
    c.strokeStyle = "rgba(0,0,0,0.28)";
    c.lineWidth = 22;
    c.stroke();
    c.restore();
    linePath(c, path);
    c.strokeStyle = `rgba(${rgb},0.96)`;
    c.lineWidth = 22;
    c.stroke();
    linePath(c, path);
    c.strokeStyle = "rgba(16,7,30,0.8)";
    c.lineWidth = 19;
    c.stroke();
    linePath(c, path);
    c.strokeStyle = `rgba(${rgb},0.24)`;
    c.lineWidth = 15;
    c.stroke();
    // The sheen: one thin highlight along the tube's upper-left side.
    c.save();
    c.translate(-3, -2);
    linePath(c, path);
    c.strokeStyle = "rgba(255,255,255,0.09)";
    c.lineWidth = 2;
    c.stroke();
    c.restore();
    // Hoops across the tube, faint, every 18 px.
    c.strokeStyle = `rgba(${rgb},0.37)`;
    c.lineWidth = 1;
    for (let k = 0; k < path.length - 1; k++) {
      const [ax, ay] = path[k]!;
      const [bx, by] = path[k + 1]!;
      const len = Math.hypot(bx - ax, by - ay);
      const nx = -(by - ay) / len, ny = (bx - ax) / len;
      for (let d = 16; d < len; d += 18) {
        const x = ax + ((bx - ax) * d) / len, y = ay + ((by - ay) * d) / len;
        c.beginPath();
        c.moveTo(x - nx * 9.5, y - ny * 9.5);
        c.lineTo(x + nx * 9.5, y + ny * 9.5);
        c.stroke();
      }
    }
    // The entrance: a square portal across the mouth (path[0], facing down the playfield), dark inside; the right
    // ramp's far end, where it drops into the left orbit, gets the same portal. (The left ramp runs on onto the rail.)
    tunnelPortal(c, path[0]!, path[1]!, rgb);
    if (i === 1) tunnelPortal(c, path[path.length - 1]!, path[path.length - 2]!, rgb);
    c.restore();
  });
  // The plunge rail: two thin chrome wires.
  c.save();
  c.lineCap = "round";
  for (const [w, colour] of [[4, "rgba(0,0,0,0.4)"], [1.6, "#C6CEDC"]] as const) {
    for (const off of [-5, 5]) {
      c.beginPath();
      c.moveTo(P4_LANE_X + off, 152);
      for (let k = 0; k <= 24; k++) {
        const [x, y] = railPoint(k / 24);
        c.lineTo(x + off * 0.3, y + off * 0.8);
      }
      c.strokeStyle = colour;
      c.lineWidth = w;
      c.stroke();
    }
  }
  c.restore();
  // The lock hole: a dark well in a gold ring, on the right ramp.
  c.save();
  const g = c.createRadialGradient(P4_LOCK_X, P4_LOCK_Y, 2, P4_LOCK_X, P4_LOCK_Y, 12);
  g.addColorStop(0, "#000000");
  g.addColorStop(0.7, "#120618");
  g.addColorStop(1, "#3A1F00");
  c.fillStyle = g;
  c.beginPath();
  c.arc(P4_LOCK_X, P4_LOCK_Y, 12, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = LOCK_GOLD;
  c.lineWidth = 2;
  c.stroke();
  retroText(c, "LOCK", P4_LOCK_X, P4_LOCK_Y - 25, 9, LOCK_GOLD, "center", 3);
  c.restore();
}

/** A tunnel's square portal at `at`, its depth running toward `into` (a dark well, a lit frame and lip). */
function tunnelPortal(c: Ctx, at: readonly [number, number], into: readonly [number, number], rgb: string): void {
  c.save();
  c.translate(at[0], at[1]);
  c.rotate(Math.atan2(into[1] - at[1], into[0] - at[0]) - Math.PI / 2);
  const g = c.createLinearGradient(0, -2, 0, 9);
  g.addColorStop(0, "rgba(4,2,10,0.95)");
  g.addColorStop(1, "rgba(16,7,30,0.6)");
  c.fillStyle = g;
  c.fillRect(-12, -2, 24, 11);
  c.strokeStyle = `rgba(${rgb},0.75)`;
  c.lineWidth = 1.5;
  c.strokeRect(-12.25, -2.25, 24.5, 11.5);
  c.fillStyle = `rgba(${rgb},0.85)`;
  c.fillRect(-12.5, -3, 25, 1.5);
  c.restore();
}

/* ============================== Per frame ============================== */

/** A blink that holds on under reduced motion. */
function blink(t: number, ms: number): boolean {
  return t === 0 || Math.floor(t / ms) % 2 === 0;
}

/** The skill shot's flashing lane while the plunge is charging or the ball is on its way (−1 none). */
function skillLane(s: Pin4State): number {
  if (s.skillLane < 0) return -1;
  if (!s.live && s.charge >= 0) return s.skillLane;
  return s.skillOpen ? s.skillLane : -1;
}

function drawLights(ctx: Ctx, s: Pin4State, bloom: number, t: number): void {
  const pulse = (bloom - 7) / 2;
  const glow = !arcadeReducedEffects();
  const flash = skillLane(s);
  // J-O-U-L-Z: lit letters green; the skill shot's lane blinks gold.
  for (let lane = 0; lane < P4_LANE_COUNT; lane++) {
    const cx = laneCentre(lane);
    const lit = ((s.joulz >> lane) & 1) === 1;
    const gold = lane === flash && blink(t, 180);
    if (lit || gold) {
      if (glow) pool(ctx, cx, (LANE_INSERT_TOP + LANE_INSERT_BASE) / 2 + 2, 17, gold ? "rgba(255,216,74,A)" : "rgba(75,255,122,A)", 0.32 + 0.06 * pulse);
      triPath(ctx, cx, LANE_INSERT_TOP, LANE_INSERT_BASE, 8);
      ctx.fillStyle = gold ? LOCK_GOLD : PIN_COLOURS.laneOn;
      ctx.fill();
    }
    retroText(ctx, P4_LETTERS[lane]!, cx, LANE_INSERT_BASE + 4, 10, lit ? LETTER_ON : gold ? LOCK_GOLD : "rgba(75,255,122,0.62)", "center", lit && glow ? 4 : 0);
  }
  // The multiplier inserts.
  for (let m = 2; m <= PIN_MULT_MAX; m++) {
    const on = s.mult >= m;
    const x = multX(m);
    if (on) {
      if (glow) pool(ctx, x, MULT_Y + 4.5, 22, "rgba(255,216,74,A)", 0.26 + 0.05 * pulse);
      const g = ctx.createRadialGradient(x - 3, MULT_Y + 2, 1, x, MULT_Y + 4.5, 12.5);
      g.addColorStop(0, "#FFF4C2");
      g.addColorStop(1, "#E0A81E");
      ctx.fillStyle = g;
      ovalPath(ctx, x, MULT_Y + 4.5, 12.5, 8);
      ctx.fill();
    }
    retroText(ctx, `x${m}`, x + 1, MULT_Y + 0.5, 9, on ? "#2B1A00" : "rgba(255,226,120,0.85)", "center");
  }
  P4_TARGET_XS.forEach((x, i) => {
    if (((s.targets >> i) & 1) === 0) return;
    if (glow) pool(ctx, x, TARGET_INSERT_Y, 11, "rgba(255,138,60,A)", 0.4);
    ctx.fillStyle = "#FFB27A";
    ovalPath(ctx, x, TARGET_INSERT_Y, 4, 4);
    ctx.fill();
  });
  if (s.tick < s.spinLit) {
    if (glow) pool(ctx, ORBIT_MID, SPIN_INSERT_Y, 16, "rgba(255,216,74,A)", 0.3 + 0.08 * pulse);
    triPath(ctx, ORBIT_MID, SPIN_INSERT_Y - 6, SPIN_INSERT_Y + 6, 8);
    ctx.fillStyle = PIN_COLOURS.spinnerLit;
    ctx.fill();
  }
  // Ramp arrows: gold while the lock is lit (a ramp shot locks), bright while a combo is on, else dim.
  const comboOn = s.combo > 0 && s.tick - s.rampExitAt <= P4_COMBO_TICKS && s.rampExitAt > 0;
  P4_RAMPS.forEach((_, i) => {
    const x = rampMouthX(i);
    const lockLit = s.lockLit === 1;
    const on = lockLit || comboOn;
    if (!on) return;
    const colour = lockLit ? LOCK_GOLD : RAMP_COLOURS[i]!;
    if (glow) pool(ctx, x, RAMP_INSERT_Y, 18, lockLit ? "rgba(255,216,74,A)" : `rgba(${RAMP_RGB[i]},A)`, 0.3 + 0.08 * pulse);
    if (blink(t, 260) || !comboOn) {
      triPath(ctx, x, RAMP_INSERT_Y - 6, RAMP_INSERT_Y + 6, 9);
      ctx.fillStyle = colour;
      ctx.fill();
    }
    retroText(ctx, lockLit ? "LOCK" : `x${s.combo + 1}`, x, RAMP_INSERT_Y + 8.5, 8, colour, "center");
  });
  // The jackpot standup's insert, lit through multiball.
  if (p4JackpotLit(s)) {
    if (glow) pool(ctx, P4_MID_X + 9, JACKPOT_INSERT_Y, 42, "rgba(255,77,255,A)", 0.35 + 0.1 * pulse);
    // 42 wide each side since the Retro overhaul (15 Nov 2026): the 11 px JACKPOT label sits inside the lit insert.
    ovalPath(ctx, P4_MID_X + 9, JACKPOT_INSERT_Y, 42, 8);
    ctx.fillStyle = blink(t, 200) ? "#FF9BFF" : "#FF4DFF";
    ctx.fill();
  }
  retroText(ctx, "JACKPOT", P4_MID_X + 9, JACKPOT_INSERT_Y - 4, 8, p4JackpotLit(s) ? "#2A0A26" : "rgba(255,140,255,0.85)", "center");
}

/** The jackpot standup on its capsule: gold-rimmed magenta, bright and flashing when lit or just hit. */
function drawJackpot(ctx: Ctx, s: Pin4State, t: number): void {
  const [ax, ay] = P4_JACKPOT.a;
  const [bx, by] = P4_JACKPOT.b;
  const lit = p4JackpotLit(s);
  const hit = s.tick - s.jackpotAt < 12;
  capsule(ctx, ax, ay, bx, by, PIN_WALL_R, SHADE.shadow, 1.5, 2.5);
  capsule(ctx, ax, ay, bx, by, PIN_WALL_R, lit ? "#A3168F" : "#5A1050");
  capsule(ctx, ax, ay, bx, by, PIN_WALL_R - 1, hit ? "#FFFFFF" : lit && blink(t, 200) ? "#FF9BFF" : lit ? "#FF4DFF" : "#8A2A7E", 0, -0.4);
  capsule(ctx, ax, ay, bx, by, 0.7, "rgba(255,230,255,0.8)", -0.4, -1.4);
}

/** Where a ball is drawn: on the playfield, or along its ramp, the lock path or the plunge rail. */
function ballPoint(s: Pin4State, b: P4Ball): { x: number; y: number; raised: boolean } {
  if (!b.ride) return { x: b.x / 256, y: b.y / 256, raised: false };
  const table = p4TableOf(s);
  if (b.ride === P4_RAIL) {
    // Up from the gate onto the rail, round the arch to over its lane, then the drop point.
    const k = Math.min(1, b.rideT / Math.max(1, p4RailTicks(s.railX)));
    const end = railFor(s.railX);
    const pts: (readonly [number, number])[] = [[P4_LANE_X, table.gateY]];
    for (let i = 0; i <= 16; i++) pts.push(railPoint((end * i) / 16, table));
    pts.push([s.railX, table.railDropY]);
    return { ...along(pts, k), raised: true };
  }
  const lockRide = b.ride > P4_RIDE_LOCK;
  const side = (lockRide ? b.ride - P4_RIDE_LOCK : b.ride) - 1;
  const pts = s.oc || s.call ? (lockRide ? cabinetOf(s).locks : cabinetOf(s).rides)[side]! : lockRide ? LOCK_PATHS[side]! : RIDE_PATHS[side]!;
  const k = Math.min(1, b.rideT / (lockRide ? P4_LOCK_RIDE_TICKS : P4_RAMP_TICKS));
  return { ...along(pts, k), raised: true };
}

/** The rail's points from x0 to x1 (px; the rail runs right to left as u rises). */
function railBetween(x0: number, x1: number, table: P4Table = P4_TABLE): [number, number][] {
  const a = railFor(Math.max(x0, x1)), b = railFor(Math.min(x0, x1));
  const out: [number, number][] = [];
  for (let i = 0; i <= 12; i++) out.push(railPoint(a + ((b - a) * i) / 12, table));
  return x0 <= x1 ? out.reverse() : out;
}

/** A ball's ride: the left ramp up onto the rail and along it to the U lane; the right ramp all the way. */
const CABINET_RAMPS: (readonly [number, number])[][] = [
  [
    [72, 300],
    [72, 255],
    [62, 202],
    [57, 157],
    [58, 127],
    [62, 111],
  ],
  [
    [307, 300],
    [307, 253],
    [310, 216],
    [291, 194],
    [220, 203],
    [150, 207],
    [96, 204],
    [53, 187],
    [29, 218],
    [29, 330],
  ],
];
/** The cabinet's drawing of one table (pinRev 10 on): its walls and slingshots from the sim's own segments, its ramp tubes and the rides along them. */
interface Cabinet {
  table: P4Table;
  walls: readonly PinSegDef[];
  slings: [number, number][][];
  ramps: (readonly [number, number])[][];
  rides: (readonly [number, number])[][];
  locks: (readonly [number, number])[][];
}
function cabinet(table: P4Table, ramps: Cabinet["ramps"]): Cabinet {
  const walls = table.segs.filter((s) => s.kind !== PIN_TARGET && s.kind !== PIN_SLING && s.kind !== PIN_GATE && s.kind !== P4_JACKPOT_KIND);
  return {
    table,
    walls: [...walls, ...table.segs.filter((s) => s.kind === PIN_GATE)],
    slings: slingTris(walls, table.segs.filter((s) => s.kind === PIN_SLING)),
    ramps,
    rides: [[...ramps[0]!, ...railBetween(62, 186, table), [186, table.railDropY] as const], ramps[1]!],
    locks: [
      [...ramps[0]!, ...railBetween(62, 296, table), [P4_LOCK_X, table.lockY] as const],
      [...ramps[1]!.slice(0, 3), [P4_LOCK_X, table.lockY] as const],
    ],
  };
}
const CABINET = cabinet(P4_TABLE, CABINET_RAMPS);
/** pinRev 12's: each tube's mouth end moves with the ramps, its top with the arch (as the sim's own paths, P12_TABLE). */
const CABINET_TALL = cabinet(
  P12_TABLE,
  CABINET_RAMPS.map((path) => path.map(([x, v]) => [x, v + (v >= 240 ? P12_TABLE.rampY - P4_TABLE.rampY : P12_TABLE.lockY - P4_TABLE.lockY)] as const)),
);
const cabinetOf = (s: Pin4State): Cabinet => (s.tall ? CABINET_TALL : CABINET);
const RIDE_PATHS: (readonly [number, number])[][] = [
  [...P4_RAMP_PATHS[0]!, ...railBetween(84, 186), [186, P4_RAIL_DROP_Y]],
  [...P4_RAMP_PATHS[1]!],
];
/** A ride into the lit lock: the left ramp along the rail to over the hole; the right ramp to the hole on its way. */
const LOCK_PATHS: (readonly [number, number])[][] = [
  [...P4_RAMP_PATHS[0]!, ...railBetween(84, 296), [P4_LOCK_X, P4_LOCK_Y]],
  [...P4_RAMP_PATHS[1]!.slice(0, 3), [P4_LOCK_X, P4_LOCK_Y]],
];

/** The rail's angle fraction (0…1) where it is over x. */
function railFor(x: number): number {
  let best = 1;
  for (let k = 0; k <= 60; k++) {
    const u = k / 60;
    if (railPoint(u)[0] <= x) {
      best = u;
      break;
    }
  }
  return best;
}

function along(pts: readonly (readonly [number, number])[], k: number): { x: number; y: number } {
  let total = 0;
  for (let i = 1; i < pts.length; i++) total += Math.hypot(pts[i]![0] - pts[i - 1]![0], pts[i]![1] - pts[i - 1]![1]);
  let left = k * total;
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1]!;
    const [bx, by] = pts[i]!;
    const len = Math.hypot(bx - ax, by - ay);
    if (left <= len || i === pts.length - 1) {
      const f = len > 0 ? Math.min(1, left / len) : 1;
      return { x: ax + (bx - ax) * f, y: ay + (by - ay) * f };
    }
    left -= len;
  }
  const [x, y] = pts[pts.length - 1]!;
  return { x, y };
}

/** A ball and its faint trail (pinball.renderer's chrome ball); a ball on a ramp casts a wider shadow. */
function drawBallAt(ctx: Ctx, key: Ctx, tick: number, id: string, p: { x: number; y: number; raised: boolean }): void {
  ctx.save();
  ctx.globalAlpha = 0.6;
  const trail = retroTrail(key, tick, id, p.x, p.y, 6);
  const n = trail.length - 1;
  for (let i = 0; i < n; i++) {
    const q = trail[i]!;
    const k = (i + 1) / (n + 1);
    ctx.fillStyle = `rgba(201,214,232,${(0.22 * k).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(q.x, q.y, Math.max(1.5, PIN_BALL_R * k * 0.85), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  if (p.raised) {
    ctx.fillStyle = "rgba(0,0,0,0.35)";
    ctx.beginPath();
    ctx.ellipse(p.x + 5, p.y + 7, PIN_BALL_R, PIN_BALL_R - 1, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  drawBall(ctx, p.x, p.y);
}

/** Balls held in the lock: small chrome balls lined up beside the hole. */
function drawLocked(ctx: Ctx, s: Pin4State, t: number): void {
  for (let i = 0; i < s.locked; i++) drawBall(ctx, P4_LOCK_X + 22 + i * 17, P4_LOCK_Y + 4);
  if (s.lockLit && blink(t, 300)) {
    ctx.strokeStyle = LOCK_GOLD;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(P4_LOCK_X, P4_LOCK_Y, 15, 0, Math.PI * 2);
    ctx.stroke();
  }
}

/**
 * The plunger's power meter, in the shooter lane above the waiting ball: five zones from the bottom (soft,
 * Z) to the top (full, J), each lettered, the skill shot's lane gold; the needle at the power now.
 */
const METER_TOP = 520 + S - 60;
const METER_BOTTOM = 652 + S - 22;
function drawMeter(ctx: Ctx, s: Pin4State, t: number): void {
  if (s.live || s.charge < 0) return;
  if (s.plunge) return drawPull(ctx, s, t);
  const x0 = P4_LANE_INNER + 4;
  const w = P4_LANE_OUTER - P4_LANE_INNER - 8;
  const h = METER_BOTTOM - METER_TOP;
  ctx.fillStyle = "rgba(0,0,0,0.6)";
  ctx.fillRect(x0 - 1, METER_TOP - 1, w + 2, h + 2);
  for (let lane = 0; lane < P4_LANE_COUNT; lane++) {
    // Lane `lane` holds the powers whose plunge drops into it: Z at the bottom, J at the top.
    const zone = P4_LANE_COUNT - 1 - lane;
    const y1 = METER_BOTTOM - (zone * h) / P4_LANE_COUNT;
    const y0 = METER_BOTTOM - ((zone + 1) * h) / P4_LANE_COUNT;
    const gold = lane === s.skillLane;
    ctx.fillStyle = gold ? (blink(t, 180) ? "rgba(255,216,74,0.75)" : "rgba(255,216,74,0.45)") : zone % 2 ? "rgba(75,255,122,0.16)" : "rgba(75,255,122,0.1)";
    ctx.fillRect(x0, y0 + 1, w, y1 - y0 - 2);
    retroText(ctx, P4_LETTERS[lane]!, x0 + w / 2, (y0 + y1) / 2 - 5, 9, gold ? "#2B1A00" : "#F0FFF4", "center");
  }
  const power = p4PowerAt(s.charge);
  const ny = METER_BOTTOM - ((power + 0.5) * h) / (P4_POWER_MAX + 1);
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(x0 - 3, ny - 1.5, w + 6, 3);
  if (p4PlungeLane(power) === s.skillLane) {
    ctx.fillStyle = "rgba(255,248,214,0.35)";
    ctx.fillRect(x0 - 3, ny - 4, w + 6, 8);
  }
  if (blink(t, 300)) retroText(ctx, "TAP!", P4_LANE_X, METER_TOP - 14, 8, LOCK_GOLD, "center");
}

/**
 * pinRev 13: the same five lanes the way the plunger goes, the shortest pull (Z) at the top and a full one (J) at the
 * bottom, with a marker at the pull now (none while it rests, or inside the cancel distance). Nothing moves by itself.
 */
function drawPull(ctx: Ctx, s: Pin4State, t: number): void {
  const x0 = P4_LANE_INNER + 4;
  const w = P4_LANE_OUTER - P4_LANE_INNER - 8;
  const h = METER_BOTTOM - METER_TOP;
  const at = (pull: number) => METER_TOP + (pull * h) / PIN_PULL_MAX;
  ctx.fillStyle = "rgba(0,0,0,0.6)";
  ctx.fillRect(x0 - 1, METER_TOP - 1, w + 2, h + 2);
  let from = 0;
  for (let lane = P4_LANE_COUNT - 1; lane >= 0; lane--) {
    // The powers that drop into this lane, exactly.
    let to = from;
    while (to <= P4_POWER_MAX && p4PlungeLane(to) === lane) to += 1;
    const gold = lane === s.skillLane;
    ctx.fillStyle = gold ? (blink(t, 180) ? "rgba(255,216,74,0.75)" : "rgba(255,216,74,0.45)") : lane % 2 ? "rgba(75,255,122,0.16)" : "rgba(75,255,122,0.1)";
    ctx.fillRect(x0, at(from) + 1, w, at(to) - at(from) - 2);
    retroText(ctx, P4_LETTERS[lane]!, x0 + w / 2, (at(from) + at(to)) / 2 - 5, 9, gold ? "#2B1A00" : "#F0FFF4", "center");
    from = to;
  }
  const { pull } = s.plunge!;
  if (pull < 1) return;
  const y = at(pull - 0.5);
  if (p4PlungeLane(pull - 1) === s.skillLane) {
    ctx.fillStyle = "rgba(255,248,214,0.35)";
    ctx.fillRect(x0 - 3, y - 4, w + 6, 8);
  }
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(x0 - 3, y - 1.5, w + 6, 3);
}

/** pinRev 13: the ramp a thumb on the plunger is naming (1 left, 2 right), 0 when none is or a sequence is kept. */
export function plungeNames(s: Pin4State): number {
  const sides = s.plunge && !s.live && !s.call?.lit && !s.call?.last ? s.plunge.sides : 0;
  return sides === 1 || sides === 2 ? sides : 0;
}

/** pinRev 13: the half of the table the thumb landed on glows softly under its parts, fading out before the middle. */
function drawHalfGlow(c: Ctx, s: Pin4State, h: number): void {
  const side = plungeNames(s);
  if (!side) return;
  const [edge, middle] = side === 1 ? [0, P4_WORLD_W / 2] : [P4_WORLD_W, P4_WORLD_W / 2];
  const glow = c.createLinearGradient(edge, 0, middle, 0);
  glow.addColorStop(0, `rgba(75,255,122,${PLUNGER_GLOW})`);
  glow.addColorStop(0.7, `rgba(75,255,122,${PLUNGER_GLOW * 0.6})`);
  glow.addColorStop(1, "rgba(75,255,122,0)");
  c.save();
  c.globalCompositeOperation = "lighter";
  c.fillStyle = glow;
  c.fillRect(Math.min(edge, middle), 0, P4_WORLD_W / 2, h);
  c.restore();
}

/**
 * pinRev 13: how far (table px) an idle plunger has dipped in its twitch, two quick dips every few seconds to say "pull
 * me". Read from the state's own wait and drawn only: the ball the simulation holds does not move. Reduced motion: none,
 * the spring lights up instead.
 */
export function plungerTwitch(s: Pin4State): number {
  if (!s.plunge || s.live || s.charge < 0 || s.plunge.pull || s.plunge.sides) return 0;
  const { everyTicks, forTicks, px } = PLUNGER_TWITCH;
  const k = (s.charge % everyTicks) - (everyTicks - forTicks);
  return k < 0 ? 0 : px * Math.abs(Math.sin((2 * Math.PI * k) / forTicks));
}

/** The eight objectives: a label, its progress and whether it is finished, in the order they are shown. */
interface Goal { label: string; value: string; key: keyof typeof PIN_CALL_MAX; done: boolean }
function goals(s: Pin4State): Goal[] {
  const c = s.call!;
  const p = pinCallPoints(s);
  const max = pinCallMaxOf(s);
  const goal = (label: string, value: string, key: keyof typeof PIN_CALL_MAX): Goal => ({ label, value, key, done: p[key] >= max[key] });
  const letters = [..."JOULZ"].map((ch, i) => (s.laneSets || s.joulz & (1 << i) ? ch : "·")).join("");
  let drops = 0;
  for (let i = 0; i < 4; i++) drops += (c.drops >> i) & 1;
  return [
    goal("TABLE", `${p.table}`, "table"),
    goal("DROP", `${drops}/4`, "drops"),
    goal("COMBO", `${Math.min(1, c.lr) + Math.min(1, c.rl)}/2`, "combinations"),
    goal("", pinCallLetters(s) === 5 ? "JOULZ" : letters, "letters"),
    goal("CALL", `${Math.min(3, c.called)}/3`, "called"),
    goal("SKILL", `${Math.min(3, s.skills)}/3`, "skills"),
    goal("MULTI", s.multiballs ? "1" : "0", "multiball"),
    goal("JACK", c.build ? (s.jackpots ? "1" : "0") : `${Math.min(3, s.jackpots)}/3`, "jackpots"),
  ];
}

/** pinRev 11: the eight objectives' progress, always in view. A finished one turns gold. */
function drawObjectives(ctx: Ctx, s: Pin4State): void {
  const chip = (g: Goal): [string, string, string] => [g.label, g.value, g.done ? LOCK_GOLD : "#FBF4FF"];
  const all = goals(s).map(chip);
  // 28 letters a row at most: the strip's smallest type fills the width with that.
  chips(ctx, P4_WORLD_W, all.slice(0, 2), all.slice(2, 4), 0, 2);
  chips(ctx, P4_WORLD_W, all.slice(4, 6), all.slice(6, 8), 0, 30);
}

/**
 * pinRev 12: the same eight as lit inserts set into the table, two rows of four in the open field between the drop targets
 * and the slingshots (P12_INSERTS). They are flat under the ball and collide with nothing. An insert fills with light as
 * its goal does; a finished one is gold. A wide layout's column reads the same figures (noteHud), as it did the chips'.
 */
function drawInserts(c: Ctx, s: Pin4State, y: (v: number) => number, front: (v: number) => boolean): void {
  const p = pinCallPoints(s);
  const { x, y: rows, pitch, w } = P12_INSERTS;
  // On a short phone the rows close up, so an insert gives up height, never its two 11 px lines.
  const h = Math.min(P12_INSERTS.h, y(rows[1]) - y(rows[0]) - 3);
  goals(s).forEach((g, i) => {
    noteHud({ label: g.label, value: g.value, main: i === 0 });
    const cx = x + (i % 4) * pitch;
    const cy = y(rows[i >> 2]!);
    const gold = g.done || front(rows[i >> 2]!);
    const full = Math.min(1, p[g.key] / pinCallMaxOf(s)[g.key]);
    const box = () => {
      c.beginPath();
      if (typeof c.roundRect === "function") c.roundRect(cx - w / 2, cy - h / 2, w, h, 8);
      else c.rect(cx - w / 2, cy - h / 2, w, h);
    };
    if (gold) light(c, LOCK_GOLD, 14);
    box();
    c.fillStyle = gold ? "#8A5A12" : "#160A30";
    c.fill();
    unlight(c);
    if (full > 0 && !gold) {
      c.save();
      box();
      c.clip();
      c.fillStyle = "rgba(75,255,122,.34)";
      c.fillRect(cx - w / 2, cy - h / 2, w * full, h);
      c.restore();
    }
    box();
    c.strokeStyle = gold ? LOCK_GOLD : full > 0 ? PIN_COLOURS.laneOn : "rgba(196,150,250,.62)";
    c.lineWidth = 1.5;
    c.stroke();
    // The letters' own row is by the lanes, so this one counts them.
    const [top, value] = g.key === "letters" ? ["JOULZ", `${pinCallLetters(s)}/5`] : [g.label, g.value];
    retroText(c, top, cx, cy - 10, 11, gold ? "#FFF3C4" : "#E6D7FF", "center");
    retroText(c, value, cx, cy + 3, 11, gold ? "#FFFFFF" : full > 0 ? "#B9FFD0" : "#FBF4FF", "center");
  });
}

/**
 * pinRev 11: the lit ramp's lamp by its mouth, with the time left for a combination under it. Before a launch that names
 * a ramp both lamps blink. The LOCK words are bright while the lock is lit.
 */
function drawCalls(c: Ctx, s: Pin4State, t: number, y: (v: number) => number, at: number): void {
  const call = s.call!;
  // pinRev 13: the lamp of the half the thumb landed on, from the moment it lands (both halves name neither).
  const named = plungeNames(s);
  const choosing = !s.live && s.charge >= 0 && !call.lit && !call.last && !s.plunge?.sides;
  const rest = p4Multiball(s);
  for (const [i, x] of [106, 286].entries()) {
    const on = !rest && (choosing ? blink(t, 260) : (named || call.lit) === i + 1);
    if (on) halo(c, x, y(at + 42), 22, "rgba(75,255,122,.5)");
    G.tri(c, x, y(at + 42), 7, PIN_COLOURS.laneOn, on);
    const combo = !rest && call.lit === i + 1 && call.clock > 0;
    retroText(c, combo ? "COMBO" : "LOCK", x, y(at + 59), 11, combo ? PIN_COLOURS.laneOn : s.lockLit ? LOCK_GOLD : "#8A7A4A", "center", combo || s.lockLit ? 6 : 0);
    if (combo) {
      c.fillStyle = PIN_COLOURS.laneOn;
      c.fillRect(x - 20, y(at + 76), 40 * Math.min(1, call.clock / Math.max(1, s.comboTicks ?? 1)), 3);
    }
  }
}

/** The table goals are counts, independent of the server's points curve. */
function drawHud(ctx: Ctx, s: Pin4State): void {
  if (s.tall) return;
  if (s.call) return drawObjectives(ctx, s);
  const letters = [..."JOULZ"].map((ch,i)=>s.laneSets||s.joulz&(1<<i)?ch:"·").join("");
  chips(ctx,P4_WORLD_W,[["RAMPS",Math.min(3,s.ramps)+"/3","#FF79DC"]],[["",letters,"#FFD45A"]],0,2);
  const targets=s.banks?4:s.targets.toString(2).replaceAll("0","").length;
  chips(ctx,P4_WORLD_W,[["TARGETS",targets+"/4","#FFAD5C"]],[["PTS",s.points,"#FBF4FF"]],0,30);
}

function drawWorld(ctx: Ctx, s: Pin4State, key: Ctx): void {
  const bloom = retroBloom();
  const t = retroClock();
  const layer = cachedLayer(tables, ctx, P4_WORLD_W, P4_WORLD_H, (c) => paintTable(c, true));
  if (layer) ctx.drawImage(layer as CanvasImageSource, 0, 0, P4_WORLD_W, P4_WORLD_H);
  else paintTable(ctx, false);

  ctx.save();
  ctx.strokeStyle="#43ECFF";
  ctx.lineWidth=2;
  for(const x of [11,P4_WORLD_W-11]){
    ctx.fillStyle="#36E2F5";
    ctx.fillRect(x,170,2,510);
    ctx.fillStyle="rgba(54,226,245,.14)";
    ctx.fillRect(x-3,166,8,518);
  }
  ctx.beginPath();ctx.moveTo(12,170);ctx.bezierCurveTo(12,16,380,16,380,170);ctx.stroke();
  ctx.restore();
  drawLights(ctx, s, bloom, t);
  drawJackpot(ctx, s, t);
  ctx.save();
  ctx.translate(0, S);
  // pinRev 1's live parts, whose state fields pinRev 4 keeps (bumperAt, slingAt, targets, spins, flips).
  drawSlingFlash(ctx, s);
  drawTargets(ctx, s);
  drawSpinner(ctx, s, key, t);
  drawBumperFlash(ctx, s);
  drawFlippers(ctx, s);
  pinballFlipperFlash(ctx, s);
  drawBumperPoints(ctx, s);
  ctx.restore();
  pinballEffects(ctx, s);

  // The balls (the ramps are in the table layer, under them); then the balls held in the lock.
  const balls: { b: P4Ball; id: string }[] = [];
  if (s.live) balls.push({ b: s as unknown as P4Ball, id: "ball" });
  s.extras.forEach((b, i) => balls.push({ b, id: `extra${i}` }));
  for (const { b, id } of balls) drawBallAt(ctx, key, s.tick, id, ballPoint(s, b));
  drawLocked(ctx, s, t);
  // The waiting ball on the plunger, its meter above it.
  if (!s.live && s.lost < pinBallsOf(s)) {
    drawBall(ctx, s.x / 256, s.y / 256);
    drawMeter(ctx, s, t);
  }
  for (let side = 0; side < 2; side++) {
    const held = ((s.held >> side) & 1) === 1;
    retroText(ctx, side === 0 ? "< HOLD" : "HOLD >", side === 0 ? 20 : P4_LANE_INNER - 10, P4_WORLD_H - 24, 10, held ? PIN_COLOURS.flipper : "rgba(255,226,120,0.85)", side === 0 ? "left" : "right");
  }
  drawHud(ctx, s);
  const won=s.lost<pinBallsOf(s);
  const over=p4IsOver(s);
  const k=finishProgress(key,"pinball",s.tick,over);
  if(k!==null){
    ctx.save();
    for(let i=0;i<20;i++){
      const y=60+38*(won?19-i:i);
      const u=k*23-i;
      if(u<0) continue;
      ctx.fillStyle=won?"rgba(255,182,30,.25)":"rgba(3,1,14,.82)";
      ctx.fillRect(8,y,374,38);
      if(won){
        ctx.fillStyle=u<3?"#FFF7BD":"#FFD049";
        for(const x of [12,372]) ctx.fillRect(x,y,6,29);
        if(u<2) ctx.fillRect(18,y,354,3);
      }
    }
    if(!won) drawBall(ctx,190,690+150*k*k);
    if(won) for(const [x,y] of P4_BUMPERS) if(y>820-k*820){
      ctx.strokeStyle="#FFDB54";ctx.lineWidth=3;ctx.beginPath();ctx.arc(x,y,16,0,Math.PI*2);ctx.stroke();
    }
    ctx.restore();
  }
  bank(ctx,key,"pinball",s.tick,over,P4_WORLD_W,P4_WORLD_H,won?"TABLE LIT":"",
    [{label:"POINTS",value:s.points},{label:"RAMPS",value:s.ramps},{label:"TARGETS",value:s.drops}],LOCK_GOLD);
}

/* ============================== The success layer ============================== */

const RIPPLE = { pattern: "ripple", colours: PINBALL_BULBS } as const;
const STRONG = { ...RIPPLE, strong: true } as const;

function lastBumper(s: Pin4State): { x: number; y: number } {
  let best = 0;
  for (let i = 1; i < P4_BUMPERS.length; i++) if ((s.bumperAt[i] ?? -999) > (s.bumperAt[best] ?? -999)) best = i;
  const [x, y] = p4TableOf(s).bumpers[best]!;
  return { x, y };
}

/**
 * pinRev 4's success layer: pinRev 1's events on the taller table (bumpers, targets, the bank, letters, the
 * spinner), and the expansion's: J-O-U-L-Z, ramp shots and combos, locks, multiball, jackpots and the skill
 * shot. Ripples on the border lights as PINBALL_FX, text only at the place.
 */
export const PINBALL4_FX: ArcadeFxSpec<Pin4State> = {
  game: "pinball",
  world: "retro",
  width: P4_WORLD_W,
  height: P4_WORLD_H,
  fit: "world",
  events: [
    { kind: "pop", count: (s) => s.bumps, at: lastBumper, label: () => null, textOnly: true, bulbs: RIPPLE },
    { kind: "perfect", count: (s) => s.drops, at: (s) => ({ x: 190, y: p4TableOf(s).targetY }), label: () => "TARGET!", textOnly: true, bulbs: RIPPLE },
    { kind: "clear", count: (s) => s.banks, at: (s) => ({ x: 190, y: p4TableOf(s).targetY }), label: () => "BANK DOWN!", textOnly: true, neon: true, bulbs: STRONG },
    { kind: "pop", count: (s) => s.laneLights, at: (s) => ({ x: 186, y: p4TableOf(s).laneSensorY + 40 }), label: () => null, textOnly: true, bulbs: RIPPLE },
    // J-O-U-L-Z completed (1 Nov 2026): the same banner as before, in gold (PIN_JOULZ_GOLD); its border flashes gold
    // three times (drawJoulz, below) in place of the shared layer's neon border.
    { kind: "streak", count: (s) => s.laneSets, at: (s) => ({ x: 186, y: p4TableOf(s).laneSensorY + 70 }), label: (s) => (s.rev6 ? "J-O-U-L-Z!" : `J-O-U-L-Z! x${s.mult}`), colour: () => PIN_JOULZ_GOLD, textOnly: true, bulbs: STRONG },
    { kind: "combo", count: (s) => s.spins, minDelta: 8, at: (s) => ({ x: ORBIT_MID + 30, y: p4TableOf(s).spinnerY }), label: () => "SPINNER!", textOnly: true, bulbs: RIPPLE },
    { kind: "combo", count: (s) => s.ramps, at: (s) => ({ x: s.rampSide === 2 ? 270 : 110, y: p4TableOf(s).rampY + 60 }), label: (s) => (s.rev6 ? (s.combo > 1 ? "COMBO!" : s.call?.calledAt === s.rampAt ? "CALLED!" : "RAMP!") : s.combo > 1 ? `COMBO x${s.combo}!` : `RAMP! x${s.mult}`), textOnly: true, bulbs: RIPPLE },
    { kind: "perfect", count: (s) => s.locksMade, at: (s) => ({ x: P4_MID_X, y: p4TableOf(s).lockY + 52 }), label: (s) => (s.locks === 0 ? "MULTIBALL!" : null), textOnly: true, neon: true, bulbs: STRONG },
    { kind: "clear", count: (s) => s.jackpots, at: (s) => ({ x: P4_MID_X, y: p4TableOf(s).jackpot.a[1] - 30 }), label: () => "JACKPOT!", textOnly: true, neon: true, sweep: true, bulbs: STRONG },
    { kind: "perfect", count: (s) => s.skills, at: (s) => ({ x: laneCentre(Math.max(0, s.skillLane)), y: p4TableOf(s).laneSensorY + 50 }), label: () => "SKILL SHOT!", textOnly: true, neon: true, bulbs: STRONG },
  ],
  misses: [{ count: (s) => s.lost, at: (s) => ({ x: P4_WORLD_W / 2, y: p4TableOf(s).h - 24 }) }],
};

/**
 * J-O-U-L-Z completed (1 Nov 2026, Joe: a big moment; display only, pinRev 4–6): the shared layer's "J-O-U-L-Z!" banner as
 * before, in gold (PINBALL4_FX), and the world's border flashing gold three times, 0.15 s on and 0.15 s off
 * (`pinball.joulz` plays its sting, gameSounds.ts). On the presentation clock, like the shared success layer; a rewind (a
 * new run) starts over without firing. Reduced motion: no flashing, one steady gold border for 0.45 s.
 */
export const PIN_JOULZ_GOLD = "#FFD84A";
export const PIN_JOULZ_FLASH_MS = 150;
export const PIN_JOULZ_FLASHES = 3;
const joulzMemory = new WeakMap<object, { sets: number; tick: number; at: number }>();
const joulzNow = () => (typeof performance !== "undefined" && typeof performance.now === "function" ? performance.now() : Date.now());

/** Whether the border is lit `age` ms into the moment: on for 150 ms, off for 150 ms, three times. */
export function pinJoulzBorderOn(age: number): boolean {
  if (age < 0 || age >= PIN_JOULZ_FLASH_MS * 2 * PIN_JOULZ_FLASHES) return false;
  return Math.floor(age / PIN_JOULZ_FLASH_MS) % 2 === 0;
}

function drawJoulz(c: Ctx, s: Pin4State, key: object): void {
  const sets = s.laneSets ?? 0;
  let m = joulzMemory.get(key);
  if (!m || cutSince(m) || s.tick < m.tick || sets < m.sets) {
    m = { sets, tick: s.tick, at: -Infinity };
    joulzMemory.set(key, m);
  }
  if (sets > m.sets && s.tick > m.tick) {
    m.at = joulzNow();
    // The gold flashes are the table's own moment: a finish waits for them (arcadeFxMomentUntil).
    arcadeFxNoteMoment("pinball", arcadeFxNow() + PIN_JOULZ_FLASH_MS * 2 * PIN_JOULZ_FLASHES);
  }
  m.sets = sets;
  m.tick = s.tick;
  const age = joulzNow() - m.at;
  if (!(age >= 0 && age < PIN_JOULZ_FLASH_MS * 2 * PIN_JOULZ_FLASHES)) return;
  const still = reducedMotion();
  const { h } = p4TableOf(s);
  c.save();
  // The border: three gold flashes (one steady glow under reduced motion), inside the world's edge.
  if (still ? age < PIN_JOULZ_FLASH_MS * 3 : pinJoulzBorderOn(age)) {
    c.strokeStyle = PIN_JOULZ_GOLD;
    c.globalAlpha = 0.35;
    c.lineWidth = 12;
    c.strokeRect(6, 6, P4_WORLD_W - 12, h - 12);
    c.globalAlpha = 1;
    c.lineWidth = 4;
    c.strokeRect(2, 2, P4_WORLD_W - 4, h - 4);
  }
  c.restore();
}

/** pinRev 12: the same events at their places on the taller table, projected with it to the box's height. */
let tallFxAt: ArcadeFxSpec<Pin4State> | null = null;
function tallFx(h: number): ArcadeFxSpec<Pin4State> {
  if (tallFxAt?.height === h) return tallFxAt;
  const { y } = tableView(h, P12_TABLE);
  const put = (p: ArcadeFxPoint | null | undefined) => (p ? { ...p, y: y(p.y) } : p);
  tallFxAt = {
    ...PINBALL4_FX,
    height: h,
    events: PINBALL4_FX.events.map((e) => (e.at ? { ...e, at: (s: Pin4State) => put(e.at!(s)) } : e)),
    misses: (PINBALL4_FX.misses ?? []).map((m) => (m.at ? { ...m, at: (s: Pin4State, before: Pin4State | null) => put(m.at!(s, before)) } : m)),
  };
  return tallFxAt;
}

/** pinRev 13's cabinet for the signed look: the same shapes, projection and rides as the one below. */
function signedCabinet(s: Pin4State, h: number): SignedCabinet {
  const { table, walls, slings, ramps } = cabinetOf(s);
  return {
    table, walls, slings, ramps,
    view: tableView(h, table),
    ballPoint: (b) => ballPoint(s, b),
    names: plungeNames(s),
    twitch: plungerTwitch(s),
    note: () => goals(s).forEach((g, i) => noteHud({ label: g.label || "JOULZ", value: g.value, main: i === 0 })),
  };
}

function draw(ctx: Ctx, state: PinState, size: CanvasSize): void {
  const s = state as Pin4State;
  // pinRev 13: the signed December 2026 table; older stamps keep the cabinet they were played on.
  if (s.plunge) return drawSignedPinball(ctx, s, size, (h) => signedCabinet(s, h), (c, h) => {
    c.save();
    c.scale(1, h / p4TableOf(s).h);
    drawJoulz(c, s, c);
    c.restore();
  });
  if(s.oc||s.call)return portrait(ctx,size,390,h=>arcadeFx(ctx,s.tall?tallFx(h):{...PINBALL4_FX,height:h},s,()=>playTable(ctx,s,h)));
  retroScreen(ctx, size, P4_WORLD_W, P4_WORLD_H, "fit", (c) => {
    arcadeFx(c, PINBALL4_FX, s, () => drawWorld(c, s, ctx));
    drawJoulz(c, s, ctx);
  });
}

export const pinball4ArtGame: ArcadeGame<Pin4State, ArcadeInputEvent | null> = { ...pinball4Game, draw: (ctx, state, size) => draw(ctx, state, size) };
/** pinRev 5's 90-second run on the same table and art. */
export const pinball5ArtGame: ArcadeGame<Pin4State, ArcadeInputEvent | null> = { ...pinball5Game, draw: (ctx, state, size) => draw(ctx, state, size) };

/** pinRev 6 (the arcade scoring standard): pinRev 5's run on the same table and art. */
export const pinball6ArtGame: ArcadeGame<Pin4State, ArcadeInputEvent | null> = { ...pinball6Game, draw: (ctx, state, size) => draw(ctx, state, size) };

/** The art game for any stored pinRev: pinRev 6, 5 and 4 this table, older ones pinball.renderer's. */
/** pinRev 7 (the Retro overhaul): pinRev 6's run, one J-O-U-L-Z set filling its part. */
export const pinball7ArtGame: ArcadeGame<Pin4State, ArcadeInputEvent | null> = { ...pinball7Game, draw: (ctx, state, size) => draw(ctx, state, size) };

const pinball8ArtGames = new Map<string, ArcadeGame<Pin4State, ArcadeInputEvent | null>>();
/** pinRev 9 (D5's ladder): pinRev 8's table and art, a level's flippers drawn at their own length (from the state). */
const pinball9ArtGames = new Map<string, ArcadeGame<Pin4State, ArcadeInputEvent | null>>();
export function pinballArtGameForAny(rev?: number | null, level?: Level | null): ArcadeGame<PinState, ArcadeInputEvent | null> {
  // pinRev 12 (the taller table, 22 Dec 2026): pinRev 11's cabinet drawn on P12_TABLE, the objectives set into it.
  // pinRev 13 (the plunger, 23 Dec 2026) is the same table with a plunger to pull.
  if (rev === PIN_REV_TALL || rev === PIN_REV_PLUNGER || rev === PIN_REV_BUILD) {
    const key = `${rev === PIN_REV_BUILD ? "build" : rev === PIN_REV_PLUNGER ? "plunger" : "tall"}:${level ?? "normal"}`;
    let game = pinball9ArtGames.get(key);
    if (!game) {
      game = { ...(rev === PIN_REV_BUILD ? pinball14For(level) : rev === PIN_REV_PLUNGER ? pinball13For(level) : pinball12For(level)), draw: (ctx, state, size) => draw(ctx, state, size) };
      pinball9ArtGames.set(key, game);
    }
    return game as unknown as ArcadeGame<PinState, ArcadeInputEvent | null>;
  }
  // pinRev 11 (the calls, 22 Dec 2026): pinRev 10's cabinet with the call lamps and the objectives.
  if (rev === PIN_REV_CALLS) {
    const key = `call:${level ?? "normal"}`;
    let game = pinball9ArtGames.get(key);
    if (!game) {
      game = { ...pinball11For(level), draw: (ctx, state, size) => draw(ctx, state, size) };
      pinball9ArtGames.set(key, game);
    }
    return game as unknown as ArcadeGame<PinState, ArcadeInputEvent | null>;
  }
  // pinRev 10 (Overcharge, stage 12 O2): pinRev 9's art on its Overcharge game.
  if (rev === PIN_REV_OVERCHARGE) {
    const key = `oc:${level ?? "normal"}`;
    let game = pinball9ArtGames.get(key);
    if (!game) {
      game = { ...pinball10For(level), draw: (ctx, state, size) => draw(ctx, state, size) };
      pinball9ArtGames.set(key, game);
    }
    return game as unknown as ArcadeGame<PinState, ArcadeInputEvent | null>;
  }
  if (rev === PIN_REV_LADDER) {
    const key = level ?? "normal";
    let game = pinball9ArtGames.get(key);
    if (!game) {
      game = { ...pinball9For(level), draw: (ctx, state, size) => draw(ctx, state, size) };
      pinball9ArtGames.set(key, game);
    }
    return game as unknown as ArcadeGame<PinState, ArcadeInputEvent | null>;
  }
  if (rev === PIN_REV_SAVE) {
    const key = level ?? "normal";
    let game = pinball8ArtGames.get(key);
    if (!game) {
      game = { ...pinball8For(level), draw: (ctx, state, size) => draw(ctx, state, size) };
      pinball8ArtGames.set(key, game);
    }
    return game as unknown as ArcadeGame<PinState, ArcadeInputEvent | null>;
  }
  if (rev === PIN_REV_JOULZ) return pinball7ArtGame as unknown as ArcadeGame<PinState, ArcadeInputEvent | null>;
  if (rev === PIN_REV_STD) return pinball6ArtGame as unknown as ArcadeGame<PinState, ArcadeInputEvent | null>;
  if (rev === PIN_REV_LONG) return pinball5ArtGame as unknown as ArcadeGame<PinState, ArcadeInputEvent | null>;
  return rev === PIN_REV_EXPAND ? (pinball4ArtGame as unknown as ArcadeGame<PinState, ArcadeInputEvent | null>) : pinballArtGameFor(rev);
}

/** Draws any revision's state with its own table (reveals and replays get the state, not the stamp). */
export function drawPinballAny(ctx: Ctx, state: PinState, size: CanvasSize): void {
  if ((state as Partial<Pin4State>).rev4) draw(ctx, state, size);
  else pinballArtGameFor(1).draw(ctx, state, size);
}

/** The world size a stored pinRev draws in. */
export function pinballWorldHFor(rev?: number | null): number {
  return rev === PIN_REV_TALL || rev === PIN_REV_PLUNGER || rev === PIN_REV_BUILD ? P12_TABLE.h : pinIsExpanded(rev) ? P4_WORLD_H : 700;
}

/**
 * The play screen round the taller table (stage 12 N1, 5 Dec 2026; display only): the world's own surround (black under
 * the table's deep purple glow, centred on the table) painted on past the world in the same world coordinates, so the
 * glow runs on across every edge with no seam. No lamps, nothing moving: painted once per size.
 */
export function pinball4Scene(ctx: CanvasRenderingContext2D, view: ArenaSceneView): void {
  const top = Math.min(0, view.boxTop ?? 0);
  ctx.fillStyle = "#000000";
  ctx.fillRect(view.left, top, view.right - view.left, view.bottom - top);
  paintTable4Glow(ctx, view.left, top, view.right - view.left, view.bottom - top);
}


/** Every static segment, for checks that hold the art to the collision shapes. */
export const P4_ART_SEGS: readonly PinSegDef[] = P4_SEGS;

/**
 * The Retro overhaul, stage 2 (display only, read from the state, aged by the sim tick): a flipper raised flashes its
 * face white for 80 ms (5 ticks). Drawn in the table's translated space, over the flipper's own shape.
 */
function pinballFlipperFlash(ctx: Ctx, s: Pin4State): void {
  const fx = retroFx(ctx, "pinball-flip", s.tick);
  for (let side = 0; side < 2; side++) {
    const down = (s.held >> side) & 1;
    if (down && !fx.get(`was${side}`, 0)) fx.log(`flip${side}`, { x: 0, y: 0, n: side });
    fx.set(`was${side}`, down);
    const flash = fx.latest(`flip${side}`, 5);
    if (!flash) continue;
    const [pxp, pyp] = PIN_FLIP_PIVOTS[side]!;
    const a = (pinFlipAngle(side, s.flips[side] ?? 0) / 65536) * Math.PI * 2;
    ctx.save();
    ctx.globalAlpha = 0.6 * (1 - flash.age);
    // pinRev 9's levels (D5's ladder): the flash over the bat at the length the sim sweeps.
    const len = pinFlipLenOf(s);
    flipperPath(ctx, pxp, pyp, pxp + Math.cos(a) * len, pyp + Math.sin(a) * len, PIN_FLIP_R, PIN_FLIP_R - 2);
    ctx.fillStyle = "#FFFFFF";
    ctx.fill();
    ctx.restore();
  }
}

/**
 * Pinball's other in-world moments (the Retro overhaul, stage 2; display only): a ball locked flares gold round the lock
 * with "BALL n LOCKED" over it, and multiball starting rings the lock with bright sparks.
 */
function pinballEffects(ctx: Ctx, s: Pin4State): void {
  const fx = retroFx(ctx, "pinball", s.tick);
  const { lockY } = p4TableOf(s);
  fx.rise("lock", s.locksMade ?? 0, () => ({ x: P4_LOCK_X, y: lockY, n: s.locked }));
  fx.each("lock", 30, (e, age) => fxRing(fx, ctx, e.x, e.y, 10, 30, age, LOCK_GOLD, 2));
  const lock = fx.latest("lock", 60);
  if (lock && lock.e.n > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, 3 * (1 - lock.age));
    retroText(ctx, `BALL ${lock.e.n} LOCKED`, P4_WORLD_W / 2 - 12, lockY - 44, 12, LOCK_GOLD, "center", 4);
    ctx.restore();
  }
  // A ball riding a ramp: three gold lamps chase ahead of it up the tube.
  const riders: P4Ball[] = [...(s.live ? [s as unknown as P4Ball] : []), ...s.extras];
  for (const b of riders) {
    if (!b.ride || b.ride === P4_RAIL || b.ride > P4_RIDE_LOCK) continue;
    const pts = s.tall ? CABINET_TALL.rides[b.ride - 1] : RIDE_PATHS[b.ride - 1];
    if (!pts) continue;
    const k = Math.min(1, b.rideT / P4_RAMP_TICKS);
    for (let i = 1; i <= 3; i++) {
      const at = k + i * 0.07;
      if (at > 1) break;
      const p = along(pts, at);
      ctx.save();
      ctx.globalAlpha = fx.still ? 0.7 : 0.9 - i * 0.2;
      ctx.fillStyle = LOCK_GOLD;
      ctx.fillRect(Math.round(p.x) - 2, Math.round(p.y) - 2, 4, 4);
      ctx.restore();
    }
  }
  // pinRev 8 (stage 3): an outlane save sparks gold at the post the ball climbed back out past, with "SAVED!" over it.
  fx.rise("save", s.outSaves ?? 0, () => ({ x: s.x / 256, y: s.y / 256, n: 0 }));
  fx.each("save", 36, (e, age) => fxSparks(fx, ctx, e.x, e.y, age, LOCK_GOLD, { n: 10, spread: 22, seed: e.tick }));
  const save = fx.latest("save", 50);
  if (save) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, 3 * (1 - save.age));
    retroText(ctx, "SAVED!", Math.max(40, Math.min(P4_WORLD_W - 52, save.e.x)), save.e.y - 26, 12, LOCK_GOLD, "center", 4);
    ctx.restore();
  }
  fx.rise("multi", s.multiballs ?? 0, () => ({ x: P4_LOCK_X, y: lockY, n: 0 }));
  fx.each("multi", 30, (e, age) => fxSparks(fx, ctx, e.x, e.y, age, "#FFFFFF", { n: 12, spread: 30, seed: e.tick }));
}

// The length between contacts changes with the viewport. A short table keeps
// extra room around the three domes so their circular outlines still agree
// with both axes of the projected 20-unit collision disc.
export function tableView(h: number, table: P4Table = P4_TABLE) {
  const middle = Math.max(0.95, h / table.h);
  const rest = (h - 122 * middle) / (table.h - 122);
  // The domes' stretch of the table starts 32 above the upper pair.
  const from = table.bumpers[0]![1] - 32;
  const y = (v: number) => v * rest + Math.min(122, Math.max(0, v - from)) * (middle - rest);
  return { y, radius: Math.min(21, 20 * middle + 1.45), ball: Math.min(8, 8 * rest + 1.85) };
}
function playTable(c: Ctx, s: Pin4State, h: number) {
  const cab = cabinetOf(s);
  const { table } = cab;
  const { y, radius, ball } = tableView(h, table);
  // Each group's height, so its marks keep their places beside it on either table.
  const letters = table.laneSensorY, ramps = table.rampY, targets = table.targetY;
  const t = reducedMotion() ? 0 : retroClock();
  const over = p4IsOver(s),
    won = s.lost < pinBallsOf(s);
  const k = finishProgress(c, "pinball", s.tick, over) ?? 0;
  const gold = "#FFD45A";
  const lit = (v: number) => won && k > 0 && y(v) > h * (1 - 1.24 * k);
  const ink = (v: number, colour: string) => (lit(v) ? gold : colour);
  const bg = c.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, "#1A0D3E");
  bg.addColorStop(1, "#0E0828");
  c.fillStyle = bg;
  c.fillRect(0, 0, 390, h);
  const cy = y(table.bumpers[2]![1] - 27);
  const pf = c.createRadialGradient(181, cy, 10, 181, cy, 340);
  pf.addColorStop(0, "#8238BD");
  pf.addColorStop(0.54, "#491D88");
  pf.addColorStop(1, "rgba(30,14,70,0)");
  c.fillStyle = pf;
  c.fillRect(0, 0, 390, h);
  for (let i = 0; i < 20; i++) {
    const a = (i * Math.PI) / 10 + t / 9000;
    c.fillStyle = i % 2 ? "rgba(255,255,255,.046)" : "rgba(196,92,250,.08)";
    c.beginPath();
    c.moveTo(181, cy);
    c.arc(181, cy, h, a, a + Math.PI / 20);
    c.fill();
  }
  if (s.plunge) drawHalfGlow(c, s, h);
  c.save();
  c.lineJoin = "round";
  c.lineCap = "round";
  // Follow the actual arch facets. Their short joins are rounded by the rail.
  for (const seg of cab.walls) {
    const [x1, v1] = seg.a,
      [x2, v2] = seg.b;
    const col = ink((v1 + v2) / 2, seg.kind === PIN_GATE ? "#4BFFAA" : "#36E2F5");
    const outer = v1 <= table.archCy || x1 === 10 || x1 === 382;
    light(c, col, outer ? 13 : 6);
    G.capsule(c, x1, y(v1), x2, y(v2), seg.r, col);
    unlight(c);
    G.capsule(c, x1, y(v1), x2, y(v2), 0.55, "#E3FFFF");
    if (x1 === x2 && v2 - v1 <= 34) G.chromePost(c, x1, y(v1), seg.r + 0.5);
  }
  for (let i = 0; i < 5; i++) {
    const x = P4_LANE_POSTS[i]! + 20,
      made = !!(s.joulz & (1 << i));
    if (made) halo(c, x, y(letters + 27), 18, "rgba(75,255,122,.45)");
    G.tri(c, x, y(letters + 27), 6, ink(letters + 27, "#4BFF7A"), made);
    retroText(c, P4_LETTERS[i]!, x, y(letters + 46) - 6, 13, ink(letters + 42, made ? gold : "#72EFAB"), "center", made ? 10 : 3);
  }
  for (const [i, path] of cab.ramps.entries()) {
    const edge = ink(ramps - 60, i ? "#FF60E3" : "#3DFFE0");
    G.tube(
      c,
      path.map(([x, v]) => [x, y(v)]),
      lit(ramps - 60) ? "#98622A" : i ? "#5D196C" : "#125258",
      edge,
      i ? 20 : 23,
    );
    const ramp = P4_RAMPS[i]!;
    halo(c, (ramp.x0 + ramp.x1) / 2, y(ramps), 35, i ? "rgba(255,70,224,.42)" : "rgba(49,255,246,.42)");
    for (const x of ramp.posts) G.mouthPost(c, x, y(table.rampPostTop), y(table.rampPostBottom));
  }
  G.spinner(c, 14, 44, y(table.spinnerY), t, s.tick < s.spinLit);
  G.tri(c, 29, y(table.spinnerY + 38), 6, ink(table.spinnerY + 38, gold), s.tick < s.spinLit);
  // Keep the ramp count and arrows together beyond the left orbit rail.
  const rampX = 75;
  const made = s.call ? s.call.called : s.ramps;
  for (let i = 0; i < 3; i++) G.tri(c, rampX, y(ramps + 64 + i * 19), 6, ink(ramps + 69, "#FF72EB"), i < made);
  retroText(c, Math.min(3, made) + "/3", rampX, y(ramps + 118), 11, "#FFB2F2", "center", 5);
  light(c, gold, 13);
  c.strokeStyle = gold;
  c.lineWidth = 3;
  c.fillStyle = "#090419";
  c.beginPath();
  c.arc(P4_LOCK_X, y(table.lockY), 11, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  unlight(c);
  retroText(c, "LOCK", P4_LOCK_X, y(table.lockY - 42), 11, gold, "center", 8);
  if (s.call) drawCalls(c, s, t, y, ramps);
  else for (const x of [106, 286]) {
    G.tri(c, x, y(ramps + 42), 6, gold, !!s.lockLit);
    retroText(c, "LOCK", x, y(ramps + 59), 11, gold, "center", 6);
  }
  table.bumpers.forEach(([x, v], i) => {
    halo(c, x, y(v), radius * 1.95, lit(v) ? "rgba(255,186,26,.38)" : "rgba(255,23,207,.50)");
    G.bumper(c, x, y(v), radius, s.tick - (s.bumperAt[i] ?? -100) < 12);
    if (lit(v)) {
      light(c, gold, 20);
      c.strokeStyle = gold;
      c.lineWidth = 3;
      c.beginPath();
      c.arc(x, y(v), radius - 1, 0, 7);
      c.stroke();
      G.starPath(c, x, y(v), 10, 5);
      c.fillStyle = "#FFED91";
      c.fill();
      unlight(c);
    }
  });
  const jackpot = p4JackpotLit(s);
  retroText(
    c,
    "JACKPOT",
    190,
    (y(table.bumpers[2]![1]) + radius + y(table.jackpot.a[1]) - 3) / 2 - 6,
    12,
    ink(table.jackpot.a[1] - 24, jackpot ? "#FFFFFF" : "#FFABE8"),
    "center",
    jackpot ? 12 : 6,
  );
  G.capsule(c, 166, y(table.jackpot.a[1]), 214, y(table.jackpot.b[1]), PIN_WALL_R, ink(table.jackpot.a[1], "#FF72DF"));
  P4_TARGET_XS.forEach((x, i) => {
    const up = !(s.targets & (1 << i));
    G.dropTarget(c, x, y(targets), up, false);
    if (!up) halo(c, x, y(targets + 15), 12, "rgba(255,148,50,.52)");
    c.fillStyle = up ? "#371D23" : "#FFB77A";
    c.beginPath();
    c.arc(x, y(targets + 15), 3, 0, Math.PI * 2);
    c.fill();
    if (!s.call) retroText(c, "×" + (i + 2), x, y(targets + 98), 11, ink(targets + 98, s.mult >= i + 2 ? gold : "#AC9460"), "center", 3);
  });
  for (let j = 0; j < 3; j++) {
    const yy = (s.tall ? y(table.sling[0]![1]) - 4 : y(table.sling[0]![1] - 25)) - j * 8;
    c.strokeStyle = (Math.floor(t / 200) + j) % 3 === 0 ? "#FFA154" : "#9A5C58";
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(180, yy);
    c.lineTo(190, yy - 5);
    c.lineTo(200, yy);
    c.stroke();
  }
  if (s.tall) drawInserts(c, s, y, lit);
  cab.slings.forEach((tri, i) =>
    G.sling(
      c,
      tri.map(([x, v]) => [x, y(v)]),
      lit(table.sling[0]![1] + 55) || s.tick - (s.slingAt[i] ?? -100) < 10,
    ),
  );
  for (const side of [0, 1]) {
    const [x, v] = table.pivots[side]!;
    const a = (pinFlipAngle(side, s.flips[side] ?? 0) * Math.PI) / 32768;
    const len = pinFlipLenOf(s),
      tx = x + len * Math.cos(a),
      ty = y(v + len * Math.sin(a));
    light(c, gold, 18);
    G.capsule(c, x, y(v), tx, ty, 6, "#CE841D");
    G.capsule(c, x, y(v), tx, ty, 4.8, "#FFD536");
    unlight(c);
    G.capsule(c, x, y(v), tx, ty, 1.6, "#FFFCCB", 0, -2);
    G.chromePost(c, x, y(v), 3.8);
    retroText(
      c,
      side ? "HOLD >" : "< HOLD",
      side ? 308 : 56,
      h - 24,
      11,
      s.held & (1 << side) ? gold : "#E6D7FF",
      "center",
    );
  }
  c.fillStyle = "#8A93B8";
  // The plunger's spring, under the waiting ball (pinRev 12's waits lower on its table, over a shorter one).
  // pinRev 13: it goes down with the pull, as the ball on it does, and an idle one twitches.
  const twitch = plungerTwitch(s);
  const dip = reducedMotion() ? 0 : twitch;
  const rest = s.plunge && !s.live ? s.y / 256 + dip : table.laneY;
  const spring = s.tall ? h - y(rest) - ball - 2 : 36;
  if (twitch && reducedMotion()) c.fillStyle = "#FFD45A";
  c.fillRect(360, h - spring, 14, spring - 4);
  c.fillStyle = "#D5D9F9";
  for (let j = 0; j * 4 + 2 < spring - 6; j++) c.fillRect(360, h - spring + 2 + j * 4, 14, 2);
  c.restore();
  if (!over) {
    c.save();
    c.scale(1, h / table.h);
    c.save();
    c.translate(0, table.laneY - P4_TABLE.laneY);
    drawMeter(c, s, t);
    c.restore();
    pinballEffects(c, s);
    drawJoulz(c, s, c);
    c.restore();
  }
  // Tint the physical table by luminance. The light travels from the flippers
  // to the arch, leaving the dark well and chrome highlights intact.
  if (over && won && k > 0) {
    const front = h * (1.15 - 1.32 * k);
    const wave = c.createLinearGradient(0, front - h * 0.18, 0, front + h * 0.1);
    wave.addColorStop(0, "rgba(255,190,41,0)");
    wave.addColorStop(1, "rgba(255,191,46,.78)");
    c.save();
    c.globalCompositeOperation = "color";
    c.fillStyle = wave;
    c.fillRect(0, 0, 390, h);
    c.globalCompositeOperation = "lighter";
    c.globalAlpha = 0.08;
    c.fillRect(0, 0, 390, h);
    c.restore();
  }
  if (over && !won) {
    const top = k * h * 1.22;
    const shade = c.createLinearGradient(0, top - h * 0.2, 0, top + 2);
    shade.addColorStop(0, "rgba(8,3,26,.64)");
    shade.addColorStop(1, "rgba(4,2,16,0)");
    c.fillStyle = shade;
    c.fillRect(0, 0, 390, h);
  }
  function chrome(x: number, v: number) {
    const yy = y(v);
    light(c, "#FFFFFF", 15);
    G.chromePost(c, x, yy, ball);
    unlight(c);
    c.strokeStyle = "#EDF7FF";
    c.lineWidth = 1;
    c.beginPath();
    c.arc(x, yy, ball - 0.5, 0, 7);
    c.stroke();
  }
  if (over && !won) chrome(181, table.guideBottom - 54 + (table.h - table.guideBottom + 89) * k * k);
  else {
    const balls = [...(s.live ? [s as unknown as P4Ball] : []), ...s.extras];
    balls.forEach((b, i) => {
      const p = ballPoint(s, b);
      const trail = retroTrail(c, s.tick, "p" + i, p.x, p.y, 6);
      trail.forEach((q, j) => {
        c.fillStyle = "rgba(245,242,255,.22)";
        c.beginPath();
        c.arc(q.x, y(q.y), 1 + j * 0.82, 0, 7);
        c.fill();
      });
      chrome(p.x, p.y);
    });
    if (!s.live && s.lost < pinBallsOf(s)) chrome(s.x / 256, s.y / 256 + dip);
    for (let i = 0; i < s.locked; i++) chrome(P4_LOCK_X + 22 + i * 17, table.lockY + 4);
  }
  drawHud(c, s);
  bank(
    c,
    c,
    "pinball",
    s.tick,
    over,
    390,
    h,
    (s.call ? pinCallDone(s) : won) ? "TABLE LIT" : "",
    s.call ? [
      { label: "CALLED", value: s.call.called },
      { label: "COMBOS", value: s.call.lr + s.call.rl },
      { label: "JACKPOTS", value: s.jackpots },
    ] : [
      { label: "POINTS", value: s.points },
      { label: "RAMPS", value: s.ramps },
      { label: "TARGETS", value: s.drops },
    ],
    gold,
  );
}
