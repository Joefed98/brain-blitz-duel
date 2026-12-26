/**
 * The app icon's art (E, picked by Joe, 25 Dec 2026): the signed C3 render (docs/design/app-icon/C3) relit for
 * scripts/brand-icons.ts. The bolt's outline, walls and amber halo are C3's own pixels; only colour and light change: the
 * gold runs from pale at the tip to deep at the foot with a lit left edge, and the black gives way to the deep blue gradient
 * of Codex's option 01 (Joe, 25 Dec 2026). The same bolt, cut out, is the one the opening and the loading mark draw.
 */
import { readFileSync } from "node:fs";

import { createCanvas, loadImage } from "@napi-rs/canvas";

import { DIAL_BOLT_H } from "../src/components/brand/boltDial";

const SOURCE = "docs/design/app-icon/C3";

type RGB = [number, number, number];
type Pic = { n: number; d: Float32Array };
const hex = (h: string): RGB => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as RGB;
const clamp = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const mix = (a: RGB, b: RGB, t: number): RGB =>
  [0, 1, 2].map((i) => a[i]! + (b[i]! - a[i]!) * t) as RGB;
const ramp = (stops: [number, RGB][], t: number): RGB => {
  for (let i = 1; i < stops.length; i++) {
    const [p, a] = stops[i - 1]!;
    const [q, b] = stops[i]!;
    if (t <= q) return mix(a, b, clamp((t - p) / (q - p)));
  }
  return stops.at(-1)![1];
};

/** The colours the icon is lit with: tokens.css's own (scripts/brand-icons.ts reads them). */
export type IconColours = {
  /** The ground, a CSS linear-gradient: --jz-icon-ground-1 to -2 at ICON_GROUND_ANGLE. */
  ground: { angle: number; from: string; to: string };
  /** The black C3 was rendered on, which the ground replaces: --jz-bg. */
  black: string;
  /** The bolt's face from tip to foot: --jz-icon-gold-1 to -5. */
  gold: [number, string][];
  /** The lit left edge: --jz-metal-gold-1. */
  lit: string;
};
type Light = { black: RGB; ground: (x: number, y: number) => RGB; gold: [number, RGB][]; lit: RGB };

/** The signed C3 face from tip to foot, as sampled: what the new gold is measured against. */
const SIGNED: [number, RGB][] = [
  [0, [254, 239, 203]],
  [0.35, [250, 222, 176]],
  [0.55, [234, 202, 146]],
  [0.8, [221, 185, 119]],
  [1, [205, 166, 96]],
];

async function read(path: string): Promise<Pic> {
  const img = await loadImage(readFileSync(path));
  const ctx = createCanvas(img.width, img.height).getContext("2d");
  ctx.drawImage(img, 0, 0);
  const px = ctx.getImageData(0, 0, img.width, img.height).data;
  const d = new Float32Array(img.width * img.width * 3);
  for (let i = 0; i < d.length / 3; i++) for (let c = 0; c < 3; c++) d[i * 3 + c] = px[i * 4 + c]!;
  return { n: img.width, d };
}
function png(pic: Pic): Buffer {
  const canvas = createCanvas(pic.n, pic.n);
  const ctx = canvas.getContext("2d");
  const out = ctx.createImageData(pic.n, pic.n);
  for (let i = 0; i < pic.n * pic.n; i++) {
    for (let c = 0; c < 3; c++)
      out.data[i * 4 + c] = Math.round(Math.min(255, Math.max(0, pic.d[i * 3 + c]!)));
    out.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(out, 0, 0);
  return canvas.toBuffer("image/png");
}

/** How much of each pixel is bolt. The halo is pure amber (almost no blue), the metal is not, so blue tells them apart. */
function boltMask({ n, d }: Pic): { a: Float32Array; box: [number, number, number, number] } {
  const a = new Float32Array(n * n);
  if (n >= 100) {
    const outside = new Uint8Array(n * n);
    const metal = (i: number) => d[i * 3 + 2]! > 26 && d[i * 3 + 2]! / d[i * 3]! > 0.26;
    const queue = [0];
    outside[0] = 1;
    while (queue.length) {
      const i = queue.pop()!;
      const x = i % n;
      for (const j of [x ? i - 1 : -1, x < n - 1 ? i + 1 : -1, i - n, i + n])
        if (j >= 0 && j < n * n && !outside[j] && !metal(j)) {
          outside[j] = 1;
          queue.push(j);
        }
    }
    for (let y = 1; y < n - 1; y++)
      for (let x = 1; x < n - 1; x++) {
        let sum = 0;
        for (let q = -1; q <= 1; q++)
          for (let p = -1; p <= 1; p++) sum += 1 - outside[(y + q) * n + x + p]!;
        a[y * n + x] = sum / 9;
      }
  } else for (let i = 0; i < n * n; i++) a[i] = smooth(14, 70, d[i * 3 + 2]!);
  const box: [number, number, number, number] = [n, n, 0, 0];
  a.forEach((v, i) => {
    if (v < 0.5) return;
    const x = i % n,
      y = Math.floor(i / n);
    box[0] = Math.min(box[0], x);
    box[1] = Math.min(box[1], y);
    box[2] = Math.max(box[2], x);
    box[3] = Math.max(box[3], y);
  });
  return { a, box };
}

/** The picture in the new light; `metal`: the bolt's own colours alone, with no ground or halo. */
function relight(pic: Pic, light: Light, metal = false): Pic {
  const { n, d } = pic;
  const { a, box } = boltMask(pic);
  const out = new Float32Array(d.length);
  const rim = Math.max(1, Math.round((box[3] - box[1]) * 0.018));
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = y * n + x;
      const m = a[i]!;
      const g = light.ground((x + 0.5) / n, (y + 0.5) / n);
      const halo = clamp((d[i * 3]! - light.black[0]) / 200);
      const t = clamp((y - box[1]) / (box[3] - box[1]));
      const was = ramp(SIGNED, t),
        now = ramp(light.gold, t);
      // The lit edge: how near this pixel is to the bolt's left side, fading inwards.
      let lit = 0;
      if (m > 0.4 && n >= 100) {
        let clear = 0;
        for (let s = 1; s <= rim; s++) if (x - s < 0 || a[i - s]! < 0.5) clear++;
        // Only on metal that already faces the light: the dark underside walls stay dark.
        lit = Math.sqrt(clear / rim) * (1 - 0.35 * t) * smooth(70, 160, d[i * 3]!);
      }
      // The signed bevel's own white shine stays white.
      const shine = smooth(205, 245, d[i * 3 + 2]!) * smooth(0.3, 0.45, t);
      for (let c = 0; c < 3; c++) {
        const p = d[i * 3 + c]!;
        let bolt = p * (now[c]! / was[c]!);
        bolt += (p - bolt) * shine;
        bolt += (light.lit[c]! - bolt) * lit;
        // Outside the bolt: the new ground, giving way to the signed amber halo so the two never mix to brown.
        const around = p + (g[c]! - light.black[c]!) * (1 - halo) ** 2;
        out[i * 3 + c] = metal ? bolt : around * (1 - m) + bolt * m;
      }
    }
  return { n, d: out };
}

/** Area average to a smaller square. */
function shrink({ n, d }: Pic, to: number): Pic {
  const out = new Float32Array(to * to * 3);
  const k = n / to;
  for (let y = 0; y < to; y++)
    for (let x = 0; x < to; x++) {
      const sum = [0, 0, 0];
      let w = 0;
      for (let q = Math.floor(y * k); q < Math.min(n, (y + 1) * k); q++)
        for (let p = Math.floor(x * k); p < Math.min(n, (x + 1) * k); p++) {
          const f =
            (Math.min(p + 1, (x + 1) * k) - Math.max(p, x * k)) *
            (Math.min(q + 1, (y + 1) * k) - Math.max(q, y * k));
          w += f;
          for (let c = 0; c < 3; c++) sum[c]! += d[(q * n + p) * 3 + c]! * f;
        }
      for (let c = 0; c < 3; c++) out[(y * to + x) * 3 + c] = sum[c]! / w;
    }
  return { n: to, d: out };
}
/** The signed small file moved by what the option changes at that size, so its own hand-tuned pixels are kept. */
function carry(small: Pic, before: Pic, after: Pic): Pic {
  const [b, a] = [shrink(before, small.n), shrink(after, small.n)];
  return { n: small.n, d: small.d.map((v, i) => v + a.d[i]! - b.d[i]!) };
}

/**
 * The smallest icons' tail. At 32 px and under the foot is a pixel or two wide and mostly edge, so its gold is lifted
 * towards the face's colour there, more the lower it sits. Only pixels the signed file already draws as bolt are touched.
 */
function liftTail(pic: Pic, signed: Pic, light: Light): Pic {
  const { n } = pic;
  const out = Float32Array.from(pic.d);
  const { box } = boltMask(signed);
  for (let y = 0; y < n; y++) {
    const t = clamp((y - box[1]) / (box[3] - box[1]));
    const gold = ramp(light.gold, t);
    for (let x = 0; x < n; x++) {
      const i = (y * n + x) * 3;
      const metal = smooth(TAIL.metal[0], TAIL.metal[1], signed.d[i + 2]!);
      const k = TAIL.lift * smooth(TAIL.from, 1, t) * metal;
      for (let c = 0; c < 3; c++) out[i + c]! += Math.max(0, gold[c]! - out[i + c]!) * k;
    }
  }
  return { n, d: out };
}
const TAIL = { from: 0.45, lift: 0.7, metal: [13, 38] } as const;

/** A CSS linear-gradient over a square, at x, y from 0 to 1. */
function groundAt({ angle, from, to }: IconColours["ground"]): Light["ground"] {
  const [a, b] = [hex(from), hex(to)];
  const [sin, cos] = [Math.sin((angle * Math.PI) / 180), Math.cos((angle * Math.PI) / 180)];
  const length = Math.abs(sin) + Math.abs(cos);
  return (x, y) => mix(a, b, clamp(0.5 + ((x - 0.5) * sin - (y - 0.5) * cos) / length));
}
function lightOf(colours: IconColours): Light {
  return {
    black: hex(colours.black),
    ground: groundAt(colours.ground),
    gold: colours.gold.map(([p, c]): [number, RGB] => [p, hex(c)]),
    lit: hex(colours.lit),
  };
}

/** The bolt's 26 × 34 box (logoGeometry.ts) in the 1024 master, so the cut-out lies where the vector bolt's outline is. */
const BOLT = { x: 154.6, y: 75.2, w: 665.8, h: 870.6 };
/**
 * The picture's box in the opening, CSS px: the bolt's own box and room for its halo, whole and even so that it stands on
 * whole pixels in the dial, in the launch image as on the page (nav.css .jz-launch-bolt).
 */
export const BOLT_PICTURE = { w: 172, h: 224 };
const PX = BOLT.h / DIAL_BOLT_H;
const BOLT_BOX = {
  x: BOLT.x + BOLT.w / 2 - (BOLT_PICTURE.w * PX) / 2,
  y: BOLT.y + BOLT.h / 2 - (BOLT_PICTURE.h * PX) / 2,
  w: BOLT_PICTURE.w * PX,
  h: BOLT_PICTURE.h * PX,
};

/** The bolt before the opening's charge: the same metal in a low amber light, so it is dark gold at the tip as at the foot. */
const UNLIT: RGB = [0.56, 0.42, 0.24];

/** A picture with transparency, the bolt's box of it `w` × `h` px. */
function webp(n: number, px: Uint8ClampedArray, w: number, h: number, quality: number): Buffer {
  const whole = createCanvas(n, n);
  const from = whole.getContext("2d");
  const image = from.createImageData(n, n);
  image.data.set(px);
  from.putImageData(image, 0, 0);
  const canvas = createCanvas(w, h);
  const to = canvas.getContext("2d");
  to.imageSmoothingEnabled = true;
  to.imageSmoothingQuality = "high";
  to.drawImage(whole, BOLT_BOX.x, BOLT_BOX.y, BOLT_BOX.w, BOLT_BOX.h, 0, 0, w, h);
  return canvas.toBuffer("image/webp", quality);
}

/**
 * The icon's own bolt cut out as two WebP layers that each fill the bolt's box and its room: the bolt, `w` × `h` px, and under it its
 * amber halo, a third of that (it is all soft light). Laid on a ground they are what relight() puts on it.
 * `unlit` is the bolt alone with its light off, at two thirds of the size.
 */
export async function drawBolt(
  colours: IconColours,
  w: number,
  h: number,
): Promise<{ bolt: Buffer; halo: Buffer; unlit: Buffer }> {
  const light = lightOf(colours);
  const master = await read(`${SOURCE}/master-1024.png`);
  const { n, d } = master;
  const { a } = boltMask(master);
  const metal = relight(master, light, true).d;
  const layer = (light: RGB) => {
    const px = new Uint8ClampedArray(n * n * 4);
    for (let i = 0; i < n * n; i++) {
      for (let c = 0; c < 3; c++) px[i * 4 + c] = metal[i * 3 + c]! * light[c]!;
      px[i * 4 + 3] = a[i]! * 255;
    }
    return px;
  };
  const bolt = webp(n, layer([1, 1, 1]), w, h, 72);
  const unlit = webp(n, layer(UNLIT), Math.round(w / 1.5), Math.round(h / 1.5), 60);

  // The halo, premultiplied, averaged over what lies outside the bolt only, then carried on under it so its edge stays lit.
  const [hw, hh] = [Math.round(w / 3), Math.round(h / 3)];
  const cells = new Float32Array(hw * hh * 4);
  let known = new Uint8Array(hw * hh);
  for (let y = 0; y < hh; y++)
    for (let x = 0; x < hw; x++) {
      const sum = [0, 0, 0, 0];
      let weight = 0;
      const [x0, x1] = [x, x + 1].map((v) => Math.round(BOLT_BOX.x + (v * BOLT_BOX.w) / hw)) as [
        number,
        number,
      ];
      const [y0, y1] = [y, y + 1].map((v) => Math.round(BOLT_BOX.y + (v * BOLT_BOX.h) / hh)) as [
        number,
        number,
      ];
      for (let q = y0; q < y1; q++)
        for (let p = x0; p < x1; p++) {
          const i = q * n + p;
          if (a[i]! > 0) continue;
          const through = (1 - clamp((d[i * 3]! - light.black[0]) / 200)) ** 2;
          for (let c = 0; c < 3; c++)
            sum[c]! += Math.max(0, d[i * 3 + c]! - light.black[c]! * through);
          sum[3]! += (1 - through) * 255;
          weight++;
        }
      if (weight < 4) continue;
      known[y * hw + x] = 1;
      for (let c = 0; c < 4; c++) cells[(y * hw + x) * 4 + c] = sum[c]! / weight;
    }
  while (known.includes(0)) {
    const next = Uint8Array.from(known);
    for (let i = 0; i < hw * hh; i++) {
      if (known[i]) continue;
      const x = i % hw;
      const near = [x ? i - 1 : -1, x < hw - 1 ? i + 1 : -1, i - hw, i + hw].filter(
        (j) => j >= 0 && j < hw * hh && known[j],
      );
      if (!near.length) continue;
      next[i] = 1;
      for (let c = 0; c < 4; c++)
        cells[i * 4 + c] = near.reduce((total, j) => total + cells[j * 4 + c]!, 0) / near.length;
    }
    known = next;
  }
  const canvas = createCanvas(hw, hh);
  const ctx = canvas.getContext("2d");
  const out = ctx.createImageData(hw, hh);
  for (let i = 0; i < hw * hh; i++) {
    const alpha = cells[i * 4 + 3]!;
    for (let c = 0; c < 3; c++)
      out.data[i * 4 + c] = alpha > 0 ? (cells[i * 4 + c]! * 255) / alpha : 0;
    out.data[i * 4 + 3] = alpha;
  }
  ctx.putImageData(out, 0, 0);
  return { bolt, unlit, halo: canvas.toBuffer("image/webp", 70) };
}

/** Every exported size by its file name in docs/design/app-icon/E; `app` ones are copied to public/ (APP_ICONS). */
export async function drawIcon(colours: IconColours): Promise<Map<string, Buffer>> {
  const light = lightOf(colours);
  const master = await read(`${SOURCE}/master-1024.png`);
  const maskable = await read(`${SOURCE}/maskable-1024.png`);
  const [big, bigMaskable] = [relight(master, light), relight(maskable, light)];
  const out = new Map<string, Buffer>([
    ["master-1024.png", png(big)],
    ["maskable-1024.png", png(bigMaskable)],
  ]);
  const signed = (file: string) => read(`${SOURCE}/${file}`);
  for (const file of ["app-icon-512.png", "app-icon-192.png", "apple-touch-icon-180.png"])
    out.set(file, png(carry(await signed(file), master, big)));
  out.set("maskable-512.png", png(carry(await signed("maskable-512.png"), maskable, bigMaskable)));
  for (const file of ["favicon-32.png", "icon-29.png"]) {
    const small = await signed(file);
    out.set(file, png(liftTail(carry(small, master, big), small, light)));
  }
  // The 16's bolt is drawn thicker than the master's, so it is lit on its own pixels.
  const tiny = await signed("favicon-16.png");
  out.set("favicon-16.png", png(liftTail(relight(tiny, light), tiny, light)));
  return out;
}
