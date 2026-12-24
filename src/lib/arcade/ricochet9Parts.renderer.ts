/**
 * Moon Climb's painted parts (ricoRev 9, the December 2026 looks build; display only;
 * docs/design/signed-dec-2026/ricochet/look): clean flat shapes in a few tones each, lit by the moon. Everything here is
 * drawn in design px (390 across, 1.112 of the sim's px) at a place it is given; ricochet9Look.renderer.ts puts it on the
 * tower and keeps what does not change as pictures.
 */
import { actionCanvas, actionGlow, actionHash, clamp01, mix, ramp } from "./actionArt";
import { along, clip, disc, kept, lin, path, rad, rgba, rng, rr, shape, spline, TAU, tint, type Ctx, type Pt } from "./actionFlat.renderer";


export const MC_W = 390;
/** The walls' faces and a course of bricks. */
export const MC_L = 56;
export const MC_R = 334;
export const MC_ROW = 29;
const INK = "#0A0D20";

/* ---------------------------------------------------------------- the night */

/** Craters as [x, y, r] of the moon's radius, and its seas. */
const PITS = [[-0.42, -0.62, 0.11], [0.04, -0.66, 0.14], [0.4, -0.36, 0.09], [0.62, -0.1, 0.17], [-0.7, -0.06, 0.12], [-0.12, 0.14, 0.17], [0.22, -0.08, 0.07], [-0.3, 0.56, 0.13], [0.16, 0.6, 0.09], [0.52, 0.52, 0.12], [-0.6, 0.4, 0.07], [0.36, 0.14, 0.05], [-0.22, -0.3, 0.06]] as const;
const SEAS = [[-0.34, -0.3, 0.34, 0.24, 0.3], [-0.02, -0.1, 0.36, 0.28, 0], [0.3, 0.34, 0.3, 0.22, -0.4], [-0.45, 0.28, 0.22, 0.16, 0.2]] as const;
/** The moon at 0, 0, `r` its radius: a cream disc, its far edge turned from the light, seas and pits, three rings of haze. */
function moonDisc(g: Ctx, r: number): void {
  for (const [k, a] of [[1.52, 0.05], [1.28, 0.08], [1.12, 0.13]] as const) disc(g, 0, 0, r * k, `rgba(255,236,190,${a})`);
  disc(g, 0, 0, r, "#FFF3CF");
  clip(g, () => {
    g.beginPath();
    g.arc(0, 0, r, 0, TAU);
  }, () => {
    g.fillStyle = "#F0D79C";
    g.beginPath();
    g.arc(0, 0, r, 0, TAU);
    g.arc(-r * 0.13, -r * 0.11, r * 0.985, 0, TAU, true);
    g.fill();
    for (const [a, b, w, h, t] of SEAS) {
      g.beginPath();
      g.ellipse(a * r, b * r, w * r, h * r, t, 0, TAU);
      g.fillStyle = "rgba(232,202,140,0.55)";
      g.fill();
    }
    for (const [a, b, q] of PITS) {
      const [x, y, R] = [a * r, b * r, q * r];
      disc(g, x + R * 0.1, y + R * 0.12, R * 1.06, "#FFFBE6");
      disc(g, x, y, R, "#E3C486");
      clip(g, () => {
        g.beginPath();
        g.arc(x, y, R, 0, TAU);
      }, () => disc(g, x + R * 0.26, y + R * 0.3, R * 0.92, "#F3DDA6"));
    }
  });
}
/** A long flat cloud, its top lit. */
function cloud(g: Ctx, x: number, y: number, w: number, h: number, c: string, edge: string, seed: number): void {
  const q = rng(seed);
  const n = 7;
  const p: Pt[] = [];
  for (let i = 0; i <= n; i++) p.push([x + (w * i) / n, y - h * Math.sin((Math.PI * i) / n) * (0.55 + 0.7 * q())]);
  const top = (d: number) => {
    g.beginPath();
    g.moveTo(x - 14, y + d);
    for (let i = 0; i < n; i++) {
      const [a, b] = p[i]!;
      const [c1, e] = p[i + 1]!;
      const m = (a + c1) / 2;
      g.bezierCurveTo(a + 2, b - h * 0.55 + d, m, b - h * 0.5 + d, c1, e + d);
    }
    g.lineTo(x + w + 14, y + d);
    g.quadraticCurveTo(x + w / 2, y + h * 0.3 + d, x - 14, y + d);
    g.closePath();
  };
  top(0);
  g.fillStyle = edge;
  g.fill();
  top(2.2);
  g.fillStyle = c;
  g.fill();
}
function ridge(g: Ctx, y: number, amp: number, seed: number, fill: string, edge: string, H: number): void {
  const f = (x: number) => y - amp * (0.55 * Math.sin(x * 0.0135 + seed) + 0.32 * Math.sin(x * 0.031 + seed * 2.3) + 0.12 * Math.sin(x * 0.074 + seed * 5));
  g.beginPath();
  g.moveTo(-4, H);
  for (let x = -4; x <= 394; x += 3) g.lineTo(x, f(x));
  g.lineTo(394, H);
  g.closePath();
  g.fillStyle = fill;
  g.fill();
  g.beginPath();
  for (let x = -4; x <= 394; x += 3) g.lineTo(x, f(x));
  g.strokeStyle = edge;
  g.lineWidth = 1.2;
  g.stroke();
}
/** Front on: tiers, upturned eaves, lit windows, a moonlit edge. */
function pagoda(g: Ctx, x: number, base: number, s: number, body: string, roof: string, edge: string, tiers: number, win: string): void {
  let y = base;
  const w = 46 * s;
  for (let i = 0; i < tiers; i++) {
    const h = 24 * s * (1 - i * 0.05);
    const ww = w * (1 - i * 0.115);
    const e = ww * 0.84;
    const hh = 12 * s;
    g.fillStyle = body;
    g.fillRect(x - ww / 2, y - h, ww, h);
    g.fillStyle = "rgba(4,8,30,0.28)";
    g.fillRect(x - ww / 2, y - h, ww, h * 0.26);
    for (const q of [-0.27, 0, 0.27]) {
      g.fillStyle = win;
      g.fillRect(x + q * ww - 1.9 * s, y - h * 0.6, 3.8 * s, 8 * s);
      g.fillStyle = body;
      g.fillRect(x + q * ww - 0.3 * s, y - h * 0.6, 0.6 * s, 8 * s);
    }
    g.fillStyle = edge;
    g.fillRect(x + ww / 2 - 1.1, y - h, 1.1, h);
    y -= h;
    const top = y;
    const r = (d: number) => {
      g.beginPath();
      g.moveTo(x - e - 2 * s, top - 4 * s + d);
      g.quadraticCurveTo(x - e * 0.84, top + 4 * s, x - e * 0.66, top + 3 * s);
      g.lineTo(x + e * 0.66, top + 3 * s);
      g.quadraticCurveTo(x + e * 0.84, top + 4 * s, x + e + 2 * s, top - 4 * s + d);
      g.quadraticCurveTo(x + ww * 0.52, top - 1.5 * s + d, x + ww * 0.38, top - hh + d);
      g.lineTo(x - ww * 0.38, top - hh + d);
      g.quadraticCurveTo(x - ww * 0.52, top - 1.5 * s + d, x - e - 2 * s, top - 4 * s + d);
      g.closePath();
    };
    r(0);
    g.fillStyle = edge;
    g.fill();
    r(1.1);
    g.fillStyle = roof;
    g.fill();
    y -= hh * 0.86;
  }
  g.fillStyle = roof;
  g.fillRect(x - 1.2 * s, y - 32 * s, 2.4 * s, 32 * s);
  for (const q of [8, 14, 20]) disc(g, x, y - q * s, (6.4 - q * 0.18) * s, roof, undefined, 1, 0.26);
}
/** A four-pointed star. */
export function spark(g: Ctx, x: number, y: number, r: number, a: number): void {
  const was = g.globalAlpha;
  g.globalAlpha = was * a;
  g.fillStyle = "#EAF1FF";
  g.beginPath();
  for (let i = 0; i < 8; i++) {
    const q = (i * TAU) / 8;
    const k = i % 2 ? r * 0.16 : r;
    g.lineTo(x + Math.cos(q) * k, y + Math.sin(q) * k);
  }
  g.closePath();
  g.fill();
  g.globalAlpha = was;
  actionGlow(g, x, y, r * 2.4, "#BFD2FF", 0.5 * a, 3);
}

/** How the moon stands: its centre and radius (design px), and how strongly it blazes (the summit's finish). */
export interface McMoon {
  x: number;
  y: number;
  r: number;
  blaze: number;
}
const MOON_R = 100;
/** The whole night behind the shaft: sky and stars, the moon with its clouds, then the hills and pagodas `low` px down. */
/** The moon's blue and gold light on the sky, one picture (the frame rate pass, 24 Dec 2026: two of the frame's three widest lights). */
let lightPic: HTMLCanvasElement | null | undefined;
function moonLight(g: Ctx, m: McMoon): void {
  if (lightPic === undefined) {
    const made = actionCanvas(256, 256);
    if (made) {
      actionGlow(made.ctx, 128, 128, 128, "#5C7FE0", 0.42, 3);
      actionGlow(made.ctx, 128, 128, (128 * 3) / 5.4, "#F2D090", 0.4, 3);
    }
    lightPic = made?.canvas ?? null;
  }
  if (!lightPic) return;
  const r = m.r * 5.4;
  const was = g.globalCompositeOperation;
  g.globalCompositeOperation = "lighter";
  g.drawImage(lightPic, m.x - r, m.y - r, r * 2, r * 2);
  g.globalCompositeOperation = was;
}
export function mcNight(g: Ctx, H: number, m: McMoon, low: number): void {
  kept(g, `sky:${Math.round(H)}`, 0, 0, [0, 0, MC_W, H], (q) => {
    q.fillStyle = lin(q, 0, 0, 0, H, [[0, "#060919"], [0.26, "#0D1638"], [0.55, "#1A2C68"], [0.8, "#2A4488"], [1, "#35549C"]]);
    q.fillRect(0, 0, MC_W, H);
    const n = rng(23);
    for (let i = 0; i < 120; i++) {
      const x = 58 + n() * 274;
      const y = n() * H * 0.62;
      const r = 0.45 + n() * 0.55;
      disc(q, x, y, r, `rgba(226,234,255,${(0.35 + 0.6 * n()) * (1 - y / H)})`);
    }
  });
  for (const [x, y, r, a] of [[112, 44, 7, 0.95], [286, 66, 5, 0.8], [152, 128, 5, 0.75], [92, 232, 6, 0.8], [312, 174, 4.5, 0.6], [212, 24, 4, 0.65], [84, 396, 4, 0.5]] as const) {
    if (Math.hypot(x - m.x, y - m.y) > m.r * 1.55) spark(g, x, y, r, a);
  }
  if (m.blaze > 0) {
    actionGlow(g, m.x, m.y, m.r * 4.2, "#FFE2A0", 0.55 * m.blaze, 3);
    actionGlow(g, m.x, m.y, m.r * 2.2, "#FFF3D0", 0.55 * m.blaze, 3);
  }
  moonLight(g, m);
  g.save();
  g.translate(m.x, m.y);
  g.scale(m.r / MOON_R, m.r / MOON_R);
  kept(g, "moon", 0, 0, [-154, -154, 308, 308], (q) => moonDisc(q, MOON_R));
  g.restore();
  actionGlow(g, m.x, m.y, m.r * 1.5, "#FFE9B8", 0.14, 3);
  kept(g, "clouds", 0, Math.round(m.y), [0, -150, MC_W, 260], (q) => {
    cloud(q, 60, 58, 150, 15, "#35477F", "#8FA0CC", 3);
    cloud(q, 196, 84, 150, 17, "#3A4D88", "#D8CDB6", 8);
    cloud(q, 236, -118, 112, 11, "#1F2E62", "#5F74B2", 5);
    cloud(q, 40, -60, 96, 10, "#223268", "#6A7FBC", 12);
  });
  // The hills and pagodas, painted once with room to sink as he climbs.
  const b = H * 0.86 + 40;
  kept(g, `land:${Math.round(H)}`, 0, low, [0, b - 400, MC_W, H - b + 400], (q) => {
    const haze = (y0: number, c: string, a: number) => {
      q.fillStyle = lin(q, 0, y0, 0, H, [[0, rgba(c, 0)], [1, rgba(c, a)]]);
      q.fillRect(0, y0, MC_W, H - y0);
    };
    ridge(q, b - 150, 26, 1.2, "#2B4286", "#5B78C0", H);
    haze(b - 170, "#5F80CC", 0.5);
    pagoda(q, 96, b - 34, 0.86, "#253A7C", "#1F3270", "#6C88CE", 6, "rgba(255,206,132,0.50)");
    pagoda(q, 312, b - 42, 0.7, "#293F83", "#233776", "#6C88CE", 5, "rgba(255,206,132,0.44)");
    ridge(q, b - 58, 22, 3.6, "#233A7C", "#5673BC", H);
    haze(b - 100, "#587AC8", 0.42);
    pagoda(q, 206, b + 70, 1.55, "#1F3470", "#192B60", "#5875BE", 6, "rgba(255,202,120,0.42)");
    ridge(q, b + 30, 18, 5.1, "#182A60", "#4A66AE", H);
    haze(b - 40, "#3E5EAC", 0.4);
    haze(b - 330, "#3A59A8", 0.5);
  });
}

/* ---------------------------------------------------------------- the walls */

const BRICKS = ["#3D4664", "#454F70", "#384160", "#49547A", "#414B6A"];
/** Courses in the kept strip of bricks; it repeats after them. */
const COURSES = 28;
/** One wall's bricks over the strip, 0 to 56 out to in (mirrored for the right wall by its caller). */
function brickStrip(g: Ctx, side: number, wide: number): void {
  g.fillStyle = "#1B2138";
  g.fillRect(-wide, 0, wide + 56, COURSES * MC_ROW);
  for (let r = 0; r < COURSES; r++) {
    const y = r * MC_ROW;
    const cut = r % 2 ? 20 : 38;
    const course: [number, number, number][] = [[cut, 57, 1], [cut - 48, cut, 0]];
    for (let x = cut - 48, n = 2; x > -wide; x -= 48) course.push([x - 48, x, n++]);
    for (const [a, b, id] of course) {
      const h = actionHash(r * 2 + id * 101, 4 + side);
      const c = tint(BRICKS[Math.floor(h * 5)]!, "#8C98C4", 0.1);
      const w = b - a - 2;
      rr(g, a + 1, y + 1, w, MC_ROW - 2, 2.5, tint(BRICKS[Math.floor(h * 5)]!, "#1B2138", 0.42));
      rr(g, a + 1, y + 1, w, MC_ROW - 5, 2.5, c);
      g.fillStyle = "rgba(214,224,255,0.16)";
      g.fillRect(a + 3, y + 1, w - 4, 1.2);
      if (h > 0.7) {
        const u = a + 8 + h * 9;
        g.strokeStyle = "rgba(16,20,42,0.55)";
        g.lineWidth = 1;
        path(g, [[u, y + 2], [u + 4, y + 9], [u + 1, y + 14]], false);
        g.stroke();
      }
      if (h < 0.16) {
        g.fillStyle = "rgba(16,20,42,0.35)";
        g.fillRect(a + 7, y + 17, 7, 1.4);
      }
    }
  }
  g.fillStyle = lin(g, 0, 0, 56, 0, [[0, "rgba(5,8,26,0.70)"], [0.55, "rgba(5,8,26,0.22)"], [1, "rgba(5,8,26,0)"]]);
  g.fillRect(-wide, 0, wide + 56, COURSES * MC_ROW);
}
/** The two walls from `top` to `bottom`; `foot` is the screen y of the world's floor, so the courses climb with the tower. */
export function mcWalls(g: Ctx, top: number, bottom: number, foot: number, H: number, moonY: number): void {
  const L = COURSES * MC_ROW;
  g.save();
  g.beginPath();
  g.rect(0, top, MC_L, bottom - top);
  g.rect(MC_R, top, MC_W - MC_R, bottom - top);
  g.clip();
  for (const side of [0, 1]) {
    g.save();
    if (side) {
      g.translate(MC_W, 0);
      g.scale(-1, 1);
    }
    for (let y = foot - Math.ceil((foot - top) / L) * L; y < bottom; y += L) kept(g, `bricks:${side}`, 0, y, [0, 0, MC_L, L], (q) => brickStrip(q, side, 0));
    // The moon's light on them, strongest level with it.
    kept(g, "wall-light", 0, moonY, [0, -520, MC_L, 1040], (q) => {
      for (const [x, w, k] of [[0, 30, 0.62], [30, 26, 1]] as const) {
        const stops: [number, string][] = [];
        for (let i = 0; i <= 20; i++) stops.push([i / 20, `rgba(140,152,196,${(0.34 * k * Math.exp(-((((i / 10 - 1) * 520) / 230) ** 2))).toFixed(3)})`]);
        q.fillStyle = lin(q, 0, -520, 0, 520, stops);
        q.fillRect(x, -520, w, 1040);
      }
    });
    g.restore();
  }
  g.restore();
  // The corners in the moonlight, and the shade they throw into the shaft.
  const lit = lin(g, 0, 0, 0, H, [[0, "rgba(180,198,246,0.55)"], [clamp01(moonY / H), "#FFF6DC"], [1, "rgba(168,190,244,0.45)"]]);
  g.fillStyle = lit;
  g.fillRect(MC_L - 1.2, top, 2.2, bottom - top);
  g.fillRect(MC_R - 1, top, 2.2, bottom - top);
  g.fillStyle = lin(g, MC_L + 1, 0, MC_L + 28, 0, [[0, "rgba(4,8,30,0.34)"], [1, "rgba(4,8,30,0)"]]);
  g.fillRect(MC_L + 1, top, 27, bottom - top);
  g.fillStyle = lin(g, MC_R - 1, 0, MC_R - 28, 0, [[0, "rgba(4,8,30,0.34)"], [1, "rgba(4,8,30,0)"]]);
  g.fillRect(MC_R - 28, top, 27, bottom - top);
}
/** More of a wall beside the screen's shaft (a wide window), `w` px of it outwards from (x, y). */
export function mcWallBeside(g: Ctx, side: number, w: number, y: number, h: number): void {
  const L = COURSES * MC_ROW;
  for (let at = y + h - Math.ceil(h / L) * L; at < y + h; at += L) {
    g.save();
    g.translate(0, at);
    brickStrip(g, side, w);
    g.restore();
  }
}

/** A niche in a wall and its lantern's light on the bricks; `on` 1 lit, 0 out. */
export function mcNiche(g: Ctx, side: number, y: number, on: number): void {
  const x = side ? 358 : 32;
  if (on > 0.05) actionGlow(g, x, y, 74, "#FF7A3A", 0.62 * on, 3);
  const step = Math.round(clamp01(on) * 4) / 4;
  kept(g, `niche:${step}`, x, y, [-20, -34, 40, 62], (q) => {
    const arch = (w: number, y0: number, y1: number) => {
      q.beginPath();
      q.moveTo(-w, y1);
      q.lineTo(-w, y0);
      q.arc(0, y0, w, Math.PI, 0);
      q.lineTo(w, y1);
      q.closePath();
    };
    arch(17, -14, 22);
    q.fillStyle = tint("#454C6E", "#8A5A62", step);
    q.fill();
    arch(13, -14, 19);
    q.fillStyle = "#2A1424";
    q.fill();
    rr(q, -18, 19, 36, 4.5, 1.5, tint("#6C769E", "#B97F72", step));
  });
  if (on > 0.05) actionGlow(g, x, y, 17, "#FF6A2C", 0.7 * on, 3);
  mcLantern(g, x, y + 1, 9.5, on, { string: 9 });
}

/* ---------------------------------------------------------------- what the walls carry */

/** A thin sheet of ice on the bricks, its edge bright: from 0 to `L` down the wall, all of it inside. */
export function mcIce(g: Ctx, side: number, L: number): void {
  const x = 0;
  const d = side ? 1 : -1;
  const y1 = L - 25;
  const k = clamp01(y1 / 182);
  const p: Pt[] = [[x - d * 2, 5], [x + d * 13, 0], [x + d * 25, 12 * k], [x + d * 29, 44 * k], [x + d * 24, 78 * k], [x + d * 31, 118 * k], [x + d * 27, y1 - 24 * k], [x + d * 25, y1 + 6], [x + d * 21, y1 - 4], [x + d * 17, y1 + 20], [x + d * 13, y1 - 1], [x + d * 8, y1 + 25], [x + d * 4, y1 + 2], [x - d * 0.5, y1 + 13], [x - d * 2, y1 - 4]];
  shape(g, p, "rgba(120,206,248,0.62)");
  clip(g, () => path(g, p), () => {
    for (let y = -6, i = 0; y < y1; y += 42, i++) {
      const w = [16, 6, 24, 9, 16][i % 5]!;
      shape(g, [[x - 40, y + 40], [x - 40, y + 40 + w], [x + 40, y - 40 + w], [x + 40, y - 40]], "rgba(222,247,255,0.46)");
    }
    g.strokeStyle = "rgba(255,255,255,0.75)";
    g.lineWidth = 1;
    for (let b = 52, i = 0; b < y1 - 20; b += 52, i++) {
      const a = [8, 14, 7][i % 3]!;
      path(g, [[x + d * a, b], [x + d * (a + 7), b + 9], [x + d * (a + 3), b + 18]], false);
      g.moveTo(x + d * (a + 7), b + 9);
      g.lineTo(x + d * (a + 13), b + 8);
      g.stroke();
    }
  });
  g.strokeStyle = "rgba(214,244,255,0.95)";
  g.lineWidth = 1.3;
  g.lineJoin = "round";
  path(g, p);
  g.stroke();
  rr(g, side ? -3 : -1, 0, 4, L, 2, "#F4FDFF");
}

/** One flat pelt of moss with a ragged edge, tufts picked out in two lighter greens, trailing at its foot: 0 to `L`. */
export function mcMoss(g: Ctx, side: number, L0: number): void {
  const x = 0;
  const d = side ? 1 : -1;
  const L = L0 - 26;
  const y1 = L;
  const N = Math.max(6, Math.round(L / 10.7));
  const wide = (t: number) => 9 + 25 * Math.pow(Math.max(0, Math.sin(Math.PI * clamp01(t * 0.92 + 0.04))), 0.6) + 5 * Math.sin(t * 19);
  const body = (k: number, dy: number) => {
    g.beginPath();
    g.moveTo(x - d * 5, 9 + dy);
    g.quadraticCurveTo(x + d * 4, dy, x + d * wide(0) * k, 3 + dy);
    for (let i = 0; i < N; i++) {
      const a = i / N;
      const b = (i + 1) / N;
      g.quadraticCurveTo(x + d * (wide((a + b) / 2) * k + 7), ((a + b) / 2) * L + dy, x + d * wide(b) * k, b * L + dy);
    }
    const e = wide(1) * k;
    const T = [30, 14, 34, 20, 9];
    for (let i = 0; i < 5; i++) {
      const a = e - ((e + 5) * i) / 5;
      const b = e - ((e + 5) * (i + 1)) / 5;
      g.bezierCurveTo(x + d * a, y1 + T[i]! + dy, x + d * b, y1 + T[i]! + dy, x + d * b, y1 + dy);
    }
    for (let i = N; i > 0; i--) {
      const a = i / N;
      const b = (i - 1) / N;
      g.quadraticCurveTo(x - d * 10, 6 + ((a + b) / 2) * (L - 6) + dy, x - d * 5, 6 + b * (L - 6) + dy);
    }
    g.closePath();
  };
  body(1.06, 2.6);
  g.fillStyle = "#0C3020";
  g.fill();
  body(1, 0);
  g.fillStyle = "#28783C";
  g.fill();
  g.save();
  body(1, 0);
  g.clip();
  g.fillStyle = "#1D5F33";
  g.fillRect(side ? 15 : -60, -10, 45, L + 60);
  const rows = Math.max(8, Math.round(L / 10));
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < 4; c++) {
      const h = actionHash(r, c + 40);
      const X = x + d * (-2 + c * 10 + (r % 2) * 5);
      const y = 6 + r * (L / (rows - 1)) + h * 4;
      const col = c < 2 ? (h > 0.45 ? "#8ED95F" : "#4FA648") : "#3A8F43";
      for (const [a, b, q] of [[-2.6, 1.2, 2.5], [2.4, 1.4, 2.2], [0, -1.8, 2.7]] as const) disc(g, X + a, y + b, q, col);
    }
  g.restore();
}

/** A leaf in two flat halves, the lit one above. */
function leaf(g: Ctx, x: number, y: number, a: number, L: number, w: number): void {
  g.save();
  g.translate(x, y);
  g.rotate(a);
  const up = Math.cos(a) >= 0 ? -1 : 1;
  for (const [s, c] of [[-up, "#1F5E30"], [up, "#4FA341"]] as const) {
    g.beginPath();
    g.moveTo(0, 0);
    g.bezierCurveTo(L * 0.24, s * w, L * 0.68, s * w * 0.9, L, 0);
    g.closePath();
    g.fillStyle = c;
    g.fill();
  }
  g.strokeStyle = "#C2F07E";
  g.lineWidth = Math.max(0.6, L * 0.028);
  g.lineCap = "round";
  g.beginPath();
  g.moveTo(L * 0.06, 0);
  g.lineTo(L * 0.86, 0);
  g.stroke();
  g.restore();
}
/** Two stems twined together with broad leaves, something to climb: 0 to `L` down the wall. */
export function mcVines(g: Ctx, side: number, L: number): void {
  const d = side ? -1 : 1;
  const q = rng(12);
  for (let k = 0; k < 2; k++) {
    const p: Pt[] = [];
    const n = Math.max(4, Math.round((L - 8) / 12));
    for (let i = 0; i <= n; i++) {
      const y = 4 + ((L - 8) * i) / n;
      p.push([d * (5 + 7 * Math.sin(y * 0.05 + k * Math.PI)), y]);
    }
    for (const [w, c] of [[6.4, "#0E2A1A"], [4, "#3F7D34"], [1.4, "#A6DB62"]] as const) {
      spline(g, p);
      g.strokeStyle = c;
      g.lineWidth = w;
      g.lineCap = "round";
      g.stroke();
    }
    for (let y = 10 + k * 8; y < L - 14; y += 17) {
      const [a, b] = along(p, (y - 4) / (L - 8));
      const e = q() < 0.5 ? 0.5 : Math.PI - 0.5;
      leaf(g, a, b, e + (q() - 0.5) * 0.7, 15 + q() * 4, 7.5);
    }
  }
}

/** A sword straight out of the wall at (x, y): `len` of blade, `half` its half thickness, `out` how much of it shows. */
export function mcBlade(g: Ctx, side: number, y: number, len: number, half: number, out = 1): void {
  if (out <= 0.01) return;
  g.save();
  g.translate(side ? MC_R : MC_L, y);
  if (side) g.scale(-1, 1);
  if (out < 1) {
    // Drawn back into the wall: nothing of it passes the guard inwards.
    g.beginPath();
    g.rect(-60, -30, 62, 60);
    g.rect(0, -30, len * out + 2, 60);
    g.clip();
    g.translate(-len * (1 - out), 0);
  }
  kept(g, `blade:${len}`, 0, 0, [-40, -20, len + 60, 40], (q) => {
    const h = half - 0.4;
    actionGlow(q, len * 0.58, 0, 30, "#C8D8FF", 0.28, 3);
    rr(q, -34, -5, 33, 10, 3, "#8E1626", INK, 1.4);
    for (let i = 0; i < 4; i++) shape(q, [[-31 + i * 7.6, -4], [-26 + i * 7.6, -4], [-23 + i * 7.6, 0], [-26 + i * 7.6, 4], [-31 + i * 7.6, 4], [-28 + i * 7.6, 0]], "#E8485A");
    shape(q, [[1, -h], [len - 11, -h], [len, h], [1, h]], "#F6FAFF", INK, 1.6);
    shape(q, [[2, -h + 0.8], [len - 11.5, -h + 0.8], [len - 7, -0.4], [2, -0.4]], "#93A3C4");
    q.fillStyle = "#FFFFFF";
    q.fillRect(3, h - 2, len - 8, 1.2);
    rr(q, -4, -11, 7, 22, 2.4, "#F2C04A", INK, 1.4);
    q.fillStyle = "#FFF0B4";
    q.fillRect(-2.4, -9.4, 1.8, 18.8);
  });
  g.restore();
}

/** A throwing star at (x, y), `r` its reach, turning; `dir` the way it flies. */
export function mcStar(g: Ctx, x: number, y: number, r: number, dir: number, turn: number): void {
  const k = r / 18;
  g.save();
  g.translate(x, y);
  g.scale(k, k);
  if (dir) {
    g.save();
    if (dir < 0) g.scale(-1, 1);
    kept(g, "star-trail", 0, 0, [-56, -14, 50, 28], (q) => {
      for (let i = 0; i < 3; i++) {
        const end = -(52 - Math.abs(i - 1) * 16);
        q.beginPath();
        q.moveTo(-12, -9 + i * 9);
        q.lineTo(end, -9 + i * 9);
        q.strokeStyle = lin(q, -12, 0, -54, 0, [[0, "rgba(226,236,255,0.75)"], [1, "rgba(226,236,255,0)"]]);
        q.lineWidth = i === 1 ? 2.2 : 1.4;
        q.lineCap = "round";
        q.stroke();
      }
    });
    g.restore();
  }
  g.rotate(turn);
  kept(g, "star", 0, 0, [-20, -20, 40, 40], (q) => {
    disc(q, 0, 0, 18, "rgba(200,216,255,0.16)");
    const pts: Pt[] = [];
    for (let i = 0; i < 8; i++) {
      const a = (i * TAU) / 8;
      const e = i % 2 ? 7.2 : 18;
      pts.push([Math.cos(a) * e, Math.sin(a) * e]);
    }
    shape(q, pts, "#E9F0FF", INK, 1.8);
    for (let i = 0; i < 4; i++) {
      const a = (i * TAU) / 4;
      shape(q, [[0, 0], [Math.cos(a) * 17, Math.sin(a) * 17], [Math.cos(a + TAU / 8) * 6, Math.sin(a + TAU / 8) * 6]], "#7F8FB2");
    }
    disc(q, 0, 0, 6, "#FF3544", INK, 1.4);
    disc(q, 0, 0, 2, "#FFE9C8");
  });
  g.restore();
}

/** The resting stone on its chain, between gold bands: centred on x, from y0 to y1, `half` to each side. */
export function mcLedge(g: Ctx, x: number, y0: number, y1: number, half: number): void {
  const L = y1 - y0;
  kept(g, `ledge:${L.toFixed(1)}`, x, y0, [-half - 8, -128, half * 2 + 16, L + 134], (g) => {
    for (let y = -120, i = 0; y < -4; y += 8, i++) {
      g.globalAlpha = ramp(-124, -60, y);
      g.beginPath();
      if (i % 2) g.roundRect(-1.2, y - 4.5, 2.4, 9, 1.2);
      else g.ellipse(0, y, 3.4, 4.9, 0, 0, TAU);
      g.strokeStyle = "#0B1028";
      g.lineWidth = 3;
      g.stroke();
      g.strokeStyle = "#A9B8DC";
      g.lineWidth = 1.5;
      g.stroke();
    }
    g.globalAlpha = 1;
    const n = 4;
    const h = L / n;
    const w = half - 0.6;
    g.fillStyle = "#1B2138";
    g.fillRect(-half, 0, half * 2, L);
    for (let i = 0; i < n; i++) {
      rr(g, -w, i * h + 1, w * 2, h - 2, 2.5, "#333C5A");
      rr(g, -w, i * h + 1, w * 2, h - 5, 2.5, i % 2 ? "#485682" : "#39456D");
      g.fillStyle = "rgba(226,234,255,0.55)";
      g.fillRect(-w + 2, i * h + 1, w * 2 - 3, 1.2);
    }
    g.fillStyle = "rgba(255,244,214,0.75)";
    g.fillRect(w - 1, 0, 1.6, L);
    g.fillStyle = "rgba(13,19,48,0.6)";
    g.fillRect(-half, 0, 1.8, L);
    for (const y of [0, L - 9]) {
      rr(g, -half - 1, y, half * 2 + 2, 9, 2.5, "#C98A22", INK, 1.4);
      rr(g, -half - 1, y + 1, half * 2 + 2, 4, 2, "#FFD766");
      // Place the rivets inside even the narrowest dealt cap.
      for (const q of [-half * 0.68, 0, half * 0.68]) disc(g, q, y + 4.6, 1.3, "#7A4C0E");
    }
  });
}

/* ---------------------------------------------------------------- lanterns */

/** A paper lantern, `r` its half width; `lit` 1 to 0. */
function paperLantern(g: Ctx, r: number, lit: number, string: number): void {
  if (string) {
    g.strokeStyle = "#1A0E12";
    g.lineWidth = Math.max(0.8, r * 0.06);
    g.beginPath();
    g.moveTo(0, -r * 0.98);
    g.lineTo(0, -r - string);
    g.stroke();
  }
  const ty = r * 1.02;
  g.strokeStyle = "#C98A1E";
  g.lineWidth = r * 0.09;
  g.beginPath();
  g.moveTo(0, r * 0.9);
  g.lineTo(0, ty + r * 0.26);
  g.stroke();
  disc(g, 0, ty + r * 0.27, r * 0.115, lit > 0.4 ? "#FFD25C" : "#8A6420");
  for (let i = -3; i <= 3; i++) {
    g.beginPath();
    g.moveTo(i * r * 0.018, ty + r * 0.36);
    g.quadraticCurveTo(i * r * 0.05, ty + r * 0.7, i * r * 0.068, ty + r * 1.02);
    g.strokeStyle = i % 2 ? "#FF5A32" : "#B81A16";
    g.globalAlpha = 0.35 + 0.65 * Math.max(lit, 0.4);
    g.lineWidth = r * 0.058;
    g.stroke();
  }
  g.globalAlpha = 1;
  const V = r * 0.88;
  const body = () => {
    g.beginPath();
    g.ellipse(0, 0, r, V, 0, 0, TAU);
  };
  body();
  g.fillStyle = rad(g, 0, V * 0.16, 0, r * 1.05, [[0, "#6E1614"], [0.7, "#4C0E10"], [1, "#260609"]]);
  g.fill();
  if (lit > 0) {
    g.globalAlpha = lit;
    body();
    g.fillStyle = rad(g, 0, V * 0.18, 0, r * 1.08, [[0, "#FFF3B0"], [0.16, "#FFD868"], [0.4, "#FF8A2C"], [0.68, "#F03A1A"], [0.9, "#C4170F"], [1, "#8E0C0C"]]);
    g.fill();
    g.globalAlpha = 1;
  }
  clip(g, body, () => {
    for (let i = -4; i <= 4; i++) {
      const a = (i / 5) * 1.25;
      const yy = Math.sin(a) * V;
      const rx = Math.cos(a) * r * 1.02;
      g.beginPath();
      g.ellipse(0, yy - V * 0.02, rx, V * 0.085, 0, 0, Math.PI);
      g.strokeStyle = lit > 0.3 ? "rgba(120,14,8,0.62)" : "rgba(12,2,6,0.55)";
      g.lineWidth = r * 0.05;
      g.stroke();
      g.beginPath();
      g.ellipse(0, yy + r * 0.03, rx, V * 0.085, 0, 0, Math.PI);
      g.strokeStyle = lit > 0.3 ? "rgba(255,196,110,0.30)" : "rgba(150,120,160,0.12)";
      g.lineWidth = r * 0.035;
      g.stroke();
    }
    g.lineWidth = r * 0.16;
    g.strokeStyle = "rgba(226,234,255,0.42)";
    g.beginPath();
    g.ellipse(0, 0, r * 0.98, V * 0.98, 0, -0.2, 1.2);
    g.stroke();
  });
  for (const s of [-1, 1]) {
    const yy = s * V * 0.9;
    const stops = lit > 0.3 ? ([[0, "#9A6014"], [0.3, "#FFDC74"], [0.5, "#FFF3BE"], [0.75, "#EFAF36"], [1, "#8A5410"]] as const) : ([[0, "#3E2A10"], [0.35, "#A98240"], [1, "#33220E"]] as const);
    rr(g, -r * 0.46, yy - r * 0.115, r * 0.92, r * 0.23, r * 0.08, lin(g, -r * 0.46, 0, r * 0.46, 0, stops));
  }
}
const LANTERN_AT = 28;
export function mcLantern(g: Ctx, x: number, y: number, r: number, lit = 1, o: { sway?: number; string?: number; flare?: number } = {}): void {
  if (lit > 0.02) {
    actionGlow(g, x, y, r * 4.4, "#FF4A1C", 0.34 * lit * (1 + (o.flare ?? 0)), 3);
    actionGlow(g, x, y, r * 2.3, "#FF8A3A", 0.42 * lit * (1 + (o.flare ?? 0)), 3);
  }
  // Small ones are copied from a smaller picture, so they stay clean.
  const size = r > 13 ? LANTERN_AT : 10;
  const step = Math.round(clamp01(lit) * 6) / 6;
  g.save();
  g.translate(x, y);
  if (o.sway) g.rotate(o.sway);
  g.scale(r / size, r / size);
  const string = o.string ? (o.string * size) / r : 0;
  kept(g, `lantern:${size}:${step}:${string.toFixed(1)}`, 0, 0, [-size * 1.1, -size - string - 2, size * 2.2, size * 3.2 + string + 2], (q) => paperLantern(q, size, step, string));
  g.restore();
}
/** A wick just gone out: one thin curl of smoke going up. */
export function mcSmoke(g: Ctx, x: number, y: number, a: number, seed: number, rise = 1): void {
  if (a <= 0.01) return;
  const n = 14;
  const line = (d: number): Pt[] => {
    const p: Pt[] = [];
    for (let i = 0; i <= n; i++) p.push([x + d + Math.sin(i * 0.5 + seed) * (1 + i * 0.5), y - i * 3.5 * rise]);
    return p;
  };
  const was = g.globalAlpha;
  g.lineCap = "round";
  for (const [d, w, c] of [[0, 5.5, "#7C89B8"], [-0.8, 2.2, "#C3CCEC"]] as const) {
    const p = line(d);
    g.strokeStyle = c;
    for (let i = 0; i < n; i++) {
      g.globalAlpha = was * a * (1 - i / n) * 0.8;
      g.lineWidth = mix(w, 0.5, i / n);
      path(g, [p[i]!, p[i + 1]!], false);
      g.stroke();
    }
  }
  g.globalAlpha = was;
}

/* ---------------------------------------------------------------- the foot and the head of the tower */

/** The temple court he starts from, its top at y = 0: dressed slabs over the old foundation, `h` deep. */
export function mcCourt(g: Ctx, y: number, h: number): void {
  kept(g, `court:${Math.round(h)}`, 0, y, [0, -2, MC_W, h + 2], (g) => {
    g.fillStyle = "#1B2138";
    g.fillRect(0, 0, MC_W, h);
    for (let c = 0; c < 5; c++) {
      rr(g, c * 78 + 1, 0, 76, 17, 2.5, "#4C5880");
      rr(g, c * 78 + 1, 0, 76, 13.5, 2.5, c % 2 ? "#8492C0" : "#7886B6");
      g.fillStyle = "rgba(236,242,255,0.75)";
      g.fillRect(c * 78 + 4, 0, 70, 1.6);
    }
    for (let r = 0, Y = 18; Y < h; r++, Y += 31)
      for (let c = -1; c < 7; c++) {
        const x = c * 65 + (r % 2) * 32;
        const k = tint(BRICKS[Math.floor(actionHash(c + 1, r + 5) * 4)]!, "#1B2138", clamp01(r * 0.1));
        rr(g, x + 1, Y + 1, 63, 29, 2.5, tint(k, "#1B2138", 0.42));
        rr(g, x + 1, Y + 1, 63, 26, 2.5, k);
        g.fillStyle = "rgba(214,224,255,0.20)";
        g.fillRect(x + 4, Y + 1, 57, 1.2);
        if (actionHash(c + 1, r + 40) > 0.72) {
          g.strokeStyle = "rgba(16,20,42,0.55)";
          g.lineWidth = 1;
          path(g, [[x + 22, Y + 2], [x + 27, Y + 10], [x + 23, Y + 17]], false);
          g.stroke();
        }
      }
    g.fillStyle = lin(g, 0, 14, 0, 30, [[0, "rgba(5,8,26,0.45)"], [1, "rgba(5,8,26,0)"]]);
    g.fillRect(0, 17, MC_W, 14);
  });
}

export const MC_EAVES = [78, 117, 156, 195, 234, 273, 312] as const;
/** The bridge's rise over its ends at x. */
export const mcArch = (x: number): number => -7 * (1 - ((x - 195) / 140) ** 2);
/** The last bridge between two gatehouses, its boards at y: red lacquer, gold trim, blue tiled roofs that sweep up at the tip. */
export function mcSummit(g: Ctx, y: number, dark: number): void {
  const step = Math.round(clamp01(dark) * 6) / 6;
  kept(g, `summit:${step}`, 0, y, [0, -118, MC_W, 164], (g) => {
    const D = (c: string) => tint(c, "#10163A", 0.62 * step);
    for (const side of [0, 1]) {
      g.save();
      if (side) {
        g.translate(MC_W, 0);
        g.scale(-1, 1);
      }
      rr(g, -4, 9, 78, 15, 2.5, D("#46527A"), INK, 1.6);
      rr(g, -4, 9, 78, 9, 2.5, D("#8C9BCB"));
      g.fillStyle = D("#DCE6FF");
      g.fillRect(-4, 9.4, 76, 1.5);
      rr(g, -4, 24, 66, 10, 2, D("#39446A"), INK, 1.4);
      g.fillStyle = D("#6574A2");
      g.fillRect(-4, 25, 64, 1.4);
      g.fillStyle = D("#7C1420");
      g.fillRect(-4, -40, 52, 49);
      for (const [x, w] of [[4, 13], [24, 13]] as const) {
        rr(g, x, -34, w, 36, 1.4, D("#3A0A18"));
        g.fillStyle = D("#C99334");
        g.fillRect(x + w / 2 - 0.6, -34, 1.2, 36);
        g.fillRect(x, -18, w, 1.2);
      }
      for (const [x, w] of [[-4, 6], [18.5, 4], [41, 8]] as const) {
        g.fillStyle = D("#C0282E");
        g.fillRect(x, -40, w, 49);
        g.fillStyle = D("#F0645A");
        g.fillRect(x + w - 1.6, -40, 1.6, 49);
      }
      g.fillStyle = D("#E6AE3E");
      g.fillRect(-4, 5, 54, 3);
      g.fillRect(-4, -41, 54, 4);
      g.strokeStyle = INK;
      g.lineWidth = 1.5;
      path(g, [[49.6, -40], [49.6, 9]], false);
      g.stroke();
      const roof = () => {
        g.beginPath();
        g.moveTo(-6, -112);
        g.lineTo(9, -112);
        g.bezierCurveTo(17, -74, 40, -54, 74, -50);
        g.quadraticCurveTo(82, -50, 84, -60);
        g.quadraticCurveTo(92, -42, 74, -38);
        g.lineTo(-6, -38);
        g.closePath();
      };
      roof();
      g.fillStyle = D("#2C4A94");
      g.fill();
      clip(g, roof, () => {
        for (let i = 0; i < 11; i++) {
          const x = -4 + i * 8.4;
          for (const [d, c, w] of [[0, "#17285E", 3.4], [3, "#7FA0E8", 1.5]] as const) {
            g.beginPath();
            g.moveTo(-4 + d / 3 + i * 1.35, -114);
            g.bezierCurveTo(-2 + d * 0.66 + i * 1.9, -74, (x + d) * 0.66, -56, x + d * 1.13, -34);
            g.strokeStyle = D(c);
            g.lineWidth = w;
            g.stroke();
          }
        }
      });
      roof();
      g.strokeStyle = INK;
      g.lineWidth = 1.7;
      g.stroke();
      g.beginPath();
      g.moveTo(-6, -41.5);
      g.lineTo(73, -41.5);
      g.quadraticCurveTo(87, -43, 84.6, -57);
      g.lineCap = "round";
      for (const [w, c] of [[6.6, INK], [4.2, D("#E6A832")], [1.4, D("#FFEBA0")]] as const) {
        g.strokeStyle = c;
        g.lineWidth = w;
        g.stroke();
      }
      g.beginPath();
      g.moveTo(9, -112);
      g.bezierCurveTo(17, -74, 40, -54, 74, -50);
      g.strokeStyle = `rgba(226,236,255,${0.85 * (1 - 0.7 * step)})`;
      g.lineWidth = 1.8;
      g.stroke();
      g.restore();
    }
    const band = (d0: number, d1: number, c: string) => {
      g.beginPath();
      for (let x = 52; x <= 338; x += 4) g.lineTo(x, mcArch(x) + d0);
      for (let x = 338; x >= 52; x -= 4) g.lineTo(x, mcArch(x) + d1);
      g.closePath();
      g.fillStyle = D(c);
      g.fill();
    };
    band(0, 22, "#8C1822");
    g.strokeStyle = INK;
    g.lineWidth = 1.8;
    g.stroke();
    band(1, 12, "#D2343A");
    for (let x = 62; x < 322; x += 19.4) {
      g.fillStyle = D("#7E1520");
      g.fillRect(x, mcArch(x) + 2, 1.5, 11);
      g.fillStyle = D("#F07468");
      g.fillRect(x + 1.5, mcArch(x) + 2, 1.1, 11);
      rr(g, x + 5.6, mcArch(x + 8) + 14.4, 8, 5.4, 1.4, D("#E6AE3E"));
      g.fillStyle = D("#FFE690");
      g.fillRect(x + 6.6, mcArch(x + 8) + 14.8, 6, 1.4);
    }
    band(-1, 2.4, "#F2BC48");
    band(-1, 0.4, "#FFF3C0");
    band(11.6, 13.4, "#E6AE3E");
  });
}
