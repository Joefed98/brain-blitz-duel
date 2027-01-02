/**
 * Grappler's painted parts (swingRev 21, the December 2026 looks build; display only; docs/design/signed-dec-2026/swing/look):
 * the side-on jungle in clean layers of flat colour with the light falling through it. Everything is drawn in design px
 * (390 across) at a place it is given; swing21Look.renderer.ts puts it on the course. `V` is the height the signed picture is
 * measured in, set so that its river lies on the sim's own.
 */
import { actionGlow, clamp01, mix, ramp } from "./actionArt";
import { along, clip, disc, kept, lin, path, rgba, rng, rr, shape, spline, tint, type Ctx, type Pt } from "./actionFlat.renderer";

export const SW_W = 390;
/** One turn of every layer that runs with the course. */
export const SW_TILE = 780;
/** The river's place down the signed picture. */
export const SW_RIVER = 0.865;
const INK = "#1C120C";
type Tones = readonly [string, string, string];
const LEAF: readonly Tones[] = [["#0B3324", "#12492F", "#1C6A3C"], ["#1C6A3A", "#2F9446", "#7CCB56"], ["#2F8E42", "#5BBB4C", "#C8F57E"]];
export const SW_TEAL = ["#0E4234", "#175441", "#20684F", "#3B9070"] as const;
const WOOD = ["#1C120C", "#3B2718", "#5A3B24", "#74502E"] as const;

/** One leaf from its stalk at (x, y): a dark half, a mid one and a vein of light. */
export function swLeaf(g: Ctx, x: number, y: number, a: number, L: number, w: number, [dark, mid, light]: Tones, vein = true): void {
  g.save();
  g.translate(x, y);
  g.rotate(a);
  const up = Math.cos(a) >= 0 ? -1 : 1;
  for (const [s, c] of [[-up, dark], [up, mid]] as const) {
    g.beginPath();
    g.moveTo(0, 0);
    g.bezierCurveTo(L * 0.24, s * w, L * 0.68, s * w * 0.9, L, 0);
    g.closePath();
    g.fillStyle = c;
    g.fill();
  }
  if (vein) {
    g.strokeStyle = light;
    g.lineWidth = Math.max(0.6, L * 0.028);
    g.lineCap = "round";
    g.beginPath();
    g.moveTo(L * 0.06, 0);
    g.lineTo(L * 0.86, 0);
    g.stroke();
  }
  g.restore();
}

/* ---------------------------------------------------------------- the layers */

/** `paint` over one turn of a layer, its edges running on into each other, kept and laid across the picture at `shift`. */
function tiled(g: Ctx, key: string, shift: number, y0: number, h: number, paint: (g: Ctx) => void, base?: (g: Ctx) => void, top?: (g: Ctx) => void): void {
  const at = -(((shift % SW_TILE) + SW_TILE) % SW_TILE);
  const all = (q: Ctx) => {
    base?.(q);
    for (const d of [-SW_TILE, 0, SW_TILE]) {
      q.save();
      q.translate(d, 0);
      paint(q);
      q.restore();
    }
    top?.(q);
  };
  for (const x of [at, at + SW_TILE]) if (x < SW_W && x > -SW_TILE) kept(g, key, x, 0, [0, y0, SW_TILE, h], all);
}

/** A tall straight trunk, four flat tones across, ringed, flaring at its foot. */
export function swTrunk(g: Ctx, x: number, w: number, y1: number, tones: readonly [string, string, string, string], hang: string): void {
  const f = (u: number, t: number) => x + u * w * 0.5 * (1 + ramp(y1 - 120, y1, t) ** 2.2);
  const strip = (u0: number, u1: number, c: string) => {
    g.beginPath();
    g.moveTo(f(u0, 0), -4);
    for (let y = 0; y <= y1; y += 8) g.lineTo(f(u0, y), y);
    g.lineTo(f(u0, y1), y1);
    g.lineTo(f(u1, y1), y1);
    for (let y = y1; y >= 0; y -= 8) g.lineTo(f(u1, y), y);
    g.closePath();
    g.fillStyle = lin(g, 0, 0, 0, y1, [[0, tint(c, "#06231B", 0.45)], [0.35, c], [0.8, c], [1, tint(c, "#0A3A2E", 0.35)]]);
    g.fill();
  };
  strip(-1, 1, tones[0]);
  strip(-0.86, 0.94, tones[1]);
  strip(-0.4, 0.94, tones[2]);
  strip(0.52, 0.86, tones[3]);
  for (let y = 74, i = 0; y < y1 - 40; y += 62 + ((i * 37) % 29), i++) {
    const a = f(-1, y);
    const b = f(1, y);
    g.beginPath();
    g.moveTo(a, y);
    g.quadraticCurveTo(x, y + 6, b, y);
    g.strokeStyle = rgba(tones[0], 0.85);
    g.lineWidth = 2;
    g.stroke();
    g.beginPath();
    g.moveTo(f(-0.3, y), y + 6);
    g.quadraticCurveTo(x + w * 0.2, y + 6.6, f(0.86, y), y + 3.4);
    g.strokeStyle = rgba(hang, 0.5);
    g.lineWidth = 1.3;
    g.stroke();
  }
}
/** Round bushes in one flat colour, the light along their tops. */
function crowns(g: Ctx, x0: number, x1: number, y: number, r: number, seed: number, fill: string, edge: string, to: number): void {
  const q = rng(seed);
  const all: [number, number, number][] = [];
  for (let x = x0; x < x1; x += r * (0.9 + q() * 0.6)) all.push([x, y + (q() - 0.5) * r * 0.7, r * (0.75 + q() * 0.6)]);
  for (const [x, Y, R] of all) disc(g, x, Y, R, edge);
  for (const [x, Y, R] of all) disc(g, x - 1.2, Y + 2.2, R, fill);
  g.fillStyle = fill;
  g.fillRect(x0 - 4, y + 1, x1 - x0 + 8, to - y);
}
function reeds(g: Ctx, x: number, y: number, n: number, L: number, c: Tones, seed: number): void {
  const q = rng(seed);
  for (let i = 0; i < n; i++) swLeaf(g, x + (i - n / 2) * L * 0.07, y, -Math.PI / 2 + (i / (n - 1) - 0.5) * 2.3, L * (0.72 + 0.4 * q()), L * 0.13, c);
}

/** The far jungle: the green light, thin trunks, round crowns and the sun in clean shafts. */
export function swFar(g: Ctx, shift: number, V: number, ry: number): void {
  tiled(g, `sw:woods:${Math.round(V)}`, shift, 0, ry + 6, (c) => {
    for (const x of [0, 390]) {
      actionGlow(c, x + 322, V * 0.14, V * 0.66, "#D2FFB4", 0.3);
      actionGlow(c, x + 190, V * 0.52, V * 0.42, "#8FF0C0", 0.2);
    }
    const q = rng(8);
    for (let i = 0; i < 26; i++) {
      const x = i * 30 + q() * 20 - 6;
      c.fillStyle = "rgba(38,122,96,0.28)";
      c.fillRect(x, 0, 6 + q() * 9, V * 0.87);
    }
    crowns(c, 0, SW_TILE, V * 0.7, 30, 5, "#2E8768", "#4CAA83", V * 0.9);
    for (const [x, w] of [[80, 16], [140, 22], [174, 13], [268, 20], [304, 14], [382, 20], [448, 15], [516, 22], [560, 12], [640, 19], [700, 14], [758, 21]] as const) {
      c.fillStyle = "#28795F";
      c.fillRect(x - w / 2, 0, w, V * 0.87);
      c.fillStyle = "#30856A";
      c.fillRect(x + w * 0.1, 0, w * 0.28, V * 0.87);
    }
    c.save();
    c.globalCompositeOperation = "lighter";
    for (const [x, w, a] of [[388, 46, 0.17], [326, 20, 0.12], [282, 34, 0.14], [222, 14, 0.1], [764, 40, 0.15], [690, 22, 0.12], [610, 30, 0.13]] as const)
      shape(c, [[x, -4], [x + w, -4], [x + w - V * 0.44 + w * 0.7, V * 0.88], [x - V * 0.44 - w * 0.4, V * 0.88]], lin(c, x, 0, x - V * 0.38, V * 0.84, [[0, `rgba(224,255,176,${a * 1.1})`], [1, "rgba(200,255,190,0)"]]));
    c.restore();
    crowns(c, 0, SW_TILE, V * 0.775, 25, 11, "#1C6350", "#37907A", V * 0.9);
  }, (c) => {
    c.fillStyle = lin(c, 0, 0, 0, V, [[0, "#0B3428"], [0.28, "#18604A"], [0.56, "#2F8C6C"], [0.8, "#206A55"], [1, "#0D3A30"]]);
    c.fillRect(0, 0, SW_TILE, V);
  });
}
/** The nearer trunks, teal in the haze: nothing here is in anyone's way. */
export function swNear(g: Ctx, shift: number, V: number, ry: number): void {
  tiled(g, `sw:near:${Math.round(V)}`, shift, 0, ry + 6, (c) => {
    for (const [x, w] of [[26, 42], [206, 34], [338, 50], [470, 36], [600, 46], [702, 32]] as const) swTrunk(c, x, w, ry + 2, SW_TEAL, "#7FD0A4");
    for (const [x, n, L, sd] of [[14, 8, 46, 2], [150, 6, 30, 5], [262, 6, 30, 9], [378, 8, 48, 4], [520, 6, 32, 7], [648, 8, 42, 12]] as const) reeds(c, x, ry + 3, n, L, ["#0D4432", "#1C6A4A", "#46A070"], sd);
  }, undefined, (c) => {
    // The haze over the ground.
    c.fillStyle = lin(c, 0, V * 0.6, 0, ry, [[0, "rgba(130,230,190,0)"], [1, "rgba(130,230,190,0.32)"]]);
    c.fillRect(0, V * 0.6, SW_TILE, ry - V * 0.6);
  });
}

/** Flat bands of water with crisp lines of light on them, from the sim's own line down. */
export function swRiver(g: Ctx, shift: number, ry: number, H: number): void {
  const deep = Math.max(30, H - ry);
  tiled(g, `sw:river:${Math.round(ry)}:${Math.round(H)}`, shift, ry - 4, deep + 8, (c) => {
    const n = deep / 107;
    for (const [col, d, a, turns, ph] of [["#D8FFF0", 0, 1.1, 6, 0], ["#3FB3A8", 2, 1.1, 6, 0], ["#2C9A98", 20, 1.8, 4, 1.4], ["#1C7C82", 44, 2.2, 3, 3], ["#125C68", 72, 2.4, 3, 0.6], ["#0C4350", 98, 2.4, 2, 2.2]] as const) {
      const at = d <= 2 ? d : d * n;
      c.beginPath();
      c.moveTo(-1, H + 6);
      for (let x = -1; x <= SW_TILE + 1; x += 4) c.lineTo(x, ry + at + a * Math.sin((x / SW_TILE) * Math.PI * 2 * turns + ph));
      c.lineTo(SW_TILE + 1, H + 6);
      c.closePath();
      c.fillStyle = col;
      c.fill();
    }
    const q = rng(14);
    for (let i = 0; i < 52; i++) {
      const v = q() ** 1.3;
      const w = 5 + v * 18;
      rr(c, q() * SW_TILE - w, ry + 8 + v * (deep - 12), w * 2, 1 + v * 0.7, 1, `rgba(206,255,240,${0.55 - 0.34 * v})`);
    }
    for (const x of [280, 670]) {
      c.save();
      c.translate(x, ry + 8);
      c.scale(1, 0.2);
      actionGlow(c, 0, 0, 120, "#E6FFC0", 0.42);
      c.restore();
    }
  });
}

/** The branch under the leaves, where the vines are tied (one turn a tile). */
export const swRoof = (x: number): number => 38 + 11 * Math.sin((x / SW_TILE) * Math.PI * 6 + 5) + 7 * Math.sin((x / SW_TILE) * Math.PI * 14 + 10);
export function swCanopy(g: Ctx, shift: number): void {
  tiled(g, "sw:canopy", shift, 0, 104, (c) => {
    const q = rng(66);
    c.beginPath();
    c.moveTo(0, -4);
    for (let x = 0; x <= SW_TILE; x += 6) c.lineTo(x, swRoof(x) - 3);
    c.lineTo(SW_TILE, -4);
    c.closePath();
    c.fillStyle = "#06231A";
    c.fill();
    const row = (n: number, k0: number, k1: number, L: number, tones: Tones, dy: number) => {
      for (let i = 0; i < n * 2; i++) {
        const x = (SW_TILE * (i + 0.5 * q())) / (n * 2);
        const l = L * (0.8 + 0.5 * q());
        const a = Math.PI * (0.2 + 0.6 * q());
        swLeaf(c, x, swRoof(x) * mix(k0, k1, q()) + dy, a, l, l * 0.3, tones);
      }
    };
    row(34, 0.55, 0.95, 32, ["#092C20", "#0F3E2B", "#17543A"], 0);
    c.lineCap = "round";
    const b: Pt[] = [];
    for (let x = -14; x <= SW_TILE + 14; x += 14) b.push([x, swRoof(x)]);
    for (const [w, col, d] of [[15, INK, 0], [11.5, "#5A3B24", 0], [4, "#8B6038", -2.6]] as const) {
      spline(c, b.map(([x, y]) => [x, y + d] as Pt));
      c.strokeStyle = col;
      c.lineWidth = w;
      c.stroke();
    }
    row(30, 0.1, 0.62, 30, ["#12492F", "#1C6A3C", "#2F8A48"], -2);
    row(30, 0, 0.5, 27, LEAF[1]!, -4);
    row(17, 0, 0.3, 25, LEAF[2]!, -6);
    for (const [x, a] of [[60, 1.9], [104, 1.3], [178, 1.75], [232, 1.35], [300, 1.8], [342, 1.3], [440, 1.8], [502, 1.4], [570, 1.7], [636, 1.3], [724, 1.8]] as const) swLeaf(c, x, swRoof(x) + 3, a, 27, 8, ["#1C6A3A", "#3BA04A", "#B4EC70"]);
  });
}
/** Dark reeds close to us, at the picture's own foot. */
export function swReeds(g: Ctx, shift: number, H: number): void {
  tiled(g, `sw:reeds:${Math.round(H)}`, shift, H - 92, 96, (c) => {
    const dark: Tones = ["#03130F", "#05201A", "#0B3529"];
    for (const [x, sd] of [[4, 3], [392, 6]] as const) {
      c.globalAlpha = 0.4;
      reeds(c, x, H + 9, 7, 82, dark, sd);
      c.globalAlpha = 1;
      reeds(c, x, H + 9, 7, 76, dark, sd);
    }
  });
}

/* ---------------------------------------------------------------- vines and rings */

/** One clean rope in three tones, a leaf at a time either side. */
export function swVine(g: Ctx, pts: readonly Pt[], seed: number, w = 4.6, size = 1): void {
  for (const [k, c, d] of [[w + 3.4, "#0A2A18", 0], [w, "#4B9A38", 0], [w * 0.36, "#C6F57C", -w * 0.16]] as const) {
    spline(g, pts.map(([x, y]) => [x + d, y] as Pt));
    g.strokeStyle = c;
    g.lineWidth = k;
    g.lineCap = "round";
    g.stroke();
  }
  const len = pts.slice(1).reduce((a, p, i) => a + Math.hypot(p[0] - pts[i]![0], p[1] - pts[i]![1]), 0);
  const q = rng(seed * 31 + 7);
  for (let d = 16 * size, i = 0; d < len - 8; d += 21 * size, i++) {
    const t = d / len;
    const p = along(pts, t);
    const a = along(pts, t + 0.01);
    const side = i % 2 ? 1 : -1;
    swLeaf(g, p[0], p[1], Math.atan2(a[1] - p[1], a[0] - p[0]) + side * (0.95 + 0.25 * q()), (16 + q() * 3) * size, 5.6 * size, ["#1F6E34", "#48A840", "#C4F27C"]);
  }
}
/** The vine a ring hangs on, from under the leaves down to it. */
export function swHung(g: Ctx, x: number, y0: number, y1: number, seed: number): void {
  const L = Math.max(12, Math.round((y1 - y0) / 4) * 4);
  const bend = 5 * Math.sin(seed * 2.3);
  kept(g, `sw:vine:${seed % 7}:${L}`, x, y1, [-24, -L - 4, 48, L + 8], (c) => swVine(c, [[bend * 0.4, -L], [bend, -L * 0.6], [-bend * 0.5, -L * 0.25], [0, 0]], (seed % 7) + 3), 120);
}
/** A ring at (x, y); `call` 0 to 1 as it answers a hand in reach, by its own light alone. */
export function swRing(g: Ctx, x: number, y: number, call: number): void {
  actionGlow(g, x, y, 50 + 14 * call, "#FF9A1C", 0.3 + 0.34 * call);
  kept(g, "sw:ring", x, y, [-22, -24, 44, 46], (c) => {
    disc(c, 0, 0, 14.5, null, "#2A1603", 9.4);
    disc(c, 0, 0, 14.5, null, "#F0A01E", 6.6);
    c.lineCap = "round";
    for (const [r, a, b, col, w] of [[15.6, 0.92, 1.86, "#FFE57E", 3], [16.4, 1.12, 1.48, "#FFFDE8", 1.8], [12.8, 0.1, 0.8, "#C26E10", 2]] as const) {
      c.beginPath();
      c.arc(0, 0, r, Math.PI * a, Math.PI * b);
      c.strokeStyle = col;
      c.lineWidth = w;
      c.stroke();
    }
    for (const a of [-0.36, 0, 0.36]) {
      c.save();
      c.translate(Math.sin(a) * 14.5, -Math.cos(a) * 14.5);
      c.rotate(a);
      rr(c, -2.9, -5.6, 5.8, 11.2, 2, "#5DB443", "#0A2A18", 1.3);
      c.fillStyle = "#CBF785";
      c.fillRect(-1.5, -4, 1.3, 8);
      c.restore();
    }
  });
  if (call > 0) disc(g, x, y, 14.5, null, `rgba(255,250,214,${0.6 * call})`, 3);
}
/** The vine a sliding ring runs along, tied off at both ends. */
export function swRail(g: Ctx, x0: number, x1: number, y: number): void {
  for (const [w, c] of [[5.4, "#0A2A18"], [2.8, "#4B9A38"], [1, "#C6F57C"]] as const) {
    g.beginPath();
    g.moveTo(x0, y);
    g.quadraticCurveTo((x0 + x1) / 2, y + 5, x1, y);
    g.strokeStyle = c;
    g.lineWidth = w;
    g.lineCap = "round";
    g.stroke();
  }
  for (const x of [x0, x1]) disc(g, x, y, 4.2, "#5A3B24", INK, 1.6);
}

/* ---------------------------------------------------------------- what is in the way */

export function swMoss(g: Ctx, x: number, w: number, y0: number, y1: number, seed: number, n = 26): void {
  const q = rng(seed);
  for (let i = 0; i < n; i++) {
    const y = mix(y0, y1, q());
    const u = x + (q() - 0.5) * w * 0.86;
    const r = 2.4 + q() * 4.5;
    disc(g, u, y, r, "#1F5A2C", undefined, 1, 1.5);
    disc(g, u - 0.8, y - 1.4, r * 0.66, "#4C9A3C", undefined, 1, 1.5);
  }
}
/** A stone standing out of the river, exactly x0 to x1 wide with its top at y0. */
export function swRock(g: Ctx, x0: number, x1: number, y0: number, H: number, seed: number, river?: number): void {
  const w = x1 - x0;
  const h = Math.max(20, H - y0);
  if (river !== undefined) {
    // Its foot, wide under the water where nobody goes.
    const m = (x0 + x1) / 2;
    shape(g, [[m - w * 1.6, H], [m - w * 1.25, river + 9], [m - w * 0.5, river + 2], [m + w * 0.5, river + 2], [m + w * 1.35, river + 11], [m + w * 1.7, H]], "#1E2B30");
    shape(g, [[m - w * 1.35, H], [m - w * 1.05, river + 11], [m - w * 0.4, river + 4], [m + w * 0.4, river + 4], [m + w * 1.1, river + 13], [m + w * 1.4, H]], "#47585E");
  }
  kept(g, `sw:rock:${w.toFixed(1)}:${Math.round(h)}:${seed % 5}`, x0, y0, [0, 0, Math.ceil(w), h], (c) => clip(c, () => {
    c.beginPath();
    c.rect(0, 0, w, h);
  }, () => {
    c.beginPath();
    c.roundRect(0, 0, w, h + 8, 3);
    c.fillStyle = "#1E2B30";
    c.fill();
    c.beginPath();
    c.roundRect(1.8, 1.8, w - 3.6, h + 8, 2);
    c.fillStyle = "#5E7278";
    c.fill();
    c.fillStyle = "#47585E";
    c.fillRect(1.8, 2, w * 0.3, h);
    c.fillStyle = "#8FA5A6";
    c.fillRect(w * 0.62, 2, w * 0.2, h);
    const q = rng(seed * 7 + 3);
    for (let y = 26 + q() * 14; y < h - 8; y += 34 + q() * 26) shape(c, [[1.8, y], [w * 0.45, y + 4 + q() * 5], [w - 1.8, y - 3], [w - 1.8, y - 1], [w * 0.45, y + 7 + q() * 5], [1.8, y + 2.4]], "#263439");
    // Moss over its top, inside its own edges.
    for (let i = 0; i < 7; i++) disc(c, (w * (i + 0.5)) / 7, 5.4 + q() * 1.6, 4.4, "#1F5A2C");
    for (let i = 0; i < 6; i++) disc(c, (w * (i + 0.7)) / 7, 4 + q(), 3, "#5BB848");
    swMoss(c, w / 2, w, 14, h * 0.8, seed + 5, 9);
  }), 120);
}
/** A dead trunk hanging out of the leaves, exactly x0 to x1 wide with its sawn end at y1. */
export function swLog(g: Ctx, x0: number, x1: number, y1: number, seed: number): void {
  const w = x1 - x0;
  kept(g, `sw:log:${w.toFixed(1)}:${Math.round(y1)}:${seed % 5}`, x0, y1, [0, -Math.ceil(y1), Math.ceil(w), Math.ceil(y1)], (c) => clip(c, () => {
    c.beginPath();
    c.rect(0, -y1, w, y1);
  }, () => {
    c.fillStyle = INK;
    c.fillRect(0, -y1, w, y1);
    for (const [u0, u1, col] of [[0, 1, "#4A2F1C"], [0.3, 1, "#6B4526"], [0.66, 0.9, "#9A6C40"]] as const) {
      c.fillStyle = col;
      c.fillRect(1.8 + (w - 3.6) * u0, -y1, (w - 3.6) * (u1 - u0), y1 - 1.8);
    }
    const q = rng(seed * 11 + 5);
    for (let y = -y1 + 60; y < -22; y += 30 + q() * 22) shape(c, [[1.8, y], [w * 0.5, y + 5], [w - 1.8, y], [w - 1.8, y + 1.8], [w * 0.5, y + 7], [1.8, y + 2]], "#2B1A0F");
    swMoss(c, w / 2, w, -y1 * 0.8, -26, seed + 9, 8);
    // The sawn end: its pale rings.
    c.fillStyle = INK;
    c.fillRect(0, -11, w, 2);
    c.fillStyle = "#E0B274";
    c.fillRect(1.8, -9, w - 3.6, 7.2);
    c.fillStyle = "#A87646";
    c.fillRect(w * 0.2, -7, w * 0.6, 3.4);
    c.fillStyle = "#E9C188";
    c.fillRect(w * 0.36, -6, w * 0.28, 1.4);
  }), 120);
}

/* ---------------------------------------------------------------- platforms and the finish */

/** Rough planks from x0 to x1 with their top at y, on a strut to the tree. */
export function swDeck(g: Ctx, x0: number, x1: number, y: number): void {
  const w = x1 - x0;
  kept(g, `sw:deck:${w.toFixed(1)}`, x0, y, [-4, -2, Math.ceil(w) + 8, 24], (c) => {
    c.fillStyle = INK;
    c.beginPath();
    c.roundRect(-0.6, 0, w + 1.2, 16.4, 3);
    c.fill();
    c.fillStyle = "#5A3B24";
    c.fillRect(0.4, 1, w - 0.8, 14);
    c.fillStyle = "#A87646";
    c.fillRect(0.4, 0.6, w - 0.8, 5.4);
    c.fillStyle = "#E0B274";
    c.fillRect(0.4, 0.4, w - 0.8, 1.7);
    for (let x = 12; x < w - 4; x += 16) {
      c.fillStyle = "#2B1A0F";
      c.fillRect(x, 6, 1.7, 9);
      disc(c, x + 5, 10.5, 1.3, "#E9C188");
      if (x < w - 16) disc(c, x + 11.5, 10.5, 1.3, "#E9C188");
    }
  }, 120);
}
export function swStrut(g: Ctx, a: number, b: number, y: number): void {
  g.lineCap = "round";
  for (const [w, c] of [[10, INK], [6.8, "#5A3B24"], [1.8, "#9A6C40"]] as const) {
    g.beginPath();
    g.moveTo(a, y + 9);
    g.lineTo(b, y + 56);
    g.strokeStyle = c;
    g.lineWidth = w;
    g.stroke();
  }
}
/** The brown tree a platform is lashed to, mossed. */
export function swTree(g: Ctx, x: number, w: number, V: number, ry: number): void {
  kept(g, `sw:tree:${w}:${Math.round(ry)}`, x, 0, [-w - 8, 0, w * 2 + 16, ry + 4], (c) => {
    swTrunk(c, 0, w, ry + 2, WOOD, "#B98A54");
    swMoss(c, 0, w, V * 0.1, V * 0.8, 9, w > 50 ? 26 : 14);
  });
}
/** A chequered flag on its pole, its foot at (x, y); `t` seconds of wind. */
export function swFlag(g: Ctx, x: number, y: number, t: number, lit = 1): void {
  rr(g, x - 2.6, y - 112, 5.2, 114, 2, "#A87646", INK, 1.8);
  g.fillStyle = "#E8C08A";
  g.fillRect(x - 1.4, y - 110, 1.5, 110);
  disc(g, x, y - 113, 4.2, "#FFCB45", INK, 1.6);
  const F = (u: number, v: number): Pt => [x + 3 + u * 60, y - 108 + v * 42 + 5 * Math.sin(u * 5.2 + 0.6 - t * 3.2) * u + u * 3];
  const edge: Pt[] = [];
  for (let i = 0; i <= 12; i++) edge.push(F(i / 12, 0));
  for (let i = 12; i >= 0; i--) edge.push(F(i / 12, 1));
  path(g, edge);
  g.strokeStyle = "#0A1210";
  g.lineWidth = 3.4;
  g.lineJoin = "round";
  g.stroke();
  for (let i = 0; i < 6; i++)
    for (let j = 0; j < 4; j++)
      shape(g, ([[0, 0], [0.5, 0], [1, 0], [1, 1], [0.5, 1], [0, 1]] as const).map(([a, b]) => F((i + a) / 6, (j + b) / 4)), (i + j) & 1 ? "#141A22" : tint("#8FA39C", "#FFFFFF", lit));
}

/* ---------------------------------------------------------------- the way out */

/** The open country beyond the leaves: sky, sun, clouds and mountains. */
function sky(g: Ctx, x0: number, x1: number, y0: number, yh: number, sun: readonly [number, number, number], k: number): void {
  const W = x1 - x0;
  g.fillStyle = lin(g, 0, y0, 0, yh, [[0, "#3C9AE6"], [0.42, "#86CBF2"], [0.74, "#FFE9B8"], [1, "#FFD08A"]]);
  g.fillRect(x0, y0, W, yh - y0 + 2);
  const [sx, sy, r] = sun;
  for (const [q, a] of [[3.3, 0.16], [2.3, 0.22], [1.6, 0.34]] as const) disc(g, sx, sy, r * q, `rgba(255,244,190,${a})`);
  disc(g, sx, sy, r, "#FFFBE2");
  disc(g, sx, sy, r * 0.82, "#FFFFFF");
  clip(g, () => {
    g.beginPath();
    g.rect(x0, y0, W, yh - y0);
  }, () => {
    for (const [u, v, w] of [[0.2, 0.17, 92], [0.92, 0.3, 118], [0.62, 0.09, 78], [0.3, 0.52, 74], [0.98, 0.62, 80]] as const) {
      const y = y0 + v * (yh - y0);
      clip(g, () => {
        g.beginPath();
        g.rect(x0, y0, W, y - y0 + w * k * 0.07);
      }, () => {
        for (const [col, d] of [["#C9DDF0", 0], ["#FFFFFF", -0.035]] as const)
          for (const [a, b, q] of [[-0.5, 0, 0.15], [-0.3, -0.1, 0.2], [-0.05, -0.17, 0.24], [0.2, -0.1, 0.2], [0.42, -0.02, 0.14]] as const) disc(g, x0 + u * W + a * w * k, y + (b + d) * w * k, q * w * k * (d ? 0.94 : 1), col);
      });
    }
    const range = (base: number, amp: number, seed: number, n: number, c: string, l: string, snow: boolean) => {
      const q = rng(seed);
      const P: Pt[] = [];
      for (let i = -1; i <= n + 1; i++) P.push([x0 + (i / n) * W, base - amp * (0.52 + 0.48 * q())]);
      for (let i = 0; i < P.length - 1; i++) {
        const [x, y] = P[i]!;
        const a = (P[i - 1]?.[0] ?? x - W / n) * 0.5 + x * 0.5;
        const b = (x + P[i + 1]![0]) / 2;
        const L = Math.max(x - a, b - x) * 1.9;
        const h = base - y;
        shape(g, [[x, y], [x + L, base + 2], [x - L, base + 2]], c);
        shape(g, [[x, y], [x + L, base + 2], [x + L * 0.3, base + 2], [x + L * 0.1, y + h * 0.55], [x + L * 0.16, y + h * 0.3]], l);
        if (!snow) continue;
        shape(g, [[x, y], [x + L * 0.3, y + h * 0.3], [x + L * 0.17, y + h * 0.25], [x + L * 0.06, y + h * 0.4], [x - L * 0.07, y + h * 0.24], [x - L * 0.17, y + h * 0.36], [x - L * 0.3, y + h * 0.3]], "#D9E8F6");
        shape(g, [[x, y], [x + L * 0.3, y + h * 0.3], [x + L * 0.17, y + h * 0.25], [x + L * 0.1, y + h * 0.33], [x + L * 0.03, y + h * 0.16]], "#FFFFFF");
      }
    };
    range(yh, (yh - y0) * 0.34, 7, 4, "#7FA6C6", "#A9C8DC", true);
    g.fillStyle = lin(g, 0, yh - 90, 0, yh, [[0, "rgba(255,232,190,0)"], [1, "rgba(255,232,190,0.55)"]]);
    g.fillRect(x0, yh - 90, W, 90);
    range(yh, (yh - y0) * 0.17, 21, 6, "#3F7F78", "#5FA58A", false);
  });
}
/** How far left of the gap's middle the leaves round it reach, and how far right the sky runs. */
const WAY_L = 176;
const WAY_R = 104;
/** The gap in the leaves with the day behind it, about x; `bright` more of the day as he goes out into it. */
export function swWay(g: Ctx, x: number, V: number, ry: number, bright: number): void {
  kept(g, `sw:way:${Math.round(V)}`, x, 0, [-WAY_L, 0, WAY_L + WAY_R, ry + 6], (c) => {
    const y0 = V * 0.03;
    const y1 = V * 0.885;
    const edge = (t: number): Pt => [26 - 112 * Math.sin(Math.PI * mix(0.17, 0.93, t)) ** 0.62, mix(y0, y1, t)];
    clip(c, () => path(c, [...Array.from({ length: 41 }, (_, i) => edge(i / 40)), [WAY_R, y1], [WAY_R, y0]]), () => {
      sky(c, -122, WAY_R, y0, V * 0.7, [4, V * 0.27, 19], 0.62);
      crowns(c, -122, WAY_R, V * 0.715, 16, 31, "#2F9A5C", "#8FE07C", V);
      crowns(c, -122, WAY_R, V * 0.78, 22, 37, "#1F7F4E", "#6CCB66", V);
    });
    const q = rng(77);
    for (const [n, d0, d1, L, tones] of [[96, -56, -14, 38, LEAF[0]!], [84, -30, 8, 33, LEAF[1]!], [62, -8, 20, 27, ["#22783C", "#43A846", "#B4EC70"] as Tones]] as const)
      for (let i = 0; i < n; i++) {
        const t = (i + q()) / n;
        const [ex, ey] = edge(t);
        const d = mix(d0, d1, q());
        const a = Math.PI + (t - 0.5) * 1.9 + (q() - 0.5) * 1.5;
        const l = L * (0.75 + 0.5 * q());
        swLeaf(c, ex + d, ey, a, l, l * 0.3, tones);
      }
  });
  actionGlow(g, x + 14, V * 0.36, V * (0.5 + 0.1 * bright), "#FFF2B4", 0.14 + 0.16 * bright);
}
/** One fall of vines and leaves closing the way, its foot at y: ten of them side by side shut it. */
export function swFall(g: Ctx, x: number, y: number, i: number, tall: number): void {
  const L = Math.ceil(tall);
  kept(g, `sw:fall:${i % 4}:${L}`, x, y, [-32, -L, 64, L + 34], (c) => {
    const q = rng((i % 4) * 13 + 40);
    c.fillStyle = "rgba(10,42,34,0.9)";
    c.fillRect(-14, -L, 28, L - 16);
    for (const d of [-6, 7]) swVine(c, [[d, -L], [d + 3, -L * 0.6], [d - 3, -L * 0.25], [d, -4 - 14 * q()]], i + d + 50, 4);
    for (let n = 0; n < L / 11; n++) {
      const l = 22 + q() * 12;
      swLeaf(c, (q() - 0.5) * 26, -L * q() - 6, Math.PI * (0.25 + 0.5 * q()), l, l * 0.3, LEAF[Math.floor(q() * 2.3)]!.map((h) => tint(h, "#0B3A30", 0.35)) as unknown as Tones);
    }
  }, 120);
}

/* ---------------------------------------------------------------- the pterodactyl */

interface Cel {
  base: string;
  shade: string;
  light: string;
}
const smooth = (p: readonly (readonly [number, number, number?])[]): Path2D => {
  const n = p.length;
  const P = new Path2D();
  P.moveTo(p[0]![0], p[0]![1]);
  for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [p[(i - 1 + n) % n]!, p[i]!, p[(i + 1) % n]!, p[(i + 2) % n]!];
    const u = b[2] ? [0, 0] : [(c[0] - a[0]) / 6, (c[1] - a[1]) / 6];
    const v = c[2] ? [0, 0] : [(d[0] - b[0]) / 6, (d[1] - b[1]) / 6];
    P.bezierCurveTo(b[0] + u[0]!, b[1] + u[1]!, c[0] - v[0]!, c[1] - v[1]!, c[0], c[1]);
  }
  P.closePath();
  return P;
};
const sharp = (p: readonly Pt[]): Path2D => {
  const P = new Path2D();
  p.forEach(([x, y], i) => (i ? P.lineTo(x, y) : P.moveTo(x, y)));
  P.closePath();
  return P;
};
/** One flat shape: its base tone, a crescent of shade away from the light and one of light toward it. */
function cel(g: Ctx, P: Path2D, c: Cel, ds: number, dl: number, ink: number): void {
  g.lineWidth = ink * 2;
  g.lineJoin = "round";
  g.strokeStyle = "#0A2014";
  g.stroke(P);
  g.fillStyle = c.base;
  g.fill(P);
  for (const [k, col] of [[ds, c.shade], [-dl, c.light]] as const) {
    g.save();
    g.clip(P);
    const q = new Path2D();
    q.rect(-4000, -4000, 8000, 8000);
    q.addPath(P, new DOMMatrix([1, 0, 0, 1, -0.55 * k, -0.83 * k]));
    g.fillStyle = col;
    g.fill(q, "evenodd");
    g.restore();
  }
}
const HIDE: Cel = { base: "#2F8F4A", shade: "#1C6236", light: "#7FD66E" };
const SKIN: Cel = { base: "#227A46", shade: "#155430", light: "#58BE62" };
const FARSKIN: Cel = { base: "#1A6540", shade: "#10472D", light: "#3E9C5C" };
/** Its picture in its own px: 330 across the wings, facing left, its beak's tip at (-142, -42). `beat` -1 wings down to 1 up. */
function beast(g: Ctx, beat: number): void {
  const ink = 3.4;
  const lift = (t: Pt, k: number): Pt => [t[0], t[1] - beat * k];
  const line = (pts: readonly [Pt, Pt, Pt], w: number, c: string) => {
    g.beginPath();
    g.moveTo(...(pts[0] as [number, number]));
    g.quadraticCurveTo(pts[1][0], pts[1][1], pts[2][0], pts[2][1]);
    g.strokeStyle = c;
    g.lineWidth = w;
    g.lineCap = "round";
    g.stroke();
  };
  const wing = (S: Pt, wr0: Pt, tips0: readonly Pt[], hip: Pt, c: Cel, reach: number) => {
    const wr = lift(wr0, reach * 0.5);
    const tips = tips0.map((t, i) => lift(t, reach * (1 - i * 0.24)));
    const P = new Path2D();
    P.moveTo(...(S as [number, number]));
    P.quadraticCurveTo((S[0] + wr[0]) / 2, (S[1] + wr[1]) / 2 - 9, wr[0], wr[1]);
    P.quadraticCurveTo((wr[0] + tips[0]![0]) / 2, (wr[1] + tips[0]![1]) / 2 - 8, tips[0]![0], tips[0]![1]);
    const all = [...tips, hip];
    for (let i = 0; i < all.length - 1; i++) {
      const mx = (all[i]![0] + all[i + 1]![0]) / 2;
      const my = (all[i]![1] + all[i + 1]![1]) / 2;
      P.quadraticCurveTo(mx + (wr[0] - mx) * 0.34, my + (wr[1] - my) * 0.34, all[i + 1]![0], all[i + 1]![1]);
    }
    P.closePath();
    cel(g, P, c, 9, 3, ink);
    for (const t of tips) for (const [w, col] of [[5.4, "#0A2014"], [2.8, c.light]] as const) line([wr, [(wr[0] + t[0]) / 2, (wr[1] + t[1]) / 2 - 6], t], w, col);
    for (const [w, col, d] of [[15, "#0A2014", 0], [9.6, HIDE.base, 0], [3, HIDE.light, 3]] as const) line([[S[0], S[1] - d], [(S[0] + wr[0]) / 2, (S[1] + wr[1]) / 2 - 9], [wr[0], wr[1] - d]], w, col);
  };
  wing([14, -10], [72, -66], [[168, -88], [146, -34], [104, 2], [66, 20]], [30, 16], FARSKIN, 34);
  for (const [a, b] of [[34, 14], [44, 6]] as const) for (const [w, c] of [[11, "#0A2014"], [6.4, HIDE.shade]] as const) line([[a, b], [a + 28, b + 14], [a + 52, b + 10]], w, c);
  cel(g, smooth([[-34, -12], [-10, -22], [26, -12], [56, 6], [72, 12, 1], [48, 20], [10, 22], [-24, 12]]), HIDE, 9, 3, ink);
  g.fillStyle = "#A8DC86";
  g.fill(smooth([[-26, 6], [0, 13], [34, 14], [8, 19], [-18, 13]]));
  wing([-14, 0], [-84, -14], [[-168, 54], [-122, 56], [-78, 60], [-36, 48]], [8, 20], SKIN, 52);
  cel(g, smooth([[-20, -18], [-42, -38], [-62, -46], [-72, -36], [-52, -20], [-34, 2]]), HIDE, 6, 2.6, ink);
  cel(g, sharp([[-60, -54], [-20, -76], [-34, -52], [-52, -38]]), { base: "#E2703A", shade: "#A9431F", light: "#FFB070" }, 5, 2.4, ink);
  cel(g, sharp([[-70, -32], [-86, -22], [-128, -4], [-92, -12], [-62, -18]]), { base: "#D89A44", shade: "#A2662A", light: "#F4CE84" }, 4, 1.6, ink);
  shape(g, [[-72, -33], [-122, -38], [-90, -20], [-66, -20]], "#7A1420");
  cel(g, sharp([[-58, -56], [-78, -56], [-142, -42], [-92, -36], [-70, -30], [-54, -36]]), HIDE, 5, 2.6, ink);
  shape(g, [[-86, -53], [-142, -42], [-94, -38], [-84, -44]], "#E8B45C");
  for (const [a, b] of [[-124, -40.5], [-113, -39], [-102, -37.4], [-91, -35.6]] as const) shape(g, [[a, b], [a + 7, b + 0.8], [a + 2.4, b + 9]], "#FFFBE8", "#0A2014", 0.9);
  for (const [a, b] of [[-112, -8.5], [-101, -13], [-90, -17]] as const) shape(g, [[a, b], [a + 7, b - 3], [a + 1.4, b - 9.6]], "#FFFBE8", "#0A2014", 0.9);
  shape(g, [[-79, -51], [-66, -49], [-70, -44], [-77, -46]], "#FFE03C", "#0A2014", 1.6);
  disc(g, -72.4, -47.4, 1.5, "#0A2014");
}
/** The pterodactyl facing right with its beak's tip at (x, y), `w` across its wings; `beat` a wing beat in turns. */
export function swPtero(g: Ctx, x: number, y: number, w: number, beat: number, flip = false): void {
  if (typeof Path2D === "undefined" || typeof DOMMatrix === "undefined") {
    // Nowhere to draw it (a check in Bun): its beak, plainly, on the same line.
    shape(g, [[x, y], [x - 30, y - 9], [x - 30, y + 9]], "#2F8F4A");
    return;
  }
  const step = Math.round(Math.sin(beat * Math.PI * 2) * 3) / 3;
  const k = w / 330;
  g.save();
  g.translate(x, y);
  g.scale(flip ? k : -k, k);
  kept(g, `sw:ptero:${step.toFixed(2)}`, 142, 42, [-186, -146, 380, 270], (c) => beast(c, step), 120);
  g.restore();
}

/* ---------------------------------------------------------------- light and water */

/** His trail of gold through `pts`, oldest first: thin and clear at its tail, white hot at its head. */
export function swTrail(g: Ctx, pts: readonly Pt[], w: number, a: number): void {
  if (pts.length < 3 || a <= 0.01) return;
  const n = 26;
  const P = Array.from({ length: n + 1 }, (_, i) => along(pts, i / n));
  const dirs = P.map((_, i) => {
    const p = P[Math.max(0, i - 1)]!;
    const q = P[Math.min(n, i + 1)]!;
    const d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    const k = (i / n) ** 1.3;
    return [(-(q[1] - p[1]) / d) * k, ((q[0] - p[0]) / d) * k] as const;
  });
  const [b, e] = [P[0]!, P[n]!];
  for (const [s, c, o] of [[1.9, "#FFA41C", 0.14], [1.2, "#FFA41C", 0.26], [0.62, "#FFA41C", 0.72], [0.2, "#FFFFFF", 0.95]] as const) {
    const band = w * s;
    path(g, [...P.map((p, i) => [p[0] + dirs[i]![0] * band, p[1] + dirs[i]![1] * band] as Pt), ...P.map((p, i) => [p[0] - dirs[i]![0] * band, p[1] - dirs[i]![1] * band] as Pt).reverse()]);
    const same = Math.hypot(e[0] - b[0], e[1] - b[1]) < 6;
    g.fillStyle = same ? rgba(c, o * a * 0.5) : lin(g, b[0], b[1], e[0], e[1], [[0, rgba(c, 0)], [0.45, rgba(c, o * a * 0.55)], [1, rgba(c, o * a)]]);
    g.fill();
  }
}
/** Someone into the river at (x, y): a crown of water, its drops and rings running out. `t` seconds since. */
export function swSplash(g: Ctx, x: number, y: number, t: number, size: number): void {
  const q = rng(41);
  const up = clamp01(t / 0.9);
  const a = 1 - up ** 2;
  if (a > 0.01) {
    // A great one is thrown wide in long clear blades, a small one stands up.
    const wide = size > 100;
    const n = wide ? 23 : 13;
    for (let i = 0; i < n; i++) {
      const s = (i / (n - 1)) * 2 - 1;
      const tall = size * (wide ? 0.95 - 0.3 * Math.abs(s) : 1.2 - 0.55 * Math.abs(s)) * (0.7 + 0.5 * q()) * Math.sin(Math.PI * Math.min(1, up * 0.9 + 0.1));
      const lean = s * size * (0.5 + (wide ? 0.6 : 0.9) * up);
      const w = wide ? 3 + 6 * q() : 2 + size * 0.05;
      const base = x + s * size * 0.32;
      const tip = base + lean;
      g.beginPath();
      g.moveTo(base - w, y + 2);
      g.quadraticCurveTo(base + lean * 0.32 - w, y - tall * 0.65, tip, y - tall);
      g.quadraticCurveTo(base + lean * 0.32 + w, y - tall * 0.65, base + w, y + 2);
      g.fillStyle = `rgba(196,250,238,${((wide ? 0.5 : 0.72) * a).toFixed(3)})`;
      g.fill();
      if (wide) disc(g, tip + lean * 0.06, y - tall * 1.04, w * 0.35, rgba("#E0FFF6", 0.85 * a));
    }
    for (let i = 0; i < 18; i++) {
      const s = q() * 2 - 1;
      const v = 0.8 + q() * 0.9;
      const px = x + s * size * (0.4 + 1.5 * up);
      const py = y - size * v * 2.2 * up + size * 2.7 * up * up;
      if (py < y + 2) disc(g, px, py, 1.2 + q() * 1.9, `rgba(224,255,246,${(0.9 * a).toFixed(3)})`);
    }
  }
  for (let i = 0; i < 4; i++) {
    const k = clamp01((t - i * 0.18) / 1.9);
    if (k <= 0 || k >= 1) continue;
    disc(g, x, y + 8 + i * 1.5, size * (0.3 + 2.6 * k), null, `rgba(214,255,246,${(0.75 * (1 - k)).toFixed(3)})`, 1.6, 0.14);
  }
}
