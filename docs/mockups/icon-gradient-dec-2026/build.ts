/**
 * App icon gradient options (mockups only, Dec 2026). Relights the signed C3 pixels (docs/design/app-icon/C3): the bolt's
 * outline, walls and halo are the signed render's own; only colour and light change. Nothing in public/ is read or written.
 *
 *   bun docs/mockups/icon-gradient-dec-2026/build.ts     writes icons/<option>/{1024,180,120,60,32,29,16,round}.png
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createCanvas, loadImage } from "@napi-rs/canvas";

const HERE = import.meta.dir;
const ART = `${HERE}/../../design/app-icon/C3`;
type RGB = [number, number, number];
type Pic = { n: number; d: Float32Array };
type Ground = "black" | "navy" | "slate" | "electric";
export const OPTIONS: { id: string; gold: boolean; ground: Ground }[] = [
  { id: "today", gold: false, ground: "black" },
  { id: "a", gold: true, ground: "black" },
  { id: "b", gold: false, ground: "navy" },
  { id: "c", gold: false, ground: "slate" },
  { id: "d", gold: false, ground: "electric" },
  { id: "e", gold: true, ground: "navy" },
  { id: "f", gold: true, ground: "electric" },
];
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

const BLACK = hex("#04060C");
/** The signed face from tip to foot, as sampled, and the pale-to-deep gold that takes its place. */
const SIGNED: [number, RGB][] = [
  [0, [254, 239, 203]],
  [0.35, [250, 222, 176]],
  [0.55, [234, 202, 146]],
  [0.8, [221, 185, 119]],
  [1, [205, 166, 96]],
];
const DEEP: [number, RGB][] = [
  [0, hex("#FFF9E6")],
  [0.3, hex("#FBE3A6")],
  [0.52, hex("#E9BE64")],
  [0.76, hex("#C98F34")],
  [1, hex("#A06A1E")],
];
const LIT = hex("#FFF1C2");

function ground(kind: Ground, u: number, v: number): RGB {
  if (kind === "navy")
    return ramp(
      [
        [0, BLACK],
        [0.35, hex("#070B1A")],
        [1, hex("#142454")],
      ],
      v,
    ); // --jz-bg to --jz-navy
  if (kind === "slate") {
    // .jz-results-bg: --jz-results-top to --jz-results-bottom, the gold sheen from the top.
    const base = mix(hex("#171D2B"), hex("#121825"), clamp(v / 0.88));
    return mix(base, hex("#E2C07A"), 0.07 * (1 - clamp(Math.hypot(u - 0.5, v / 0.6) / 0.78)));
  }
  if (kind === "electric")
    return mix(
      BLACK,
      hex("#1C5F88"),
      0.5 * (1 - smooth(0, 0.62, Math.hypot(u - 0.5, (v - 0.5) * 0.86))),
    );
  return BLACK;
}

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

function relight(pic: Pic, gold: boolean, kind: Ground): Pic {
  if (!gold && kind === "black") return pic;
  const { n, d } = pic;
  const { a, box } = boltMask(pic);
  const out = new Float32Array(d.length);
  const rim = Math.max(1, Math.round((box[3] - box[1]) * 0.018));
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = y * n + x;
      const m = a[i]!;
      const g = ground(kind, (x + 0.5) / n, (y + 0.5) / n);
      const halo = clamp((d[i * 3]! - BLACK[0]) / 200);
      const t = clamp((y - box[1]) / (box[3] - box[1]));
      const was = ramp(SIGNED, t),
        now = ramp(DEEP, t);
      // The lit edge: how near this pixel is to the bolt's left side, fading inwards.
      let lit = 0;
      if (gold && m > 0.4 && n >= 100) {
        let clear = 0;
        for (let s = 1; s <= rim; s++) if (x - s < 0 || a[i - s]! < 0.5) clear++;
        // Only on metal that already faces the light: the dark underside walls stay dark.
        lit = Math.sqrt(clear / rim) * (1 - 0.35 * t) * smooth(70, 160, d[i * 3]!);
      }
      // The signed bevel's own white shine stays white.
      const shine = smooth(205, 245, d[i * 3 + 2]!) * smooth(0.3, 0.45, t);
      for (let c = 0; c < 3; c++) {
        const p = d[i * 3 + c]!;
        let bolt = p;
        if (gold) {
          bolt = p * (now[c]! / was[c]!);
          bolt += (p - bolt) * shine;
          bolt += (LIT[c]! - bolt) * lit;
        }
        // Outside the bolt: the new ground, giving way to the signed amber halo so the two never mix to brown.
        const around = p + (g[c]! - BLACK[c]!) * (1 - halo) ** 2;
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

if (import.meta.main) {
  const master = await read(`${ART}/master-1024.png`);
  const mask = await read(`${ART}/maskable-1024.png`);
  const small = Object.fromEntries(
    await Promise.all(
      (
        [
          ["180", "apple-touch-icon-180"],
          ["32", "favicon-32"],
          ["29", "icon-29"],
          ["16", "favicon-16"],
        ] as const
      ).map(async ([k, f]) => [k, await read(`${ART}/${f}.png`)]),
    ),
  );
  for (const o of OPTIONS) {
    const dir = `${HERE}/icons/${o.id}`;
    mkdirSync(dir, { recursive: true });
    const big = relight(master, o.gold, o.ground);
    const save = (name: string, pic: Pic) => writeFileSync(`${dir}/${name}.png`, png(pic));
    save("1024", big);
    for (const s of ["180", "32", "29"]) save(s, carry(small[s]!, master, big));
    save("120", shrink(big, 120));
    save("60", shrink(big, 60));
    save("16", relight(small["16"]!, o.gold, o.ground)); // its bolt is drawn thicker than the master's
    save("round", shrink(relight(mask, o.gold, o.ground), 384));
  }
  console.log(`${OPTIONS.length} icons drawn`);
}
