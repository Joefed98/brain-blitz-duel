/**
 * Turntable's gears (the December 2026 looks build), drawn in code with no picture files: lit brass wheels with dark
 * enamel faces, a jewel each, gold-framed marks. A wheel is drawn round 0,0 with `s` px to a big wheel's pitch radius.
 * The light stays put while a wheel turns under it. Presentation only.
 */
import type { GearLevel, GearTrain } from "@/lib/duel/ringsGear";
import { GEAR_KIND } from "@/lib/duel/ringsGear";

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
/** The largest a big wheel is drawn, px (Easy's in the 390 px picture is 110). */
const LARGEST = 150;
export const MARK_OUT = 0.235;
export const TAG = { w: 40, h: 26 } as const;
/** A tag's middle from its wheel's, in big wheels' pitch radii. */
const TAG_OUT = { x: 0.83, y: 0.76 } as const;

export function turntableLayout(train: GearTrain, level: GearLevel, w: number, h: number): TurntableLayout {
  const spots = SPOTS[level][h / w > 1.56 ? 0 : 1], rad = Math.PI / 180;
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
  ctx.translate(g.x + s * 0.05, g.y + s * 0.075);
  teethPath(ctx, g, s, turn, s * 0.012);
  ctx.fillStyle = "rgb(24 9 5 / 0.72)";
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
  // Teeth: lit brass on the top left, brown where they turn away.
  teethPath(ctx, g, s, -g.phase + look.turn);
  ctx.fillStyle = lin(ctx, R, [[0, "#ffd98a"], [0.24, "#f3b44e"], [0.55, "#d8903a"], [0.8, "#b06a25"], [1, "#8d4d18"]]);
  ctx.fill();
  ctx.strokeStyle = lin(ctx, R, [[0, "#fff0c2"], [0.4, "#f5c979"], [0.7, "#a5662a"], [1, "#6a3812"]]);
  ctx.lineWidth = Math.max(1, s * 0.013);
  ctx.stroke();
  // Each tooth's own shaded foot.
  ctx.save();
  ctx.clip();
  teethPath(ctx, g, s, -g.phase + look.turn, -s * 0.03);
  ctx.strokeStyle = "rgb(110 56 14 / 0.4)";
  ctx.lineWidth = s * 0.016;
  ctx.stroke();
  ctx.restore();
  const rim = R - s * 0.075 * (big ? 1 : 0.9), face = big ? R * 0.72 : R * 0.68;
  disc(ctx, rim + s * 0.02);
  ctx.fillStyle = lin(ctx, R, [[0, "#c68b36"], [0.5, "#a96a24"], [1, "#77421a"]]);
  ctx.fill();
  // The rim: brass bands of light.
  disc(ctx, rim);
  ctx.fillStyle = lin(ctx, rim, [[0, "#e2a94a"], [0.12, "#ffe9ad"], [0.27, "#d6993c"], [0.45, "#edc377"], [0.6, "#bd7c2c"], [0.76, "#96571f"], [0.9, "#c98f45"], [1, "#6e3d16"]], Math.PI / 3);
  ctx.fill();
  disc(ctx, (rim + face) / 2 + s * 0.012 * m);
  ctx.strokeStyle = "rgb(120 68 20 / 0.55)";
  ctx.lineWidth = s * 0.014 * m;
  ctx.stroke();
  disc(ctx, face + s * 0.035 * m);
  ctx.strokeStyle = lin(ctx, face, [[0, "#8a5520"], [0.5, "#ffeec0"], [1, "#fff6da"]], Math.PI / 3);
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
    ctx.fillStyle = rgba(colour, 0.36 * look.lit);
    ctx.fillRect(-face, -face, face * 2, face * 2);
  }
  // Spokes turn with the wheel; one stands under the jewel.
  const spokes = 8;
  ctx.rotate(-g.mark + look.turn);
  for (let k = 0; k < spokes; k++) {
    ctx.rotate(TAU / spokes);
    ctx.fillStyle = "#1a0b06";
    ctx.fillRect(0, -s * 0.03 * m, face, s * 0.06 * m);
    ctx.fillStyle = "rgb(196 140 60 / 0.75)";
    ctx.fillRect(face * 0.5, -Math.max(0.5, s * 0.006), face * 0.46, Math.max(1, s * 0.012));
  }
  ctx.restore();
  ctx.save();
  disc(ctx, face);
  ctx.clip();
  disc(ctx, face + s * 0.03);
  ctx.strokeStyle = "rgb(0 0 0 / 0.55)";
  ctx.lineWidth = s * 0.09 * m;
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
  disc(ctx, hub + s * 0.018);
  ctx.fillStyle = "#1d0c06";
  ctx.fill();
  disc(ctx, hub);
  ctx.fillStyle = lin(ctx, hub, [[0, "#ffe6a8"], [0.2, "#eab04c"], [0.42, "#b87528"], [0.56, "#ffe0a0"], [0.72, "#c07c2c"], [1, "#8b4c17"]]);
  ctx.fill();
  if (look.locked) {
    disc(ctx, hub * 0.98);
    ctx.fillStyle = lin(ctx, hub, [[0, "#b27b2e"], [0.4, "#d9ab5c"], [0.6, "#a06c2c"], [1, "#7c4b1c"]], Math.PI / 3);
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
    for (const q of [0.8, 0.62]) {
      disc(ctx, hub * q);
      ctx.strokeStyle = "rgb(118 62 16 / 0.7)";
      ctx.lineWidth = Math.max(0.7, s * 0.009);
      ctx.stroke();
    }
    disc(ctx, hub * 0.5);
    ctx.fillStyle = "#3a1a08";
    ctx.fill();
    disc(ctx, hub * 0.46);
    ctx.fillStyle = big ? lin(ctx, hub * 0.46, [[0, "#8a98a6"], [0.3, "#e4ebf0"], [0.48, "#8d9aa7"], [0.52, "#3f4c5a"], [0.78, "#a4b0bc"], [1, "#4a5764"]], Math.PI / 3.4) : "#0e1b30";
    ctx.fill();
  }
  if (look.quiet > 0) {
    disc(ctx, rim + s * 0.02);
    ctx.fillStyle = `rgb(44 26 10 / ${0.42 * look.quiet})`;
    ctx.fill();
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
    disc(ctx, (rim + face) / 2 + s * (big ? 0.035 : 0.02));
    ctx.strokeStyle = gold ? "#fff07e" : "#93e8fb";
    ctx.lineWidth = s * (gold ? (big ? 0.05 : 0.046) : 0.026);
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
  const [x, y] = jewelAt(g, s, turn), r = s * (g.kind === "B" ? 0.178 : 0.115), colour = JEWELS[g.i % JEWELS.length]!;
  ctx.save();
  ctx.translate(x, y);
  ctx.save();
  ctx.shadowColor = "rgb(0 0 0 / 0.6)";
  ctx.shadowBlur = r * 0.35;
  ctx.shadowOffsetY = r * 0.16;
  disc(ctx, r * 1.13);
  ctx.fillStyle = "#3a1a0a";
  ctx.fill();
  ctx.restore();
  disc(ctx, r * 1.07);
  ctx.strokeStyle = lin(ctx, r, [[0, "#f3c27a"], [0.5, "#8a4a1c"], [1, "#d9924a"]]);
  ctx.lineWidth = r * 0.09;
  ctx.stroke();
  disc(ctx, r);
  ctx.fillStyle = colour;
  ctx.fill();
  ctx.fillStyle = lin(ctx, r, [[0, "rgb(255 255 255 / 0.25)"], [0.5, "rgb(255 255 255 / 0)"], [0.72, "rgb(30 24 34 / 0.5)"], [1, "rgb(22 18 26 / 0.78)"]], Math.PI / 2.6);
  ctx.fill();
  const hi = ctx.createRadialGradient(-r * 0.36, -r * 0.4, 0, -r * 0.36, -r * 0.4, r * 0.62);
  hi.addColorStop(0, "rgb(255 255 255 / 0.98)");
  hi.addColorStop(0.3, "rgb(255 255 255 / 0.62)");
  hi.addColorStop(1, "rgb(255 255 255 / 0)");
  ctx.fillStyle = hi;
  ctx.fill();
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
  const d = (g.R + MARK_OUT - 0.02) * s, k = s * (g.kind === "B" ? 0.2 : 0.165), colour = JEWELS[g.i % JEWELS.length]!;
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
  metal.addColorStop(0.4, "#7a4114");
  metal.addColorStop(0.75, "#c07a2e");
  metal.addColorStop(1, "#ffdf9a");
  ctx.fillStyle = metal;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-0.42 * k, 0);
  ctx.lineTo(0.5 * k, -0.6 * k);
  ctx.lineTo(0.5 * k, 0.6 * k);
  ctx.closePath();
  ctx.strokeStyle = "#241009";
  ctx.lineWidth = k * 0.2;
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
export function drawArrow(ctx: Ctx, g: Wheel, s: number, dir: 1 | -1, jewel: number): void {
  const r = g.R * s * 0.55, mid = jewel + Math.PI, half = 0.72, a0 = mid - dir * half, a1 = mid + dir * half, w = Math.max(1.6, g.R * s * 0.03);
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
  const x = Math.cos(a1) * r, y = Math.sin(a1) * r, t = a1 + (dir * Math.PI) / 2, h = w * 3.1;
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
