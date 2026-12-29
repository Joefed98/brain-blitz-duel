/**
 * Untangle's board picture (Dec 2026, untangleRev 1): Joe's signed round-3 mockup (PR 752, games/untangle.md), drawn on
 * one 2D canvas. Jewel beads on silk threads over plum velvet in a pewter case:
 *
 *  - the velvet lit from the upper left, with a fine fixed-seed nap, a vignette and a stitched inner edge;
 *  - each thread a silk cord (a shadow on the cloth, a body, a sheen): pearl when clear, ruby when crossed;
 *  - each crossing a ruby knot in a dark collet (a shape as well as a colour);
 *  - each bead a cut amethyst (28 px), a pinned one steel with a pin head and a ring of stitches;
 *  - a lifted bead with a wide soft shadow, its threads off the cloth, a dimple where it was picked up;
 *  - win: the velvet warms, threads and beads bloom amethyst, the faces fill with light, a light sweeps across;
 *  - loss: the velvet darkens, clear threads go dull, the knots stay ringed.
 *
 * No gold in the art (DESIGN.md rule 4). Display only: positions come from the shared rules (untangle.ts), in units.
 */
import { UNTANGLE_U, untangleCrossings, untangleCrossPoint, type UntanglePoint } from "@/lib/duel/untangle";

/** The bead's drawn radius (a 28 px bead) and its touch radius (a 44 px circle). */
export const UT_BEAD = 14;
export const UT_TOUCH = 22;
/** A carried bead rides this far above a fingertip (touch and pen only). */
export const UT_LIFT = 50;

export interface UtLayout {
  bw: number;
  bh: number;
  pad: number;
}

/** The board's box in a w × h space (the mockup's `boardRect`: the width less 16, at most 460, the height as given). */
export function untangleLayout(w: number, h: number): UtLayout {
  return { bw: Math.floor(Math.max(200, Math.min(460, w - 16))), bh: Math.floor(Math.max(200, h)), pad: 26 };
}

/** Units to board px and back. */
export function utToPx(X: UtLayout, q: readonly number[]): [number, number] {
  return [X.pad + (q[0]! / UNTANGLE_U) * (X.bw - 2 * X.pad), X.pad + (q[1]! / UNTANGLE_U) * (X.bh - 2 * X.pad)];
}
export function utToUnits(X: UtLayout, x: number, y: number): [number, number] {
  return [((x - X.pad) / (X.bw - 2 * X.pad)) * UNTANGLE_U, ((y - X.pad) / (X.bh - 2 * X.pad)) * UNTANGLE_U];
}

/** The nearest bead within the touch radius of a board point, or -1. */
export function untanglePick(X: UtLayout, dots: readonly number[][], x: number, y: number): number {
  let best = -1;
  let bd = UT_TOUCH * UT_TOUCH;
  dots.forEach((q, k) => {
    const [px, py] = utToPx(X, q);
    const d = (px - x) ** 2 + (py - y) ** 2;
    if (d <= bd) {
      bd = d;
      best = k;
    }
  });
  return best;
}

export interface UtScene {
  /** Bead spots in units (a carried bead at its live spot). */
  dots: readonly number[][];
  edges: readonly number[][];
  pins: readonly number[];
  /** The carried bead and where it was picked up (units). */
  drag?: { k: number; from: readonly number[] } | null;
  /** The live change in crossings while carrying (floats above the bead). */
  delta?: number | null;
  finish?: "win" | "loss" | null;
  /** 0 … 1: how far the win's light has come (bloom, sweep). */
  glow?: number;
  /** The reveal: where each bead of the par drags started and the drag home, numbered. */
  marks?: Array<{ from: readonly number[]; to: readonly number[]; n: number }>;
  /** A bead that refused a drag (a pinned bead) shakes for a moment: its index and 0 … 1 (`still`, Reduce Motion: ringed where it is). */
  shake?: { k: number; t: number; still?: boolean } | null;
}

const ART = {
  caseFill: "#0a0614", // design-lint-ignore: game art (the case)
  rimA: "#e9defc", // design-lint-ignore: game art (pewter rim)
  rimB: "#6f5f93", // design-lint-ignore: game art (pewter rim)
  rimC: "#cbbcee", // design-lint-ignore: game art (pewter rim)
  rimD: "#3b3060", // design-lint-ignore: game art (pewter rim)
  vel0: "#2a1650", // design-lint-ignore: game art (velvet, lit)
  vel1: "#140a2c", // design-lint-ignore: game art (velvet)
  velWin0: "#3b1f6e", // design-lint-ignore: game art (velvet, warmed on the win)
  velWin1: "#1d0f3e", // design-lint-ignore: game art (velvet, warmed)
  vel2: "#07040f", // design-lint-ignore: game art (velvet's dark edge)
  topLight: "rgb(190 160 255 / 0.08)", // design-lint-ignore: game art (the soft top light)
  topLightWin: "rgb(200 150 255 / 0.16)", // design-lint-ignore: game art (the warmed top light)
  vig: "rgb(0 0 0 / 0.55)", // design-lint-ignore: game art (vignette)
  clear: "rgb(0 0 0 / 0)", // design-lint-ignore: game art (vignette's clear centre)
  stitch: "rgb(214 190 255 / 0.16)", // design-lint-ignore: game art (the stitched edge)
  shadow: "#000", // design-lint-ignore: game art (shadows)
  bodyClear: "#8a82ad", // design-lint-ignore: game art (pearl thread)
  sheenClear: "#f2eeff", // design-lint-ignore: game art (pearl sheen)
  bodyCross: "#c21f42", // design-lint-ignore: game art (ruby thread)
  sheenCross: "#ffb3c0", // design-lint-ignore: game art (ruby sheen)
  bodyLit: "#b98cf0", // design-lint-ignore: game art (lit thread)
  sheenLit: "#fbf4ff", // design-lint-ignore: game art (lit sheen)
  bloom: "#b26bff", // design-lint-ignore: game art (amethyst bloom)
  collet: "#1a0208", // design-lint-ignore: game art (knot collet)
  colletRim: "#ff8096", // design-lint-ignore: game art (knot rim)
  ruby0: "#ffd6dc", // design-lint-ignore: game art (ruby knot)
  ruby1: "#ff4d68", // design-lint-ignore: game art (ruby knot)
  ruby2: "#5a0718", // design-lint-ignore: game art (ruby knot)
  ring: "#ff5a6e", // design-lint-ignore: game art (the loss's rings)
  white: "#fff", // design-lint-ignore: game art (glints)
  am0: "#eadbff", // design-lint-ignore: game art (amethyst)
  am1: "#a46cf2", // design-lint-ignore: game art (amethyst)
  am2: "#4b1c94", // design-lint-ignore: game art (amethyst)
  amLit0: "#f4e6ff", // design-lint-ignore: game art (lit amethyst)
  amLit1: "#c084ff", // design-lint-ignore: game art (lit amethyst)
  amLit2: "#6a22c8", // design-lint-ignore: game art (lit amethyst)
  amDeep: "#22094a", // design-lint-ignore: game art (amethyst edge)
  st0: "#dfe5f2", // design-lint-ignore: game art (steel)
  st1: "#7a849c", // design-lint-ignore: game art (steel)
  st2: "#262b3a", // design-lint-ignore: game art (steel)
  beadRim: "rgb(240 225 255 / 0.55)", // design-lint-ignore: game art (bead rim)
  beadRimLit: "#f3e6ff", // design-lint-ignore: game art (lit bead rim)
  pinRim: "#eef2ff", // design-lint-ignore: game art (steel rim)
  rimLight: "#f3a6ff", // design-lint-ignore: game art (pink rim light)
  rimLightSteel: "#b7c3de", // design-lint-ignore: game art (steel rim light)
  pinHead: "#1b1f2c", // design-lint-ignore: game art (pin head)
  pinHeadRim: "#f4f6ff", // design-lint-ignore: game art (pin head rim)
  pinStitch: "rgb(230 236 255 / 0.55)", // design-lint-ignore: game art (pin stitches)
  dimple: "rgb(0 0 0 / 0.4)", // design-lint-ignore: game art (pick-up dimple)
  dimpleRing: "rgb(230 215 255 / 0.35)", // design-lint-ignore: game art (pick-up ring)
  mark: "rgb(240 230 255 / 0.6)", // design-lint-ignore: game art (the reveal's drag lines)
  markFill: "rgb(10 5 22 / 0.75)", // design-lint-ignore: game art (the reveal's start rings)
  markRing: "rgb(230 215 255 / 0.7)", // design-lint-ignore: game art (the reveal's start rings)
  dark: "rgb(4 2 10 / 0.28)", // design-lint-ignore: game art (the loss's darkening)
  sweep: "rgb(255 255 255 / 0.26)", // design-lint-ignore: game art (the win's sweep)
  sweep0: "rgb(255 255 255 / 0)", // design-lint-ignore: game art (the win's sweep, clear)
  pill: "rgb(10 6 22 / 0.88)", // design-lint-ignore: game art (the live change's pill)
  pillGood: "#c48bff", // design-lint-ignore: game art (fewer crossings)
  pillBad: "#ff5a6e", // design-lint-ignore: game art (more crossings)
  pillGoodText: "#f0e2ff", // design-lint-ignore: game art (fewer crossings)
  pillBadText: "#ffc0c9", // design-lint-ignore: game art (more crossings)
} as const;

/** A fixed-seed nap tile (the velvet's pile): the same pixels on every device and every draw. */
let napTile: HTMLCanvasElement | null = null;
function nap(): HTMLCanvasElement | null {
  if (napTile || typeof document === "undefined") return napTile;
  const c = document.createElement("canvas");
  c.width = 96;
  c.height = 96;
  const g = c.getContext("2d");
  if (!g) return null;
  const img = g.createImageData(96, 96);
  let s = 7;
  for (let i = 0; i < img.data.length; i += 4) {
    s = (Math.imul(s, 1103515245) + 12345) >>> 0;
    const v = (s >>> 24) / 255;
    img.data[i] = 190;
    img.data[i + 1] = 150;
    img.data[i + 2] = 255;
    img.data[i + 3] = Math.round(Math.max(0, v - 0.35) * 60);
  }
  g.putImageData(img, 0, 0);
  napTile = c;
  return c;
}

/** The app's one font (DESIGN.md), read from its token: a canvas cannot read a CSS variable itself. */
let family: string | null = null;
function font(weight: number, px: number): string {
  if (family === null && typeof document !== "undefined") family = getComputedStyle(document.documentElement).getPropertyValue("--jz-font").trim() || "sans-serif";
  return `${weight} ${px}px ${family ?? "sans-serif"}`;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

/** Paints the whole board for one state. */
export function drawUntangle(ctx: CanvasRenderingContext2D, X: UtLayout, sc: UtScene, ratio: number): void {
  const { bw, bh } = X;
  const lit = sc.finish === "win";
  const lose = sc.finish === "loss";
  const glow = lit ? Math.max(0, Math.min(1, sc.glow ?? 1)) : 0;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.clearRect(0, 0, bw, bh);
  // The case: a pewter rim round the velvet bed.
  const rim = ctx.createLinearGradient(0, 0, bw, bh);
  rim.addColorStop(0, ART.rimA);
  rim.addColorStop(0.3, ART.rimB);
  rim.addColorStop(0.62, ART.rimC);
  rim.addColorStop(1, ART.rimD);
  roundRect(ctx, 0.5, 0.5, bw - 1, bh - 1, 17);
  ctx.fillStyle = ART.caseFill;
  ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = rim;
  ctx.stroke();
  ctx.save();
  roundRect(ctx, 3, 3, bw - 6, bh - 6, 14);
  ctx.clip();
  const vel = ctx.createRadialGradient(bw * 0.34, bh * 0.26, 0, bw * 0.34, bh * 0.26, Math.max(bw, bh) * 0.92);
  vel.addColorStop(0, glow > 0.5 ? ART.velWin0 : ART.vel0);
  vel.addColorStop(0.55, glow > 0.5 ? ART.velWin1 : ART.vel1);
  vel.addColorStop(1, ART.vel2);
  ctx.fillStyle = vel;
  ctx.fillRect(0, 0, bw, bh);
  const tile = nap();
  if (tile) {
    const pat = ctx.createPattern(tile, "repeat");
    if (pat) {
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = pat;
      ctx.fillRect(0, 0, bw, bh);
      ctx.globalAlpha = 1;
    }
  }
  ctx.fillStyle = lit ? ART.topLightWin : ART.topLight;
  ctx.beginPath();
  ctx.ellipse(bw * 0.3, -bh * 0.06, bw * 0.75, bh * 0.32, 0, 0, Math.PI * 2);
  ctx.fill();
  const vig = ctx.createRadialGradient(bw / 2, bh / 2, Math.max(bw, bh) * 0.43, bw / 2, bh / 2, Math.max(bw, bh) * 0.72);
  vig.addColorStop(0, ART.clear);
  vig.addColorStop(1, ART.vig);
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, bw, bh);
  roundRect(ctx, 9, 9, bw - 18, bh - 18, 10);
  ctx.setLineDash([3, 4]);
  ctx.lineWidth = 1;
  ctx.strokeStyle = ART.stitch;
  ctx.stroke();
  ctx.setLineDash([]);

  const px = sc.dots.map((q) => utToPx(X, q));
  const crosses = untangleCrossings(sc.dots, sc.edges);
  const bad = new Set(crosses.flatMap(([i, j]) => [i, j]));
  const pins = new Set(sc.pins);
  const up = sc.drag ? sc.drag.k : -1;

  // Win: the faces (triangles of threads with no bead inside) fill with light.
  if (lit) {
    const has = (a: number, b: number) => sc.edges.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
    const o = (a: number[], b: number[], c: number[]) => (b[0]! - a[0]!) * (c[1]! - a[1]!) - (b[1]! - a[1]!) * (c[0]! - a[0]!);
    const inside = (p: number[], a: number[], b: number[], c: number[]) => {
      const o1 = o(a, b, p);
      const o2 = o(b, c, p);
      const o3 = o(c, a, p);
      return (o1 > 0 && o2 > 0 && o3 > 0) || (o1 < 0 && o2 < 0 && o3 < 0);
    };
    const n = px.length;
    ctx.fillStyle = ART.bloom;
    for (let a = 0; a < n; a++)
      for (let b = a + 1; b < n; b++)
        for (let c = b + 1; c < n; c++) {
          if (!has(a, b) || !has(b, c) || !has(a, c)) continue;
          if (px.some((p, k) => k !== a && k !== b && k !== c && inside(p, px[a]!, px[b]!, px[c]!))) continue;
          ctx.globalAlpha = glow * (0.08 + 0.05 * ((a + b + c) % 3));
          ctx.beginPath();
          ctx.moveTo(px[a]![0], px[a]![1]);
          ctx.lineTo(px[b]![0], px[b]![1]);
          ctx.lineTo(px[c]![0], px[c]![1]);
          ctx.closePath();
          ctx.fill();
        }
    ctx.globalAlpha = 1;
  }

  // The reveal: where each bead of the par drags started, and the drag home.
  for (const m of sc.marks ?? []) {
    const a = utToPx(X, m.from);
    const b = utToPx(X, m.to);
    ctx.setLineDash([2, 5]);
    ctx.lineCap = "round";
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = ART.mark;
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0], b[1]);
    ctx.stroke();
    ctx.setLineDash([3, 3]);
    ctx.lineWidth = 1.4;
    ctx.fillStyle = ART.markFill;
    ctx.strokeStyle = ART.markRing;
    ctx.beginPath();
    ctx.arc(a[0], a[1], 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = ART.white;
    ctx.font = font(800, 13);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(m.n), a[0], a[1] + 0.5);
  }

  // Threads: a shadow on the cloth, a body, a sheen.
  ctx.lineCap = "round";
  sc.edges.forEach(([a, b], i) => {
    const x = bad.has(i);
    const lifted = a === up || b === up;
    const p = px[a!]!;
    const q = px[b!]!;
    const dy = lifted ? 6 : 2.2;
    ctx.save();
    ctx.filter = "blur(2.6px)";
    ctx.globalAlpha = lifted ? 0.35 : 0.55;
    ctx.strokeStyle = ART.shadow;
    ctx.lineWidth = lifted ? 5 : 4;
    ctx.beginPath();
    ctx.moveTo(p[0] + 1, p[1] + dy);
    ctx.lineTo(q[0] + 1, q[1] + dy);
    ctx.stroke();
    ctx.restore();
    if (lit && glow > 0) {
      ctx.save();
      ctx.filter = "blur(5px)";
      ctx.globalAlpha = 0.75 * glow;
      ctx.strokeStyle = ART.bloom;
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(p[0], p[1]);
      ctx.lineTo(q[0], q[1]);
      ctx.stroke();
      ctx.restore();
    }
    const dim = lose && !x ? 0.42 : 1;
    ctx.globalAlpha = dim * (x || lit || lifted ? 1 : 0.85);
    ctx.strokeStyle = lit ? ART.bodyLit : x ? ART.bodyCross : ART.bodyClear;
    ctx.lineWidth = x ? 3.8 : 3.4;
    ctx.beginPath();
    ctx.moveTo(p[0], p[1]);
    ctx.lineTo(q[0], q[1]);
    ctx.stroke();
    ctx.globalAlpha = dim * (lit ? 0.95 : x ? 0.8 : 0.55);
    ctx.strokeStyle = lit ? ART.sheenLit : x ? ART.sheenCross : ART.sheenClear;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(p[0] - 0.5, p[1] - 0.7);
    ctx.lineTo(q[0] - 0.5, q[1] - 0.7);
    ctx.stroke();
    ctx.globalAlpha = 1;
  });

  // Each crossing: a ruby knot in a dark collet.
  for (const [i, j] of crosses) {
    const [a, b] = sc.edges[i]!;
    const [c, d] = sc.edges[j]!;
    const u = untangleCrossPoint(sc.dots[a!] as unknown as UntanglePoint, sc.dots[b!] as unknown as UntanglePoint, sc.dots[c!] as unknown as UntanglePoint, sc.dots[d!] as unknown as UntanglePoint);
    const [cx, cy] = utToPx(X, u);
    ctx.fillStyle = ART.collet;
    ctx.strokeStyle = ART.colletRim;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(cx, cy, 6.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    const rb = ctx.createRadialGradient(cx - 1.2, cy - 1.4, 0, cx, cy, 4.2);
    rb.addColorStop(0, ART.ruby0);
    rb.addColorStop(0.35, ART.ruby1);
    rb.addColorStop(1, ART.ruby2);
    ctx.fillStyle = rb;
    ctx.beginPath();
    ctx.arc(cx, cy, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = ART.white;
    ctx.globalAlpha = 0.9;
    ctx.beginPath();
    ctx.arc(cx - 1.4, cy - 1.6, 1.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    if (lose) {
      ctx.strokeStyle = ART.ring;
      ctx.lineWidth = 1.6;
      ctx.globalAlpha = 0.75;
      ctx.beginPath();
      ctx.arc(cx, cy, 13, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 1;
      ctx.globalAlpha = 0.35;
      ctx.beginPath();
      ctx.arc(cx, cy, 19, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }

  // The pick-up dimple.
  if (sc.drag) {
    const [ax, ay] = utToPx(X, sc.drag.from);
    ctx.fillStyle = ART.dimple;
    ctx.beginPath();
    ctx.ellipse(ax, ay + 1, 12, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.setLineDash([3, 4]);
    ctx.strokeStyle = ART.dimpleRing;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(ax, ay, 14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // The beads, the carried one last.
  const order = px.map((_, k) => k).sort((a, b) => (a === up ? 1 : 0) - (b === up ? 1 : 0));
  for (const k of order) {
    let [x, y] = px[k]!;
    if (sc.shake?.k === k && sc.shake.still) {
      ctx.strokeStyle = ART.dimpleRing;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x, y, UT_BEAD + 5, 0, Math.PI * 2);
      ctx.stroke();
    } else if (sc.shake && sc.shake.k === k) x += Math.sin(sc.shake.t * Math.PI * 6) * 3 * (1 - sc.shake.t);
    const lifted = k === up;
    const pin = pins.has(k);
    const r = lifted ? UT_BEAD + 3 : UT_BEAD;
    if (lit && glow > 0) {
      const g = ctx.createRadialGradient(x, y, 0, x, y, 30);
      g.addColorStop(0, `rgb(196 139 255 / ${0.75 * glow})`); // design-lint-ignore: game art (bead bloom)
      g.addColorStop(1, "rgb(196 139 255 / 0)"); // design-lint-ignore: game art (bead bloom)
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, 30, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.save();
    ctx.filter = lifted ? "blur(5px)" : "blur(2.6px)";
    ctx.fillStyle = ART.shadow;
    ctx.globalAlpha = lifted ? 0.45 : 0.6;
    ctx.beginPath();
    if (lifted) ctx.ellipse(x + 6, y + 16, 15, 7, 0, 0, Math.PI * 2);
    else ctx.ellipse(x + 1.5, y + 5, r * 0.95, r * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    const body = ctx.createRadialGradient(x - r * 0.28, y - r * 0.4, 0, x - r * 0.28, y - r * 0.4, r * 1.56);
    if (pin) {
      body.addColorStop(0, ART.white);
      body.addColorStop(0.22, ART.st0);
      body.addColorStop(0.6, ART.st1);
      body.addColorStop(1, ART.st2);
    } else {
      body.addColorStop(0, ART.white);
      body.addColorStop(0.16, glow > 0.5 ? ART.amLit0 : ART.am0);
      body.addColorStop(0.46, glow > 0.5 ? ART.amLit1 : ART.am1);
      body.addColorStop(0.82, glow > 0.5 ? ART.amLit2 : ART.am2);
      body.addColorStop(1, ART.amDeep);
    }
    ctx.fillStyle = body;
    ctx.strokeStyle = pin ? ART.pinRim : lit ? ART.beadRimLit : ART.beadRim;
    ctx.lineWidth = lifted ? 1.8 : 1;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Facets: a soft table, a crisp glint, a coloured rim light below.
    ctx.lineCap = "round";
    ctx.strokeStyle = ART.white;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x - r * 0.62, y - r * 0.1);
    ctx.quadraticCurveTo(x - r * 0.5, y - r * 0.66, x + r * 0.05, y - r * 0.7);
    ctx.stroke();
    ctx.globalAlpha = 0.95;
    ctx.fillStyle = ART.white;
    ctx.beginPath();
    ctx.arc(x - r * 0.34, y - r * 0.4, r * 0.17, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.6;
    ctx.strokeStyle = pin ? ART.rimLightSteel : ART.rimLight;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x - r * 0.55, y + r * 0.58);
    ctx.quadraticCurveTo(x, y + r * 0.95, x + r * 0.62, y + r * 0.5);
    ctx.stroke();
    ctx.globalAlpha = 1;
    if (pin) {
      ctx.fillStyle = ART.pinHead;
      ctx.strokeStyle = ART.pinHeadRim;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(x, y, 4.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = ART.white;
      ctx.beginPath();
      ctx.arc(x - 1, y - 1.2, 1.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.setLineDash([2, 3]);
      ctx.strokeStyle = ART.pinStitch;
      ctx.beginPath();
      ctx.arc(x, y, r + 5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    if (lit && glow > 0.6 && k % 3 === 0) {
      ctx.fillStyle = ART.white;
      ctx.globalAlpha = 0.95 * glow;
      const sx = x + r * 0.55;
      const sy = y - r * 1.25;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + 1.6, sy + 3.6);
      ctx.lineTo(sx + 5.2, sy + 5.2);
      ctx.lineTo(sx + 1.6, sy + 6.8);
      ctx.lineTo(sx, sy + 10.4);
      ctx.lineTo(sx - 1.6, sy + 6.8);
      ctx.lineTo(sx - 5.2, sy + 5.2);
      ctx.lineTo(sx - 1.6, sy + 3.6);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  if (lose) {
    ctx.fillStyle = ART.dark;
    ctx.fillRect(0, 0, bw, bh);
  }
  // Win: a light sweeps across the lit shape.
  if (lit && glow > 0 && glow < 1) {
    const sx = -bw * 0.6 + bw * 1.8 * glow;
    ctx.save();
    ctx.transform(1, 0, -0.25, 1, 0, 0);
    const sw = ctx.createLinearGradient(sx, 0, sx + bw * 0.5, bh * 0.35);
    sw.addColorStop(0, ART.sweep0);
    sw.addColorStop(0.5, ART.sweep);
    sw.addColorStop(1, ART.sweep0);
    ctx.fillStyle = sw;
    ctx.fillRect(sx, -20, bw * 0.5, bh + 40);
    ctx.restore();
  }
  ctx.restore();

  // The live change in crossings floats above the carried bead (never under the thumb).
  if (sc.drag && sc.delta != null) {
    const [x, y] = px[sc.drag.k]!;
    const txt = sc.delta < 0 ? `\u2212${-sc.delta}` : sc.delta > 0 ? `+${sc.delta}` : "\u00b10";
    const good = sc.delta < 0;
    const ty = Math.max(16, y - UT_BEAD - 22);
    ctx.fillStyle = ART.pill;
    ctx.strokeStyle = good ? ART.pillGood : ART.pillBad;
    ctx.lineWidth = 1.4;
    roundRect(ctx, x - 24, ty - 13, 48, 26, 13);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = good ? ART.pillGoodText : ART.pillBadText;
    ctx.font = font(800, 15);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(txt, x, ty + 1);
  }
}
