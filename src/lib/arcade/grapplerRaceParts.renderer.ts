/**
 * The forest's own things for Grappler's race (swingRev 24; display only), painted in the signed jungle's colours next to
 * swing21Parts.renderer.ts: banks and branches with moss on them, the worn face of a trunk he can kick off, the two halves of a
 * gate, fallen trunks and the brass wheel. Design px (390 across); every solid thing is drawn exactly where the race has it.
 */
import { actionGlow, actionHash, clamp01, mix } from "./actionArt";
import { clip, disc, kept, lin, path, rgba, rng, rr, shape, type Ctx, type Pt } from "./actionFlat.renderer";
import { SW_TEAL, swLeaf, swLog, swMoss, swTrunk, swVine } from "./swing21Parts.renderer";

const INK = "#1C120C";
export const GR_LIT = "#8DF6FF";
const LEAF = ["#1C6A3A", "#2F9446", "#7CCB56"] as const;
const FERN = ["#1F6E34", "#48A840", "#C4F27C"] as const;
const TAU = Math.PI * 2;

/** A hazy trunk behind the course from the leaves to the ground: what a wheel, a branch or a kicking face belongs to. */
export function grBehind(g: Ctx, x: number, w: number, top: number, foot: number): void {
  kept(g, `gr:behind:${w}:${Math.round(foot - top)}`, x, top, [-w * 1.7, 0, w * 3.4, Math.ceil(foot - top) + 2], (c) => {
    swTrunk(c, 0, w, foot - top, SW_TEAL, "#7FD0A4");
  }, 120);
}
/** Moss along a top edge from x0 to x1 at y: its lip, its drips and the light on it. */
function mossEdge(g: Ctx, x0: number, x1: number, y: number, seed: number, deep: number): void {
  g.beginPath();
  g.moveTo(x0, y + 4);
  g.quadraticCurveTo(x0, y, x0 + 3, y);
  g.lineTo(x1 - 3, y);
  g.quadraticCurveTo(x1, y, x1, y + 4);
  for (let x = x1, i = 0; x > x0; i++) {
    const w = 8 + 8 * actionHash(i, seed % 97);
    const to = Math.max(x0, x - w);
    g.quadraticCurveTo((x + to) / 2, y + 5 + deep * (0.4 + actionHash(i, (seed % 97) + 1)), to, y + 4);
    x = to;
  }
  g.closePath();
  g.fillStyle = "#3BA04A";
  g.strokeStyle = "#0B3324";
  g.lineWidth = 1.6;
  g.stroke();
  g.fill();
  g.fillStyle = "#B4EC70";
  g.fillRect(x0 + 1, y, x1 - x0 - 2, 1.9);
}
/** A fern on a bank. */
function fern(g: Ctx, x: number, y: number, n: number): void {
  kept(g, `gr:fern:${n % 3}`, x, y, [-20, -20, 40, 24], (c) => {
    const q = rng((n % 3) * 17 + 5);
    for (let i = 0; i < 7; i++) swLeaf(c, (i - 3) * 1.1, 2, -Math.PI / 2 + ((i - 3) / 3) * 1.15, 11 + q() * 6, 2.4, FERN);
  });
}
/** A bank of the forest floor: earth under moss, standing in the river. */
export function grBank(g: Ctx, x0: number, x1: number, y: number, river: number, H: number, seed: number): void {
  const a = Math.max(-30, x0), b = Math.min(420, x1);
  if (b <= a) return;
  // Earth, dark to the water, its sides drawn in under the moss.
  const side = (x: number, s: number): Pt[] => [[x, y + 3], [x - s * 1, y + 20], [x - s * 5, river + 2], [x - s * 9, H]];
  shape(g, [...(x0 > -30 ? side(x0, -1) : ([[a, y + 3], [a, H]] as Pt[])), ...(x1 < 420 ? side(x1, 1).reverse() : ([[b, H], [b, y + 3]] as Pt[]))], lin(g, 0, y, 0, H, [[0, "#5A3B24"], [0.3, "#3B2718"], [0.75, "#12332F"], [1, "#0C2B2C"]]), INK, 1.6);
  for (let i = 0, x = x0 + 18; x < x1 - 12; i++, x += 26 + 22 * actionHash(i, seed % 89)) {
    if (x < -20 || x > 410) continue;
    const h = actionHash(i, (seed % 89) + 3);
    disc(g, x, y + 15 + h * 16, 3.2 + 3 * h, "rgba(20,12,8,0.45)", undefined, 1, 0.6);
    disc(g, x - 0.6, y + 14.4 + h * 16, 2.6 + 2.4 * h, "rgba(150,108,64,0.5)", undefined, 1, 0.55);
  }
  mossEdge(g, x0, x1, y, seed + 7, 6);
  for (let i = 0, x = x0 + 16; x < x1 - 12; i++, x += 34 + 46 * actionHash(i, (seed % 89) + 5)) if (x > -24 && x < 414) fern(g, x, y + 1, seed + i);
}
/** A branch he can run: thick at its near end, its far end worn gold where a leap is longest. `hot`: now. */
export function grBranch(g: Ctx, x0: number, x1: number, y: number, seed: number, hot: boolean): void {
  const L = x1 - x0;
  const under: Pt[] = [];
  for (let i = 0; i <= 12; i++) under.push([mix(x1 - 1, x0 - 7, i / 12), y + mix(7, 23, (i / 12) ** 1.4) + 1.6 * Math.sin(i * 1.7 + seed)]);
  const whole: Pt[] = [[x0 - 7, y + 9], [x0 + 1, y + 1], [x1 - 2, y + 1], [x1, y + 3], ...under];
  shape(g, whole, "#5A3B24", INK, 2);
  clip(g, () => path(g, whole), () => {
    g.fillStyle = "#74502E";
    g.fillRect(x0 - 8, y, L + 12, 7);
    g.fillStyle = "#3B2718";
    for (let x = x0 + 20; x < x1; x += 31 + 9 * actionHash(Math.round(x - x0), 5)) g.fillRect(x, y + 9, 15, 1.5);
    shape(g, under.map(([x, yy]) => [x, yy - 5] as Pt).concat(under.slice().reverse()), "rgba(28,18,12,0.5)");
  });
  const end = Math.min(34, L * 0.3);
  mossEdge(g, x0, x1 - end + 2, y, seed + 31, 5);
  if (hot) actionGlow(g, x1 - end / 2, y, 34, "#FFD98A", 0.9);
  rr(g, x1 - end, y, end, 4.4, 2, hot ? "#FFFBE2" : "#F0A01E", "#2A1603", 1.4);
  if (!hot) {
    g.fillStyle = "#FFE57E";
    g.fillRect(x1 - end + 2, y + 0.8, end - 4, 1.2);
  }
}
/** A trunk to kick off: mossy bark, its near face worn gold from y0 to y1. `hot` 0 to 1 as a tap would answer. */
export function grKick(g: Ctx, x: number, y0: number, y1: number, seed: number, hot: number): void {
  const w = 34, h = y1 - y0;
  kept(g, `gr:kick:${Math.round(h)}:${seed % 4}`, x, y0, [-3, -3, w + 6, Math.ceil(h) + 6], (c) => {
    rr(c, 0, 0, w, h, 6, "#4A2F1C", INK, 2.4);
    clip(c, () => {
      c.beginPath();
      c.roundRect(1, 1, w - 2, h - 2, 5);
    }, () => {
      c.fillStyle = "#6B4526";
      c.fillRect(0, 0, w * 0.66, h);
      c.fillStyle = "#8B5E36";
      c.fillRect(6, 0, w * 0.2, h);
      const q = rng(seed * 13 + 3);
      for (let y = 16 + q() * 10; y < h - 6; y += 19 + q() * 14) shape(c, [[5, y], [w * 0.5, y + 4], [w, y], [w, y + 1.6], [w * 0.5, y + 6], [5, y + 1.8]], "#2B1A0F");
      swMoss(c, w * 0.72, w * 0.5, 6, h - 4, seed + 4, 12);
    });
    rr(c, 0, 5, 5.6, h - 10, 2.4, "#F0A01E", "#2A1603", 1.3);
    c.fillStyle = "#FFE57E";
    c.fillRect(1.1, 7, 1.5, h - 14);
    // Boot marks.
    for (let y = 22, i = 0; y < h - 12; y += 27, i++) {
      c.save();
      c.translate(13 + (i % 2) * 7, y);
      c.rotate(0.35);
      c.fillStyle = "rgba(255,229,126,0.6)";
      c.beginPath();
      c.ellipse(0, 0, 3.1, 5.4, 0, 0, TAU);
      c.ellipse(-0.4, 8.6, 2.5, 2.5, 0, 0, TAU);
      c.fill();
      c.restore();
    }
  }, 120);
  if (hot > 0) {
    actionGlow(g, x, (y0 + y1) / 2, h * 0.62, "#FFE9A8", 0.5 * hot);
    rr(g, x - 0.6, y0 + 5, 6.4, h - 10, 2.6, rgba("#FFFBE2", hot));
  }
}
/** The brambles along the edge of a gate, all of them inside the trunk. `d` 1: the gap is below. */
function brambles(g: Ctx, x0: number, x1: number, y: number, d: number): void {
  g.fillStyle = "#7A1420";
  g.fillRect(x0 + 1, d > 0 ? y - 5 : y + 0.6, x1 - x0 - 2, 4.4);
  for (let x = x0 + 4.5; x < x1 - 2; x += 6.5) shape(g, [[x - 2.8, y - d * 4.4], [x, y], [x + 2.8, y - d * 4.4]], "#FF6B5E", "#3A0A10", 0.8);
}
/** The upper half of a gate, hung from the leaves on two vines; or the lower, on the thin trunk behind it (`grBehind`). */
export function grGate(g: Ctx, x0: number, x1: number, y0: number, y1: number, hang: boolean, roof: number, seed: number): void {
  const w = x1 - x0, h = y1 - y0;
  if (hang) {
    for (const x of [x0 + w * 0.28, x1 - w * 0.28]) swVine(g, [[x + 2, roof], [x - 1, mix(roof, y0, 0.5)], [x, y0 + 4]], seed + Math.round(x1 - x), 2.4, 0.6);
  }
  g.save();
  g.translate(0, y0);
  clip(g, () => {
    g.beginPath();
    g.roundRect(x0, 0, w, h, 4);
  }, () => swLog(g, x0, x1, h, seed));
  g.restore();
  rr(g, x0 + 0.7, y0 + 0.7, w - 1.4, h - 1.4, 4, null, INK, 1.6);
  if (hang) {
    for (let i = 0; i < 4; i++) disc(g, x0 + (w * (i + 0.5)) / 4, y0 + 3.4, 3.2, i % 2 ? "#4C9A3C" : "#2F7A38");
    brambles(g, x0, x1, y1, 1);
  } else brambles(g, x0, x1, y0, -1);
}
/** A fallen trunk across a bank, its sawn end to us. */
export function grLog(g: Ctx, x0: number, x1: number, y0: number, y1: number): void {
  const w = x1 - x0, h = y1 - y0;
  kept(g, `gr:log:${w.toFixed(1)}:${h.toFixed(1)}`, x0, y0, [-2, -2, Math.ceil(w) + 4, Math.ceil(h) + 4], (c) => {
    rr(c, 0.8, 0.8, w - 1.6, h - 0.8, 9, "#4A2F1C", INK, 1.8);
    disc(c, w / 2, h / 2, h * 0.38, "#E0B274", INK, 1.4);
    for (const [r, col] of [[0.27, "#A87646"], [0.2, "#E9C188"], [0.1, "#A87646"]] as const) disc(c, w / 2, h / 2, h * r, null, col, 1.5);
    for (let i = 0; i < 4; i++) disc(c, 5 + ((w - 10) * i) / 3, 3.4, 2.8, i % 2 ? "#4C9A3C" : "#2F7A38");
  });
}
/** What a vine hangs by: from under the leaves for a high one, fading up into the shade for the rest. */
export function grStem(g: Ctx, x: number, y: number, seed: number, L: number): void {
  const len = Math.round(L / 6) * 6, n = seed % 5;
  kept(g, `gr:stem:${n}:${len}`, x, y, [-15, -len, 30, len + 2], (c) => {
    const bend = 4 * Math.sin(n * 2.3);
    swVine(c, [[bend * 0.4, -len], [bend, -len * 0.6], [-bend * 0.5, -len * 0.25], [0, 0]], n + 3, 3, 0.68);
    c.globalCompositeOperation = "destination-in";
    c.fillStyle = lin(c, 0, -len, 0, 0, [[0, "rgba(0,0,0,0)"], [0.45, "rgba(0,0,0,1)"], [1, "rgba(0,0,0,1)"]]);
    c.fillRect(-15, -len, 30, len + 2);
    c.globalCompositeOperation = "source-over";
  }, 120);
}
/** A ring at (x, y), `r` across its middle. `lit`: a hold catches this one. */
export function grRing(g: Ctx, x: number, y: number, lit: number, beat: number): void {
  if (lit > 0) actionGlow(g, x, y, 44, "#FFD24A", 0.7 * lit);
  kept(g, "gr:ring", x, y, [-16, -18, 32, 34], (c) => {
    disc(c, 0, 0, 10, null, "#2A1603", 7.4);
    disc(c, 0, 0, 10, null, "#F0A01E", 5);
    for (const [r, a, b, col, w] of [[10.9, 0.92, 1.86, "#FFE57E", 2.1], [11.4, 1.12, 1.48, "#FFFDE8", 1.3], [8.8, 0.1, 0.8, "#C26E10", 1.4]] as const) {
      c.beginPath();
      c.arc(0, 0, r, Math.PI * a, Math.PI * b);
      c.strokeStyle = col;
      c.lineWidth = w;
      c.stroke();
    }
    for (const a of [-0.36, 0, 0.36]) {
      c.save();
      c.translate(Math.sin(a) * 10, -Math.cos(a) * 10);
      c.rotate(a);
      rr(c, -2, -4, 4, 8, 1.4, "#5DB443", "#0A2A18", 1);
      c.restore();
    }
  });
  if (lit > 0) {
    for (const [c, w] of [["rgba(4,34,30,0.8)", 5], [GR_LIT, 2.8]] as const) disc(g, x, y, 18.5 + 1.8 * beat, null, rgba0(c, lit), w);
    disc(g, x, y, 10, null, `rgba(255,250,214,${0.6 * lit})`, 2.4);
  }
}
const rgba0 = (c: string, a: number): string => (c.startsWith("#") ? rgba(c, a) : a >= 1 ? c : c.replace(/[\d.]+\)$/, (v) => `${(parseFloat(v) * a).toFixed(3)})`));

/** The brass wheel: a studded ring that turns with him; its three lamps say how many times he has been over the top. */
export function grWheel(g: Ctx, x: number, y: number, turns: number, spin: number, lit: number, beat: number): void {
  actionGlow(g, x, y, 54, "#FF9A1C", 0.35 + 0.2 * turns + 0.3 * lit);
  g.save();
  g.translate(x, y);
  g.rotate(spin);
  kept(g, `gr:wheel:${Math.min(3, turns)}`, 0, 0, [-25, -25, 50, 50], (c) => {
    disc(c, 0, 0, 17, null, "#2A1603", 10.4);
    disc(c, 0, 0, 17, null, ["#D98A1A", "#F0A01E", "#FFB730", "#FFD24A"][Math.min(3, turns)]!, 7.4);
    disc(c, 0, 0, 18.4, null, "#FFE57E", 1.4);
    for (let i = 0; i < 4; i++) {
      c.save();
      c.rotate((i * Math.PI) / 4);
      rr(c, -14, -1.9, 28, 3.8, 1.6, "#C26E10", "#2A1603", 1.2);
      c.restore();
    }
    for (let i = 0; i < 8; i++) disc(c, Math.cos((i * TAU) / 8) * 17, Math.sin((i * TAU) / 8) * 17, 1.7, "#FFF3C4", "#7A4306", 0.8);
    disc(c, 0, 0, 5.4, "#FFE57E", "#2A1603", 1.6);
  });
  g.restore();
  for (let i = 0; i < 3; i++) {
    const a = -Math.PI / 2 + (i - 1) * 0.52;
    const [px, py] = [x + Math.cos(a) * 31, y + Math.sin(a) * 31];
    const on = turns > i;
    if (on) actionGlow(g, px, py, 13, "#FFE27A", 0.9);
    disc(g, px, py, 3.7, on ? "#FFF6C8" : "#5A3B24", "#2A1603", 1.4);
  }
  if (lit > 0) for (const [c, w] of [["rgba(4,34,30,0.8)", 5], [GR_LIT, 2.8]] as const) disc(g, x, y, 26 + 2 * beat, null, rgba0(c, lit), w);
}
/**
 * The gold of a wheel's circle: where a lift throws him on, drawn where his body goes, from `a0` to `a1` (radians from straight down,
 * forward positive) at radius `r`. `on` 0 to 1: waiting, or he is in it now. At its end, the way he is thrown and how far.
 */
export function grArc(g: Ctx, x: number, y: number, r: number, a0: number, a1: number, on: number, turns: number, beat: number): void {
  const at = (a: number, d: number): Pt => [x + Math.sin(a) * d, y + Math.cos(a) * d];
  const n = 30, half = mix(7, 11, on);
  const P: Pt[] = [];
  // It narrows to nothing at its start and is broadest where he leaves.
  for (let i = 0; i <= n; i++) P.push(at(mix(a0, a1, i / n), r + half * (0.35 + 0.65 * (i / n))));
  for (let i = n; i >= 0; i--) P.push(at(mix(a0, a1, i / n), r - half * (0.35 + 0.65 * (i / n))));
  path(g, P);
  g.fillStyle = rgba(on > 0 ? "#FFD24A" : "#F0A01E", on > 0 ? 0.62 + 0.25 * beat : 0.26);
  g.fill();
  g.strokeStyle = on > 0 ? "#FFF6C8" : "rgba(255,214,110,0.6)";
  g.lineWidth = on > 0 ? 2.2 : 1.2;
  g.lineJoin = "round";
  g.stroke();
  // Chevrons along it, the way he turns.
  for (let i = 1; i < 6; i++) {
    const a = mix(a0, a1, i / 6), [px, py] = at(a, r);
    g.save();
    g.translate(px, py);
    g.rotate(-a);
    path(g, [[-3, -5], [3, 0], [-3, 5]], false);
    g.strokeStyle = on > 0 ? "rgba(122,67,6,0.85)" : "rgba(255,246,200,0.5)";
    g.lineWidth = 2;
    g.stroke();
    g.restore();
  }
  if (turns > 0) {
    // The throw: longer each time over.
    const a = Math.min(a1, 0.75), [px, py] = at(a, r), L = 26 + 15 * turns;
    g.save();
    g.translate(px, py);
    g.rotate(-a);
    const arrow: Pt[] = [[8, -3.6], [L, -3.6], [L, -10], [L + 15, 0], [L, 10], [L, 3.6], [8, 3.6]];
    shape(g, arrow, on > 0 ? "#FFF6C8" : rgba("#FFD24A", 0.5), on > 0 ? "#2A1603" : rgba("#2A1603", 0.4), 1.8);
    g.restore();
  }
}
/** Small gold sparks flying off (x, y): `t` 0 to 1. */
export function grSparks(g: Ctx, x: number, y: number, t: number, n: number, reach: number, seed: number, c = "#FFE27A"): void {
  for (let i = 0; i < n; i++) {
    const a = actionHash(i, seed) * TAU, r = reach * (0.35 + 0.65 * actionHash(i, seed + 1)) * Math.sqrt(t);
    disc(g, x + Math.cos(a) * r, y + Math.sin(a) * r + 12 * t * t, mix(2.4, 0.6, t), rgba(c, clamp01(1 - t)));
  }
}
export const GR_LEAF_TONES = LEAF;
