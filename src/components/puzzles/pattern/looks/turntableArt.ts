/**
 * Turntable's gears (the December 2026 looks build), drawn in code with no picture files: lit brass wheels with dark
 * enamel faces, a jewel each, gold-framed marks. A wheel is drawn round 0,0 with `s` px to a big wheel's pitch radius.
 * The light stays put while a wheel turns under it. Presentation only.
 */
import type { GearLevel, GearTrain } from "@/lib/duel/ringsGear";
import { GEAR_KIND, GEAR_TRAINS_ALL } from "@/lib/duel/ringsGear";

export type Ctx = CanvasRenderingContext2D;
const TAU = Math.PI * 2;

/** The jewels in ring order, and their names: orange, blue, red, green, purple, yellow. */
export const JEWELS = ["#ff7a35", "#3fb4ff", "#ff3e63", "#36eaa0", "#ad7cff", "#ffd93b"] as const;
export const JEWEL_NAMES = ["Orange", "Blue", "Red", "Green", "Purple", "Yellow"] as const;

export interface Wheel {
  i: number;
  kind: "B" | "P";
  R: number;
  teeth: number;
  steps: number;
  parent: number;
  /** Centre, px in the play area. */
  x: number;
  y: number;
  /** Its mark's direction, radians, y up. */
  mark: number;
  /** The teeth's turn, so a wheel's gap meets its driver's tooth. */
  phase: number;
}
export interface TurntableLayout {
  w: number;
  h: number;
  s: number;
  wheels: Wheel[];
  /** The ×2 tags, by wheel: the centre of each. */
  tags: { i: number; x: number; y: number; dx: number; dy: number }[];
}

/** Each wheel's direction from its driver and its mark's own, degrees, y up: [tall phones, short phones], as signed (Hard: ours). */
const SPOTS: Record<GearLevel, readonly [(readonly [number, number])[], (readonly [number, number])[]]> = {
  easy: [[[0, -59], [62, 10], [118, 135]], [[0, -59], [44, 10], [136, 135]]],
  normal: [[[0, -110], [84, 135], [48, -33], [97, 111]], [[0, -110], [70, 135], [20, -34], [82, 111]]],
  hard: [[[0, 180], [100, 135], [8, -52], [-84, -50], [158, 215]], [[0, 178], [118, 200], [14, -58], [-116, 215], [-12, -48]]],
  expert: [[[0, -55], [90, -133], [28, -52], [89, 39], [115, 106], [120, 122]], [[0, -54], [90, -134], [36, -50], [86, 39], [120, 106], [130, 122]]],
};
/** ringsRev 7's other trains (GEAR_TRAINS_ALL from its second), the same way. */
const SPOTS_MORE: Record<GearLevel, readonly (readonly [TurntableSpots, TurntableSpots])[]> = {
  easy: [
    [[[0, 346], [77, 57], [125, 29]], [[0, 11], [96, 227], [335, 295]]],
    [[[0, 137], [234, 115], [304, 225]], [[0, 16], [111, 123], [26, 295]]],
  ],
  normal: [
    [[[0, 301], [238, 106], [271, 349], [33, 23]], [[0, 203], [143, 274], [50, 14], [151, 31]]],
    [[[0, 132], [298, 163], [80, 193], [9, 118]], [[0, 250], [41, 104], [319, 197], [107, 26]]],
    [[[0, 28], [89, 59], [282, 315], [186, 268]], [[0, 30], [90, 58], [283, 196], [187, 267]]],
  ],
  hard: [
    [[[0, 120], [79, 136], [281, 200], [222, 231], [155, 119]], [[0, 259], [56, 123], [310, 316], [224, 309], [137, 243]]],
    [[[0, 186], [117, 222], [36, 286], [128, 131], [69, 125]], [[0, 134], [282, 224], [324, 317], [212, 131], [61, 301]]],
    [[[0, 105], [46, 355], [285, 62], [274, 219], [154, 170]], [[0, 109], [27, 157], [81, 98], [145, 204], [241, 298]]],
  ],
  expert: [
    [[[0, 44], [169, 179], [87, 73], [33, 51], [98, 10], [172, 43]], [[0, 228], [5, 125], [300, 307], [267, 310], [146, 135], [231, 286]]],
    [[[0, 305], [87, 74], [159, 281], [236, 324], [236, 216], [126, 247]], [[0, 324], [273, 30], [205, 298], [103, 66], [183, 40], [213, 333]]],
    [[[0, 355], [82, 222], [338, 252], [43, 291], [279, 182], [357, 73]], [[0, 5], [76, 163], [330, 342], [29, 43], [306, 66], [2, 46]]],
  ],
};
/** The largest a big wheel is drawn, px (Easy's in the 390 px picture is 110). */
const LARGEST = 150;
export const MARK_OUT = 0.235;
export const TAG = { w: 40, h: 26 } as const;
/** A tag's middle from its wheel's, in big wheels' pitch radii. */
const TAG_OUT = { x: 0.83, y: 0.76 } as const;

/** Each wheel's direction from its driver and its mark's own (SPOTS). */
export type TurntableSpots = readonly (readonly [number, number])[];
export function turntableLayout(train: GearTrain, level: GearLevel, w: number, h: number): TurntableLayout {
  const more = SPOTS_MORE[level][GEAR_TRAINS_ALL[level].indexOf(train) - 1];
  return layoutAt(train, (more ?? SPOTS[level])[h / w > 1.56 ? 0 : 1], w, h);
}
export function layoutAt(train: GearTrain, spots: TurntableSpots, w: number, h: number): TurntableLayout {
  const rad = Math.PI / 180;
  const wheels: Wheel[] = [];
  train.rings.forEach(([kind, parent], i) => {
    const g = GEAR_KIND[kind], p = wheels[parent], a = spots[i]![0] * rad, d = p ? p.R + g.R : 0;
    const x = (p?.x ?? 0) + Math.cos(a) * d, y = (p?.y ?? 0) - Math.sin(a) * d;
    let phase = 0;
    if (p) {
      const pp = TAU / p.teeth, near = p.phase + Math.round((a - p.phase) / pp) * pp;
      phase = a + Math.PI + ((a - near) * p.R) / g.R - Math.PI / g.teeth;
    }
    wheels.push({ i, kind, R: g.R, teeth: g.teeth, steps: g.steps, parent, x, y, mark: spots[i]![1] * rad, phase });
  });
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  const grow = (x: number, y: number, ex: number, ey = ex) => {
    x0 = Math.min(x0, x - ex);
    x1 = Math.max(x1, x + ex);
    y0 = Math.min(y0, y - ey);
    y1 = Math.max(y1, y + ey);
  };
  const marks = wheels.map((g) => [g.x + Math.cos(g.mark) * (g.R + MARK_OUT), g.y - Math.sin(g.mark) * (g.R + MARK_OUT)] as const);
  for (const g of wheels) {
    grow(g.x, g.y, g.R + 0.08);
    grow(...marks[g.i]!, 0.19);
  }
  // Each small wheel's ×2 tag, where nothing stands: right of it, else left, above or below (0.21 x 0.14 is half a tag).
  const spotsFor = wheels.filter((g) => g.kind === "P").map((g) => {
    let best = { dx: 1, dy: 0 }, least = Infinity;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, -1], [0, 1]] as const) {
      const x = g.x + dx * TAG_OUT.x, y = g.y + dy * TAG_OUT.y;
      let cost = dx > 0 ? 0 : dx < 0 ? 0.12 : 0.16;
      const near = (ox: number, oy: number, r: number) => Math.max(0, r - Math.hypot(Math.max(0, Math.abs(ox - x) - 0.21), Math.max(0, Math.abs(oy - y) - 0.14)));
      for (const o of wheels) if (o !== g) cost += near(o.x, o.y, o.R + 0.1) * 10;
      for (const [mx, my] of marks) cost += near(mx, my, 0.2) * 10;
      cost += Math.max(0, x + 0.21 - x1, x0 - x + 0.21) * 0.35;
      if (cost < least) {
        least = cost;
        best = { dx, dy };
      }
    }
    return { g, ...best };
  });
  for (const t of spotsFor) grow(t.g.x + t.dx * TAG_OUT.x, t.g.y + t.dy * TAG_OUT.y, 0.22, 0.15);
  const s = Math.min(LARGEST, (w - 8) / (x1 - x0), (h - 4) / (y1 - y0));
  const ox = w / 2 - ((x0 + x1) / 2) * s, oy = h / 2 - ((y0 + y1) / 2) * s;
  for (const g of wheels) {
    g.x = ox + g.x * s;
    g.y = oy + g.y * s;
  }
  const tags = spotsFor.map(({ g, dx, dy }) => ({ i: g.i, x: g.x + dx * TAG_OUT.x * s, y: g.y + dy * TAG_OUT.y * s, dx, dy }));
  return { w, h, s, wheels, tags };
}

/** The two turn buttons' box beside a wheel: as near it as leaves the other wheels, marks and tags in sight. */
export const TURN_BOX = { w: 103, h: 50 } as const;
export function turnBoxAt(L: TurntableLayout, i: number): { x: number; y: number; fromX: number; fromY: number } {
  const g = L.wheels[i]!, { w, h } = TURN_BOX, r = g.R * L.s * 1.08;
  const over = (cx: number, cy: number, x: number, y: number, rad: number) => {
    const dx = Math.max(0, Math.abs(cx - x) - w / 2), dy = Math.max(0, Math.abs(cy - y) - h / 2);
    return Math.max(0, rad - Math.hypot(dx, dy));
  };
  let best = { x: L.w / 2, y: L.h / 2 }, least = Infinity;
  for (let a = 0; a < 360; a += 6)
    for (let out = 0; out <= 84; out += 6) {
      const c = Math.cos((a * Math.PI) / 180), sn = Math.sin((a * Math.PI) / 180);
      // The box's nearest side stands clear of the wheel along this direction.
      const reach = r + 6 + out + Math.min(w / 2 / Math.max(0.01, Math.abs(c)), h / 2 / Math.max(0.01, Math.abs(sn)));
      const x = Math.min(L.w - w / 2 - 2, Math.max(w / 2 + 2, g.x + c * reach)), y = Math.min(L.h - h / 2 - 2, Math.max(h / 2 + 2, g.y - sn * reach));
      let cost = out * 0.12 + over(x, y, g.x, g.y, r + 4) * 6;
      for (const o of L.wheels) {
        if (o.i !== i) cost += over(x, y, o.x, o.y, o.R * L.s * 1.08 + 3) * 3;
        cost += over(x, y, o.x + Math.cos(o.mark) * (o.R + MARK_OUT) * L.s, o.y - Math.sin(o.mark) * (o.R + MARK_OUT) * L.s, L.s * 0.2 + 2) * 9;
      }
      for (const t of L.tags) cost += over(x, y, t.x, t.y, TAG.w / 2 + 1) * 4;
      // The link to it runs clear of the tags and marks too.
      const d = Math.hypot(x - g.x, y - g.y) || 1;
      const crosses = (ox: number, oy: number, rad: number) => {
        const along = Math.min(d, Math.max(0, ((ox - g.x) * (x - g.x) + (oy - g.y) * (y - g.y)) / d));
        return Math.max(0, rad - Math.hypot(ox - g.x - ((x - g.x) * along) / d, oy - g.y - ((y - g.y) * along) / d));
      };
      for (const t of L.tags) cost += crosses(t.x, t.y, 17) * 3;
      for (const o of L.wheels) cost += crosses(o.x + Math.cos(o.mark) * (o.R + MARK_OUT) * L.s, o.y - Math.sin(o.mark) * (o.R + MARK_OUT) * L.s, 13) * 3;
      // Right of the wheel, or under it, reads first.
      cost += (1 - c) * 0.8 + Math.max(0, sn) * 0.6;
      if (cost < least) {
        least = cost;
        best = { x, y };
      }
    }
  const d = Math.hypot(best.x - g.x, best.y - g.y) || 1;
  return { ...best, fromX: g.x + ((best.x - g.x) / d) * r * 0.86, fromY: g.y + ((best.y - g.y) / d) * r * 0.86 };
}
export function wheelAt(L: TurntableLayout, x: number, y: number): number {
  let best = -1, least = Infinity;
  for (const g of L.wheels) {
    const d = Math.hypot(x - g.x, y - g.y) / Math.max(24, g.R * L.s * 1.14);
    if (d <= 1 && d < least) {
      least = d;
      best = g.i;
    }
  }
  return best;
}

/* ------------------------------------------------------------------ drawing */
const lin = (ctx: Ctx, r: number, stops: readonly (readonly [number, string])[], a = Math.PI / 4) => {
  const c = Math.cos(a) * r, q = Math.sin(a) * r, g = ctx.createLinearGradient(-c, -q, c, q);
  for (const [at, col] of stops) g.addColorStop(at, col);
  return g;
};
export const rgba = (hex: string, a: number): string => {
  const n = parseInt(hex.slice(1), 16);
  return `rgb(${n >> 16} ${(n >> 8) & 255} ${n & 255} / ${a})`;
};
/** Light turned round a wheel's middle, as on lathed metal: `stops` go once round, from `a`. */
const lathe = (ctx: Ctx, stops: readonly (readonly [number, string])[], a: number) => {
  const g = ctx.createConicGradient(a, 0, 0);
  for (const [at, col] of stops) g.addColorStop(at, col);
  return g;
};
const LATHED = [[0, "#e9b04c"], [0.05, "#d08a30"], [0.13, "#a5611f"], [0.2, "#c78231"], [0.27, "#f2c873"], [0.33, "#fff0be"], [0.38, "#e6ac49"], [0.5, "#dc9a3b"], [0.6, "#f0b852"], [0.7, "#ffdd8d"], [0.78, "#f3c565"], [0.85, "#fff2c6"], [0.9, "#e2a744"], [1, "#e9b04c"]] as const;
const disc = (ctx: Ctx, r: number) => {
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, TAU);
};
function teethPath(ctx: Ctx, g: Wheel, s: number, turn: number, grow = 0): void {
  const root = (g.R - 0.055) * s + grow, tip = (g.R + 0.068) * s + grow, p = TAU / g.teeth;
  ctx.beginPath();
  for (let k = 0; k < g.teeth; k++) {
    const a = turn + k * p;
    for (const [r, o] of [[root, -0.5], [root, -0.31], [tip, -0.19], [tip, 0.19], [root, 0.31]] as const) {
      const q = a + o * p;
      ctx.lineTo(Math.cos(q) * r, Math.sin(q) * r);
    }
  }
  ctx.closePath();
}
/** The wheel's shadow on the deck. */
export function drawWheelShadow(ctx: Ctx, g: Wheel, s: number, turn: number): void {
  ctx.save();
  ctx.translate(g.x + s * 0.032, g.y + s * 0.058);
  ctx.shadowColor = "rgb(20 6 3 / 0.7)";
  ctx.shadowBlur = s * 0.092;
  // The gap behind the teeth is dark all round; each tooth then throws its own edge.
  disc(ctx, (g.R + 0.045) * s);
  ctx.fillStyle = "rgb(34 14 8 / 0.92)";
  ctx.fill();
  ctx.shadowBlur = 0;
  teethPath(ctx, g, s, turn, s * 0.012);
  ctx.fillStyle = "rgb(24 9 5 / 0.8)";
  ctx.fill();
  ctx.restore();
}
export interface WheelLook {
  /** The wheel's turn from its mark, radians, clockwise on screen. */
  turn: number;
  /** Not touched by the picked wheel. */
  quiet: number;
  /** The face filled with its colour (the finishes). */
  lit: number;
  /** The gold ring of the picked wheel, the blue ring of one it turns. */
  ring: "gold" | "blue" | null;
  locked: boolean;
  /** How much warmer and paler the metal stands (a win). */
  warm: number;
  blur: number;
}
export function drawWheel(ctx: Ctx, g: Wheel, s: number, look: WheelLook): void {
  const R = g.R * s, big = g.kind === "B", colour = JEWELS[g.i % JEWELS.length]!, m = big ? 1 : 0.62;
  ctx.save();
  ctx.translate(g.x, g.y);
  ctx.lineJoin = "round";
  // Teeth: lit brass on the top left, brown where they turn away, each with a dark outline and its own lit edge.
  teethPath(ctx, g, s, -g.phase + look.turn);
  ctx.strokeStyle = "#3a1a0a";
  ctx.lineWidth = Math.max(1.4, s * 0.034);
  ctx.stroke();
  ctx.fillStyle = lathe(ctx, [[0, "#c98434"], [0.08, "#ecb050"], [0.16, "#a4601f"], [0.25, "#cf8c36"], [0.35, "#a8641f"], [0.46, "#d99a3d"], [0.54, "#c27f2f"], [0.6, "#f0ba55"], [0.72, "#f8cc72"], [0.84, "#e6ab49"], [0.92, "#f6cf7e"], [1, "#c98434"]], 0);
  ctx.fill();
  ctx.strokeStyle = lin(ctx, R, [[0, "#fff4cf"], [0.34, "#fbdc9b"], [0.52, "#cf8d3c"], [0.75, "#a9682a"], [1, "#8a4d1b"]]);
  ctx.lineWidth = Math.max(0.8, s * 0.012);
  ctx.stroke();
  ctx.save();
  ctx.clip();
  teethPath(ctx, g, s, -g.phase + look.turn, -s * 0.024);
  ctx.strokeStyle = "rgb(120 62 16 / 0.5)";
  ctx.lineWidth = Math.max(0.6, s * 0.01);
  ctx.stroke();
  ctx.restore();
  const rim = R - s * 0.075 * (big ? 1 : 0.9), face = big ? R * 0.72 : R * 0.68;
  disc(ctx, rim + s * 0.02);
  ctx.fillStyle = lathe(ctx, LATHED, 0);
  ctx.fill();
  // The rim: brass bands of light.
  disc(ctx, rim);
  ctx.fillStyle = lin(ctx, rim, [[0, "#e2a94a"], [0.12, "#ffe9ad"], [0.27, "#e0a749"], [0.45, "#f3cd84"], [0.6, "#c98836"], [0.76, "#a5611f"], [0.9, "#dba552"], [1, "#8a4d18"]], Math.PI / 3);
  ctx.fill();
  disc(ctx, (rim + face) / 2 + s * 0.012 * m);
  ctx.strokeStyle = "rgb(110 60 18 / 0.7)";
  ctx.lineWidth = s * 0.012 * m;
  ctx.stroke();
  disc(ctx, face + s * 0.035 * m);
  ctx.strokeStyle = lin(ctx, face, [[0, "#fff6da"], [0.35, "#f6d083"], [0.6, "#a5642a"], [1, "#e9b765"]], Math.PI / 3);
  ctx.lineWidth = s * 0.026 * m;
  ctx.stroke();
  disc(ctx, face + s * 0.018 * m);
  ctx.fillStyle = "#1d0c06";
  ctx.fill();
  // The face: dark enamel, its colour lit from the top left whichever way the wheel stands.
  disc(ctx, face);
  ctx.fillStyle = lin(ctx, face, [[0, "#101a28"], [0.55, "#0f141f"], [1, "#17110e"]], Math.PI / 2.4);
  ctx.fill();
  ctx.save();
  ctx.clip();
  const gx = -face * 0.42, gy = -face * 0.42, glow = ctx.createRadialGradient(gx, gy, 0, gx, gy, face * 0.98);
  glow.addColorStop(0, rgba(colour, 0.95));
  glow.addColorStop(0.35, rgba(colour, 0.72));
  glow.addColorStop(0.72, rgba(colour, 0.22));
  glow.addColorStop(1, rgba(colour, 0));
  ctx.fillStyle = glow;
  ctx.fillRect(-face, -face, face * 2, face * 2);
  if (look.lit > 0) {
    ctx.fillStyle = rgba(colour, 0.2 * look.lit);
    ctx.fillRect(-face, -face, face * 2, face * 2);
  }
  // Spokes turn with the wheel; one stands under the jewel.
  const spokes = 8;
  ctx.rotate(-g.mark + look.turn);
  for (let k = 0; k < spokes; k++) {
    ctx.rotate(TAU / spokes);
    ctx.fillStyle = "#1a0b06";
    ctx.fillRect(0, -s * 0.045 * m, face, s * 0.09 * m);
    ctx.fillStyle = "rgb(204 158 84 / 0.8)";
    ctx.fillRect(face * 0.5, -Math.max(0.4, s * 0.005), face * 0.43, Math.max(0.8, s * 0.01));
  }
  if (look.lit > 0) {
    // Its light stands over the spokes too.
    ctx.fillStyle = rgba(colour, 0.28 * look.lit);
    ctx.fillRect(-face, -face, face * 2, face * 2);
  }
  ctx.restore();
  ctx.save();
  disc(ctx, face);
  ctx.clip();
  // The wall the face sits in: a dark ring all round it, blackest where they meet.
  disc(ctx, face);
  ctx.strokeStyle = "#231009";
  ctx.lineWidth = s * 0.085 * m;
  ctx.stroke();
  disc(ctx, face - s * 0.046 * m);
  ctx.strokeStyle = "rgb(0 0 0 / 0.7)";
  ctx.lineWidth = s * 0.014 * m;
  ctx.stroke();
  if (look.blur > 0) {
    // Speed: arcs of its colour trailing the jewel.
    ctx.lineCap = "round";
    const at = -g.mark + look.turn;
    for (let k = 0; k < 4; k++) {
      ctx.beginPath();
      ctx.arc(0, 0, face * (0.94 - k * 0.1), at - (1.9 - k * 0.32), at - 0.12);
      ctx.strokeStyle = rgba(k % 2 ? "#ffffff" : colour, 0.75 * look.blur);
      ctx.lineWidth = s * 0.018;
      ctx.stroke();
    }
  }
  ctx.restore();
  if (look.lit > 0) {
    ctx.save();
    ctx.globalAlpha = look.lit;
    ctx.shadowColor = colour;
    ctx.shadowBlur = s * 0.09;
    disc(ctx, face + s * 0.012);
    ctx.strokeStyle = colour;
    ctx.lineWidth = s * 0.045 * m;
    ctx.stroke();
    ctx.restore();
  }
  // The hub.
  const hub = look.locked ? R * 0.37 : R * (big ? 0.375 : 0.4);
  disc(ctx, hub + s * 0.03 * m);
  ctx.fillStyle = lin(ctx, hub, [[0, "#fff3cc"], [0.4, "#efc06a"], [0.7, "#a5642a"], [1, "#c9873a"]]);
  ctx.fill();
  disc(ctx, hub + s * 0.012 * m);
  ctx.fillStyle = "#1d0c06";
  ctx.fill();
  disc(ctx, hub - s * 0.016 * m);
  ctx.fillStyle = lathe(ctx, [[0, "#c47c2a"], [0.07, "#9a5418"], [0.16, "#b96f26"], [0.28, "#de9636"], [0.35, "#ffe3a2"], [0.4, "#cf8830"], [0.47, "#a45c1b"], [0.55, "#e2a240"], [0.66, "#f4c063"], [0.76, "#e8a742"], [0.84, "#ffeab2"], [0.89, "#d89033"], [1, "#c47c2a"]], 0);
  ctx.fill();
  if (look.locked) {
    disc(ctx, hub - s * 0.012);
    ctx.fillStyle = lin(ctx, hub, [[0, "#c08834"], [0.3, "#a56c28"], [0.44, "#e9c078"], [0.56, "#b67c33"], [0.8, "#8b5520"], [1, "#a8702f"]], Math.PI / 3.4);
    ctx.fill();
    const k = hub * 0.33;
    ctx.fillStyle = "#101a2b";
    ctx.strokeStyle = "#101a2b";
    ctx.lineWidth = k * 0.34;
    ctx.beginPath();
    ctx.arc(0, -k * 0.62, k * 0.62, Math.PI, 0);
    ctx.lineTo(k * 0.62, 0);
    ctx.moveTo(-k * 0.62, -k * 0.62);
    ctx.lineTo(-k * 0.62, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(-k, -k * 0.2, k * 2, k * 1.45, k * 0.16);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, k * 0.5, k * 0.24, 0, TAU);
    ctx.fillStyle = "#d7a34c";
    ctx.fill();
  } else {
    for (const q of [0.94, 0.7]) {
      disc(ctx, hub * q);
      ctx.strokeStyle = "rgb(96 48 10 / 0.8)";
      ctx.lineWidth = Math.max(0.7, s * 0.009);
      ctx.stroke();
    }
    disc(ctx, hub * 0.5);
    ctx.fillStyle = "#3a1a08";
    ctx.fill();
    disc(ctx, hub * 0.46);
    ctx.fillStyle = big ? lin(ctx, hub * 0.46, [[0, "#eef3f7"], [0.2, "#c3ccd6"], [0.42, "#7d8997"], [0.52, "#394654"], [0.6, "#5b6876"], [0.78, "#b9c4cf"], [1, "#8d99a6"]], Math.PI / 3.4) : "#0e1b30";
    ctx.fill();
  }
  if (look.quiet > 0) {
    disc(ctx, rim + s * 0.02);
    // Shade that keeps the brass brown rather than greying it.
    ctx.save();
    ctx.globalAlpha *= look.quiet;
    ctx.globalCompositeOperation = "multiply";
    ctx.fillStyle = "#9c7a5c";
    ctx.fill();
    ctx.restore();
  }
  if (look.warm > 0) {
    disc(ctx, rim);
    ctx.fillStyle = `rgb(255 222 150 / ${0.16 * look.warm})`;
    ctx.fill();
  }
  if (look.ring) {
    const gold = look.ring === "gold";
    ctx.save();
    ctx.shadowColor = gold ? "#ffe45a" : "#7fe6ff";
    ctx.shadowBlur = s * (gold ? 0.16 : 0.07);
    disc(ctx, rim - s * (gold ? 0.03 : 0.03));
    ctx.strokeStyle = gold ? "#fff07e" : "#93e8fb";
    ctx.lineWidth = s * (gold ? (big ? 0.042 : 0.04) : 0.024);
    ctx.stroke();
    if (gold) ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}
/** Where a wheel's jewel stands: `out` is its distance from the hub. */
export const jewelAt = (g: Wheel, s: number, turn: number): readonly [number, number] => {
  const a = -g.mark + turn, d = g.R * s * 0.665;
  return [g.x + Math.cos(a) * d, g.y + Math.sin(a) * d];
};
export function drawJewel(ctx: Ctx, g: Wheel, s: number, turn: number, dim = 0): void {
  const [x, y] = jewelAt(g, s, turn), r = s * (g.kind === "B" ? 0.187 : 0.118), colour = JEWELS[g.i % JEWELS.length]!;
  ctx.save();
  ctx.translate(x, y);
  ctx.save();
  ctx.shadowColor = "rgb(0 0 0 / 0.6)";
  ctx.shadowBlur = r * 0.22;
  ctx.shadowOffsetY = r * 0.16;
  disc(ctx, r * 1.17);
  ctx.fillStyle = "#2a1008";
  ctx.fill();
  ctx.restore();
  disc(ctx, r * 1.08);
  ctx.strokeStyle = lin(ctx, r, [[0, "#c98a4a"], [0.4, "#6e3514"], [0.75, "#8a4a1e"], [1, "#5a290f"]]);
  ctx.lineWidth = r * 0.12;
  ctx.stroke();
  disc(ctx, r);
  ctx.fillStyle = colour;
  ctx.fill();
  ctx.fillStyle = lin(ctx, r, [[0, "rgb(255 255 255 / 0.32)"], [0.46, "rgb(255 255 255 / 0)"], [0.56, "rgb(30 24 30 / 0.12)"], [0.68, "rgb(40 36 42 / 0.6)"], [0.84, "rgb(66 62 68 / 0.8)"], [1, "rgb(92 90 94 / 0.82)"]], Math.PI / 2.6);
  ctx.fill();
  const hi = ctx.createRadialGradient(-r * 0.36, -r * 0.4, 0, -r * 0.36, -r * 0.4, r * 0.49);
  hi.addColorStop(0, "rgb(255 255 255 / 0.98)");
  hi.addColorStop(0.3, "rgb(255 255 255 / 0.62)");
  hi.addColorStop(1, "rgb(255 255 255 / 0)");
  ctx.fillStyle = hi;
  ctx.fill();
  disc(ctx, r * 0.985);
  ctx.strokeStyle = "rgb(16 22 44 / 0.7)";
  ctx.lineWidth = r * 0.05;
  ctx.stroke();
  ctx.lineCap = "round";
  ctx.lineWidth = r * 0.09;
  ctx.strokeStyle = "rgb(255 255 255 / 0.6)";
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.8, -1.15, -0.35);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.76, 1.35, 1.95);
  ctx.stroke();
  if (dim > 0) {
    disc(ctx, r * 1.1);
    ctx.fillStyle = `rgb(20 8 14 / ${dim})`;
    ctx.fill();
  }
  ctx.restore();
}
/** A mark: a gold-framed arrowhead pointing in at its wheel. */
export function drawMark(ctx: Ctx, g: Wheel, s: number, glow = 0): void {
  const d = (g.R + MARK_OUT - 0.02) * s, k = s * (g.kind === "B" ? 0.225 : 0.18), colour = JEWELS[g.i % JEWELS.length]!;
  ctx.save();
  ctx.translate(g.x + Math.cos(g.mark) * d, g.y - Math.sin(g.mark) * d);
  ctx.rotate(-g.mark);
  const head = (q: number, back: number) => {
    ctx.beginPath();
    ctx.moveTo(-0.92 * q - 0.04 * k, 0.06 * q);
    ctx.lineTo(0.5 * q + back, -0.92 * q);
    ctx.lineTo(0.86 * q + back, -0.72 * q);
    ctx.lineTo(0.86 * q + back, 0.72 * q);
    ctx.lineTo(0.5 * q + back, 0.92 * q);
    ctx.lineTo(-0.92 * q - 0.04 * k, 0.16 * q);
    ctx.closePath();
  };
  ctx.lineJoin = "round";
  if (glow > 0) {
    ctx.shadowColor = colour;
    ctx.shadowBlur = s * 0.22 * glow;
  }
  head(k, 0);
  ctx.fillStyle = "#2a1007";
  ctx.fill();
  ctx.strokeStyle = "#2a1007";
  ctx.lineWidth = k * 0.16;
  ctx.stroke();
  ctx.shadowBlur = 0;
  head(k * 0.86, k * 0.02);
  const metal = ctx.createLinearGradient(-k, -k, k, k);
  metal.addColorStop(0, "#d99a45");
  metal.addColorStop(0.2, "#ffde8e");
  metal.addColorStop(0.45, "#7a4114");
  metal.addColorStop(0.75, "#c07a2e");
  metal.addColorStop(1, "#ffdf9a");
  ctx.fillStyle = metal;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-0.5 * k, 0);
  ctx.lineTo(0.5 * k, -0.62 * k);
  ctx.lineTo(0.5 * k, 0.62 * k);
  ctx.closePath();
  ctx.strokeStyle = "#241009";
  ctx.lineWidth = k * 0.16;
  ctx.stroke();
  ctx.fillStyle = colour;
  ctx.fill();
  ctx.restore();
}
export function drawTag(ctx: Ctx, L: TurntableLayout, t: TurntableLayout["tags"][number], alpha = 1): void {
  const g = L.wheels[t.i]!;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.beginPath();
  ctx.moveTo(g.x, g.y);
  ctx.lineTo(t.x, t.y);
  ctx.strokeStyle = "#2a130b";
  ctx.lineWidth = 8;
  ctx.stroke();
  const { w, h } = TAG;
  ctx.beginPath();
  ctx.roundRect(t.x - w / 2, t.y - h / 2, w, h, 7);
  const edge = ctx.createLinearGradient(0, t.y - h / 2, 0, t.y + h / 2);
  edge.addColorStop(0, "#f3cf88");
  edge.addColorStop(1, "#9a5a22");
  ctx.fillStyle = edge;
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(t.x - w / 2 + 1.5, t.y - h / 2 + 1.5, w - 3, h - 3, 5.5);
  ctx.fillStyle = "#24100a";
  ctx.fill();
  ctx.fillStyle = "#ffe9b0";
  ctx.font = `800 13px ${getComputedStyle(ctx.canvas).fontFamily}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("×2", t.x, t.y + 1);
  ctx.restore();
}
/** Which way a touched wheel turns: a white arrow round its hub, on the side away from the jewel. */
/** Where a held turn would bring a wheel's jewel: its path, and an empty setting at the end, gold when that is its mark. */
export function drawGhost(ctx: Ctx, g: Wheel, s: number, from: number, by: number, home: boolean): void {
  const colour = JEWELS[g.i % JEWELS.length]!, out = Math.hypot(...((q) => [q[0] - g.x, q[1] - g.y] as const)(jewelAt(g, s, from)));
  const [x, y] = jewelAt(g, s, from + by), r = s * (g.kind === "B" ? 0.187 : 0.118), a0 = from - g.mark, room = (r * 1.25) / out, dir = Math.sign(by);
  ctx.save();
  ctx.lineCap = "round";
  if (Math.abs(by) > room * 2)
    for (const [colourOf, wide] of [["rgb(20 8 4 / 0.8)", 5], [colour, 2.6]] as const) {
      ctx.beginPath();
      ctx.arc(g.x, g.y, out, a0 + dir * room, a0 + by - dir * room, dir < 0);
      ctx.setLineDash([0.1, 6]);
      ctx.strokeStyle = colourOf;
      ctx.lineWidth = wide;
      ctx.stroke();
    }
  ctx.setLineDash([]);
  ctx.translate(x, y);
  disc(ctx, r);
  ctx.fillStyle = rgba(colour, 0.5);
  ctx.fill();
  ctx.lineWidth = Math.max(4, r * 0.34);
  ctx.strokeStyle = "rgb(20 8 4 / 0.85)";
  ctx.stroke();
  ctx.lineWidth = Math.max(2.2, r * 0.18);
  ctx.strokeStyle = home ? "#ffd93b" : "#fff";
  if (home) {
    ctx.shadowColor = "#ffd93b";
    ctx.shadowBlur = 10;
  }
  ctx.stroke();
  ctx.restore();
}
export function drawArrow(ctx: Ctx, g: Wheel, s: number, dir: 1 | -1, jewel: number): void {
  const r = g.R * s * 0.535, mid = jewel + Math.PI, half = 0.66, a0 = mid - dir * half, a1 = mid + dir * half, w = Math.max(1.8, g.R * s * 0.032);
  ctx.save();
  ctx.translate(g.x, g.y);
  ctx.shadowColor = "rgb(0 0 0 / 0.6)";
  ctx.shadowBlur = 2;
  ctx.strokeStyle = ctx.fillStyle = "#fff";
  ctx.lineWidth = w;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(0, 0, r, a0, a1, dir < 0);
  ctx.stroke();
  const x = Math.cos(a1) * r, y = Math.sin(a1) * r, t = a1 + (dir * Math.PI) / 2, h = w * 2.1;
  ctx.beginPath();
  ctx.moveTo(x + Math.cos(t) * h, y + Math.sin(t) * h);
  ctx.lineTo(x + Math.cos(t + 2.2) * h * 0.9, y + Math.sin(t + 2.2) * h * 0.9);
  ctx.lineTo(x + Math.cos(t - 2.2) * h * 0.9, y + Math.sin(t - 2.2) * h * 0.9);
  ctx.fill();
  ctx.restore();
}
/** A burst of light at a stone. */
export function drawFlare(ctx: Ctx, x: number, y: number, r: number, colour: string, a: number, rays = true): void {
  if (a <= 0) return;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.translate(x, y);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
  g.addColorStop(0, `rgb(255 255 255 / ${rays ? a : 0.7 * a})`);
  g.addColorStop(0.14, rays ? `rgb(255 255 255 / ${0.7 * a})` : rgba(colour, 0.7 * a));
  g.addColorStop(0.4, rgba(colour, 0.42 * a));
  g.addColorStop(1, rgba(colour, 0));
  ctx.fillStyle = g;
  ctx.fillRect(-r, -r, r * 2, r * 2);
  ctx.fillStyle = `rgb(255 255 255 / ${0.85 * a})`;
  for (let k = 0; rays && k < 10; k++) {
    ctx.rotate(TAU / 10);
    const l = r * (k % 2 ? 0.44 : 0.72);
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.022);
    ctx.lineTo(l, 0);
    ctx.lineTo(0, r * 0.022);
    ctx.fill();
  }
  ctx.restore();
}
