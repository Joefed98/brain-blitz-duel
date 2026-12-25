/**
 * The app's brand images (Prompt R, 23 Oct 2026; design foundation F4, 6 Nov 2026; icon E, picked by Joe, 25 Dec 2026; a
 * tool), saved as PNGs in public/. No new dependency. Re-run after a change to the icon art, the bolt or its tokens:
 *
 *   bun scripts/brand-icons.ts          rebuild
 *   bun scripts/brand-icons.ts --check  rebuild in memory and fail if anything in public/ differs (brand-icons-check)
 *
 * - The app icons (APP_ICONS): E, the signed C3 render relit in the --jz-icon-* tokens (scripts/brand-icon-art.ts), drawn
 *   into docs/design/app-icon/E and copied from there byte for byte (the smallest are lit on C3's own small files, whose
 *   bolts are drawn for their size):
 *   the home-screen icon (apple-touch-icon, 180), the manifest's 192 and 512, the maskable 512 (the bolt inside the safe
 *   zone) and the browser tab's favicons (32 and 16). All full squares: the phone rounds or crops them.
 * - The solve burst's logo (APP_LOGO_URL, 512): the bolt in the ring-gold metal on --jz-bg, drawn by the pre-installed
 *   Chromium from src/components/brand/logoGeometry.ts.
 * - The iPhone launch screens (APP_SPLASHES): the opening's first frame, the empty bolt in its dial on the icon's navy
 *   (src/components/brand/boltDial.ts), so the app's own first paint lies exactly over it (LaunchSplash.tsx).
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { crc32, deflateSync } from "node:zlib";

import { createCanvas, loadImage } from "@napi-rs/canvas";
import { chromium } from "playwright";

import {
  BRAND_INK,
  cssGradientLine,
  LOGO_COLOURS,
  LOGO_LEAD,
  LOGO_PATHS,
  LOGO_TRAIL,
  RING_GOLD,
} from "../src/components/brand/logoGeometry";
import {
  BOLT_FACE_SHIFT,
  DIAL,
  DIAL_BOLT_H,
  DIAL_BOLT_W,
  DIAL_INNER_R,
  DIAL_MAJOR,
  DIAL_MAJOR_W,
  DIAL_MINOR,
  DIAL_MINOR_W,
  DIAL_RING_R,
  DIAL_RING_W,
} from "../src/components/brand/boltDial";
import { APP_ICONS, APP_LOGO_URL, APP_SPLASHES } from "../src/lib/brand";
import { drawIcon } from "./brand-icon-art";

const ICON_ART = "docs/design/app-icon/E";

const CHROMIUM = [process.env.PLAYWRIGHT_CHROMIUM, "/opt/pw-browsers/chromium", "/usr/bin/chromium"].find(
  (path): path is string => Boolean(path && existsSync(path)),
);

/** The ring-gold metal as an SVG gradient over a w × h box (in the user space it is used in), as the CSS token draws it. */
function ringGold(id: string, w: number, h: number): string {
  const { x1, y1, x2, y2 } = cssGradientLine(RING_GOLD.angle, w, h);
  const stops = RING_GOLD.stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join("");
  return `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops}</linearGradient>`;
}

/** A speed line's fade in the mark's own colour. */
function fade(id: string, from: number, to: number, colour: string, opacity: number): string {
  return `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${from}" y1="0" x2="${to}" y2="0"><stop offset="0" stop-color="${colour}" stop-opacity="${opacity}"/><stop offset="1" stop-color="${colour}" stop-opacity="0"/></linearGradient>`;
}

/**
 * The mark `h` px tall centred in a w × h box. `fill` paints the bolt; the speed lines fade from
 * `line` (1 box unit thick, or `lineWidth` screen px where given).
 */
function mark(w: number, boxH: number, h: number, fill: string, line: { colour: string; opacity: number }, lineWidth?: number): string {
  const k = h / 34;
  const x = (w - 26 * k) / 2;
  const y = (boxH - 34 * k) / 2;
  const stroke = lineWidth ? `stroke-width="${lineWidth}" vector-effect="non-scaling-stroke"` : `stroke-width="1"`;
  return `<defs>${fade("t", LOGO_TRAIL.from, LOGO_TRAIL.to, line.colour, line.opacity)}${fade("l", LOGO_LEAD.from, LOGO_LEAD.to, line.colour, line.opacity)}</defs>
  <g transform="translate(${x} ${y}) scale(${k})">
    <path d="${LOGO_PATHS.bolt}" fill="${fill}"/>
    <path d="${LOGO_PATHS.trail}" stroke="url(#t)" ${stroke} stroke-linecap="round"/>
    <path d="${LOGO_PATHS.lead}" stroke="url(#l)" ${stroke} stroke-linecap="round"/>
  </g>`;
}

/** The solve burst's logo: the bolt in the ring-gold metal (its own box's gradient) on --jz-bg. */
function burstSvg(size: number): string {
  const look = LOGO_COLOURS.gold;
  const h = size * 0.62;
  // The metal over the mark's own 26 × 34 box (the bolt's paths are drawn in those units).
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <defs>${ringGold("metal", 26, 34)}</defs>
  <rect width="${size}" height="${size}" fill="${BRAND_INK}"/>
  ${mark(size, size, h, "url(#metal)", { colour: look.line, opacity: look.lineOpacity })}
</svg>`;
}

const TOKENS = readFileSync("src/design/tokens.css", "utf8");
/** A dark token's value: the first (dark) block's. */
const token = (name: string): string => {
  const value = new RegExp(`${name}:\\s*([^;]+);`).exec(TOKENS)?.[1]?.trim();
  if (!value) throw new Error(`${name} is not in tokens.css`);
  return value;
};

/** The icon's ground from top to foot, as nav.css draws it under the opening (.jz-launch-navy). */
const ICON_GROUND: [number, string][] = [
  [0, BRAND_INK],
  [0.35, token("--jz-icon-navy-mid")],
  [1, token("--jz-icon-navy")],
];
const ICON_GOLD = [0, 0.3, 0.52, 0.76, 1].map((at, i): [number, string] => [at, token(`--jz-icon-gold-${i + 1}`)]);

/** A launch screen, w × h device px: the opening's first frame (the empty bolt in its dial, 300 CSS px, centred). */
function splashSvg(w: number, h: number, dpr: number): string {
  const c = DIAL / 2;
  // On a whole CSS pixel, as nav.css puts the page's own dial.
  const edge = (device: number) => Math.ceil((device / dpr - DIAL) / 2) * dpr;
  const slate = (share: number) => `color-mix(in srgb, ${token("--jz-text-3")} ${share}%, ${BRAND_INK})`;
  const line = token("--jz-line");
  const cyan = token("--jz-cyan");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <defs><clipPath id="bolt"><path d="${LOGO_PATHS.bolt}"/></clipPath><linearGradient id="ground" x1="0" y1="0" x2="0" y2="1">${ICON_GROUND.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join("")}</linearGradient></defs>
  <rect width="${w}" height="${h}" fill="url(#ground)"/>
  <g transform="translate(${edge(w)} ${edge(h)}) scale(${dpr})" fill="none">
    <circle cx="${c}" cy="${c}" r="${DIAL_RING_R}" stroke="${line}" stroke-width="${DIAL_RING_W}"/>
    <circle cx="${c}" cy="${c}" r="${DIAL_INNER_R}" stroke="${line}"/>
    <path d="${DIAL_MINOR}" stroke="${line}" stroke-width="${DIAL_MINOR_W}"/>
    <path d="${DIAL_MAJOR}" stroke="${token("--jz-text-3")}" stroke-width="${DIAL_MAJOR_W}"/>
    <circle cx="${c}" cy="1" r="3" fill="${token("--jz-white")}" stroke="${cyan}" stroke-width="2"/>
    <g transform="translate(${c - DIAL_BOLT_W / 2} ${c - DIAL_BOLT_H / 2}) scale(${DIAL_BOLT_H / 34})">
      <path d="${LOGO_PATHS.bolt}" style="fill:${slate(20)}"/>
      <g clip-path="url(#bolt)"><path d="${LOGO_PATHS.bolt}" transform="translate(${BOLT_FACE_SHIFT.join(" ")})" style="fill:${slate(32)}"/></g>
    </g>
  </g>
</svg>`;
}

/** Every drawn image; the icons are the signed files themselves. */
const jobs: { path: string; w: number; h: number; svg: string; note: string }[] = [
  { path: `public${APP_LOGO_URL}`, w: 512, h: 512, svg: burstSvg(512), note: "solve burst" },
  ...APP_SPLASHES.map((s) => ({
    path: `public${s.href}`,
    w: s.w * s.dpr,
    h: s.h * s.dpr,
    svg: splashSvg(s.w * s.dpr, s.h * s.dpr, s.dpr),
    note: `launch screen, ${s.w}×${s.h} @${s.dpr}x`,
  })),
];

const check = process.argv.includes("--check");
const problems: string[] = [];

if (!check) {
  mkdirSync(ICON_ART, { recursive: true });
  const art = await drawIcon({ ground: ICON_GROUND, gold: ICON_GOLD, lit: token("--jz-metal-gold-1") });
  for (const [file, png] of art) writeFileSync(`${ICON_ART}/${file}`, png);
}

for (const icon of APP_ICONS) {
  const art = readFileSync(`${ICON_ART}/${icon.art}`);
  const path = `public${icon.href}`;
  if (check) {
    if (!existsSync(path) || !readFileSync(path).equals(art)) problems.push(`${path} is not the signed ${icon.art}`);
  } else {
    writeFileSync(path, art);
    console.log(`${path} (${icon.size}×${icon.size}, the signed ${icon.art})`);
  }
}

/** Enough for every step of the navy to land within a level or two, and few enough to keep each file under 60 KB. */
const SPLASH_COLOURS = 112;

/** A launch screen as a palette PNG (the navy's rows, a few flat colours and their edges), so each file stays small. */
async function palettePng(png: Buffer): Promise<Buffer> {
  const image = await loadImage(png);
  const { width: w, height: h } = image;
  const ctx = createCanvas(w, h).getContext("2d");
  ctx.drawImage(image, 0, 0);
  const { data } = ctx.getImageData(0, 0, w, h);
  const counts = new Map<number, number>();
  for (let i = 0; i < data.length; i += 4) {
    const c = (data[i]! << 16) | (data[i + 1]! << 8) | data[i + 2]!;
    counts.set(c, (counts.get(c) ?? 0) + 1);
  }
  // The commonest colour first, then always the one furthest from those kept (a common one before a rare one), so neither
  // the navy's rows nor the few pixels of the cyan dot lose their colour; every pixel takes the nearest kept.
  const apart = (p: number, c: number) => Math.abs((p >> 16) - (c >> 16)) + Math.abs(((p >> 8) & 255) - ((c >> 8) & 255)) + Math.abs((p & 255) - (c & 255));
  const left = [...counts].sort((a, b) => b[1] - a[1] || a[0] - b[0]).map(([c, count]) => ({ c, weight: count ** 0.25, far: Infinity }));
  const palette: number[] = [];
  let next = left[0]!;
  while (palette.length < SPLASH_COLOURS && next.far > 0) {
    palette.push(next.c);
    for (const o of left) o.far = Math.min(o.far, apart(o.c, next.c));
    next = left.reduce((best, o) => (o.far * o.weight > best.far * best.weight ? o : best));
  }
  const nearest = new Map<number, number>(palette.map((c, i) => [c, i]));
  const index = (c: number): number => {
    const known = nearest.get(c);
    if (known !== undefined) return known;
    let best = 0;
    let far = Infinity;
    palette.forEach((p, i) => {
      const d = apart(p, c);
      if (d < far) [far, best] = [d, i];
    });
    nearest.set(c, best);
    return best;
  };
  const rows = Buffer.alloc((w + 1) * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      rows[y * (w + 1) + 1 + x] = index((data[i]! << 16) | (data[i + 1]! << 8) | data[i + 2]!);
    }
  const chunk = (type: string, body: Buffer) => {
    const typed = Buffer.concat([Buffer.from(type, "latin1"), body]);
    const out = Buffer.alloc(typed.length + 8);
    out.writeUInt32BE(body.length, 0);
    typed.copy(out, 4);
    out.writeUInt32BE(crc32(typed) >>> 0, typed.length + 4);
    return out;
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(w, 0);
  head.writeUInt32BE(h, 4);
  head.set([8, 3, 0, 0, 0], 8);
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", head),
    chunk("PLTE", Buffer.from(palette.flatMap((c) => [c >> 16, (c >> 8) & 255, c & 255]))),
    chunk("IDAT", deflateSync(rows, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

/** Whether two PNGs show the same picture: the same size, no pixel's channel over 24 apart (a different Chromium's edge blending is not a change). */
async function samePicture(a: Buffer, b: Buffer): Promise<boolean> {
  if (a.equals(b)) return true;
  const pixels = async (png: Buffer) => {
    const image = await loadImage(png);
    const ctx = createCanvas(image.width, image.height).getContext("2d");
    ctx.drawImage(image, 0, 0);
    return ctx.getImageData(0, 0, image.width, image.height);
  };
  const [x, y] = [await pixels(a), await pixels(b)];
  if (x.width !== y.width || x.height !== y.height) return false;
  for (let i = 0; i < x.data.length; i++) if (Math.abs(x.data[i]! - y.data[i]!) > 24) return false;
  return true;
}

mkdirSync("public/splash", { recursive: true });
const browser = await chromium.launch({ executablePath: CHROMIUM });
try {
  for (const job of jobs) {
    const context = await browser.newContext({ viewport: { width: job.w, height: job.h }, deviceScaleFactor: 1 });
    const page = await context.newPage();
    await page.setContent(`<html><body style="margin:0;background:transparent">${job.svg}</body></html>`);
    const shot = await page.locator("svg").screenshot({ omitBackground: true });
    const png = job.path.startsWith("public/splash/") ? await palettePng(shot) : shot;
    await context.close();
    if (check) {
      if (!existsSync(job.path) || !(await samePicture(readFileSync(job.path), png))) problems.push(`${job.path} differs (${job.note})`);
      continue;
    }
    writeFileSync(job.path, png);
    console.log(`${job.path} (${job.w}×${job.h}, ${job.note})`);
  }
} finally {
  await browser.close();
}
if (check) {
  if (problems.length) {
    console.log(`FAIL: ${problems.join("; ")} (run bun scripts/brand-icons.ts)`);
    process.exit(1);
  }
  console.log(`PASS: ${APP_ICONS.length} app icons are the signed C3 files; the burst logo and ${APP_SPLASHES.length} launch screens match the bolt, the dial and the tokens.`);
}
