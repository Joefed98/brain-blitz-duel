/**
 * The app icon's art (E, picked by Joe, 25 Dec 2026): the signed C3 render (docs/design/app-icon/C3) relit for
 * scripts/brand-icons.ts. The bolt's outline, walls and amber halo are C3's own pixels; only colour and light change: the
 * gold runs from pale at the tip to deep at the foot with a lit left edge, and the black runs down to navy.
 */
import { readFileSync } from "node:fs";

import { createCanvas, loadImage } from "@napi-rs/canvas";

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
  /** The ground from top to foot, with where the middle colour sits: --jz-bg, --jz-icon-navy-mid, --jz-icon-navy. */
  ground: [number, string][];
  /** The bolt's face from tip to foot: --jz-icon-gold-1 to -5. */
  gold: [number, string][];
  /** The lit left edge: --jz-metal-gold-1. */
  lit: string;
};
type Light = { black: RGB; ground: [number, RGB][]; gold: [number, RGB][]; lit: RGB };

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

function relight(pic: Pic, light: Light): Pic {
  const { n, d } = pic;
  const { a, box } = boltMask(pic);
  const out = new Float32Array(d.length);
  const rim = Math.max(1, Math.round((box[3] - box[1]) * 0.018));
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = y * n + x;
      const m = a[i]!;
      const g = ramp(light.ground, (y + 0.5) / n);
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
        out[i * 3 + c] = around * (1 - m) + bolt * m;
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

/** Every exported size by its file name in docs/design/app-icon/E; `app` ones are copied to public/ (APP_ICONS). */
export async function drawIcon(colours: IconColours): Promise<Map<string, Buffer>> {
  const stops = (list: [number, string][]) => list.map(([p, c]): [number, RGB] => [p, hex(c)]);
  const light: Light = {
    black: hex(colours.ground[0]![1]),
    ground: stops(colours.ground),
    gold: stops(colours.gold),
    lit: hex(colours.lit),
  };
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
