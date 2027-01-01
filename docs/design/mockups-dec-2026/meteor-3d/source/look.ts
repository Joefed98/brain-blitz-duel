/**
 * Meteor's signed look, copied from src/lib/arcade/meteorLoops.renderer.ts (24 Dec 2026) so the clips wear it exactly: the sky,
 * the pixel stars, rocks and wormholes, the comet's beads and its spectrum. The pieces are made once and then set down at any
 * size, because in depth nothing keeps one size. The app's own file is not touched.
 */
import { bakeBloom, crisp, css, fbm, glow, hash, lerp, mix, paintStars, pixelArt, ramp, rgb, sheet, TAU, type Ctx, type Rgb } from "@/lib/arcade/retroGlow.renderer";

export const SPEC = ["#FFE48A", "#FFC93D", "#FF9A3D", "#FF6B5C", "#FF4FA0", "#E14FD8", "#B26BFF", "#8E6BFF", "#7468E8", "#5E5ACF", "#4C4BB5"] as const;
export const PAIRS = [["#FF4FD8", 3], ["#4BFF7A", 4], ["#FFB43A", 2]] as const;
export const CLOUDS = [[0.22, 0.27, 0.46, "#7A35E8"], [0.95, 0.5, 0.42, "#D0358F"], [0.32, 0.86, 0.5, "#12A593"], [0.8, 0.08, 0.36, "#3A4BE8"]] as const;
function paintSky(c: Ctx, W: number, H: number): void {
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#0E0730");
  g.addColorStop(0.4, "#1C0D48");
  g.addColorStop(0.75, "#0D2038");
  g.addColorStop(1, "#07161F");
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
  const w = Math.ceil(W / 4);
  const h = Math.ceil(H / 4);
  const clouds = sheet(`met-clouds:${w}x${h}`, w, h, 1, (x) => {
    const im = x.createImageData(w, h);
    const f = fbm(12, 5);
    const cols = CLOUDS.map(([, , , q]) => mix(q, q, 0));
    for (let j = 0; j < h; j++) {
      for (let i = 0; i < w; i++) {
        const n = 0.28 + 1.5 * Math.max(0, f(i / 22.5, j / 22.5) - 0.24);
        let r = 0;
        let gg = 0;
        let b = 0;
        CLOUDS.forEach(([a, e, s], k) => {
          const d = ((i / w - a) ** 2 + ((j / h - e) * (H / W)) ** 2) / (s * s);
          const t = Math.exp(-d * 1.6) * n * 0.72;
          r += cols[k]![0] * t;
          gg += cols[k]![1] * t;
          b += cols[k]![2] * t;
        });
        const k = (j * w + i) * 4;
        im.data[k] = r;
        im.data[k + 1] = gg;
        im.data[k + 2] = b;
        im.data[k + 3] = 255;
      }
    }
    x.putImageData(im, 0, 0);
  });
  if (clouds) {
    c.save();
    c.globalCompositeOperation = "lighter";
    c.imageSmoothingEnabled = true;
    c.imageSmoothingQuality = "high";
    c.drawImage(clouds, 0, 0, W, H);
    c.restore();
  }
  paintStars(c, W, H, 170, 23, { big: 0.022, a: 0.75 });
}
export function sky(ctx: Ctx, W: number, H: number): void {
  const art = sheet(`met-sky:${W}x${H}`, W, H, 2, (c) => { paintSky(c, W, H); bakeBloom(c, 0.42); });
  if (art) ctx.drawImage(art, 0, 0, W, H);
}

/** A pixel picture set up 8 times with hard edges, then set down smoothly: crisp at any size, with no crawling pixels as it moves. */
const bigs = new Map<string, HTMLCanvasElement>();
function big(key: string, art: ReturnType<typeof pixelArt>): HTMLCanvasElement {
  let c = bigs.get(key);
  if (!c) {
    const a = art as unknown as HTMLCanvasElement;
    const k = Math.max(2, Math.ceil(110 / a.width));
    c = document.createElement("canvas");
    c.width = a.width * k; c.height = a.height * k;
    const x = c.getContext("2d")!;
    x.imageSmoothingEnabled = false;
    x.drawImage(a, 0, 0, c.width, c.height);
    bigs.set(key, c);
  }
  return c;
}
function set(ctx: Ctx, pic: HTMLCanvasElement, x: number, y: number, w: number, a: number): void {
  const was = ctx.globalAlpha;
  ctx.globalAlpha = was * a;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(pic, x - w / 2, y - w / 2, w, w);
  ctx.globalAlpha = was;
}
const starPath = (c: Ctx, x: number, y: number, R: number, inner: number) => {
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const q = -Math.PI / 2 + (i * Math.PI) / 5;
    const d = i % 2 ? R * inner : R;
    c.lineTo(x + Math.cos(q) * d, y + Math.sin(q) * d);
  }
  c.closePath();
};
/** Pale ice with a white edge, or gold with a second star set in it. */
export function star(ctx: Ctx, x: number, y: number, w: number, gold = false, a = 1, halo = 1): void {
  if (a <= 0.01) return;
  const n = gold ? 26 : 18;
  const art = pixelArt(gold ? "met-gold" : "met-ice", n, n, 1, (k) => {
    const R = n / 2 - 0.6;
    k.lineJoin = "miter";
    starPath(k, n / 2, n / 2 + 0.6, R, 0.5);
    if (gold) {
      const g = k.createLinearGradient(0, 2, 0, n - 3);
      g.addColorStop(0, "#FFF3C0");
      g.addColorStop(0.45, "#FFD65A");
      g.addColorStop(0.72, "#FFA21E");
      g.addColorStop(1, "#FF8A0A");
      k.fillStyle = g;
    } else k.fillStyle = "#C4ECFF";
    k.fill();
    k.save();
    k.clip();
    k.strokeStyle = "#FFFFFF";
    k.lineWidth = gold ? 2.5 : 2.3;
    k.stroke();
    k.restore();
    if (gold) {
      starPath(k, n / 2, n / 2 + 0.6, R * 0.56, 0.5);
      k.fillStyle = "#FFDB4A";
      k.fill();
      k.strokeStyle = "#FFF6D0";
      k.lineWidth = 1.2;
      k.stroke();
    }
  });
  glow(ctx, x, y, w * (gold ? 1.5 : 1.33), gold ? "#FFB000" : "#8FD0FF", (gold ? 1.1 : 1.05) * a * halo);
  set(ctx, big(gold ? "gold" : "ice", art), x, y, w, a);
}
const FORMS = [
  [[3, 1], [8, 0], [12, 2], [14, 6], [13, 11], [9, 14], [4, 13], [0, 9], [1, 4]],
  [[4, 0], [10, 1], [14, 4], [13, 9], [14, 12], [8, 14], [2, 13], [0, 7], [2, 3]],
  [[2, 2], [7, 1], [11, 0], [14, 5], [12, 10], [10, 14], [5, 13], [1, 12], [0, 6]],
] as const;
const PITS = [
  [[4, 4, 3], [9, 8, 3], [5, 10, 2]],
  [[8, 4, 3], [3, 8, 2], [9, 10, 2]],
  [[4, 7, 3], [9, 3, 2], [8, 10, 2]],
] as const;
/** Few tones, square craters, a hard dark outline, light from the upper left. */
export function rock(ctx: Ctx, x: number, y: number, w: number, form: number, a = 1): void {
  if (a <= 0.01) return;
  const f = ((form % 3) + 3) % 3;
  const art = pixelArt(`met-rock${f}`, 16, 16, 1, (k) => {
    const path = (g: number) => {
      k.beginPath();
      FORMS[f]!.forEach(([p, q]) => k.lineTo(8 + (p - 7) * g, 8 + (q - 7) * g));
      k.closePath();
    };
    const patch = (col: string, L: readonly (readonly [number, number])[]) => {
      k.fillStyle = col;
      k.beginPath();
      L.forEach(([p, q]) => k.lineTo(p, q));
      k.fill();
    };
    k.fillStyle = "#1A1018";
    path(1.12);
    k.fill();
    path(0.96);
    k.save();
    k.clip();
    k.fillStyle = "#8A6A56";
    k.fillRect(0, 0, 16, 16);
    patch("#B8937A", [[0, 0], [14, 0], [10, 5], [6, 7], [4, 11], [0, 13]]);
    patch("#E8C6A4", [[0, 0], [11, 0], [6, 3], [3, 6], [0, 9]]);
    patch("#573E3C", [[16, 6], [12, 8], [10, 11], [5, 13], [5, 16], [16, 16]]);
    patch("#38262E", [[16, 10], [12, 12], [8, 14], [8, 16], [16, 16]]);
    k.restore();
    for (const [p, q, s] of PITS[f]!) {
      k.fillStyle = "#E0BC9A";
      k.fillRect(p + 1, q + 1, s, s);
      k.fillStyle = "#33222A";
      k.fillRect(p, q, s, s);
    }
  });
  glow(ctx, x, y, w * 0.95, "#FF8A4A", 0.34 * a);
  set(ctx, big(`rock${f}`, art), x, y, w, a);
}
export const rockForm = (cell: number): number => Math.floor(hash(cell, 7) * 3);
/** A wormhole's swirl. The caller may squash the canvas to lay it on a surface. */
export function hole(ctx: Ctx, x: number, y: number, w: number, i: number, turn: number, a = 1): void {
  const [col, arms] = PAIRS[(i >> 1) % PAIRS.length]!;
  const r = 13.5;
  const box = r * 2 + 4;
  const steps = 12;
  const at = ((Math.round(turn * steps) % steps) + steps) % steps;
  const art = pixelArt(`met-hole:${col}:${at}:${r}`, box, box, 1, (k) => {
    k.translate(box / 2, box / 2);
    k.fillStyle = css(mix(col, "#FFFFFF", 0.35));
    k.beginPath();
    k.arc(0, 0, r + 1.1, 0, TAU);
    k.fill();
    k.fillStyle = "#0A0418";
    k.beginPath();
    k.arc(0, 0, r - 0.7, 0, TAU);
    k.fill();
    k.lineCap = "round";
    for (let a = 0; a < arms; a++) {
      const f = (j: number) => {
        const t = j / 14;
        const q = 0.4 + (at / steps) * (TAU / arms) + (a * TAU) / arms + t * 2.7;
        const d = r * (1 - t * 0.8);
        return [Math.cos(q) * d, Math.sin(q) * d] as const;
      };
      for (let j = 1; j < 14; j++) {
        k.strokeStyle = css(mix(mix(col, "#FFFFFF", 0.3), "#0A0418", (j / 14) * 0.6));
        k.lineWidth = lerp(0.3, 0.12, j / 14) * r;
        k.beginPath();
        k.moveTo(...f(j - 1));
        k.lineTo(...f(j));
        k.stroke();
      }
    }
  });
  glow(ctx, x, y, w * 1.25, col, 0.8 * a);
  set(ctx, big(`hole:${col}:${at}`, art), x, y, w * 1.12, a);
}
const step12 = (col: string | Rgb): Rgb => {
  const v = mix(col, col, 0);
  return [Math.min(255, Math.round(v[0] / 12) * 12), Math.min(255, Math.round(v[1] / 12) * 12), Math.min(255, Math.round(v[2] / 12) * 12)];
};
type Sheen = readonly (readonly [number, string | Rgb])[];
const R0 = 11;
function bead(ctx: Ctx, x: number, y: number, r0: number, col: string | Rgb, kind: string, sheen: Sheen, edge: string | null, a: number): void {
  const q = 1.25;
  const r = R0;
  const w = Math.ceil((r * 2 + 3.5) / q) * q;
  const art = pixelArt(`met-bead:${kind}:${css(col)}:${r}`, w, w, q, (k) => {
    k.translate(w / 2, w / 2);
    if (edge) {
      k.fillStyle = edge;
      k.beginPath();
      k.arc(0, 0, r + 1.4, 0, TAU);
      k.fill();
    }
    const g = k.createRadialGradient(-r * 0.28, -r * 0.36, 0, 0, 0, r);
    for (const [p, c] of sheen) g.addColorStop(p, css(c));
    k.fillStyle = g;
    k.beginPath();
    k.arc(0, 0, r, 0, TAU);
    k.fill();
  });
  set(ctx, big(`${kind}:${css(col)}`, art), x, y, (w * r0) / R0, a);
}
/** One bead of the tail in its own light. `light` 0 to 1. */
export function lit(ctx: Ctx, x: number, y: number, r: number, colour: string | Rgb, light: number, a = 1): void {
  const col = step12(colour);
  if (light > 0.02) glow(ctx, x, y, r * 3, col, 0.6 * light * a);
  bead(ctx, x, y, r, col, "lit", [[0, "#FFFFFF"], [0.3, mix(col, "#FFFFFF", 0.6)], [0.6, col], [1, mix(col, "#30063A", 0.28)]], null, a);
}
export function headBall(ctx: Ctx, x: number, y: number, r: number, k = 1): void {
  glow(ctx, x, y, r * 6, "#FFAA00", 0.6 * k);
  glow(ctx, x, y, r * 3.2, "#FFB800", 0.95 * k);
  bead(ctx, x, y, r, "#FFBE2A", "head", [[0, "#FFFFFF"], [0.24, "#FFFFF2"], [0.55, "#FFF586"], [0.84, "#FFBE2A"], [1, "#FF9900"]], null, 1);
}
/** The whole tail is a hazard again, so it wears the whole spectrum end to end: no bright part that is safe and dark part that is not. */
export const tailColour = (i: number, n: number): Rgb => ramp(SPEC, Math.round((i / Math.max(1, n)) * 24) / 24);
export { rgb, lerp };
