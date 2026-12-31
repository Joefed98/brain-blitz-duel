/**
 * Hundred Metres' signed December 2026 stadium (docs/build-dec-2026): the floodlit stands, the trackside boards, the
 * orange track with the runner's lane lit, the take-off strip, the hurdles, Captain Joulz and the round's two finishes.
 * Display only: it draws the replay's distance, hurdles, air and stumbles and never feeds them. The sizes are the signed
 * 390 x 844 picture's own, below the header; every random-looking detail comes from a fixed seed.
 */
import { dressPicture } from "@/lib/arcade/cast/castSuit.renderer";
import { SPRINT_CAPTAIN, SPRINT_CAPTAIN_TALL } from "./sprintCaptain.data";

export type SprintPose = keyof typeof SPRINT_CAPTAIN;

export interface SprintView {
  W: number;
  H: number;
  /** Pixels per metre along the track. */
  PXM: number;
  /** Where the runner stands on the screen: his place on the track is always here. */
  RUNNER_X: number;
  CAPT_H: number;
  /** The stands' last row, the boards' band and the track's first row. */
  STANDS: number;
  BAND: number;
  TRACK: number;
  /** The eight lanes, far to near. */
  lanes: { y: number; h: number }[];
  /** The hurdles' size beside the picture's. */
  hurdle: number;
}

/** The runner's lane (the sixth of eight). */
const MY_LANE = 5;
/** A line across the track runs this far right for each pixel up it. */
const SLANT = 0.607;
const RUN_LANES = Array.from({ length: 8 }, (_, i) => 1 + i * 0.16);
const RUN_SUM = RUN_LANES.reduce((a, b) => a + b, 0);

export function sprintView(w: number, h: number): SprintView {
  const W = Math.max(1, w);
  const H = Math.max(1, h);
  const TRACK = Math.round(H * 0.274);
  const total = H - 17 - TRACK;
  let y = TRACK;
  const lanes = RUN_LANES.map((k) => {
    const lane = { y, h: (total * k) / RUN_SUM };
    y += lane.h;
    return lane;
  });
  return {
    W,
    H,
    PXM: W / 9.85,
    RUNNER_X: W * 0.404,
    CAPT_H: 138 * Math.min(W / 390, (H + 1_000) / 1_792),
    STANDS: Math.round(H * 0.2275),
    BAND: Math.round(H * 0.2665),
    TRACK,
    lanes,
    hurdle: Math.min((W / 390) * 1.03, (H + 17_000) / 17_792),
  };
}

/** The runner's lane: where its strip and hurdle start (near) and end (far), and where his soles land. */
function myLane(L: SprintView, lane = MY_LANE) {
  const { y, h } = L.lanes[lane]!;
  return { near: y + h * 0.885, far: y + h * 0.118, feet: y + h * 0.72 };
}
/** The time the dip saved: beside his feet, and clear of the flip board that comes after (278 px tall, centred). */
export const sprintDipTop = (L: SprintView) => Math.max(L.H * 0.698, L.H / 2 + 157) - 13;
/** The screen x of a place on the track (metres) at a row of the track, for a runner at `pos`. */
const trackX = (L: SprintView, pos: number, m: number, y: number) => L.RUNNER_X + (m - pos) * L.PXM + (myLane(L).feet - y) * SLANT;

function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

type Ctx = CanvasRenderingContext2D;
type Point = readonly [number, number];
function poly(ctx: Ctx, points: readonly Point[], fill: string | CanvasGradient): void {
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}
function line(ctx: Ctx, a: Point, b: Point, width: number, stroke: string, cap: CanvasLineCap = "butt"): void {
  ctx.lineCap = cap;
  ctx.lineWidth = width;
  ctx.strokeStyle = stroke;
  ctx.beginPath();
  ctx.moveTo(a[0], a[1]);
  ctx.lineTo(b[0], b[1]);
  ctx.stroke();
}
function glow(ctx: Ctx, x: number, y: number, r: number, stops: readonly (readonly [number, string])[], squash = 1): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, squash);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
  for (const [at, colour] of stops) g.addColorStop(at, colour);
  ctx.fillStyle = g;
  ctx.fillRect(-r, -r, r * 2, r * 2);
  ctx.restore();
}

// ------------------------------------------------------------------ the parts that never change, drawn once a size

interface Stills {
  key: string;
  sky: HTMLCanvasElement;
  crowd: HTMLCanvasElement;
  light: HTMLCanvasElement;
  track: HTMLCanvasElement;
  specks: HTMLCanvasElement;
}
let stills: Stills | null = null;

function sheet(w: number, h: number, ratio: number, draw: (ctx: Ctx) => void): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w * ratio));
  c.height = Math.max(1, Math.round(h * ratio));
  const ctx = c.getContext("2d");
  if (ctx) {
    ctx.scale(c.width / w, c.height / h);
    draw(ctx);
  }
  return c;
}

const SHIRTS = ["#9c4438", "#a88a48", "#3f5fa0", "#a7a7ad", "#3e8a5a", "#9c5f74", "#39405f", "#a9683a", "#66609a", "#8d93a8"];

function lamp(ctx: Ctx, x: number, y: number, k: number): void {
  ctx.fillStyle = "#4d4d5c";
  ctx.fillRect(x - 20 * k, y - 7 * k, 40 * k, 14 * k);
  cells(ctx, x, y, k, "#e6e2cb");
}
function cells(ctx: Ctx, x: number, y: number, k: number, colour: string): void {
  ctx.fillStyle = colour;
  for (let i = 0; i < 8; i++) ctx.fillRect(x + (-17.5 + (i % 4) * 9.1) * k, y + (i < 4 ? -5.2 : 1) * k, 7.4 * k, 4.4 * k);
}
const lampAt = (L: SprintView) => ({ xs: [L.W * 0.119, L.W * 0.86] as const, y: L.H * 0.0505, k: L.hurdle });

function drawStills(L: SprintView, ratio: number): Stills {
  const key = `${L.W}x${L.H}@${ratio}`;
  if (stills?.key === key) return stills;
  const { W, STANDS } = L;
  const sky = sheet(W, STANDS, ratio, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 0, STANDS);
    g.addColorStop(0, "#07080d");
    g.addColorStop(0.42, "#131426");
    g.addColorStop(0.58, "#241f2a");
    g.addColorStop(1, "#30292b");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, STANDS);
    const R = rng(1234);
    for (let i = 0; i < 20; i++) {
      ctx.fillStyle = `rgba(255,255,255,${0.15 + R() * 0.45})`;
      ctx.fillRect(R() * W, R() * STANDS * 0.42, 1, 1);
    }
    poly(ctx, [[0, STANDS * 0.455], [W, STANDS * 0.365], [W, STANDS * 0.41], [0, STANDS * 0.495]], "rgba(66,68,116,0.2)");
  });
  // Two tiers of seats, twice the screen's width, so they slide by at a third of the track's speed.
  const crowd = sheet(W * 2, STANDS, ratio, (ctx) => {
    const R = rng(77);
    for (const [from, to, size, light] of [
      [0.52, 0.725, 2.2, 0.21],
      [0.77, 0.973, 3, 0.45],
    ] as const) {
      const rows = 5;
      for (let r = 0; r < rows; r++) {
        const y = STANDS * (from + ((to - from) * r) / rows);
        for (let x = 0; x < W * 2; x += 5.13 * (W / 390)) {
          if (R() < 0.05) continue;
          ctx.globalAlpha = light * (0.62 + R() * 0.38);
          ctx.fillStyle = SHIRTS[Math.floor(R() * SHIRTS.length)]!;
          ctx.fillRect(x, y + size * 0.6, size, size * 0.85);
          ctx.fillStyle = R() < 0.5 ? "#b08a72" : "#7d5743";
          ctx.fillRect(x + size * 0.18, y, size * 0.64, size * 0.6);
          if (R() < 0.008) {
            ctx.globalAlpha = 0.85;
            ctx.fillStyle = "#dfe9ee";
            ctx.fillRect(x, y - 1, 2, 3);
          }
        }
      }
    }
    ctx.globalAlpha = 1;
  });
  const light = sheet(W, STANDS, ratio, (ctx) => {
    const { xs, y, k } = lampAt(L);
    xs.forEach((x, i) => {
      const way = i ? -1 : 1;
      ctx.fillStyle = "rgba(92,96,136,0.24)";
      ctx.fillRect(x - 1.4 * k, y, 2.8 * k, STANDS * 0.4);
      const beam = ctx.createLinearGradient(0, y, 0, STANDS);
      beam.addColorStop(0, "rgba(232,222,196,0.17)");
      beam.addColorStop(1, "rgba(214,190,160,0.085)");
      poly(ctx, [[x - way * 17 * k, y + 7 * k], [x + way * 20 * k, y + 2 * k], [x + way * 197 * (W / 390), STANDS], [x - way * 5 * k, STANDS]], beam);
      glow(ctx, x, y, 150 * k, [[0, "rgba(226,218,190,0.4)"], [0.3, "rgba(196,188,168,0.3)"], [0.62, "rgba(190,182,166,0.17)"], [1, "rgba(190,182,162,0)"]]);
      glow(ctx, x, y, 29 * k, [[0, "rgba(255,248,214,0.66)"], [0.45, "rgba(238,226,186,0.22)"], [1, "rgba(238,226,186,0)"]]);
      lamp(ctx, x, y, k);
      glow(ctx, x, y, 22 * k, [[0, "rgba(255,250,224,0.5)"], [1, "rgba(255,250,224,0)"]]);
    });
    const foot = ctx.createLinearGradient(0, STANDS * 0.9, 0, STANDS);
    foot.addColorStop(0, "rgba(20,15,18,0)");
    foot.addColorStop(1, "rgba(20,15,18,0.4)");
    ctx.fillStyle = foot;
    ctx.fillRect(0, 0, W, STANDS);
  });
  const tall = L.H - L.TRACK;
  const track = sheet(W, tall, ratio, (ctx) => {
    const at = (y: number) => (y / 576) * tall;
    const g = ctx.createLinearGradient(0, 0, 0, tall);
    for (const [stop, c] of [[0, "#481c1c"], [0.21, "#54231f"], [0.36, "#5e2a23"], [0.58, "#5c2a23"], [0.76, "#471c1c"], [0.94, "#381418"], [1, "#290e13"]] as const) g.addColorStop(stop, c);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, tall);
    ctx.save();
    ctx.translate(W * 0.395, at(334));
    ctx.scale(W / 390, tall / 576);
    const warm = ctx.createRadialGradient(0, 0, 0, 0, 0, 262);
    for (const [stop, a] of [[0, 1], [0.2, 0.93], [0.42, 0.77], [0.62, 0.54], [0.74, 0.36], [0.86, 0.13], [1, 0]] as const) warm.addColorStop(stop, `rgba(188,97,62,${a})`);
    ctx.fillStyle = warm;
    ctx.fillRect(-400, -400, 800, 800);
    // The near apron catches more of it than the far lanes.
    const near = ctx.createRadialGradient(0, 120, 0, 0, 120, 250);
    for (const [stop, a] of [[0, 0.17], [0.5, 0.13], [1, 0]] as const) near.addColorStop(stop, `rgba(156,56,22,${a})`);
    ctx.fillStyle = near;
    ctx.fillRect(-400, -200, 800, 700);
    ctx.restore();
    const foot = ctx.createLinearGradient(0, at(400), 0, tall);
    foot.addColorStop(0, "rgba(38,10,12,0)");
    foot.addColorStop(0.45, "rgba(38,10,12,0.17)");
    foot.addColorStop(1, "rgba(38,10,12,0.27)");
    ctx.fillStyle = foot;
    ctx.fillRect(0, at(400), W, tall);
    ctx.fillStyle = "rgba(214,196,190,0.62)";
    ctx.fillRect(0, 0, W, 1.4);
    L.lanes.forEach((lane, i) => {
      const y = lane.y + lane.h - L.TRACK;
      const last = i === L.lanes.length - 1;
      ctx.fillStyle = last ? "rgba(160,150,172,0.85)" : `rgba(236,218,206,${0.44 + i * 0.045})`;
      ctx.fillRect(0, y - (last ? 1.6 : 0.8), W, last ? 3.4 : 1.2 + i * 0.09);
    });
  });
  const specks = sheet(W, tall, ratio, (ctx) => {
    const R = rng(4021);
    for (let i = 0; i < 1100; i++) {
      ctx.fillStyle = R() < 0.45 ? `rgba(224,146,104,${0.12 + R() * 0.26})` : `rgba(40,10,8,${0.14 + R() * 0.24})`;
      ctx.fillRect(R() * W, R() * tall, 0.8 + R() * 1.1, 0.8 + R() * 0.7);
    }
  });
  return (stills = { key, sky, crowd, light, track, specks });
}

const wrap = (v: number, by: number) => ((v % by) + by) % by;

/** The trackside panels in the picture's pixels: the colour, where it starts and how wide it is, round and round. */
const PANELS = [
  ["orange", 0, 290],
  ["navy", 290, 290],
  ["cyan", 580, 290],
  ["navy", 870, 290],
  ["orange", 1160, 290],
  ["navy", 1450, 156],
  ["cyan", 1606, 145],
  ["navy", 1751, 145],
] as const;
const PANELS_ROUND = 1896;

function drawBoards(ctx: Ctx, L: SprintView, pos: number): void {
  const k = L.W / 390;
  const px = Math.min(k, (L.BAND - L.STANDS) / 24);
  const y = L.STANDS;
  const h = L.BAND - y;
  ctx.fillStyle = "#04050a";
  ctx.fillRect(0, y, L.W, L.TRACK - y);
  const first = 6 - (pos - 45) * 44.3;
  for (const [colour, at, width] of PANELS) {
    for (let x = wrap(first + at + width, PANELS_ROUND) - width; x < 390; x += PANELS_ROUND) {
      if (x + width < 0) continue;
      const g = ctx.createLinearGradient(0, y, 0, y + h);
      const [a, b] = colour === "orange" ? ["#e27d38", "#7c3413"] : colour === "cyan" ? ["#26c4d8", "#7d5a43"] : ["#10142e", "#0e1330"];
      g.addColorStop(0, a);
      g.addColorStop(1, b);
      ctx.fillStyle = g;
      ctx.fillRect(x * k, y + 1, (width - 3) * k, h - 1);
      ctx.strokeStyle = colour === "navy" ? "#f0b94c" : "#141428";
      ctx.lineWidth = 3 * px;
      ctx.lineCap = "butt";
      ctx.lineJoin = "miter";
      const u = px;
      for (let i = 0; i < 5; i++) {
        const cx = (x + width / 2) * k + (i - 2) * 19 * u - 1.6 * u;
        ctx.beginPath();
        ctx.moveTo(cx - 4.5 * u, y + h / 2 - 6 * u);
        ctx.lineTo(cx + 3.8 * u, y + h / 2);
        ctx.lineTo(cx - 4.5 * u, y + h / 2 + 6 * u);
        ctx.stroke();
      }
    }
  }
}

/** The loss's trackside display: one cell for every four metres, lit as far as he ran. */
function drawDisplay(ctx: Ctx, L: SprintView, metres: number, lit: number): void {
  const k = L.W / 390;
  const y = L.STANDS;
  const h = L.BAND - y;
  ctx.fillStyle = "#04050a";
  ctx.fillRect(0, y, L.W, L.TRACK - y);
  ctx.fillStyle = "#0b0e1c";
  ctx.fillRect(0, y + 1, L.W, h - 1);
  const cells = 25;
  const reached = Math.min(cells, Math.floor(metres / 4));
  const shown = Math.round(reached * lit);
  for (let i = 0; i < cells; i++) {
    ctx.fillStyle = i < shown ? "#f7bf4f" : "#292d3a";
    ctx.beginPath();
    ctx.roundRect((7 + i * 15.17) * k, y + h * 0.25, 11.2 * k, h * 0.6, 3 * k);
    ctx.fill();
  }
  // The end of the light, as it stops.
  const flare = Math.max(0, 1 - Math.abs(lit - 0.92) / 0.5) * (lit < 1 ? 1 : 0);
  if (shown > 0 && flare > 0) burst(ctx, (12.6 + (shown - 1) * 15.17) * k, y + h * 0.55, 44 * k, "250,196,86", flare);
}

/** A flash of light with its streak: `rgb` as "r,g,b". */
function burst(ctx: Ctx, x: number, y: number, r: number, rgb: string, a: number): void {
  if (a <= 0.01) return;
  glow(ctx, x, y, r, [[0, `rgba(${rgb},${0.95 * a})`], [0.3, `rgba(${rgb},${0.62 * a})`], [0.72, `rgba(${rgb},${0.18 * a})`], [1, `rgba(${rgb},0)`]]);
  const g = ctx.createLinearGradient(x - r * 1.7, 0, x + r * 1.7, 0);
  g.addColorStop(0, "rgba(255,255,255,0)");
  g.addColorStop(0.5, `rgba(255,255,255,${0.75 * a})`);
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(x - r * 1.7, y - Math.max(0.6, r * 0.025), r * 3.4, Math.max(1.2, r * 0.05));
}

// ------------------------------------------------------------------ the hurdles

interface HurdleDraw {
  /** The hurdle's own place, at its near foot. */
  x: number;
  lane: number;
  /** 0 standing, 1 flat on the track. */
  fallen: number;
  /** The far half goes behind the runner, the near half before him. */
  part: "far" | "near" | "ghost";
}

function drawHurdle(ctx: Ctx, L: SprintView, o: HurdleDraw): void {
  const k = L.hurdle;
  const { near, far } = myLane(L, o.lane);
  const depth = near - far;
  const a = o.fallen * 1.42;
  const [cos, sin] = [Math.cos(a), Math.sin(a)];
  // u along the track, v across it (0 near, 1 far), z up. A knocked hurdle turns over its front foot.
  const P = (u: number, v: number, z: number): Point => {
    const back = (u - 38) * k;
    return [o.x + 38 * k + back * cos + z * k * sin + v * depth * SLANT, near - v * depth - (z * k * cos - back * sin)];
  };
  ctx.lineJoin = "round";
  if (o.part === "ghost") {
    ctx.globalAlpha = 0.2;
    const s = "#c9b3bd";
    for (const v of [0, 1]) {
      line(ctx, P(0, v, 3), P(36, v, 3), 1.4, s);
      line(ctx, P(33, v, 3), P(33, v, 78), 1.4, s);
      line(ctx, P(4, v, 6), P(31, v, 48), 1.4, s);
    }
    poly(ctx, [P(38, 0, 77), P(38, 1, 77), P(38, 1, 105), P(38, 0, 105)], "rgba(160,130,140,0.5)");
    ctx.globalAlpha = 1;
    return;
  }
  const leg = (v: number) => {
    const bar = (from: Point, to: Point, w: number) => {
      line(ctx, from, to, w * k, "#55536c", "round");
      line(ctx, from, to, (w - 1.8) * k, "#b9b7ca", "round");
      line(ctx, [from[0] - 1 * k, from[1] - 1 * k], [to[0] - 1 * k, to[1] - 1 * k], w * 0.34 * k, "#e2e0ea", "round");
    };
    bar(P(6, v, 5), P(31, v, 48), 6);
    bar(P(33.5, v, 1), P(33.5, v, 80), 10);
    bar(P(1, v, 1), P(34, v, 1), 11);
  };
  const board = (from: number, to: number) => {
    // A hair of overlap, so the two halves meet without a line.
    poly(ctx, [P(41, from, 77), P(41, to, 77), P(41, to, 105), P(41, from, 105)], "#1b1a40");
    for (const [v0, v1] of [[0.1, 0.3], [0.5, 0.7]] as const) {
      const [s0, s1] = [Math.max(v0, from), Math.min(v1, to)];
      if (s1 > s0) poly(ctx, [P(41, s0, 91), P(41, s1, 91), P(41, s1, 105), P(41, s0, 105)], "#d9a227");
    }
    poly(ctx, [P(28.5, from, 105), P(28.5, to, 105), P(41, to, 105), P(41, from, 105)], "#c0b69c");
    line(ctx, P(28.5, from, 105), P(28.5, to, 105), 1.2 * k, "#171427");
    line(ctx, P(41, from, 77), P(41, to, 77), 1.2 * k, "#171427");
  };
  if (o.part === "far") {
    if (o.fallen < 0.5) poly(ctx, [P(38, 0, 0), P(38, 1, 0), [P(38, 1, 0)[0] + 58 * k, P(38, 1, 0)[1]], [P(38, 0, 0)[0] + 58 * k, P(38, 0, 0)[1]]], "rgba(44,14,12,0.34)");
    leg(1);
    board(0.2, 1);
  } else {
    leg(0);
    board(0, 0.22);
    poly(ctx, [P(28.5, 0, 77), P(41, 0, 77), P(41, 0, 105), P(28.5, 0, 105)], "#dba62b");
    ctx.lineWidth = 1.2 * k;
    ctx.strokeStyle = "#171427";
    ctx.stroke();
  }
}

// ------------------------------------------------------------------ Captain Joulz

let captain: HTMLImageElement | null = null;
let shade: HTMLCanvasElement | null = null;
/** His drawings (public/speed-art/sprint-captain.webp), asked for as the game loads. */
export function loadSprintCaptain(ready?: () => void): void {
  if (typeof Image === "undefined") return;
  if (!captain) {
    captain = new Image();
    captain.decoding = "async";
    captain.src = "/speed-art/sprint-captain.webp";
  }
  if (ready) {
    if (captain.complete) ready();
    else captain.addEventListener("load", ready, { once: true });
  }
}
/** The same drawings in black, for the shadow on the lane. */
function captainShade(img: HTMLImageElement): HTMLCanvasElement {
  if (shade) return shade;
  shade = sheet(img.naturalWidth / 2, img.naturalHeight / 2, 1, (ctx) => {
    ctx.drawImage(img, 0, 0, img.naturalWidth / 2, img.naturalHeight / 2);
    ctx.globalCompositeOperation = "source-in";
    ctx.fillStyle = "#1c0705";
    ctx.fillRect(0, 0, img.naturalWidth, img.naturalHeight);
  });
  return shade;
}

/** Captain Joulz standing on (x, ground), `tall` from sole to helmet. */
export function drawSprintCaptain(ctx: Ctx, pose: SprintPose, x: number, ground: number, tall: number, o: { lean?: number; air?: number; shadow?: boolean } = {}): void {
  const img = captain;
  if (!img || !img.complete || !img.naturalWidth) return;
  const [sx, sy, w, h, ax, ay] = SPRINT_CAPTAIN[pose];
  const k = tall / SPRINT_CAPTAIN_TALL;
  const air = o.air ?? 0;
  if (o.shadow !== false) {
    const far = 1 - Math.min(0.55, air / 190);
    ctx.save();
    ctx.globalAlpha = 0.42 * far;
    ctx.translate(x + 14 * (tall / 138), ground - 3 * (tall / 138));
    ctx.transform(far, 0, -0.35, 0.1, 0, 0);
    ctx.drawImage(captainShade(img), sx / 2, sy / 2, w / 2, h / 2, -ax * k, -ay * k, w * k, h * k);
    ctx.restore();
    if (air < 2) {
      glow(ctx, x + tall * 0.13, ground + 1, tall * 0.17, [[0, "rgba(24,6,5,0.5)"], [1, "rgba(24,6,5,0)"]], 0.17);
      glow(ctx, x - tall * 0.42, ground + 1, tall * 0.17, [[0, "rgba(24,6,5,0.42)"], [1, "rgba(24,6,5,0)"]], 0.17);
    }
  }
  ctx.save();
  ctx.translate(x, ground - air);
  if (o.lean) ctx.rotate(o.lean);
  ctx.drawImage(dressPicture(img), sx, sy, w, h, -ax * k, -ay * k, w * k, h * k);
  ctx.restore();
}

// ------------------------------------------------------------------ the scene

export interface SprintScene {
  /** The runner's place, metres. */
  pos: number;
  pose: SprintPose;
  lean: number;
  /** Lift off the lane, px. */
  air: number;
  dust: boolean;
  /** Every hurdle: its place in metres and how far it has fallen (0 standing). */
  hurdles: readonly { at: number; fallen: number }[];
  /** The next take-off window, metres. */
  strip: readonly [number, number] | null;
  /** The round's finish and how far it has run (0 to 1). */
  finish?: { win: boolean; p: number; metres: number } | null;
}

const ease = (v: number) => (v <= 0 ? 0 : v >= 1 ? 1 : 1 - (1 - v) ** 3);
const ramp = (v: number, from: number, to: number) => Math.min(1, Math.max(0, (v - from) / (to - from)));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** The stands' camera flashes in the picture's pixels: x, y, size. The last seven stay lit. */
const FLASHES: readonly (readonly [number, number, number])[] = [
  [53, 93, 20], [90, 115, 18], [110, 97, 10], [146, 119, 21], [167, 101, 14], [183, 139, 18], [204, 121, 9], [224, 104, 17],
  [241, 143, 20], [261, 124, 11], [280, 106, 20], [318, 127, 17], [375, 130, 21], [32, 112, 13], [70, 133, 9], [127, 136, 15],
  [16, 74, 8], [73, 77, 13], [130, 79, 18], [187, 83, 23], [244, 86, 8], [301, 88, 14], [357, 91, 17],
];
const FLASHES_KEPT = 16;

function drawBeam(ctx: Ctx, from: readonly [number, number, number], foot: readonly [number, number, number, number], rgb: string, a: number): void {
  const [x0, x1, y] = from;
  const [f0, fy0, f1, fy1] = foot;
  const g = ctx.createLinearGradient(0, y, 0, Math.max(fy0, fy1));
  g.addColorStop(0, `rgba(${rgb},${0.78 * a})`);
  g.addColorStop(0.3, `rgba(${rgb},${0.5 * a})`);
  g.addColorStop(0.72, `rgba(${rgb},${0.24 * a})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  poly(ctx, [[x0, y], [x1, y], [f1, fy1], [f0, fy0]], g);
}

/** The whole stadium with the runner at RUNNER_X. `ratio` is the canvas's own (arcadeCanvasRatio). */
export function drawSprintScene(ctx: Ctx, L: SprintView, o: SprintScene, ratio: number): void {
  const { W, H, STANDS, TRACK } = L;
  const s = drawStills(L, ratio);
  const px = W / 390;
  const py = H / 792;
  const f = o.finish ?? null;
  const lane = myLane(L);
  const lamps = lampAt(L);

  // The stands, sliding by behind him.
  ctx.drawImage(s.sky, 0, 0, W, STANDS);
  // Move only the two scrolling textures by whole backing pixels. A
  // fractional blit resamples the entire stand and lane every frame.
  // The runner, gold strip, bars and tape retain their exact positions.
  const textureX = (x: number) => Math.round(x * ratio) / ratio;
  const slide = textureX(wrap((o.pos * L.PXM) / 3, W * 2));
  ctx.drawImage(s.crowd, -slide, 0, W * 2, STANDS);
  if (slide > W) ctx.drawImage(s.crowd, W * 2 - slide, 0, W * 2, STANDS);
  ctx.drawImage(s.light, 0, 0, W, STANDS);
  const dark = f && !f.win ? ease(ramp(f.p, 0, 0.22)) : 0;
  if (dark) {
    ctx.fillStyle = `rgba(10,11,15,${0.62 * dark})`;
    ctx.fillRect(0, 0, W, STANDS);
    // The far bank goes out.
    glow(ctx, lamps.xs[1], lamps.y, 60 * lamps.k, [[0, `rgba(18,19,25,${0.9 * dark})`], [0.4, `rgba(18,19,25,${0.6 * dark})`], [1, "rgba(18,19,25,0)"]]);
  }

  if (!f || f.win) drawBoards(ctx, L, o.pos);

  // The track, its grain and its ten-metre lines moving under him.
  ctx.drawImage(s.track, 0, TRACK, W, H - TRACK);
  const grain = textureX(wrap(o.pos * L.PXM, W));
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, TRACK, W, H - TRACK);
  ctx.clip();
  ctx.drawImage(s.specks, -grain, TRACK, W, H - TRACK);
  ctx.drawImage(s.specks, W - grain, TRACK, W, H - TRACK);
  const foot = L.lanes[7]!.y + L.lanes[7]!.h;
  const across = (m: number, from: number, to: number): [Point, Point] => [[trackX(L, o.pos, m, from), from], [trackX(L, o.pos, m, to), to]];
  for (let m = 0; m < 100; m += 10) {
    const [a, b] = across(m, TRACK, foot);
    if (a[0] < -4 || b[0] > W + 4) continue;
    line(ctx, a, b, m === 0 ? 4 * px : 1.4, m === 0 ? "rgba(240,226,214,0.85)" : "rgba(216,196,204,0.28)");
  }
  if (dark) {
    // The near apron keeps more of its colour than the far lanes.
    const dusk = ctx.createLinearGradient(0, TRACK, 0, H);
    dusk.addColorStop(0, `rgba(24,10,14,${0.38 * dark})`);
    dusk.addColorStop(0.66, `rgba(24,10,14,${0.36 * dark})`);
    dusk.addColorStop(0.86, `rgba(84,20,10,${0.2 * dark})`);
    dusk.addColorStop(1, `rgba(84,20,10,${0.2 * dark})`);
    ctx.fillStyle = dusk;
    ctx.fillRect(0, TRACK, W, H - TRACK);
  }
  const lineAt = across(100, TRACK, L.lanes[6]!.y + L.lanes[6]!.h);
  if (lineAt[1][0] < W + 10) line(ctx, lineAt[0], lineAt[1], 6 * px, dark ? `rgba(${Math.round(mix(244, 158, dark))},${Math.round(mix(226, 142, dark))},${Math.round(mix(212, 138, dark))},1)` : "#f4e2d4");

  // Where to take off for the next hurdle.
  if (o.strip) {
    const [a, b] = o.strip;
    const at = (m: number, y: number): Point => [trackX(L, o.pos, m, y), y];
    const corners = [at(a, lane.near), at(a, lane.far), at(b, lane.far), at(b, lane.near)] as const;
    if (corners[0][0] < W && corners[2][0] > 0) {
      const g = ctx.createLinearGradient(corners[0][0], 0, corners[2][0], 0);
      g.addColorStop(0, "#c08a2e");
      g.addColorStop(0.5, "#e6bd3f");
      g.addColorStop(1, "#c58b2c");
      poly(ctx, corners, g);
      line(ctx, corners[0], corners[1], 2, "rgba(250,236,184,0.9)");
      line(ctx, corners[3], corners[2], 2, "rgba(250,236,184,0.9)");
    }
  }

  // The lights of the finish, on the track and in the stands.
  ctx.restore();
  if (f) {
    const on = ease(ramp(f.p, 0.02, 0.2));
    const settle = ease(ramp(f.p, 0.54, 0.84));
    const rgb = f.win ? "244,216,160" : "150,186,220";
    const [lx, rx] = lamps.xs;
    const y = lamps.y + 6 * lamps.k;
    const a = on * mix(0.86, 0.66, settle);
    if (f.win) {
      drawBeam(ctx, [lx - 9 * px, lx + 11 * px, y], [mix(50, 93, settle) * px, 646 * py, mix(300, 246, settle) * px, 560 * py], rgb, a);
      drawBeam(ctx, [rx - 11 * px, rx + 9 * px, y], [mix(14, 40, settle) * px, 560 * py, mix(236, 196, settle) * px, 646 * py], rgb, a);
      glow(ctx, 172 * px, lane.feet + 10 * py, 125 * px, [[0, `rgba(255,190,84,${0.5 * on})`], [1, "rgba(255,190,84,0)"]], 0.24);
    } else {
      drawBeam(ctx, [lx - 6 * px, lx + 17 * px, y], [mix(58, 92, settle) * px, 652 * py, mix(290, 258, settle) * px, 640 * py], rgb, a);
      glow(ctx, 165 * px, lane.feet + 8 * py, 132 * px, [[0, `rgba(150,200,206,${0.62 * on})`], [1, "rgba(140,190,206,0)"]], 0.22);
    }
    const flare = on * mix(1, 0.78, settle);
    for (const x of f.win ? [lx, rx] : [lx]) {
      burst(ctx, x, lamps.y, mix(74, 54, settle) * px, f.win ? "250,206,96" : "128,222,236", flare);
      cells(ctx, x, lamps.y, lamps.k, `rgba(255,250,226,${0.62 * on})`);
    }
    if (f.win)
      FLASHES.forEach(([x, yy, r], i) => {
        const at = 0.05 + (x / 390) * 0.3 + (i % 3) * 0.02;
        const lit = ramp(f.p, at, at + 0.03);
        const kept = i >= FLASHES_KEPT ? 0.92 : 0;
        burst(ctx, x * px, yy * (STANDS / 180), r * px, "236,238,255", lit * Math.max(kept, 1 - ramp(f.p, 0.52 + at * 0.3, 0.7 + at * 0.3)));
      });
    if (!f.win) drawDisplay(ctx, L, f.metres, ease(ramp(f.p, 0.1, 0.62)));
  }

  // The far half of the hurdles, the tape's far post, the runner, then what stands nearer than he does.
  const seen = o.hurdles
    .map((h) => ({ ...h, x: trackX(L, o.pos, h.at, lane.near) }))
    .filter((h) => h.x > -200 * px && h.x < W + 40);
  for (const h of seen) {
    drawHurdle(ctx, L, { x: trackX(L, o.pos, h.at, myLane(L, 4).near), lane: 4, fallen: 0, part: "ghost" });
    drawHurdle(ctx, L, { x: h.x - 1 * L.hurdle, lane: MY_LANE, fallen: h.fallen, part: "far" });
  }
  const tape = o.pos > 90;
  const posts = { near: lane.feet + 43 * py, far: lane.feet - 31 * py };
  const top = 129 * L.hurdle;
  const nearPost: Point = [trackX(L, o.pos, 100, posts.near), posts.near];
  const farPost: Point = [trackX(L, o.pos, 100, posts.far), posts.far];
  const broken = o.pos >= 100;
  const RIBBON = "#ff4a63";
  if (tape) {
    line(ctx, farPost, [farPost[0], farPost[1] - top], 2.8 * px, "#efdccd");
    if (broken) {
      // He is through it: both halves stream behind him.
      line(ctx, nearPost, [nearPost[0], nearPost[1] - top], 2.8 * px, "#efdccd");
      for (const post of [farPost, nearPost]) ribbon(ctx, [post[0], post[1] - top], 105 * px, ramp(o.pos, 100, 100.12), f ? ramp(f.p, 0.3, 0.8) : 0, RIBBON);
    }
  }
  if (o.dust) {
    const R = rng(5);
    for (let i = 0; i < 16; i++) {
      ctx.fillStyle = `rgba(228,158,116,${0.25 + R() * 0.4})`;
      ctx.beginPath();
      ctx.arc(L.RUNNER_X + (R() - 0.35) * 90 * px, lane.feet - R() * 14, 1.5 + R() * 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  drawSprintCaptain(ctx, o.pose, L.RUNNER_X, lane.feet, L.CAPT_H, { lean: o.lean, air: o.air });
  for (const h of seen) drawHurdle(ctx, L, { x: h.x - 1 * L.hurdle, lane: MY_LANE, fallen: h.fallen, part: "near" });
  if (tape && !broken) {
    line(ctx, nearPost, [nearPost[0], nearPost[1] - top], 2.8 * px, "#efdccd");
    line(ctx, [nearPost[0], nearPost[1] - top], [farPost[0], farPost[1] - top], 7 * px, RIBBON, "round");
  }
}

/** Half of the broken tape, streaming from its post and settling shorter. */
function ribbon(ctx: Ctx, from: Point, long: number, out: number, settle: number, colour: string): void {
  const reach = long * mix(1, 0.67, settle) * Math.max(0.05, out);
  ctx.lineCap = "round";
  ctx.lineWidth = Math.max(4, long * 0.062);
  ctx.strokeStyle = colour;
  ctx.beginPath();
  for (let i = 0; i <= 20; i++) {
    const t = i / 20;
    const x = from[0] + reach * t;
    const y = from[1] - Math.sin(t * Math.PI * 1.45) * long * 0.085 + t * long * 0.03;
    if (i) ctx.lineTo(x, y);
    else ctx.moveTo(x, y);
  }
  ctx.stroke();
}
