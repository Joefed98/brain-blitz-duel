/**
 * Top Bins freekickRev 8's 2D renderer (display only; the 3D view's fallback and its overlay): the floodlit stadium
 * through the camera of freekickV8.view.ts, drawn with the same projection the 3D view uses, so a point of the sim is
 * the same pixel in both.
 *
 * Bounds rule (CLAUDE.md rule 3): the wall's players are drawn 520 mm wide at the sim's 550 mm spacing, so the drawn
 * wall spans the sim's blocking span (half (n − 1) × 550 + 260 mm) and its height (1.85 m, lifted by the jump); the
 * keeper's gloves sit at his low reach (FK8_REACH_LOW) either side; the ball's disc is the sim's 110 mm radius at its
 * depth; the hoop's gold rim is the sim's hoop radius.
 */
import type { CanvasSize } from "./engine";
import {
  FK8_AIM,
  FK8_BALL_R,
  FK8_FLIGHT,
  FK8_GOAL_H,
  FK8_GOAL_HALF_W,
  FK8_KICKS,
  fk8Settings,
  FREEKICK_REV_9,
  FREEKICK_REV_10,
  FREEKICK_REV_11,
  FK8_OUT_GOAL,
  FK8_OUT_MISTIMED,
  FK8_OUT_SAVED,
  FK8_OUT_SHORT,
  FK8_OUT_WALL,
  FK8_OUT_WIDE,
  FK8_OVER,
  FK8_REACH_LOW,
  FK8_SETTLE,
  FK8_SQUARE,
  FK8_WALL_H,
  FK8_WALL_SPACING,
  fk8BallAt,
  fk8Hoop,
  fk8KeeperAt,
  fk8KeeperStart,
  fk8KickOf,
  fk8MeetTick,
  fk8StrikePoint,
  fk8WallLift,
  type Fk8Kick,
  type Fk8State,
} from "./freekickV8";
import { FK8_W, fk8Camera, fk8Depth, fk8Px, fk8PxPerMetre, fk8RingShare, fk8View } from "./freekickV8.view";
import { drawFk11Aim, drawFk11Hits } from "./freekickV11.renderer";
import { fk11Zoom } from "./freekickV11.view";
import { reducedMotion } from "./art.renderer";
import { fk10Hero, fk10KeeperJoints, fk10Trace, type Fk10Joint, type Fk10Joints } from "./freekickV10.pose";
import { fk8End } from "./freekickV8.end";
import { drawFreekick10Flat } from "./freekick10Flat.renderer";
import type { CameraMatrices } from "@/lib/three/projection";
import { type BallArt, paintBallArt } from "./skins/ballArt";
import { freekickBallArt } from "./skins/freekick.skins";
import { type GameLook, NO_LOOK } from "./skins/look";

export const FK8_ART = {
  night: "#05070B",
  stand: "#141A33",
  standLit: "#232C52",
  roof: "#0B0F1F",
  board: "#0E1530",
  boardLit: "#3DE0FF",
  pitch: "#2E8B3A",
  pitchDark: "#277A33",
  line: "#F4F7F2",
  net: "rgba(244,247,242,0.35)",
  post: "#FFFFFF",
  shirt: "#E23B3B",
  shirtDark: "#A82424",
  shorts: "#F4F4F4",
  skin: "#C98B62",
  keeper: "#F2E43B",
  keeperDark: "#B8A91C",
  runner: "#1E2E66",
  runnerLight: "#2E4594",
  gold: "#F4C542",
  goldDeep: "#C9921C",
  cyan: "#3DE0FF",
  orange: "#FF9B3D",
  chip: "rgba(8,12,26,0.86)",
  chipText: "#F3F1EC",
  red: "#FF4D5E",
  ball: "#FFFFFF",
  ballDark: "#1B1F2A",
  shadow: "rgba(0,0,0,0.35)",
} as const;

/**
 * The 3D view's overlay pass (display only): while `overlay` is set, drawFreekickV8 draws only the 2D layer over the 3D
 * world (the pass ring, the flight trail, the coach, the drawn line, the HUD, the chips and the finish); the 3D view
 * (src/lib/three/games/freekick3d.ts) draws the stadium, goal, hoop, players and ball.
 */
export const fk8Layer = { overlay: false };

/** The live drawn line (world px), set by the stage while a finger is down; display only. */
export const fk8Stroke: { pts: { x: number; y: number }[]; bendAt: { x: number; y: number } | null; powerPct: number } = { pts: [], bendAt: null, powerPct: 0 };

/** A small seeded hash for the crowd's colours (display only). */
function hash(n: number): number {
  let x = (n | 0) ^ 0x9e3779b9;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
  return (x ^ (x >>> 16)) >>> 0;
}

const P = (cam: CameraMatrices, x: number, y: number, z: number) => fk8Px(cam, x, y, z);

/** Ground points (mm, [x, z]) clipped to in front of the camera (the near plane, 0.6 m), as a polygon or a line. */
function clipGround(cam: CameraMatrices, pts: [number, number][], closed: boolean): [number, number][] {
  const NEAR = 0.6;
  const out: [number, number][] = [];
  const n = pts.length;
  const edges = closed ? n : n - 1;
  const depth = (p: [number, number]) => fk8Depth(cam, p[0], 0, p[1]);
  for (let i = 0; i < edges; i++) {
    const a = pts[i]!;
    const b = pts[(i + 1) % n]!;
    const da = depth(a);
    const db = depth(b);
    if (da >= NEAR) out.push(a);
    if ((da >= NEAR) !== (db >= NEAR)) {
      const t = (NEAR - da) / (db - da);
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
    if (!closed && i === edges - 1 && db >= NEAR) out.push(b);
  }
  return out;
}

function groundQuad(ctx: CanvasRenderingContext2D, cam: CameraMatrices, x0: number, z0: number, x1: number, z1: number, fill: string): void {
  const poly = clipGround(cam, [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], true);
  if (poly.length < 3) return;
  ctx.fillStyle = fill;
  ctx.beginPath();
  poly.forEach(([x, z], i) => {
    const p = P(cam, x, 0, z);
    if (i === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  });
  ctx.closePath();
  ctx.fill();
}

function groundLine(ctx: CanvasRenderingContext2D, cam: CameraMatrices, pts: [number, number][], width = 1.4): void {
  ctx.strokeStyle = FK8_ART.line;
  ctx.lineWidth = width;
  ctx.beginPath();
  // Each segment clipped on its own (a line may leave the view and come back).
  for (let i = 0; i + 1 < pts.length; i++) {
    const seg = clipGround(cam, [pts[i]!, pts[i + 1]!], false);
    if (seg.length < 2) continue;
    const a = P(cam, seg[0]![0], 0, seg[0]![1]);
    const b = P(cam, seg[1]![0], 0, seg[1]![1]);
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
  }
  ctx.stroke();
}

/** The stands, roof and boards behind the goal, and the striped pitch with its lines. */
function drawStadium(ctx: CanvasRenderingContext2D, cam: CameraMatrices, seed: number): void {
  ctx.fillStyle = FK8_ART.night;
  ctx.fillRect(0, 0, FK8_W, fk8View.h);
  // The stand's foot behind the goal (12 m back) and its top (a tall tier): a band across the top of the world.
  const foot = P(cam, 0, 0, -12000).y;
  const top = Math.min(P(cam, 0, 14000, -34000).y, 0);
  const g = ctx.createLinearGradient(0, top, 0, foot);
  g.addColorStop(0, FK8_ART.roof);
  g.addColorStop(0.25, FK8_ART.stand);
  g.addColorStop(1, FK8_ART.standLit);
  ctx.fillStyle = g;
  ctx.fillRect(0, top, FK8_W, foot - top);
  // Two tiers of fans: dots in rows, seeded colours.
  const tierGap = (foot - Math.max(0, top)) * 0.5;
  for (let row = 0; row * 4.2 < foot - 6; row++) {
    const y = foot - 8 - row * 4.2;
    if (Math.abs(y - (foot - tierGap)) < 4) continue;
    for (let col = 0; col < 98; col++) {
      const h = hash(seed * 131 + row * 977 + col);
      const x = col * 4 + (row % 2) * 2 + (h % 3) - 1;
      const pick = h % 7;
      ctx.fillStyle = pick === 0 ? "#E8E2D6" : pick === 1 ? "#C93A44" : pick === 2 ? "#3D5BC9" : pick === 3 ? "#D9B44A" : pick === 4 ? "#8C93A8" : "#4A5170";
      ctx.globalAlpha = 0.55 + ((h >>> 8) % 40) / 100;
      ctx.fillRect(x, y, 2.2, 2.2);
    }
  }
  ctx.globalAlpha = 1;
  // The tier's edge.
  ctx.fillStyle = FK8_ART.roof;
  ctx.fillRect(0, foot - tierGap - 2, FK8_W, 4);
  // LED boards along the stand's foot.
  const bt = P(cam, 0, 900, -11000).y;
  const bb = P(cam, 0, 0, -11000).y;
  ctx.fillStyle = FK8_ART.board;
  ctx.fillRect(0, bt, FK8_W, bb - bt);
  ctx.fillStyle = FK8_ART.boardLit;
  ctx.globalAlpha = 0.35;
  for (let x = 0; x < FK8_W; x += 46) ctx.fillRect(x + 4, bt + 2, 30, Math.max(1, bb - bt - 4));
  ctx.globalAlpha = 1;
  // The pitch: stripes every 4 m from the boards to behind the camera.
  ctx.fillStyle = FK8_ART.pitch;
  ctx.fillRect(0, bb, FK8_W, fk8View.h - bb);
  for (let z = -11000, i = 0; z < 60000; z += 4000, i++) groundQuad(ctx, cam, -60000, z, 60000, z + 4000, i % 2 ? FK8_ART.pitch : FK8_ART.pitchDark);
  // Lines: the goal line, the six-yard box, the area, the spot and the D.
  groundLine(ctx, cam, [[-40000, 0], [40000, 0]]);
  groundLine(ctx, cam, [[-9160, 0], [-9160, 5500], [9160, 5500], [9160, 0]]);
  groundLine(ctx, cam, [[-20160, 0], [-20160, 16500], [20160, 16500], [20160, 0]]);
  const arc: [number, number][] = [];
  for (let a = -53; a <= 53; a += 4) arc.push([Math.sin((a * Math.PI) / 180) * 9150, 11000 + Math.cos((a * Math.PI) / 180) * 9150]);
  groundLine(ctx, cam, arc.filter(([, z]) => z >= 16500));
}

/** The goal: posts, bar and net. */
function drawGoal(ctx: CanvasRenderingContext2D, cam: CameraMatrices): void {
  // The net: a grid from the frame back 2 m.
  ctx.strokeStyle = FK8_ART.net;
  ctx.lineWidth = 0.6;
  for (let x = -FK8_GOAL_HALF_W; x <= FK8_GOAL_HALF_W; x += 300) {
    const a = P(cam, x, FK8_GOAL_H, -1000);
    const b = P(cam, x, 0, -2000);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  for (let y = 0; y <= FK8_GOAL_H; y += 300) {
    const z = -2000 + (y / FK8_GOAL_H) * 1000;
    const a = P(cam, -FK8_GOAL_HALF_W, y, z);
    const b = P(cam, FK8_GOAL_HALF_W, y, z);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  const ppm = fk8PxPerMetre(cam, 0, 1200, 0);
  ctx.strokeStyle = FK8_ART.post;
  ctx.lineWidth = Math.max(2, 0.12 * ppm);
  ctx.lineCap = "round";
  const l0 = P(cam, -FK8_GOAL_HALF_W - 60, 0, 0);
  const l1 = P(cam, -FK8_GOAL_HALF_W - 60, FK8_GOAL_H + 60, 0);
  const r1 = P(cam, FK8_GOAL_HALF_W + 60, FK8_GOAL_H + 60, 0);
  const r0 = P(cam, FK8_GOAL_HALF_W + 60, 0, 0);
  ctx.beginPath();
  ctx.moveTo(l0.x, l0.y);
  ctx.lineTo(l1.x, l1.y);
  ctx.lineTo(r1.x, r1.y);
  ctx.lineTo(r0.x, r0.y);
  ctx.stroke();
  ctx.lineCap = "butt";
}

/** The hoop's two rim strokes for a hole of `r` px: each stroke's inner edge on the hole (radius − width ÷ 2 = r). */
export function fk8HoopRim(r: number): { colour: "deep" | "gold"; radius: number; width: number }[] {
  const deep = Math.max(2.5, r * 0.2);
  const gold = Math.max(1.6, r * 0.12);
  return [
    { colour: "deep", radius: r + deep / 2, width: deep },
    { colour: "gold", radius: r + gold / 2, width: gold },
  ];
}

/** The gold hoop in its top corner (the sim's radius), with its studs and a faint veil. */
function drawHoop(ctx: CanvasRenderingContext2D, cam: CameraMatrices, k: Fk8Kick, flare: number): void {
  const h = fk8Hoop(k);
  const c = P(cam, h.x, h.y, 0);
  const ppm = fk8PxPerMetre(cam, h.x, h.y, 0);
  const r = (h.r / 1000) * ppm;
  ctx.save();
  const glow = ctx.createRadialGradient(c.x, c.y, r * 0.2, c.x, c.y, r * (1.8 + flare));
  glow.addColorStop(0, `rgba(244,197,66,${0.18 + 0.4 * flare})`);
  glow.addColorStop(1, "rgba(244,197,66,0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(c.x, c.y, r * (1.8 + flare), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(244,197,66,0.12)";
  ctx.beginPath();
  ctx.arc(c.x, c.y, r, 0, Math.PI * 2);
  ctx.fill();
  // The rim sits outside the hole: its inner edge is the sim's radius (the bounds rule), studs on its outer edge.
  for (const ring of fk8HoopRim(r)) {
    ctx.strokeStyle = ring.colour === "deep" ? FK8_ART.goldDeep : FK8_ART.gold;
    ctx.lineWidth = ring.width;
    ctx.beginPath();
    ctx.arc(c.x, c.y, ring.radius, 0, Math.PI * 2);
    ctx.stroke();
  }
  const outer = r + Math.max(2.5, r * 0.2);
  ctx.fillStyle = "#FFF1C2";
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(c.x + Math.cos(a) * outer, c.y + Math.sin(a) * outer, Math.max(1, r * 0.06), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * freekickRev 9's two corner targets, drawn plainly (the look is a later visual review): a thin ring in each upper
 * corner whose inner edge is the sim's radius, and a faint fill that brightens on the corner a goal went into.
 */
function drawCorners(ctx: CanvasRenderingContext2D, cam: CameraMatrices, k: Fk8Kick, hit: number): void {
  for (const side of [-1, 1]) {
    const h = fk8Hoop(k, side);
    const c = P(cam, h.x, h.y, 0);
    const r = (h.r / 1000) * fk8PxPerMetre(cam, h.x, h.y, 0);
    ctx.fillStyle = hit === side ? "rgba(244,197,66,0.45)" : "rgba(244,197,66,0.1)"; // design-lint-ignore: game art (the corner target)
    ctx.beginPath();
    ctx.arc(c.x, c.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = FK8_ART.gold;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(c.x, c.y, r + 0.6, 0, Math.PI * 2);
    ctx.stroke();
  }
}

/** A player standing at (x, z) mm, feet `lift` mm up: shirt, shorts, socks, head. `w` mm across. */
/** A player's drawn box on the world (px): `w` mm across at his middle, from his feet to `h` mm up (display only). */
export function fk8PlayerBox(cam: CameraMatrices, x: number, z: number, lift: number, w: number, h: number): { left: number; top: number; right: number; bottom: number; footX: number } {
  const foot = P(cam, x, lift, z);
  const head = P(cam, x, lift + h, z);
  const ppm = fk8PxPerMetre(cam, x, lift + h / 2, z);
  const W = (w / 1000) * ppm;
  return { left: foot.x - W / 2, top: head.y, right: foot.x + W / 2, bottom: foot.y, footX: foot.x };
}

function drawPlayer(ctx: CanvasRenderingContext2D, cam: CameraMatrices, x: number, z: number, lift: number, w: number, h: number, shirt: string, shirtDark: string, shorts: string, stripes = false): void {
  const box = fk8PlayerBox(cam, x, z, lift, w, h);
  const foot = { x: box.footX, y: box.bottom };
  const W = box.right - box.left;
  const H = box.bottom - box.top;
  const left = box.left;
  const top = box.top;
  // Legs and socks.
  ctx.fillStyle = shorts;
  ctx.fillRect(left + W * 0.16, top + H * 0.56, W * 0.28, H * 0.44);
  ctx.fillRect(left + W * 0.56, top + H * 0.56, W * 0.28, H * 0.44);
  ctx.fillStyle = shirt;
  ctx.fillRect(left + W * 0.16, top + H * 0.82, W * 0.28, H * 0.1);
  ctx.fillRect(left + W * 0.56, top + H * 0.82, W * 0.28, H * 0.1);
  // Shorts.
  ctx.fillStyle = shorts;
  ctx.fillRect(left + W * 0.12, top + H * 0.46, W * 0.76, H * 0.14);
  // Shirt.
  ctx.fillStyle = shirt;
  ctx.beginPath();
  ctx.roundRect(left, top + H * 0.16, W, H * 0.32, Math.max(1, W * 0.18));
  ctx.fill();
  if (stripes) {
    ctx.fillStyle = "rgba(255,255,255,0.55)";
    ctx.fillRect(left + W * 0.42, top + H * 0.16, W * 0.16, H * 0.32);
  }
  ctx.fillStyle = shirtDark;
  ctx.fillRect(left, top + H * 0.42, W, H * 0.06);
  // Head.
  ctx.fillStyle = FK8_ART.skin;
  ctx.beginPath();
  ctx.arc(foot.x, top + H * 0.08, Math.max(1.2, W * 0.24), 0, Math.PI * 2);
  ctx.fill();
}

/** The wall, shoulder to shoulder (520 mm wide at 550 mm), lifted by the jump; rings on the turf under jumpers. */
/** The wall's men (mm), shoulder to shoulder along the wall's line. */
export function fk8WallMen(k: Fk8Kick): { x: number; z: number }[] {
  const n = k.wallN;
  const men: { x: number; z: number }[] = [];
  for (let i = 0; i < n; i++) {
    const off = Math.round((i - (n - 1) / 2) * FK8_WALL_SPACING);
    men.push({ x: k.wx + Math.trunc((off * k.ux) / 1000), z: k.wz + Math.trunc((off * k.uz) / 1000) });
  }
  return men;
}

/** The drawn wall man's width and the runner's and defender's sizes (mm). */
export const FK8_MAN_W = 520;
export const FK8_RUNNER_H = 1820;

/**
 * The short pass's runner (mm) as drawn: in from his own side (away from the wall), beside the ball once it is struck.
 * Comebacks build 2's fix (design.md "Signed off"): he comes in from the open side and behind the strike point, so he
 * never stands in front of a wall man on the screen (freekick-v8-check measures it on every dealt kick).
 */
export function fk8RunnerSpot(s: Fk8State): { x: number; z: number } {
  const k = fk8KickOf(s);
  const L = fk8Settings(s.level, s.freekickRev);
  const sp = fk8StrikePoint(s);
  const meet = fk8MeetTick(s);
  const run = meet > 0 && s.phase === FK8_AIM ? Math.max(0, Math.min(1, 1 - (meet - s.tick) / (L.ring + FK8_SQUARE))) : 1;
  const side = k.px < k.bx ? -1 : 1;
  return { x: sp.x + side * Math.round((1 - run) * 3000) + side * 600, z: sp.z + Math.round((1 - run) * 2000) + 150 };
}

function drawWall(ctx: CanvasRenderingContext2D, cam: CameraMatrices, k: Fk8Kick, lift: number): void {
  const players = fk8WallMen(k).map((m) => ({ ...m, depth: P(cam, m.x, 0, m.z).depth }));
  players.sort((a, b) => b.depth - a.depth);
  for (const p of players) {
    if (lift > 0) {
      const c = P(cam, p.x, 0, p.z);
      const ppm = fk8PxPerMetre(cam, p.x, 0, p.z);
      ctx.strokeStyle = k.jump === 2 ? FK8_ART.orange : FK8_ART.cyan;
      ctx.lineWidth = 1.5;
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, (0.3 + lift / 1200) * ppm, (0.3 + lift / 1200) * ppm * 0.28, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    drawPlayer(ctx, cam, p.x, p.z, lift, 520, FK8_WALL_H, FK8_ART.shirt, FK8_ART.shirtDark, FK8_ART.shorts, true);
  }
}

/** The keeper at x (mm), his gloves at his low reach either side. */
function drawKeeper(ctx: CanvasRenderingContext2D, cam: CameraMatrices, x: number, ghost: number | null, lean: number): void {
  const z = 400;
  if (ghost !== null) {
    // The read: a cyan ghost of the dive he expects, an arrow, a lit wedge on the turf.
    ctx.save();
    ctx.globalAlpha = 0.45;
    const g0 = P(cam, ghost, 1100, z);
    const ppm = fk8PxPerMetre(cam, ghost, 1100, z);
    ctx.fillStyle = FK8_ART.cyan;
    ctx.translate(g0.x, g0.y);
    ctx.rotate(Math.sign(ghost) * 1.15);
    ctx.beginPath();
    ctx.roundRect(-0.25 * ppm, -0.95 * ppm, 0.5 * ppm, 1.9 * ppm, 0.2 * ppm);
    ctx.fill();
    ctx.restore();
    const base = P(cam, x, 0, z);
    const tip = P(cam, ghost, 0, z);
    ctx.save();
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = FK8_ART.cyan;
    ctx.beginPath();
    ctx.moveTo(base.x, base.y);
    ctx.lineTo(tip.x, tip.y - 4);
    ctx.lineTo(tip.x, tip.y + 4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  const foot = P(cam, x, 0, z);
  const ppm = fk8PxPerMetre(cam, x, 900, z);
  const shoulder = P(cam, x, 1450, z);
  // Arms out to the gloves at his reach (the sim's save line), leaning `lean` (−1…1) as he goes.
  const reach = (FK8_REACH_LOW / 1000) * ppm;
  ctx.strokeStyle = FK8_ART.keeper;
  ctx.lineWidth = Math.max(2, 0.14 * ppm);
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(shoulder.x - reach, shoulder.y + lean * 6 - 2);
  ctx.lineTo(shoulder.x + reach, shoulder.y - lean * 6 - 2);
  ctx.stroke();
  ctx.lineCap = "butt";
  ctx.fillStyle = FK8_ART.keeperDark;
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(shoulder.x + s * reach, shoulder.y - s * lean * 6 - 2, Math.max(1.6, 0.1 * ppm), 0, Math.PI * 2);
    ctx.fill();
  }
  drawPlayer(ctx, cam, x, z, 0, 520, 1880, FK8_ART.keeper, FK8_ART.keeperDark, "#1B1F2A");
  void foot;
}

/** freekickRev 10's players in 2D: a limb a line, round-ended, from the same joints as the 3D view (metres). */
export const FK10_LIMBS: readonly [Fk10Joint, Fk10Joint, number, "shirt" | "shorts" | "sock" | "skin"][] = [
  ["hipL", "kneeL", 0.17, "shorts"], ["kneeL", "footL", 0.14, "sock"], ["hipR", "kneeR", 0.17, "shorts"], ["kneeR", "footR", 0.14, "sock"], ["hipL", "hipR", 0.24, "shorts"],
  ["pelvis", "chest", 0.34, "shirt"], ["shL", "shR", 0.17, "shirt"], ["shL", "elL", 0.13, "shirt"], ["elL", "haL", 0.11, "skin"], ["shR", "elR", 0.13, "shirt"], ["elR", "haR", 0.11, "skin"],
];
function drawJoints(ctx: CanvasRenderingContext2D, cam: CameraMatrices, j: Fk10Joints, colours: { shirt: string; shorts: string; sock: string; skin: string; glove?: string; number?: string; back?: boolean }): void {
  const at = (k: Fk10Joint) => P(cam, j[k][0] * 1000, j[k][1] * 1000, j[k][2] * 1000);
  const ppm = fk8PxPerMetre(cam, j.chest[0] * 1000, j.chest[1] * 1000, j.chest[2] * 1000);
  const foot = P(cam, ((j.footL[0] + j.footR[0]) / 2) * 1000, 0, ((j.footL[2] + j.footR[2]) / 2) * 1000);
  ctx.fillStyle = FK8_ART.shadow;
  ctx.beginPath();
  ctx.ellipse(foot.x, foot.y, 0.34 * ppm, 0.1 * ppm, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineCap = "round";
  for (const [a, b, w, part] of FK10_LIMBS) {
    const p = at(a);
    const q = at(b);
    ctx.strokeStyle = colours[part];
    ctx.lineWidth = Math.max(1.5, w * ppm);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(q.x, q.y);
    ctx.stroke();
  }
  ctx.fillStyle = "#0E1016"; // design-lint-ignore: game art (boots)
  for (const k of ["footL", "footR"] as const) {
    const p = at(k);
    ctx.beginPath();
    ctx.arc(p.x, p.y, Math.max(1.5, 0.08 * ppm), 0, Math.PI * 2);
    ctx.fill();
  }
  if (colours.glove) {
    ctx.fillStyle = colours.glove;
    for (const k of ["haL", "haR"] as const) {
      const p = at(k);
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(2, 0.09 * ppm), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const head = at("head");
  ctx.fillStyle = colours.back ? "#1A120C" : colours.skin; // design-lint-ignore: game art (hair, seen from behind)
  ctx.beginPath();
  ctx.arc(head.x, head.y, Math.max(2, 0.12 * ppm), 0, Math.PI * 2);
  ctx.fill();
  if (colours.number) {
    const a = at("pelvis");
    const b = at("chest");
    ctx.save();
    ctx.translate((a.x + b.x * 2) / 3, (a.y + b.y * 2) / 3);
    ctx.rotate(Math.atan2(b.x - a.x, a.y - b.y));
    ctx.fillStyle = FK8_ART.gold;
    ctx.font = `900 ${Math.round(0.22 * ppm)}px Archivo, system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(colours.number, 0, 0);
    ctx.restore();
  }
  ctx.lineCap = "butt";
}

/** The player's own football for this draw (the wave 2 skins; display only): set by drawFreekickV8 for its length. */
let fk8Ball: { art: BallArt; spin: number } | null = null;

function drawBall(ctx: CanvasRenderingContext2D, cam: CameraMatrices, x: number, y: number, z: number): void {
  const sh = P(cam, x, 0, z);
  const c = P(cam, x, y, z);
  const r = Math.max(2, (FK8_BALL_R / 1000) * fk8PxPerMetre(cam, x, y, z));
  ctx.fillStyle = FK8_ART.shadow;
  ctx.beginPath();
  ctx.ellipse(sh.x, sh.y, r, r * 0.35, 0, 0, Math.PI * 2);
  ctx.fill();
  if (fk8Ball) {
    // The same circle, in its skin.
    paintBallArt(ctx, fk8Ball.art, c.x, c.y, r, fk8Ball.spin);
    return;
  }
  ctx.fillStyle = FK8_ART.ball;
  ctx.beginPath();
  ctx.arc(c.x, c.y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = FK8_ART.ballDark;
  ctx.beginPath();
  ctx.arc(c.x - r * 0.15, c.y - r * 0.1, r * 0.32, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(0,0,0,0.25)";
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.arc(c.x, c.y, r, 0, Math.PI * 2);
  ctx.stroke();
}

function chip(ctx: CanvasRenderingContext2D, x: number, y: number, text: string, accent?: { text: string; colour: string }, align: "left" | "center" | "right" = "center"): void {
  ctx.font = "700 11px Archivo, system-ui, sans-serif";
  const w1 = ctx.measureText(text).width;
  const w2 = accent ? ctx.measureText(` ${accent.text}`).width : 0;
  const w = w1 + w2 + 16;
  // Kept whole on the world (Joe's rule: no label is cut): 6 px from either edge.
  const left = Math.max(6, Math.min(FK8_W - 6 - w, align === "center" ? x - w / 2 : align === "right" ? x - w : x));
  ctx.fillStyle = FK8_ART.chip;
  ctx.beginPath();
  ctx.roundRect(left, y - 10, w, 20, 10);
  ctx.fill();
  ctx.fillStyle = FK8_ART.chipText;
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.fillText(text, left + 8, y + 0.5);
  if (accent) {
    ctx.fillStyle = accent.colour;
    ctx.fillText(` ${accent.text}`, left + 8 + w1, y + 0.5);
  }
}

/** The strip at the top: the kick, a dot for each kick (gold goal, red miss, dim to come) and the goals. */
function drawHud(ctx: CanvasRenderingContext2D, s: Fk8State): void {
  const k = Math.min(s.k + 1, FK8_KICKS);
  ctx.fillStyle = FK8_ART.chip;
  ctx.beginPath();
  ctx.roundRect(8, 8, FK8_W - 16, 24, 12);
  ctx.fill();
  ctx.font = "700 11px Archivo, system-ui, sans-serif";
  ctx.textBaseline = "middle";
  ctx.fillStyle = FK8_ART.chipText;
  ctx.textAlign = "left";
  ctx.fillText(`Kick ${k} of ${FK8_KICKS}`, 18, 20.5);
  ctx.textAlign = "right";
  ctx.fillText(`Goals ${s.goals}`, FK8_W - 18, 20.5);
  for (let i = 0; i < FK8_KICKS; i++) {
    const o = s.outs[i] ?? -1;
    const x = 118 + i * 14.5;
    ctx.fillStyle = o === FK8_OUT_GOAL ? ((s.flags[i] ?? 0) & 1 ? FK8_ART.gold : "#FFFFFF") : o >= 0 ? FK8_ART.red : i === s.k ? "rgba(255,255,255,0.75)" : "rgba(255,255,255,0.25)";
    ctx.beginPath();
    ctx.arc(x, 20.5, 3.6, 0, Math.PI * 2);
    ctx.fill();
  }
}

const OUT_WORD: Record<number, string> = {
  [FK8_OUT_GOAL]: "Goal!",
  [FK8_OUT_SAVED]: "Saved",
  [FK8_OUT_WALL]: "Off the wall",
  [FK8_OUT_WIDE]: "Wide",
  [FK8_OUT_SHORT]: "Short",
  [FK8_OUT_MISTIMED]: "Mistimed",
};

const NUM_WORD = ["none", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];

function bigWord(ctx: CanvasRenderingContext2D, word: string, line: string, colour: string, y: number): void {
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.font = "italic 900 44px Archivo, system-ui, sans-serif";
  ctx.lineWidth = 6;
  ctx.strokeStyle = "rgba(20,8,2,0.75)";
  ctx.strokeText(word, FK8_W / 2, y);
  ctx.fillStyle = colour;
  ctx.fillText(word, FK8_W / 2, y);
  ctx.font = "700 13px Archivo, system-ui, sans-serif";
  ctx.lineWidth = 4;
  ctx.strokeText(line, FK8_W / 2, y + 22);
  ctx.fillStyle = "#FFFFFF";
  ctx.fillText(line, FK8_W / 2, y + 22);
  ctx.restore();
}

/** The first kick's coach: a dotted curl from the ball round the wall's end into the hoop, and a dark card. */
function drawCoach(ctx: CanvasRenderingContext2D, cam: CameraMatrices, k: Fk8Kick): void {
  const h = fk8Hoop(k);
  const a = P(cam, k.bx, FK8_BALL_R, k.bz);
  const e = P(cam, h.x, h.y, 0);
  // A bulge out past the wall's end, on the hoop's side.
  const mx = (a.x + e.x) / 2 + Math.sign(h.x || 1) * 60;
  const my = (a.y + e.y) / 2;
  ctx.save();
  ctx.setLineDash([3, 6]);
  ctx.lineCap = "round";
  ctx.strokeStyle = "rgba(255,255,255,0.9)";
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.quadraticCurveTo(mx, my, e.x, e.y + 14);
  ctx.stroke();
  ctx.setLineDash([]);
  // The finger ring on the ball.
  ctx.strokeStyle = "rgba(255,255,255,0.85)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(a.x, a.y, 16, 0, Math.PI * 2);
  ctx.stroke();
  // The card.
  const cw = 250;
  const ch = 64;
  const cx = FK8_W / 2 - cw / 2;
  const cy = Math.round(a.y - 150);
  ctx.fillStyle = "rgba(14,17,24,0.88)";
  ctx.beginPath();
  ctx.roundRect(cx, cy, cw, ch, 10);
  ctx.fill();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "700 12px Archivo, system-ui, sans-serif";
  ctx.fillText("Draw your shot", FK8_W / 2, cy + 16);
  ctx.font = "500 10.5px Archivo, system-ui, sans-serif";
  ctx.fillText("Start on the ball. The line is the path: bend it to", FK8_W / 2, cy + 34);
  ctx.fillText("curl, make it longer to hit it harder.", FK8_W / 2, cy + 49);
  ctx.restore();
}

/** Whether a finger is on the ball (set by the stage; display only). */
export const fk10Touch = { on: false };

/**
 * freekickRev 10's count (looks build, December 2026): ten lamps along the stand's roof. White a goal, gold a top corner,
 * dark a miss, ringed white the kick to come. The 3D view hangs the same ten at the same places on its own roof.
 */
export const FK10_LAMPS = { pitch: 34.5, r: 12.5 } as const;
/** The row's middle, down from the top of the 390-wide world: lower on a short screen, where the floodlights show over it. */
export const fk10LampY = (h: number): number => 30 + Math.max(0, Math.min(13, (792 - h) * 0.085));
function drawLamps10(ctx: CanvasRenderingContext2D, s: Fk8State, dim: number): void {
  const settled = s.phase === FK8_SETTLE || s.phase === FK8_OVER;
  const y = fk10LampY(fk8View.h);
  ctx.fillStyle = "#0D1733"; // design-lint-ignore: game art (the roof's lip)
  ctx.fillRect(0, y - 22, FK8_W, 46);
  ctx.fillStyle = "#2BA5CC"; // design-lint-ignore: game art (the roof's light lines)
  ctx.globalAlpha = 1 - 0.6 * dim;
  ctx.fillRect(0, y - 22, FK8_W, 2);
  ctx.fillRect(0, y + 22, FK8_W, 2);
  for (let i = 0; i < FK8_KICKS; i++) {
    const o = s.outs[i] ?? -1;
    const goal = o === FK8_OUT_GOAL;
    const gold = ((s.flags[i] ?? 0) & 1) === 1;
    const next = i === s.k && !settled;
    const x = FK8_W / 2 + (i - (FK8_KICKS - 1) / 2) * FK10_LAMPS.pitch;
    ctx.globalAlpha = 1 - 0.55 * dim;
    if (goal) {
      const g = ctx.createRadialGradient(x, y, 4, x, y, 26);
      g.addColorStop(0, gold ? "rgba(255,181,46,0.75)" : "rgba(255,255,255,0.6)");
      g.addColorStop(1, gold ? "rgba(255,181,46,0)" : "rgba(255,255,255,0)");
      ctx.fillStyle = g;
      ctx.fillRect(x - 26, y - 26, 52, 52);
    }
    ctx.fillStyle = goal ? (gold ? "#FFE052" : "#FFFFFF") : o >= 0 ? "#26314F" : "#16203F"; // design-lint-ignore: game art (the kick lamps)
    ctx.strokeStyle = next ? "#FFFFFF" : goal ? "rgba(255,255,255,0.9)" : o >= 0 ? "#1D2746" : "#5A6C9C"; // design-lint-ignore: game art (the kick lamps)
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, FK10_LAMPS.r - 1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

/** Two gold pennants over the back of the net fly the wind, further out the harder it blows (none on a still night). */
function drawPennants10(ctx: CanvasRenderingContext2D, cam: CameraMatrices, wind: number, tick: number): void {
  if (!wind) return;
  const w = Math.min(1, Math.abs(wind) / 450);
  const dir = wind < 0 ? -1 : 1;
  for (const side of [-1, 1]) {
    const x = side * FK8_GOAL_HALF_W * 0.72;
    const foot = P(cam, x, FK8_GOAL_H, -3200);
    const top = P(cam, x, FK8_GOAL_H + 2050, -3200);
    const m = fk8PxPerMetre(cam, x, FK8_GOAL_H, -3200);
    const out = dir * 1.1 * (0.45 + 0.55 * w) * m;
    const sag = 0.3 * (1 - w) * m + Math.sin(tick / (9 - 5 * w)) * 0.06 * m;
    ctx.strokeStyle = "#F2F4F8"; // design-lint-ignore: game art (wind pennants)
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(foot.x, foot.y);
    ctx.lineTo(top.x, top.y);
    ctx.stroke();
    ctx.fillStyle = "#E3B04B"; // design-lint-ignore: game art (wind pennants)
    ctx.beginPath();
    ctx.moveTo(top.x, top.y);
    ctx.quadraticCurveTo(top.x + out / 2, top.y - 0.05 * m + sag / 2, top.x + out, top.y + 0.14 * m + sag);
    ctx.lineTo(top.x + out, top.y + 0.46 * m + sag);
    ctx.quadraticCurveTo(top.x + out / 2, top.y + 0.6 * m + sag / 2, top.x, top.y + 0.6 * m);
    ctx.fill();
  }
}

/** The world for a state (display only). */
/**
 * Where the players and the ball stand this frame (mm; display only): the one place both the 2D renderer and the 3D
 * view (src/lib/three/games/freekick3d.ts) read them from, so the two draw the same scene.
 */
export interface Fk8Pose {
  /** Ticks since the strike (0 before it). */
  t: number;
  /** The keeper's start, his place now (x, mm), whether he reads, his ghost's x (or null) and his lean (−1…1). */
  k0: number;
  kx: number;
  reads: boolean;
  ghost: number | null;
  lean: number;
  /** The wall's lift (mm). */
  lift: number;
  /** The short pass's runner and (Expert) defender, or null. */
  runner: { x: number; z: number } | null;
  defender: { x: number; z: number } | null;
  /** The ball's centre (mm). */
  ball: { x: number; y: number; z: number };
}

export function fk8Pose(s: Readonly<Fk8State>): Fk8Pose {
  const k = fk8KickOf(s as Fk8State);
  const L = fk8Settings(s.level, s.freekickRev);
  const t = s.shot || s.fly ? s.tick - s.kickTick : 0;
  // The keeper: before the strike at his start (leaning toward your last goals), then sliding toward the ball.
  const k0 = s.fly ? s.fly.k0 : s.res ? s.res.k0 : fk8KeeperStart(s.level, s.sides, s.freekickRev);
  const ten = s.freekickRev >= FREEKICK_REV_10;
  const kx = ten ? k0 : s.res && s.shot ? fk8KeeperAt(s.level, s.shot, k0, Math.min(t, s.res.endT), s.freekickRev) : k0;
  const reads = L.reads > 0 && s.sides.length > 0 && k0 !== 0;
  const ghost = reads && s.phase === FK8_AIM ? Math.sign(k0) * 2600 : null;
  const lean = s.shot ? Math.max(-1, Math.min(1, (kx - k0) / 1500)) : k.feint && ghost !== null ? -Math.sign(k0) * 0.6 : 0;
  const lift = (s.shot || s.fly) && (s.phase === FK8_FLIGHT || s.phase === FK8_SETTLE) ? fk8WallLift(k, t, s.freekickRev) : 0;
  let runner: Fk8Pose["runner"] = null;
  let defender: Fk8Pose["defender"] = null;
  const sp = fk8StrikePoint(s as Fk8State);
  if (s.mode === 1) {
    const meet = fk8MeetTick(s as Fk8State);
    const run = meet > 0 && s.phase === FK8_AIM ? Math.max(0, Math.min(1, 1 - (meet - s.tick) / (L.ring + FK8_SQUARE))) : 1;
    if (!ten) runner = fk8RunnerSpot(s as Fk8State);
    if (L.defender && s.phase === FK8_AIM) defender = { x: k.wx + Math.round((sp.x - k.wx) * (0.35 + 0.5 * run)), z: k.wz + Math.round((sp.z - k.wz) * (0.35 + 0.5 * run)) };
  }
  let ball: Fk8Pose["ball"];
  if (s.fly) ball = { x: s.fly.x / 256, y: s.fly.y / 256, z: s.fly.z / 256 };
  else if (s.shot && t > 0) {
    const b = fk8BallAt(s.shot, Math.min(t, s.res?.endT ?? s.shot.T));
    ball = { x: b.x, y: b.y, z: b.z };
  } else {
    let bx = k.bx;
    let bz = k.bz;
    if (s.mode === 1 && s.passAt >= 0) {
      const f = Math.max(0, Math.min(1, (s.tick - s.passAt) / FK8_SQUARE));
      bx = Math.round(k.bx + (k.px - k.bx) * f);
      bz = Math.round(k.bz + (k.pz - k.bz) * f);
    }
    ball = { x: bx, y: FK8_BALL_R, z: bz };
  }
  return { t, k0, kx, reads, ghost, lean, lift, runner, defender, ball };
}

export function drawFreekickV8(ctx: CanvasRenderingContext2D, s: Fk8State, size?: CanvasSize, nowMs = 0, look: GameLook = NO_LOOK): void {
  const art = freekickBallArt(look);
  fk8Ball = art ? { art, spin: s.fly ? (s.tick - s.kickTick) * s.fly.spin * 0.0006 : 0 } : null;
  try {
    drawFreekickV8Looked(ctx, s, size, nowMs);
  } finally {
    fk8Ball = null;
  }
}

function drawFreekickV8Looked(ctx: CanvasRenderingContext2D, s: Fk8State, size: CanvasSize | undefined, nowMs: number): void {
  ctx.save();
  // The world is 390 wide and as tall as the canvas allows (the stage fills its slot; display only).
  if (size && size.width > 0 && size.height > 0) {
    const scale = size.width / FK8_W;
    ctx.scale(scale, scale);
    fk8View.h = size.height / scale;
  }
  const k = fk8KickOf(s);
  const cam = fk8Camera(s);
  const L = fk8Settings(s.level, s.freekickRev);
  let world = !fk8Layer.overlay;
  if (world && s.freekickRev >= FREEKICK_REV_10) {
    // The signed stadium in pictures of its own 3D people; until they have arrived, the code's own figures below.
    // freekickRev 11: the push toward the goal as it flies, the lamps held where they are (none for reduced motion).
    const push = s.freekickRev >= FREEKICK_REV_11 && !reducedMotion() ? fk11Zoom(s) : null;
    ctx.save();
    if (push) {
      ctx.translate(push.x * (1 - push.k) + push.dx, push.y * (1 - push.k) + push.dy);
      ctx.scale(push.k, push.k);
    }
    const painted = drawFreekick10Flat(ctx, s, {
      pose: fk8Pose(s), men: fk8WallMen(k), end: fk8End(nowMs), nowMs, lampY: fk10LampY(fk8View.h),
      ground: (g, x0, z0, x1, z1, fill) => groundQuad(g, cam, x0, z0, x1, z1, fill),
      line: (g, pts, width) => groundLine(g, cam, pts, width),
      pennants: () => drawPennants10(ctx, cam, k.wind, s.tick),
      lamps: (dim) => {
        if (push) {
          ctx.scale(1 / push.k, 1 / push.k);
          ctx.translate(-push.x * (1 - push.k) - push.dx, -push.y * (1 - push.k) - push.dy);
        }
        drawLamps10(ctx, s, dim);
      },
    });
    ctx.restore();
    if (painted) world = false;
  }
  if (world) drawStadium(ctx, cam, s.seed + Math.min(s.k, 9));
  if (world && s.freekickRev >= FREEKICK_REV_10) drawPennants10(ctx, cam, k.wind, s.tick);
  if (world) drawGoal(ctx, cam);
  const settled = s.phase === FK8_SETTLE || s.phase === FK8_OVER;
  const lastOut = s.outs[Math.min(s.k, FK8_KICKS - 1)] ?? -1;
  const lastFlags = s.flags[Math.min(s.k, FK8_KICKS - 1)] ?? 0;
  const flare = settled && lastOut === FK8_OUT_GOAL && lastFlags & 1 ? 1 : 0;
  if (world) {
    if (k.both) drawCorners(ctx, cam, k, flare ? ((s.at[Math.min(s.k, FK8_KICKS - 1) * 2] ?? 0) >= 0 ? 1 : -1) : 0);
    else drawHoop(ctx, cam, k, flare);
  }
  const pose = fk8Pose(s);
  const { t, k0, kx, reads, ghost, lean } = pose;
  // Draw far to near: keeper, wall, runner, ball.
  const ten = s.freekickRev >= FREEKICK_REV_10;
  if (world && ten) drawJoints(ctx, cam, fk10KeeperJoints(s), { shirt: FK8_ART.keeper, shorts: "#1B1F2A", sock: FK8_ART.keeper, skin: FK8_ART.keeper, glove: "#F2F2F2" }); // design-lint-ignore: game art (the keeper's kit)
  else if (world) drawKeeper(ctx, cam, kx, ghost, lean);
  // Struck past the wall (or into the goal), the ball is behind it.
  const farBall = ten && !!s.fly && s.fly.past === 1 && s.fly.out !== FK8_OUT_WALL;
  if (world && farBall) drawBall(ctx, cam, pose.ball.x, pose.ball.y, pose.ball.z);
  const lift = pose.lift;
  if (world) drawWall(ctx, cam, k, lift);
  // The pass: the gold ring closing on the runner's meeting spot; the runner (and on Expert the defender) running in.
  const meet = fk8MeetTick(s);
  const sp = fk8StrikePoint(s);
  if (s.mode === 1) {
    const share = fk8RingShare(s);
    if (share !== null && (world || !ten)) {
      const c = P(cam, sp.x, 0, sp.z);
      const ppm = fk8PxPerMetre(cam, sp.x, 0, sp.z);
      const r = (0.45 + 2.2 * share) * ppm;
      ctx.strokeStyle = FK8_ART.gold;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, r, r * 0.3, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = "rgba(244,197,66,0.4)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, 0.45 * ppm, 0.45 * ppm * 0.3, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    // The runner comes in from his own side (away from the wall), and stands beside the ball once it is struck.
    if (pose.defender && world) drawPlayer(ctx, cam, pose.defender.x, pose.defender.z, 0, 520, 1850, FK8_ART.shirt, FK8_ART.shirtDark, FK8_ART.shorts, true);
    if (pose.runner && world) drawPlayer(ctx, cam, pose.runner.x, pose.runner.z, 0, FK8_MAN_W, FK8_RUNNER_H, FK8_ART.runner, FK8_ART.runnerLight, FK8_ART.runner);
  }
  if (ten) {
    // The ball's trace, from the strike; then the ball, and the number 10 nearest.
    const way = fk10Trace(s);
    if (world && way.length > 1) {
      ctx.lineCap = "round";
      ctx.strokeStyle = "#FFFFFF"; // design-lint-ignore: game art (the ball's trace)
      const fade = s.phase === FK8_SETTLE ? Math.max(0, 1 - (s.tick - s.phaseTick) / 30) : 1;
      for (let i = 1; i < way.length; i++) {
        const a = P(cam, way[i - 1]!.x, way[i - 1]!.y, way[i - 1]!.z);
        const b = P(cam, way[i]!.x, way[i]!.y, way[i]!.z);
        ctx.globalAlpha = 0.75 * fade * Math.max(0.15, 1 - (way.length - i) / 40);
        ctx.lineWidth = Math.max(1.2, 0.06 * fk8PxPerMetre(cam, way[i]!.x, way[i]!.y, way[i]!.z));
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.lineCap = "butt";
    }
    if (world && !farBall) drawBall(ctx, cam, pose.ball.x, pose.ball.y, pose.ball.z);
    if (world && s.phase !== FK8_OVER) drawJoints(ctx, cam, fk10Hero(s), { shirt: FK8_ART.runner, shorts: FK8_ART.runner, sock: FK8_ART.runnerLight, skin: FK8_ART.skin, number: "10", back: true });
    // The finger on the ball: a ring round it, on the tick it lands.
    if (s.freekickRev >= FREEKICK_REV_11) {
      drawFk11Hits(ctx, cam, s);
      drawFk11Aim(ctx, cam, s);
    }
    else if (s.phase === FK8_AIM && fk10Touch.on) {
      const c = P(cam, pose.ball.x, pose.ball.y, pose.ball.z);
      ctx.strokeStyle = "rgba(255,255,255,0.9)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(c.x, c.y, (FK8_BALL_R / 1000) * fk8PxPerMetre(cam, pose.ball.x, pose.ball.y, pose.ball.z) + 5, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Nothing is written over the pitch: the lamps are the count, and the round's end only brightens or darkens it.
    const end = fk8End(nowMs);
    if (world) {
      const e = end ? 1 - (1 - Math.min(1, end.p * 2.2)) ** 2 : 0;
      if (end && !end.win) {
        ctx.fillStyle = `rgba(3,6,18,${((end.cause === "clock" ? 0.66 : 0.48) * e).toFixed(3)})`;
        ctx.fillRect(0, 0, FK8_W, fk8View.h);
      } else if (end) {
        const g = ctx.createRadialGradient(FK8_W / 2, 0, 20, FK8_W / 2, 0, fk8View.h * 0.8);
        g.addColorStop(0, `rgba(214,230,255,${(0.34 * e).toFixed(3)})`);
        g.addColorStop(1, "rgba(214,230,255,0)");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, FK8_W, fk8View.h);
      }
      drawLamps10(ctx, s, end && !end.win ? e : 0);
    }
    ctx.restore();
    return;
  } else if (s.shot && t > 0) {
    // The path in flight, gold behind the ball.
    ctx.strokeStyle = FK8_ART.gold;
    ctx.lineWidth = 2.4;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    const upto = Math.min(t, s.res?.endT ?? s.shot.T);
    for (let i = 0; i <= upto; i++) {
      const b = fk8BallAt(s.shot, i);
      const p = P(cam, b.x, b.y, b.z);
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
    ctx.stroke();
    ctx.globalAlpha = 1;
    if (world) drawBall(ctx, cam, pose.ball.x, pose.ball.y, pose.ball.z);
  } else if (world) drawBall(ctx, cam, pose.ball.x, pose.ball.y, pose.ball.z);
  // The first kick's coach (design.md frame 01): a dotted curl from the ball to the hoop and how to draw it.
  if (s.k === 0 && s.phase === FK8_AIM && s.mode === 0 && fk8Stroke.pts.length === 0) drawCoach(ctx, cam, k);
  // The live drawn line, white.
  if (s.phase === FK8_AIM && fk8Stroke.pts.length > 1) {
    ctx.strokeStyle = "rgba(255,255,255,0.95)";
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    fk8Stroke.pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.stroke();
    ctx.lineCap = "butt";
    if (fk8Stroke.bendAt) chip(ctx, fk8Stroke.bendAt.x, fk8Stroke.bendAt.y - 18, "Curl");
    const end = fk8Stroke.pts[fk8Stroke.pts.length - 1]!;
    chip(ctx, Math.min(FK8_W - 50, Math.max(50, end.x + 40)), end.y + 70, `Power ${fk8Stroke.powerPct}%`);
  }
  drawHud(ctx, s);
  // Tags: the level's reads, the wall's jump, the pass's moment.
  let ty = 46;
  if (L.curlPermille < 1000) {
    chip(ctx, 12, ty, "Rain: less curl", undefined, "left");
    ty += 24;
  }
  if (k.wind) {
    chip(ctx, 12, ty, "Wind", { text: `${k.wind < 0 ? "←" : "→"} ${Math.max(1, Math.round(Math.abs(k.wind) / 100))}`, colour: FK8_ART.cyan }, "left");
    ty += 24;
  }
  if (s.phase === FK8_AIM) {
    const bar = P(cam, 0, FK8_GOAL_H, 0);
    if (s.k === 0) {
      const h = fk8Hoop(k);
      const hp = P(cam, h.x, h.y + h.r + 260, 0);
      chip(ctx, hp.x, hp.y, k.both ? "+10 in either corner" : "Top bin");
    }
    if (reads) chip(ctx, Math.min(FK8_W - 70, Math.max(70, P(cam, k0, 0, 0).x)), bar.y - 14, L.feint && k.feint ? "Keeper" : "Keeper reads", { text: L.feint && k.feint ? "feints" : k0 > 0 ? "right" : "left", colour: FK8_ART.cyan });
    else if (!L.reads) chip(ctx, Math.min(FK8_W - 70, Math.max(70, P(cam, 0, 0, 0).x + 60)), bar.y - 14, "Keeper", { text: "slow", colour: FK8_ART.cyan });
    const wallTop = P(cam, k.wx, FK8_WALL_H + 500, k.wz);
    if (k.jump === 2) chip(ctx, wallTop.x, wallTop.y - 8, "Late jumper", undefined);
    else if (k.jump === 1) chip(ctx, wallTop.x, wallTop.y - 8, "Wall jumps", undefined);
    if (s.mode === 1) {
      const c = P(cam, sp.x, 1900, sp.z);
      chip(ctx, Math.min(FK8_W - 80, Math.max(80, c.x)), Math.max(60, c.y - 30), "Strike as he meets it");
      if (L.defender) chip(ctx, Math.min(FK8_W - 60, Math.max(60, P(cam, k.wx, 0, k.wz).x + 70)), P(cam, k.wx, 0, k.wz).y + 30, "Closing down");
    }
  }
  // After each kick: its word, low on the pitch; the round's last kick: the finish with its edge.
  if (s.phase === FK8_SETTLE && lastOut >= 0) {
    const word = lastOut === FK8_OUT_GOAL ? (lastFlags & 1 ? "Top bin!" : lastFlags & 2 && !k.both ? "Under it!" : "Goal!") : OUT_WORD[lastOut] ?? "";
    chip(ctx, FK8_W / 2, fk8View.h * 0.6, word);
  }
  if (s.phase === FK8_OVER) {
    const win = lastOut === FK8_OUT_GOAL;
    const read = lastOut === FK8_OUT_SAVED && k0 !== 0;
    const from = `${NUM_WORD[s.goals] ?? s.goals} from ten`;
    const word = win ? (lastFlags & 1 ? "Top bins!" : "Goal!") : OUT_WORD[lastOut] ?? "Full time";
    const line = win ? (lastFlags & 1 ? `${k.both ? "Into the corner" : "Through the hoop"}, ${from}` : `${from[0]!.toUpperCase()}${from.slice(1)}`) : read ? `He read it. ${from[0]!.toUpperCase()}${from.slice(1)}.` : `${from[0]!.toUpperCase()}${from.slice(1)}`;
    if (!win) {
      ctx.fillStyle = "rgba(10,4,8,0.38)";
      ctx.fillRect(0, 0, FK8_W, fk8View.h);
    }
    bigWord(ctx, word, line, win ? FK8_ART.gold : "#FF8A96", fk8View.h * 0.55);
    ctx.strokeStyle = win ? FK8_ART.gold : FK8_ART.red;
    ctx.lineWidth = 3;
    ctx.strokeRect(1.5, 1.5, FK8_W - 3, fk8View.h - 3);
  }
  ctx.restore();
}
