/**
 * Double Take spotRev 5's painted, lit scenes (the Attention redesign, 14 Dec 2026): ported from Joe's signed-off gallery
 * (docs/mockups/attention-galleries/assets/scenes.js, round 3) with the bank's further changes. Display only: each
 * painter draws a scene in world units (400 wide; the play area y 0–260, a bleed from y -90 to 340 so a taller panel
 * shows more sky and foreground, never a new difference) with the given changes applied, and `alive` draws the win's
 * scene coming to life over it. Where every change is and what it is lives in src/lib/duel/doubleTakePainted.ts.
 * Nothing here is random: every scatter comes from a fixed seed.
 */
import type { PaintSceneId } from "@/lib/duel/doubleTakePainted";

type Ctx = CanvasRenderingContext2D;
type Fill = string | CanvasGradient;
type Stop = readonly [number, string];

export interface ScenePainter {
  paint(ctx: Ctx, d: Set<string>): void;
  alive?(ctx: Ctx, t: number, p: number): void;
}
type Painter = ScenePainter;

/** mulberry32 (the gallery's AG.rng): a fixed scatter for each seed. */
function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function rrect(ctx: Ctx, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

const TAU = Math.PI * 2;
const Y0 = -90, Y1 = 340;

function grad(ctx: Ctx, y0: number, y1: number, stops: Stop[]) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  stops.forEach(([o, c]) => g.addColorStop(o, c));
  return g;
}
function radial(ctx: Ctx, x: number, y: number, r: number, stops: Stop[]) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  stops.forEach(([o, c]) => g.addColorStop(o, c));
  return g;
}
function light(ctx: Ctx, x: number, y: number, r: number, col: string, a = 1) {
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.globalAlpha = a;
  ctx.fillStyle = radial(ctx, x, y, r, [[0, col], [1, "rgba(0,0,0,0)"]]);
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.restore();
}
function poly(ctx: Ctx, pts: number[], fill: Fill) {
  ctx.beginPath();
  ctx.moveTo(pts[0]!, pts[1]!);
  for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i]!, pts[i + 1]!);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}
function ell(ctx: Ctx, x: number, y: number, rx: number, ry: number, fill: Fill, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, TAU);
  ctx.fillStyle = fill;
  ctx.fill();
}
function ridge(ctx: Ctx, seed: number, base: number, amp: number, step: number, fill: Fill) {
  const r = rng(seed);
  ctx.beginPath();
  ctx.moveTo(-20, Y1);
  ctx.lineTo(-20, base);
  let y = base;
  for (let x = -20; x <= 420; x += step) {
    y = base - amp * (0.4 + 0.6 * Math.abs(Math.sin(x * 0.013 + seed))) - r() * amp * 0.25;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(420, Y1);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}
function stars(ctx: Ctx, seed: number, n: number, yMax: number, skip?: (x: number, y: number) => boolean) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const x = r() * 400, y = Y0 + r() * (yMax - Y0), s = 0.4 + r() * 1.1;
    if (skip && skip(x, y)) continue;
    ctx.fillStyle = `rgba(255,248,230,${0.35 + r() * 0.6})`;
    ctx.beginPath(); ctx.arc(x, y, s, 0, TAU); ctx.fill();
  }
}
function sparkle(ctx: Ctx, x: number, y: number, s: number, col: string) {
  ctx.save();
  ctx.fillStyle = col;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU, rr = i % 2 ? s * 0.28 : s;
    ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.closePath(); ctx.fill();
  light(ctx, x, y, s * 3, col, 0.5);
  ctx.restore();
}
function gull(ctx: Ctx, x: number, y: number, s: number) {
  ctx.save();
  ctx.strokeStyle = "rgba(30,18,40,0.85)";
  ctx.lineWidth = 1.6;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x - 7 * s, y - 1 * s);
  ctx.quadraticCurveTo(x - 3.5 * s, y - 5 * s, x, y);
  ctx.quadraticCurveTo(x + 3.5 * s, y - 5 * s, x + 7 * s, y - 1 * s);
  ctx.stroke();
  ctx.restore();
}

/* ------------------------------------------------------------------ 1. Harbour at dusk (9 differences) */
const HARBOUR: Painter = {
  paint(ctx: Ctx, d: Set<string>) {
    // sky
    ctx.fillStyle = grad(ctx, Y0, 150, [[0, "#0E0B2A"], [0.32, "#2A1A54"], [0.62, "#7A3070"], [0.84, "#E2664A"], [1, "#FFB866"]]);
    ctx.fillRect(-20, Y0, 440, 160 - Y0);
    stars(ctx, 11, 70, 60, (x, y) => y > 40);
    if (!d.has("star")) sparkle(ctx, 352, 22, 5, "#FFF3C8");
    // clouds lit from below
    (
      [
        [90, 60, 60, 8],
        [250, 40, 30, 9],
        [330, 76, 50, 6],
        [40, 20, 46, 6],
      ] as const
    ).forEach(([x, y, rx, ry]) => {
      if (d.has("cloud") && x === 250) return;
      ell(ctx, x, y, rx, ry, "rgba(70,30,80,0.55)");
      ell(ctx, x, y + ry * 0.45, rx * 0.86, ry * 0.45, "rgba(255,150,120,0.45)");
    });
    // sun and haze
    light(ctx, 288, 134, 150, "rgba(255,160,80,0.55)");
    ell(ctx, 288, 134, 22, 22, radial(ctx, 288, 130, 22, [[0, "#FFF6D6"], [0.6, "#FFD27A"], [1, "#FF9A4A"]]));
    // far hills
    ridge(ctx, 3, 134, 18, 14, "rgba(120,60,110,0.85)");
    ridge(ctx, 7, 142, 12, 10, "#5A2C5E");
    // town on the right hill
    poly(ctx, [270, 142, 300, 118, 400, 100, 420, 142], "#3A1D44");
    const houses = [[300, 112, 16, 14], [318, 104, 18, 18], [340, 96, 16, 22], [360, 100, 20, 16], [382, 94, 18, 20]] as const;
    houses.forEach(([x, y, w, h], i) => {
      ctx.fillStyle = i % 2 ? "#4B2650" : "#432149";
      ctx.fillRect(x, y, w, h);
      poly(ctx, [x - 2, y, x + w / 2, y - 8, x + w + 2, y], "#2B1433");
      ctx.fillStyle = "rgba(255,150,110,0.35)"; ctx.fillRect(x + w - 3, y, 3, h); // rim light
    });
    const windows = [[304, 118], [322, 110], [329, 110], [345, 102], [338, 104], [364, 106], [372, 106], [386, 100]] as const;
    windows.forEach(([x, y]) => {
      const dark = d.has("window") && x === 338;
      ctx.fillStyle = dark ? "#2A1430" : "#FFD27A";
      ctx.fillRect(x - 2, y - 2.5, 4, 5);
      if (!dark) light(ctx, x, y, 9, "rgba(255,190,100,0.55)");
    });
    // sea
    ctx.fillStyle = grad(ctx, 140, Y1, [[0, "#B8566A"], [0.08, "#5A2E62"], [0.35, "#22234E"], [1, "#0A0E24"]]);
    ctx.fillRect(-20, 140, 440, Y1 - 140);
    // sun glitter path
    const r = rng(5);
    for (let i = 0; i < 90; i++) {
      const y = 142 + Math.pow(r(), 1.6) * 150, spread = 6 + (y - 140) * 0.35;
      const x = 288 + (r() - 0.5) * spread * 2;
      ctx.fillStyle = `rgba(255,${190 + r() * 50},${120 + r() * 60},${0.25 + r() * 0.55})`;
      ctx.fillRect(x, y, 3 + r() * 10, 1.2);
    }
    for (let i = 0; i < 60; i++) {
      const y = 150 + r() * 180;
      ctx.fillStyle = `rgba(180,140,220,${0.08 + r() * 0.12})`;
      ctx.fillRect(r() * 400, y, 6 + r() * 26, 1);
    }
    // lighthouse rock
    ell(ctx, 52, 158, 52, 20, "#24142E");
    ell(ctx, 40, 150, 36, 14, "#33203C");
    ell(ctx, 30, 146, 20, 7, "rgba(255,140,110,0.25)");
    // lighthouse
    const lx = 52;
    poly(ctx, [lx - 13, 150, lx - 8, 62, lx + 8, 62, lx + 13, 150], grad(ctx, 62, 150, [[0, "#F4E9E0"], [1, "#CDB9B6"]]));
    const bands: [number, number][] = d.has("stripe")
      ? [[110, 122]]
      : [
          [84, 96],
          [110, 122],
        ];
    bands.concat([[130, 142]]).forEach(([a, b]) => {
      const wA = 8 + ((a - 62) / 88) * 5, wB = 8 + ((b - 62) / 88) * 5;
      poly(ctx, [lx - wA, a, lx + wA, a, lx + wB, b, lx - wB, b], "#C93A45");
    });
    poly(ctx, [lx + 3, 62, lx + 8, 62, lx + 13, 150, lx + 6, 150], "rgba(40,10,40,0.28)"); // shade side
    ctx.fillStyle = "#2B1A33"; ctx.fillRect(lx - 11, 58, 22, 5);
    ctx.fillStyle = "#FFE7A3"; ctx.fillRect(lx - 7, 46, 14, 12);
    poly(ctx, [lx - 10, 46, lx, 36, lx + 10, 46], "#2B1A33");
    // beam
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const bg = ctx.createLinearGradient(lx, 52, lx + 170, 30);
    bg.addColorStop(0, "rgba(255,236,170,0.55)"); bg.addColorStop(1, "rgba(255,236,170,0)");
    poly(ctx, [lx, 50, lx + 190, 14, lx + 190, 54], bg);
    ctx.restore();
    light(ctx, lx, 52, 34, "rgba(255,230,150,0.9)");
    // crab on the rocks
    ell(ctx, 30, 222, 30, 14, "#1A0F22");
    ell(ctx, 24, 216, 22, 8, "#2A1A33");
    if (d.has("crab")) {
      ell(ctx, 30, 214, 5, 3.4, "#E0553F");
      ctx.strokeStyle = "#E0553F"; ctx.lineWidth = 1.2;
      ([[-1, 1], [1, 1]] as const).forEach(([sx]) => { ctx.beginPath(); ctx.moveTo(30 + sx * 4, 213); ctx.lineTo(30 + sx * 8, 209); ctx.stroke(); });
      ell(ctx, 23, 209, 2, 1.6, "#F06A50"); ell(ctx, 37, 209, 2, 1.6, "#F06A50");
    }
    // buoy
    const buoyCol = d.has("buoy") ? "#2FBF71" : "#E2483C";
    ell(ctx, 112, 204, 9, 3, "rgba(255,180,140,0.25)");
    poly(ctx, [106, 203, 109, 188, 115, 188, 118, 203], buoyCol);
    ctx.fillStyle = "#F4E9E0"; ctx.fillRect(108, 194, 8, 3);
    ctx.fillStyle = "rgba(0,0,0,0.25)"; ctx.fillRect(114, 188, 3, 15);
    light(ctx, 112, 186, 10, "rgba(255,220,150,0.7)");
    // sailboat
    const bx = 196;
    ctx.save();
    poly(ctx, [bx - 32, 160, bx + 34, 160, bx + 24, 172, bx - 22, 172], "#3B1F2E");
    ctx.fillStyle = "rgba(255,170,110,0.45)"; ctx.fillRect(bx - 30, 160, 62, 2);
    ctx.fillStyle = "#2A1520"; ctx.fillRect(bx + 1, 82, 2.4, 80);
    const sail = d.has("sail") ? grad(ctx, 88, 156, [[0, "#FF6B5E"], [1, "#C2303C"]]) : grad(ctx, 88, 156, [[0, "#FFF4E6"], [1, "#E8C9B6"]]);
    poly(ctx, [bx + 4, 88, bx + 4, 156, bx + 40, 156], sail);
    poly(ctx, [bx - 1, 96, bx - 1, 154, bx - 30, 154], d.has("sail") ? "#A92835" : "#D9B9A8");
    poly(ctx, [bx + 4, 88, bx + 4, 156, bx + 12, 156], "rgba(255,190,140,0.35)");
    if (!d.has("flag")) poly(ctx, [bx + 3, 80, bx + 3, 86, bx + 15, 83], "#FFD24A");
    ctx.restore();
    // reflection of the boat
    ctx.save(); ctx.globalAlpha = 0.25;
    poly(ctx, [bx + 4, 176, bx + 4, 220, bx + 36, 176], d.has("sail") ? "#C2303C" : "#E8C9B6");
    ctx.restore();
    // gulls
    gull(ctx, 160, 60, 1); gull(ctx, 176, 50, 0.8); gull(ctx, 100, 70, 0.7);
    if (d.has("gull")) gull(ctx, 128, 44, 0.9);
    // pier
    poly(ctx, [250, 182, 420, 160, 420, 196, 262, 206], "#2E1A28");
    poly(ctx, [250, 182, 420, 160, 420, 166, 252, 187], "#5B3440");
    for (let i = 0; i < 7; i++) {
      const x = 262 + i * 24, y = 186 - i * 3;
      ctx.fillStyle = "#24131F"; ctx.fillRect(x, y, 4, 40 - i);
    }
    ([[284, 172], [314, 168], [344, 164], [374, 160]] as const).forEach(([x, y]) => {
      ctx.fillStyle = "#1E0F1A"; ctx.fillRect(x - 1, y, 2, 14);
      const out = d.has("lantern") && x === 314;
      ell(ctx, x, y - 2, 3.4, 4.2, out ? "#3A2230" : "#FFD27A");
      if (!out) { light(ctx, x, y - 2, 18, "rgba(255,190,90,0.65)"); ell(ctx, x, y + 46, 3, 10, "rgba(255,190,90,0.18)"); }
    });
    // spotRev 5's bank: the harbour's further changes
  if (d.has("rowboat")) {
    poly(ctx, [258, 236, 294, 236, 288, 244, 264, 244], "#4A2A24");
    ctx.fillStyle = "rgba(255,170,110,0.5)"; ctx.fillRect(259, 235, 34, 1.5);
    ctx.strokeStyle = "#2A1A14"; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(268, 240); ctx.lineTo(258, 250); ctx.moveTo(284, 240); ctx.lineTo(294, 250); ctx.stroke();
    ell(ctx, 276, 232, 3.2, 3.6, "#C9503C");
  }
  if (d.has("fish")) {
    ctx.save(); ctx.translate(176, 232); ctx.rotate(-0.6);
    ell(ctx, 0, 0, 8, 3.6, radial(ctx, -2, -1, 8, [[0, "#E8F2FF"], [1, "#6A8AB8"]]));
    poly(ctx, [7, 0, 12, -4, 12, 4], "#6A8AB8");
    ctx.restore();
    ell(ctx, 172, 242, 9, 2, "rgba(255,220,200,0.35)");
  }
  // foreground rocks and a vignette edge
    ell(ctx, 380, 300, 80, 40, "#0B0816");
    ell(ctx, 60, 320, 120, 40, "#0B0816");
  },
};

/* ------------------------------------------------------------------ 2. Night market (6 differences) */
const MARKET: Painter = {
  paint(ctx: Ctx, d: Set<string>) {
    ctx.fillStyle = grad(ctx, Y0, 140, [[0, "#060A22"], [0.6, "#121A44"], [1, "#2A2050"]]);
    ctx.fillRect(-20, Y0, 440, 240);
    stars(ctx, 21, 90, 70);
    if (!d.has("moon")) {
      ell(
        ctx,
        352,
        17,
        11,
        11,
        radial(ctx, 348, 13, 14, [
          [0, "#FFF8E6"],
          [1, "#E8DDB8"],
        ]),
      );
      light(ctx, 352, 17, 42, "rgba(200,210,255,0.25)");
    }
    // rooftops behind
    const roofs = [[0, 72, 70], [60, 58, 54], [110, 80, 60], [166, 50, 70], [230, 66, 58], [284, 46, 62], [340, 62, 80]] as const;
    roofs.forEach(([x, y, w], i) => {
      ctx.fillStyle = i % 2 ? "#141838" : "#181D42"; ctx.fillRect(x, y, w, 120);
      poly(ctx, [x - 4, y, x + w / 2, y - 14, x + w + 4, y], "#10132E");
      const r = rng(40 + i);
      for (let k = 0; k < 4; k++) {
        const wx = x + 8 + r() * (w - 18), wy = y + 10 + r() * 30;
        const on = r() > 0.35;
        ctx.fillStyle = on ? "#FFC870" : "#1E2350"; ctx.fillRect(wx, wy, 5, 7);
        if (on) light(ctx, wx + 2.5, wy + 3.5, 10, "rgba(255,180,90,0.4)");
      }
    });
    // street floor: cobbles lit by pools of light
    ctx.fillStyle = grad(ctx, 150, Y1, [[0, "#2A1E36"], [1, "#0D0A16"]]);
    ctx.fillRect(-20, 150, 440, Y1 - 150);
    const rc = rng(9);
    for (let y = 154; y < Y1; y += 7) for (let x = -10 + ((y / 7) % 2) * 6; x < 410; x += 12) {
      ctx.fillStyle = `rgba(120,90,130,${0.12 + rc() * 0.12})`;
      ctx.beginPath(); ctx.ellipse(x, y, 5, 2.4, 0, 0, TAU); ctx.fill();
    }
    ([[92, 180], [200, 190], [320, 180]] as const).forEach(([x, y]) => light(ctx, x, y, 80, "rgba(255,170,90,0.28)"));
    // string lights
    const cols = ["#FFD27A", "#FF7A70", "#7AF0C8", "#FFD27A", "#C69BFF", "#FF7A70", "#FFD27A", "#7AF0C8", "#FFD27A", "#FF7A70", "#C69BFF", "#FFD27A"];
    ctx.strokeStyle = "rgba(20,14,30,0.9)"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(-10, 28);
    ctx.quadraticCurveTo(200, 70, 410, 26); ctx.stroke();
    cols.forEach((c, i) => {
      const t = (i + 0.5) / cols.length, x = -10 + t * 420;
      const y = (1 - t) * (1 - t) * 28 + 2 * (1 - t) * t * 70 + t * t * 26 + 4;
      const col = d.has("bulb") && i === 6 ? "#5AA8FF" : c;
      ell(ctx, x, y, 2.6, 3.4, col);
      light(ctx, x, y, 14, col, 0.55);
    });
    // three stalls
    const stalls = [[34, 116, "#E2483C"], [150, 120, "#4C8DFF"], [262, 116, "#E2A23C"]] as const;
    stalls.forEach(([x, w, col], si) => {
      const top = 84;
      // posts
      ctx.fillStyle = "#24182E"; ctx.fillRect(x + 2, top, 4, 100); ctx.fillRect(x + w - 6, top, 4, 100);
      // counter
      ctx.fillStyle = grad(ctx, 160, 196, [[0, "#6A4632"], [1, "#3A2418"]]);
      ctx.fillRect(x, 160, w, 34);
      ctx.fillStyle = "rgba(255,200,140,0.35)"; ctx.fillRect(x, 160, w, 2);
      // back of the stall, lit
      ctx.fillStyle = grad(ctx, top, 160, [[0, "#3A2236"], [1, "#5A3040"]]);
      ctx.fillRect(x + 6, top + 14, w - 12, 46);
      light(ctx, x + w / 2, 150, 60, "rgba(255,170,90,0.35)");
      // awning stripes
      const stripe = si === 0 && d.has("awning") ? "#2FBF71" : col;
      for (let k = 0; k < 8; k++) {
        const sx = x - 6 + (k * (w + 12)) / 8;
        poly(ctx, [sx, top - 10, sx + (w + 12) / 8, top - 10, sx + (w + 12) / 8, top + 14, sx, top + 14], k % 2 ? "#F4E9E0" : stripe);
        ctx.beginPath(); ctx.arc(sx + (w + 12) / 16, top + 14, (w + 12) / 16, 0, Math.PI);
        ctx.fillStyle = k % 2 ? "#F4E9E0" : stripe; ctx.fill();
      }
      ctx.fillStyle = "rgba(0,0,0,0.25)"; ctx.fillRect(x - 6, top + 14, w + 12, 3);
    });
    // goods: oranges, apples, fish stall
    const ro = rng(3);
    for (let i = 0; i < 16; i++) {
      const x = 48 + (i % 8) * 11 + ro() * 2, y = 156 - Math.floor(i / 8) * 7;
      ell(ctx, x, y, 5, 5, radial(ctx, x - 1.5, y - 1.5, 5, [[0, "#FFC26A"], [1, "#E07A1E"]]));
    }
    // A shallow crate on the front of the stall, centred on the apples' tap cells.
    ctx.fillStyle = "#36212B";
    rrect(ctx, 161, 166, 50, 26, 4);
    ctx.fill();
    for (let i = 0; i < 8; i++) {
      const x = 168 + (i % 4) * 11 + ro() * 2,
        y = 184 - Math.floor(i / 4) * 10;
      const yellow = d.has("apples");
      ell(ctx, x, y, 5.2, 5, radial(ctx, x - 1.5, y - 1.5, 5, yellow ? [[0, "#FFF08A"], [1, "#D9B21E"]] : [[0, "#FF8A80"], [1, "#B8222C"]]));
      ctx.fillStyle = "#3A2418"; ctx.fillRect(x - 0.5, y - 6, 1, 2.5);
    }
    for (let i = 0; i < 5; i++) {
      if (i === 4 && d.has("fishgone")) continue;
      const x = 284 + i * 16, y = 152;
      ell(ctx, x, y, 7, 3.4, "#9FB6C8");
      poly(ctx, [x + 6, y, x + 11, y - 3, x + 11, y + 3], "#7E95A8");
      ell(ctx, x - 3, y - 1, 1, 1, "#0D0A16");
    }
    // hanging sign
    ctx.fillStyle = "#24182E"; ctx.fillRect(299, 106, 2, 10);
    rrect(ctx, 284, 116, 32, 22, 4); ctx.fillStyle = "#3B2A20"; ctx.fill();
    if (d.has("sign")) sparkle(ctx, 300, 127, 7, "#FFD27A");
    else {
      ell(ctx, 298, 127, 8, 4, "#FFD27A");
      poly(ctx, [305, 127, 311, 123, 311, 131], "#FFD27A");
    }
    // paper lanterns
    ([[214, 92, "#FF6B5E"], [330, 92, "#FF9A3D"], [24, 66, d.has("lantern2") ? "#4C8DFF" : "#FF6B5E"]] as const).forEach(([x, y, c]) => {
      if (d.has("lantern") && x === 330) return;
      ctx.fillStyle = "#24182E"; ctx.fillRect(x - 0.5, y - 20, 1, 12);
      ell(ctx, x, y, 9, 11, radial(ctx, x - 2, y - 3, 12, [[0, "#FFE3A0"], [0.5, c], [1, "#8A2A20"]]));
      ctx.strokeStyle = "rgba(60,20,20,0.5)"; ctx.lineWidth = 0.8;
      for (let k = -1; k <= 1; k++) { ctx.beginPath(); ctx.ellipse(x, y, 9 * Math.abs(k * 0.6 + 0.0001), 11, 0, 0, TAU); ctx.stroke(); }
      ctx.fillStyle = "#24182E"; ctx.fillRect(x - 4, y - 12, 8, 2); ctx.fillRect(x - 4, y + 10, 8, 2);
      light(ctx, x, y, 36, "rgba(255,150,80,0.5)");
    });
    // crate with the cat
    ctx.fillStyle = grad(ctx, 196, 226, [[0, "#7A5638"], [1, "#4A3020"]]);
    ctx.fillRect(40, 200, 46, 28);
    ctx.strokeStyle = "rgba(30,18,10,0.7)"; ctx.lineWidth = 1.5; ctx.strokeRect(40, 200, 46, 28);
    ctx.beginPath(); ctx.moveTo(40, 214); ctx.lineTo(86, 214); ctx.stroke();
    ell(ctx, 64, 192, 13, 9, "#1B1424"); // body
    ell(ctx, 74, 182, 7, 6.5, "#1B1424"); // head
    poly(ctx, [69, 178, 70, 170, 74, 176], "#1B1424"); poly(ctx, [75, 176, 79, 170, 79, 179], "#1B1424");
    ell(ctx, 72, 181, 1.3, 1.6, "#9BF06A"); ell(ctx, 77, 181, 1.3, 1.6, "#9BF06A");
    ctx.fillStyle = "rgba(255,170,100,0.35)"; ctx.fillRect(54, 184, 18, 1.5);
    if (!d.has("cat")) {
      ctx.strokeStyle = "#1B1424"; ctx.lineWidth = 3.5; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(52, 196); ctx.quadraticCurveTo(38, 196, 42, 180); ctx.stroke();
    }
    // spotRev 5's bank: the market's further changes
  if (d.has("barrel")) {
    ctx.fillStyle = grad(ctx, 206, 238, [[0, "#8A5A34"], [1, "#4A2E1C"]]);
    rrect(ctx, 338, 206, 28, 32, 6); ctx.fill();
    ctx.fillStyle = "#2A1A10"; ctx.fillRect(338, 212, 28, 2.5); ctx.fillRect(338, 230, 28, 2.5);
    ctx.fillStyle = "rgba(255,190,120,0.35)"; ctx.fillRect(340, 207, 3, 30);
  }
  if (d.has("basket")) {
    ell(ctx, 128, 234, 14, 4, "rgba(0,0,0,0.35)");
    poly(ctx, [114, 220, 142, 220, 138, 234, 118, 234], "#B8864A");
    ctx.strokeStyle = "#7A5226"; ctx.lineWidth = 1; for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(116 + k, 223 + k * 3); ctx.lineTo(140 - k, 223 + k * 3); ctx.stroke(); }
    ([[121, 218], [128, 216], [135, 218]] as const).forEach(([x, y]) => ell(ctx, x, y, 4, 4, radial(ctx, x - 1, y - 1, 4, [[0, "#FFC26A"], [1, "#E07A1E"]])));
  }
  if (d.has("shoot")) {
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    const sg = ctx.createLinearGradient(100, 14, 126, 26); sg.addColorStop(0, "rgba(255,250,230,0)"); sg.addColorStop(1, "rgba(255,250,230,0.95)");
    ctx.strokeStyle = sg; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(98, 13); ctx.lineTo(126, 27); ctx.stroke(); ctx.restore();
    sparkle(ctx, 126, 27, 3.5, "#FFF6D8");
  }
  // dark foreground edge
    ctx.fillStyle = grad(ctx, 250, Y1, [[0, "rgba(0,0,0,0)"], [1, "rgba(0,0,0,0.6)"]]);
    ctx.fillRect(-20, 250, 440, Y1 - 250);
  },
};

/* ------------------------------------------------------------------ 3. Forest camp by moonlight (6 differences) */
const CAMP: Painter = {
  paint(ctx: Ctx, d: Set<string>) {
    ctx.fillStyle = grad(ctx, Y0, 160, [[0, "#04061A"], [0.5, "#0D1A3E"], [1, "#1E3A5A"]]);
    ctx.fillRect(-20, Y0, 440, 260);
    stars(ctx, 31, 110, 80);
  if (!d.has("star")) sparkle(ctx, 200, 26, 4.5, "#F4F8FF");
    // moon
    light(ctx, 316, 34, 110, "rgba(170,200,255,0.35)");
    ell(ctx, 316, 34, 16, 16, radial(ctx, 312, 30, 17, [[0, "#FFFDF2"], [1, "#D8DEEA"]]));
    ell(ctx, 311, 30, 3, 3, "rgba(150,160,180,0.35)"); ell(ctx, 321, 38, 4, 3, "rgba(150,160,180,0.3)");
    if (d.has("moon")) ell(ctx, 324, 29, 15, 15, "#0E1B40");
    // pine layers
    function pine(x: number, base: number, h: number, col: string, light2: string | null) {
      const w = h * 0.36;
      for (let k = 0; k < 4; k++) {
        const t = k / 4, y = base - h + t * h * 0.8, ww = w * (0.35 + t * 0.75);
        poly(ctx, [x, y, x + ww, y + h * 0.32, x - ww, y + h * 0.32], col);
        if (light2) poly(ctx, [x, y, x + ww, y + h * 0.32, x + ww * 0.35, y + h * 0.32], light2);
      }
      ctx.fillStyle = col; ctx.fillRect(x - 2, base - 4, 4, 8);
    }
    const r = rng(8);
    for (let i = 0; i < 18; i++) pine(i * 24 + r() * 10, 140, 50 + r() * 26, "#14294A", null);
    ctx.fillStyle = "rgba(120,160,210,0.12)"; ctx.fillRect(-20, 110, 440, 40); // mist
    for (let i = 0; i < 9; i++) pine(-10 + i * 52 + r() * 12, 152, 80 + r() * 30, "#0C1C30", "rgba(140,180,230,0.10)");
    // clearing ground
    ctx.fillStyle = grad(ctx, 140, Y1, [[0, "#1C2E2A"], [0.4, "#16241E"], [1, "#070D0C"]]);
    ctx.beginPath(); ctx.moveTo(-20, 150); ctx.quadraticCurveTo(200, 136, 420, 152); ctx.lineTo(420, Y1); ctx.lineTo(-20, Y1); ctx.fill();
    // firelight on the ground
    light(ctx, 226, 196, 150, "rgba(255,140,60,0.42)");
    // big tree left with the owl
    ctx.fillStyle = "#0A1210"; ctx.fillRect(56, Y0, 20, 280);
    ctx.fillStyle = "rgba(255,150,80,0.18)"; ctx.fillRect(72, 120, 4, 120);
    ctx.save(); ctx.strokeStyle = "#0A1210"; ctx.lineWidth = 6; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(70, 104); ctx.lineTo(120, 96); ctx.stroke(); ctx.restore();
    ell(ctx, 72, 94, 9, 11, "#4A3A2C");
    ell(ctx, 72, 97, 6, 7, "#8A7458");
    poly(ctx, [64, 85, 66, 79, 69, 85], "#4A3A2C"); poly(ctx, [75, 85, 78, 79, 80, 85], "#4A3A2C");
    if (d.has("owl")) {
      ctx.strokeStyle = "#1A140E"; ctx.lineWidth = 1.2;
      ([[68.5], [75.5]] as const).forEach(([x]) => { ctx.beginPath(); ctx.moveTo(x - 2.4, 90); ctx.lineTo(x + 2.4, 90); ctx.stroke(); });
    } else {
      ([[68.5], [75.5]] as const).forEach(([x]) => { ell(ctx, x, 90, 2.6, 2.6, "#FFD24A"); ell(ctx, x, 90, 1.1, 1.1, "#140E08"); });
      light(ctx, 72, 90, 10, "rgba(255,210,80,0.5)");
    }
    // hanging lantern on the branch
    ctx.fillStyle = "#0A1210"; ctx.fillRect(112, 97, 1, 12);
    rrect(ctx, 107, 108, 11, 13, 2);
    ctx.fillStyle = d.has("lanternout") ? "#362832" : "#FFD27A";
    ctx.fill();
    if (!d.has("lanternout")) light(ctx, 112.5, 114, 34, "rgba(255,200,100,0.6)");
    // tent
    poly(ctx, [100, 196, 152, 120, 204, 196], grad(ctx, 120, 196, [[0, "#E8833A"], [1, "#9E4A1E"]]));
    poly(ctx, [152, 120, 204, 196, 176, 196], "rgba(60,20,10,0.35)");
    poly(ctx, [100, 196, 152, 120, 110, 196], "rgba(255,190,120,0.25)");
    // glowing interior and the flap
    poly(ctx, [138, 196, 152, 148, 166, 196], "#FFD27A");
    light(ctx, 152, 180, 40, "rgba(255,200,110,0.65)");
    poly(ctx, [152, 148, 166, 196, 176, 196], d.has("flap") ? "#3C6FD6" : "#C25E24");
    ctx.strokeStyle = "rgba(40,16,6,0.8)"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(152, 112); ctx.lineTo(152, 120); ctx.stroke();
    // campfire
    ell(ctx, 232, 204, 26, 7, "#1A120C");
    ([[-14, 0], [0, -2], [14, 0], [-6, 3], [8, 3]] as const).forEach(([dx, dy]) => ell(ctx, 232 + dx, 202 + dy, 6, 3.4, "#5A5A62"));
    ctx.save(); ctx.strokeStyle = "#4A2E1A"; ctx.lineWidth = 4; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(220, 202); ctx.lineTo(244, 192); ctx.moveTo(244, 202); ctx.lineTo(220, 192); ctx.stroke(); ctx.restore();
    ([[232, 196, 11, 22, "#FF6A2A"], [230, 194, 7, 17, "#FFB03A"], [233, 194, 4, 11, "#FFF1B0"]] as const).forEach(([x, y, w, h, c]) => {
      ctx.beginPath(); ctx.moveTo(x - w, y); ctx.quadraticCurveTo(x - w * 0.6, y - h * 0.6, x, y - h);
      ctx.quadraticCurveTo(x + w * 0.6, y - h * 0.6, x + w, y); ctx.closePath(); ctx.fillStyle = c; ctx.fill();
    });
    light(ctx, 232, 186, 70, "rgba(255,150,60,0.7)");
    // kettle on a tripod
    ctx.strokeStyle = "#2A2A30"; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(244, 204); ctx.lineTo(252, 152); ctx.lineTo(262, 204); ctx.stroke();
    if (!d.has("kettle")) {
      ctx.fillStyle = "#2A2A30"; ctx.fillRect(251, 152, 1, 8);
      ell(ctx, 252, 170, 9, 8, radial(ctx, 249, 166, 10, [[0, "#9AA4B8"], [1, "#3A4050"]]));
      poly(ctx, [259, 168, 266, 163, 262, 172], "#3A4050");
      ell(ctx, 248, 167, 3, 2, "rgba(255,200,120,0.5)");
    }
    // log seat
    ctx.save(); ctx.translate(300, 214); ctx.rotate(-0.08);
    rrect(ctx, -30, -7, 60, 14, 7); ctx.fillStyle = "#5A3A24"; ctx.fill();
    ell(ctx, -30, 0, 5, 7, "#B08458"); ell(ctx, -30, 0, 2.4, 3.4, "#7A5636");
    ctx.fillStyle = "rgba(255,150,80,0.3)"; ctx.fillRect(-26, -7, 52, 2); ctx.restore();
    // mushrooms
    const shrooms: [number, number][] = [[340, 208], [356, 204], [348, 212]];
    if (d.has("mushroom")) shrooms.push([364, 210]);
    shrooms.forEach(([x, y]) => {
      ctx.fillStyle = "#EDE3D2"; ctx.fillRect(x - 1.2, y - 4, 2.4, 6);
      ctx.beginPath(); ctx.arc(x, y - 4, 4.4, Math.PI, 0); ctx.fillStyle = "#D8463C"; ctx.fill();
      ell(ctx, x - 1.5, y - 6, 0.8, 0.8, "#FFF"); ell(ctx, x + 1.6, y - 5, 0.7, 0.7, "#FFF");
    });
    // fireflies
    const flies: [number, number][] = [[150, 70], [262, 96], [300, 130], [110, 150], [360, 120], [40, 170]];
    if (d.has("firefly")) flies.push([196, 108]);
    flies.forEach(([x, y]) => { ell(ctx, x, y, 1.3, 1.3, "#E8FF8A"); light(ctx, x, y, 9, "rgba(210,255,120,0.7)"); });
    // spotRev 5's bank: the camp's further changes
  ctx.fillStyle = "#3A2A1C"; ctx.fillRect(360, 132, 24, 16); ell(ctx, 372, 132, 12, 3.4, "#B08458"); ell(ctx, 372, 132, 6, 1.8, "#7A5636");
  if (d.has("axe")) {
    ctx.save(); ctx.translate(372, 130); ctx.rotate(-0.5);
    ctx.fillStyle = "#6A4A2C"; ctx.fillRect(-1.5, -18, 3, 18);
    poly(ctx, [-1, -18, 8, -22, 8, -12, -1, -14], "#B8C0CC");
    ctx.restore();
  }
  if (d.has("rabbit")) {
    ell(ctx, 40, 236, 9, 6, "#8A7A6A"); ell(ctx, 48, 230, 4.5, 4, "#8A7A6A");
    ell(ctx, 47, 222, 1.6, 5, "#8A7A6A"); ell(ctx, 50, 222, 1.6, 5, "#8A7A6A");
    ell(ctx, 32, 236, 2.6, 2.6, "#E8E0D4"); ell(ctx, 49.5, 229, 0.8, 0.8, "#140E08");
    ctx.fillStyle = "rgba(255,150,80,0.3)"; ctx.fillRect(40, 230, 8, 1.2);
  }
  if (d.has("pack")) {
    ctx.fillStyle = grad(ctx, 220, 244, [[0, "#3C7A5A"], [1, "#1E4A34"]]);
    rrect(ctx, 186, 220, 20, 24, 5); ctx.fill();
    ctx.fillStyle = "#16301F"; ctx.fillRect(188, 230, 16, 3);
    ctx.fillStyle = "rgba(255,160,90,0.4)"; ctx.fillRect(203, 222, 2, 20);
  }
  if (d.has("bat")) {
      light(ctx, 34, 42, 25, "rgba(155,185,255,0.7)");
    poly(ctx, [34, 42, 24, 36, 28, 44, 20, 46, 34, 46, 48, 46, 40, 44, 44, 36], "#0A0E1C");
    ell(ctx, 34, 43, 3, 3, "#0A0E1C");
  }
  // grass tufts and dark foreground
    const g = rng(12);
    ctx.strokeStyle = "rgba(10,24,18,0.9)"; ctx.lineWidth = 1.2;
    for (let i = 0; i < 120; i++) {
      const x = g() * 400, y = 214 + g() * 120;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (g() - 0.5) * 4, y - 4 - g() * 6); ctx.stroke();
    }
    ctx.fillStyle = grad(ctx, 250, Y1, [[0, "rgba(0,0,0,0)"], [1, "rgba(0,0,0,0.6)"]]);
    ctx.fillRect(-20, 250, 440, Y1 - 250);
  },
};

// ---------------------------------------------------------------- round 3: the win comes alive
// alive(ctx, t, p): drawn over a painted scene in world units once every difference is found. t is seconds since the
// scene woke, p how far its lights have come up (0 → 1). Everything is the scene's own light: lamps, fire, beams.
const ease = (x: number) => 1 - Math.pow(1 - Math.max(0, Math.min(1, x)), 3);
function twinkle(ctx: Ctx, seed: number, n: number, yMax: number, t: number, p: number) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const x = r() * 400, y = Y0 + r() * (yMax - Y0), ph = r() * 6, sp = 2 + r() * 3;
    const a = p * (0.4 + 0.6 * (0.5 + 0.5 * Math.sin(t * sp + ph)));
    sparkle(ctx, x, y, 2 + r() * 2.5, `rgba(255,245,220,${a.toFixed(3)})`);
  }
}
HARBOUR.alive = function (ctx: Ctx, t: number, p: number) {
  const lx = 52, ly = 52;
  // the lighthouse lamp flares, then its beam sweeps out over the sea and back across the town
  light(ctx, lx, ly, 34 + 40 * p, "rgba(255,236,170,1)", p);
  const ang = -0.55 + Math.sin(t * 1.6) * 0.5 + 0.35;
  ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = p;
  ctx.translate(lx, ly); ctx.rotate(ang);
  const bg = ctx.createLinearGradient(0, 0, 380, 0);
  bg.addColorStop(0, "rgba(255,240,190,0.85)"); bg.addColorStop(0.5, "rgba(255,230,160,0.35)"); bg.addColorStop(1, "rgba(255,230,160,0)");
  poly(ctx, [0, -3, 400, -46, 400, 46, 0, 3], bg);
  ctx.restore();
  // every window lights up warm, a beat apart; the pier lanterns flare and lay long gold reflections on the water
  ([[304, 118], [322, 110], [329, 110], [345, 102], [338, 104], [364, 106], [372, 106], [386, 100]] as const).forEach(([x, y], i) => {
    const a = ease(p * 2.2 - i * 0.12);
    ctx.fillStyle = `rgba(255,236,170,${a})`; ctx.fillRect(x - 2, y - 2.5, 4, 5);
    light(ctx, x, y, 16, "rgba(255,200,110,0.8)", a);
  });
  ([[284, 172], [314, 168], [344, 164], [374, 160]] as const).forEach(([x, y], i) => {
    const a = ease(p * 2 - i * 0.15) * (0.85 + 0.15 * Math.sin(t * 7 + i));
    light(ctx, x, y - 2, 30, "rgba(255,200,100,0.9)", a);
    ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = a * 0.55;
    for (let k = 0; k < 7; k++) { ctx.fillStyle = "rgba(255,200,110,0.6)"; ctx.fillRect(x - 3 + Math.sin(t * 3 + k) * 2, y + 30 + k * 9, 6, 1.6); }
    ctx.restore();
  });
  // the boat's cabin lamp and a shimmer that runs along the glitter path
  light(ctx, 190, 150, 22, "rgba(255,200,120,0.9)", ease(p * 1.6 - 0.3));
  ctx.save(); ctx.globalCompositeOperation = "lighter";
  for (let i = 0; i < 24; i++) { const y = 150 + ((i * 13 + t * 40) % 170); ctx.fillStyle = `rgba(255,220,160,${0.35 * p})`; ctx.fillRect(282 + Math.sin(i * 1.7) * (y - 140) * 0.3, y, 10, 1.4); }
  ctx.restore();
  twinkle(ctx, 41, 18, 70, t, p);
};
MARKET.alive = function (ctx: Ctx, t: number, p: number) {
  // the string lights chase along the wire, the lanterns sway and glow, the stalls' backs and the sign light up
  const cols = ["#FFD27A", "#FF7A70", "#7AF0C8", "#FFD27A", "#C69BFF", "#FF7A70", "#FFD27A", "#7AF0C8", "#FFD27A", "#FF7A70", "#C69BFF", "#FFD27A"];
  cols.forEach((c, i) => {
    const u = (i + 0.5) / cols.length, x = -10 + u * 420;
    const y = (1 - u) * (1 - u) * 28 + 2 * (1 - u) * u * 70 + u * u * 26 + 4;
    const chase = 0.55 + 0.45 * Math.sin(t * 6 - i * 0.9);
    light(ctx, x, y, 26, c, p * chase);
    ell(ctx, x, y, 2.6, 3.4, `rgba(255,255,255,${0.5 * p * chase})`);
  });
  ([[214, 92], [330, 92], [24, 66]] as const).forEach(([x, y], i) => light(ctx, x + Math.sin(t * 2 + i) * 2, y, 60, "rgba(255,160,80,0.75)", ease(p * 1.8 - i * 0.2)));
  ([[70, 140], [190, 140], [310, 140]] as const).forEach(([x, y], i) => light(ctx, x, y, 70, "rgba(255,210,140,0.5)", ease(p * 1.6 - 0.2 - i * 0.15)));
  light(ctx, 300, 128, 26, "rgba(120,220,255,0.9)", ease(p * 1.5 - 0.4));
  light(ctx, 76, 182, 6, "rgba(160,255,140,1)", p); light(ctx, 72, 182, 6, "rgba(160,255,140,1)", p); // the cat's eyes catch the light
  // a little confetti of sparks over the street
  const r = rng(9);
  for (let i = 0; i < 26; i++) { const x = r() * 400, y = 40 + ((r() * 160 + t * (30 + r() * 30)) % 180); sparkle(ctx, x, y, 2.4, `rgba(255,${200 + r() * 55},${150 + r() * 80},${0.8 * p})`); }
};
CAMP.alive = function (ctx: Ctx, t: number, p: number) {
  // the fire roars up, throwing sparks; the lantern and the tent glow; fireflies rise in a swarm; the owl's eyes shine
  const fx = 232, fy = 196, h = 22 + 30 * ease(p) + Math.sin(t * 9) * 3;
  ([[fx, fy, 16, h, "rgba(255,90,30,0.95)"], [fx - 2, fy - 1, 10, h * 0.78, "rgba(255,170,50,0.95)"], [fx + 1, fy - 1, 6, h * 0.5, "rgba(255,245,190,1)"]] as const).forEach(([x, y, w, hh, c]) => {
    ctx.beginPath(); ctx.moveTo(x - w, y); ctx.quadraticCurveTo(x - w * 0.6 + Math.sin(t * 8) * 2, y - hh * 0.6, x + Math.sin(t * 5) * 3, y - hh);
    ctx.quadraticCurveTo(x + w * 0.6, y - hh * 0.6, x + w, y); ctx.closePath(); ctx.fillStyle = c; ctx.globalAlpha = p; ctx.fill(); ctx.globalAlpha = 1;
  });
  light(ctx, fx, fy - 14, 140, "rgba(255,140,50,0.65)", p);
  const r = rng(13);
  for (let i = 0; i < 22; i++) {
    const life = (t * (0.6 + r() * 0.6) + r()) % 1, x = fx + (r() - 0.5) * 24 + Math.sin(life * 9 + i) * 10, y = fy - 20 - life * 150;
    ell(ctx, x, y, 1.3, 1.3, `rgba(255,${180 + r() * 60},90,${(1 - life) * p})`);
  }
  light(ctx, 112.5, 114, 60, "rgba(255,210,110,0.8)", ease(p * 1.6 - 0.2));
  light(ctx, 152, 176, 70, "rgba(255,200,110,0.8)", ease(p * 1.6 - 0.3));
  light(ctx, 68.5, 90, 10, "rgba(255,220,90,1)", p); light(ctx, 75.5, 90, 10, "rgba(255,220,90,1)", p);
  const q = rng(17);
  for (let i = 0; i < 34; i++) {
    const bx = q() * 400, by = 60 + q() * 150, ph = q() * 6;
    const x = bx + Math.sin(t * 1.3 + ph) * 14, y = by - ((t * 12 + ph * 10) % 40);
    const a = p * (0.5 + 0.5 * Math.sin(t * 5 + ph));
    ell(ctx, x, y, 1.4, 1.4, `rgba(232,255,138,${a})`); light(ctx, x, y, 12, "rgba(210,255,120,0.75)", a);
  }
  twinkle(ctx, 23, 16, 60, t, p);
};


export const SCENE_PAINTERS: Record<PaintSceneId, ScenePainter> = { harbour: HARBOUR, market: MARKET, camp: CAMP };
export const SCENE_Y0 = Y0;
export const SCENE_Y1 = Y1;
