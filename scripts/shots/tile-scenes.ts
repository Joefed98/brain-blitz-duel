/**
 * Regenerates the game tile images (27 Oct 2026; a build tool, not a check): every scene in
 * scripts/shots/tile-scenes/ (each game's own art, a hand-made state, scene.ts has the rules) is
 * drawn in headless Chromium over the app's CSS at device pixel ratio 10, photographed, brought down to 208 px, encoded as
 * WebP and written to public/tiles/<type>.webp, and src/components/app/gameIcons/tileScenes.data.ts
 * is rewritten (type → content hash, which GameIcon puts on the URL so a new picture is never
 * served from a stale cache). The same scenes give the same files every build.
 *
 *   bun scripts/shots/tile-scenes.ts [types…] [--preview=<dir>] [--cache=<name>]
 *
 * No types: every scene; listed types: only those (the others' files are kept). --preview writes
 * <dir>/preview.png: each image at 208 px (as exported), then at 64 and 34 px on its category-colour
 * tile (an arcade game's group colour), for judging. Each scene is drawn over its game's
 * background (tile-scenes/backgrounds.ts), in the same image. --cache gives this run its own Vite cache (for runs in parallel).
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { createCanvas, loadImage } from "@napi-rs/canvas";
import { chromium } from "playwright";

import { isPlayable } from "../../src/lib/duel/catalogue";
import { startSafeAreaServer } from "./../safe-area-server";
import { CHROMIUM_PATHS, THEME_SCREENS, VIEWPORTS, openThemeScreen } from "./../theme-screens";

// TILE_V5_VARIANT=raw renders each scene whole (for reading its rows) into TILE_V5_OUT instead (no data file written).
const VARIANT = process.env["TILE_V5_VARIANT"] ?? "";
// TILE_POSTER=1 (stage 10 PR 10.9, 5 Dec 2026): the game page's poster, the same scene and rig photographed five times
// larger (1,040 px, sharp across a 3x phone's width) into public/posters/, listed in src/components/games/posterArt.data.ts.
const POSTER = process.env["TILE_POSTER"] === "1";
const OUT_DIR = VARIANT ? (process.env["TILE_V5_OUT"] ?? `.shots/tiles-${VARIANT}`) : POSTER ? "public/posters" : "public/tiles";
const DATA = "src/components/app/gameIcons/tileScenes.data.ts";
const POSTER_DATA = "src/components/games/posterArt.data.ts";
/**
 * The photograph's pixel ratio: ten, for the poster and the tile alike. The tile's 208 px are then brought down from the
 * poster's 1,040 (25 Dec 2026): the browser's own reduction to 208 left photographs soft. A raw variant keeps 2.
 */
const SCALE = VARIANT ? 2 : 10;
/**
 * The tile file's sides in px (25 Dec 2026, Joe): 208 in public/tiles, the one kept for offline play, and 416 beside it in
 * public/tiles-416 for the active games, which a sharp phone with a signal takes instead (GameIcon's srcset).
 */
const TILE_PX = 208;
const LARGE_PX = 416;
const LARGE_DIR = "public/tiles-416";
const LARGE_MAX_BYTES = 40_000;
/** The small tile's WebP qualities: it is downloaded ahead for offline play, so it is packed tight (25 Dec 2026). */
const SMALL_QUALITIES = [60, 56, 52, 48];
/** WebP quality: the first that keeps the file at or under MAX_BYTES (a poster 20–80 KB, a larger tile up to 40 KB). */
const QUALITIES = POSTER ? [82, 76, 70, 64, 58] : [86, 80, 74, 68, 60];
const MAX_BYTES = POSTER ? 80_000 : 15_000;

const only = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const PREVIEW = process.argv.find((a) => a.startsWith("--preview="))?.slice(10) ?? null;
const CACHE = process.argv.find((a) => a.startsWith("--cache="))?.slice(8) ?? "";
const CATEGORY_HEX: Record<string, string> = {
  word: "#4D8CFF",
  number: "#3DDC84",
  speed: "#FF8A3D",
  attention: "#FF6BD6",
  pattern: "#B26BFF",
  logic: "#2ED3B7",
  arcade: "#FF4D4D",
};
/** A picture brought down to the tile's size by averaging whole areas, then its edges lifted a little (an unsharp mask). */
function reduced(img: Awaited<ReturnType<typeof loadImage>>, n: number) {
  const k = Math.ceil(img.width / n);
  const big = createCanvas(n * k, n * k);
  const b = big.getContext("2d");
  b.drawImage(img, 0, 0, n * k, n * k);
  const src = b.getImageData(0, 0, n * k, n * k).data;
  const small = new Float32Array(n * n * 3);
  for (let y = 0; y < n * k; y++)
    for (let x = 0; x < n * k; x++) {
      const to = (Math.floor(y / k) * n + Math.floor(x / k)) * 3;
      for (let c = 0; c < 3; c++) small[to + c]! += src[(y * n * k + x) * 4 + c]! / (k * k);
    }
  const out = createCanvas(n, n);
  const o = out.getContext("2d");
  const data = o.createImageData(n, n);
  const at = (x: number, y: number, c: number) => small[(Math.min(n - 1, Math.max(0, y)) * n + Math.min(n - 1, Math.max(0, x))) * 3 + c]!;
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      for (let c = 0; c < 3; c++) {
        const near = (at(x - 1, y, c) + at(x + 1, y, c) + at(x, y - 1, c) + at(x, y + 1, c)) / 4;
        data.data[(y * n + x) * 4 + c] = at(x, y, c) + (at(x, y, c) - near) * SHARPEN;
      }
      data.data[(y * n + x) * 4 + 3] = 255;
    }
  o.putImageData(data, 0, 0);
  return out;
}
const SHARPEN = 0.45;
const CHROMIUM = CHROMIUM_PATHS.find((path): path is string => Boolean(path && existsSync(path)));
mkdirSync(OUT_DIR, { recursive: true });
if (!POSTER && !VARIANT) mkdirSync(LARGE_DIR, { recursive: true });

const server = await startSafeAreaServer({ cacheDir: `node_modules/.vite-tile-scenes${CACHE ? `-${CACHE}` : ""}`, buildId: "tile-scenes" });
const browser = await chromium.launch({ executablePath: CHROMIUM });
const written: Record<string, number> = {};
const errors: string[] = [];
try {
  const practice = THEME_SCREENS.find((s) => s.name === "practice list")!;
  const viewport = { ...VIEWPORTS[0]!, scale: SCALE };
  const { context, page } = await openThemeScreen(browser, server.origin, practice, viewport);
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  try {
    // Reduced motion pins every renderer clock at 0 (retroClock and friends), so a scene is the same picture every build.
    await page.emulateMedia({ reducedMotion: "reduce" });
    if (VARIANT) await page.evaluate((v) => ((globalThis as { __TILE_V5_VARIANT__?: string }).__TILE_V5_VARIANT__ = v), VARIANT);
    if (POSTER) await page.evaluate(() => ((globalThis as { __TILE_POSTER__?: boolean }).__TILE_POSTER__ = true));
    const types = await page.evaluate(async (wanted) => {
      const mod = await import(/* @vite-ignore */ "/scripts/shots/tile-scenes/harness.tsx");
      return (mod as { mountScenes: (t: string[]) => Promise<string[]> }).mountScenes(wanted);
    }, only);
    for (const type of types) {
      // A poster only for a game with a page (a retired game has none).
      if (POSTER && !isPlayable(type)) continue;
      const png = await page.locator(`[data-tile-scene="${type}"]`).screenshot({ animations: "disabled" });
      const img = await loadImage(png);
      const canvas = POSTER || VARIANT ? createCanvas(img.width, img.height) : reduced(img, TILE_PX);
      if (POSTER || VARIANT) canvas.getContext("2d").drawImage(img, 0, 0);
      let webp: Buffer | null = null;
      for (const q of POSTER || VARIANT ? QUALITIES : SMALL_QUALITIES) {
        webp = await canvas.encode("webp", q);
        if (webp.length <= MAX_BYTES) break;
      }
      writeFileSync(join(OUT_DIR, `${type}.webp`), webp!);
      written[type] = webp!.length;
      if (POSTER || VARIANT || !isPlayable(type)) continue;
      const large = reduced(img, LARGE_PX);
      for (const q of QUALITIES) {
        webp = await large.encode("webp", q);
        if (webp.length <= LARGE_MAX_BYTES) break;
      }
      writeFileSync(join(LARGE_DIR, `${type}.webp`), webp!);
    }
  } finally {
    await context.close();
  }
} finally {
  await browser.close();
  await server.close();
}

if (VARIANT) {
  console.log(`variant ${VARIANT}: wrote ${Object.keys(written).length} images to ${OUT_DIR}`);
  process.exit(errors.length ? 1 : 0);
}
if (POSTER) {
  // The poster data file lists every poster on disk (a partial run keeps the others).
  const lines = readdirSync(OUT_DIR)
    .filter((f) => f.endsWith(".webp"))
    .sort()
    .map((f) => `  ${f.replace(/\.webp$/, "")}: "${createHash("sha256").update(readFileSync(join(OUT_DIR, f))).digest("hex").slice(0, 10)}",`);
  writeFileSync(
    POSTER_DATA,
    `/**
 * Generated by \`TILE_POSTER=1 bun scripts/shots/tile-scenes.ts\`; do not edit. Each game with a poster render
 * (public/posters/<type>.webp, 1,040 px, its v5 tile's scene and light five times larger) and the image's content hash.
 */
import type { PuzzleType } from "@/lib/duel/types";

export const POSTER_ART: Partial<Record<PuzzleType, string>> = {
${lines.join("\n")}
};
`,
  );
  const sizes = Object.values(written);
  console.log(`posters: wrote ${sizes.length} (${Math.round(sizes.reduce((a, b) => a + b, 0) / 1024)} KB, largest ${Math.round(Math.max(0, ...sizes) / 1024)} KB)`);
  process.exit(errors.length ? 1 : 0);
}
// The data file lists every image on disk (a partial run keeps the others), and the v5 tiles' spots (the small crop's centre).
const { isV5, spotShare } = await import("./tile-scenes/v5");
const { shadeOf } = await import("./tile-scenes/shade");
const hashes = (dir: string) =>
  readdirSync(dir)
    .filter((f) => f.endsWith(".webp"))
    .sort()
    .map((f) => {
      const hash = createHash("sha256").update(readFileSync(join(dir, f))).digest("hex").slice(0, 10);
      return `  ${f.replace(/\.webp$/, "")}: "${hash}",`;
    });
const entries = hashes(OUT_DIR);
const shades: string[] = [];
for (const f of readdirSync(OUT_DIR).sort()) {
  const type = f.replace(/\.webp$/, "");
  if (isV5(type)) shades.push(`  ${type}: ${await shadeOf(type)},`);
}
const spots = readdirSync(OUT_DIR)
  .filter((f) => f.endsWith(".webp") && isV5(f.replace(/\.webp$/, "")))
  .sort()
  .map((f) => {
    const type = f.replace(/\.webp$/, "");
    const [x, y] = spotShare(type);
    return `  ${type}: [${x}, ${y}],`;
  });
writeFileSync(
  DATA,
  `/**
 * Generated by \`bun scripts/shots/tile-scenes.ts\`; do not edit. Each game with a tile scene image
 * (public/tiles/<type>.webp) and the image's content hash, put on its URL by GameIcon.
 */
import type { PuzzleType } from "@/lib/duel/types";

export const TILE_SCENES: Partial<Record<PuzzleType, string>> = {
${entries.join("\n")}
};

/** The active games' larger tile (public/tiles-416/<type>.webp, 416 px), never kept offline, and its content hash. */
export const TILE_SCENES_LARGE: Partial<Record<PuzzleType, string>> = {
${hashes(LARGE_DIR).join("\n")}
};

/**
 * How dark the shade behind a tile's stars and name must be (0 to 1): the least that keeps them readable on that picture
 * (scripts/shots/tile-scenes/shade.ts measures it), so a dark picture keeps nearly all its colour.
 */
export const TILE_SHADES: Partial<Record<PuzzleType, number>> = {
${shades.join("\n")}
};

/**
 * The v5 tiles (stage 12 T1) and each one's lit spot as shares of the tile (x, y): GameIcon draws these without the
 * coloured border, and below 100 px draws the art about 30 % larger centred there.
 */
export const TILE_V5_SPOTS: Partial<Record<PuzzleType, readonly [number, number]>> = {
${spots.join("\n")}
};
`,
);
if (PREVIEW && Object.keys(written).length) {
  const { PUZZLE_REGISTRY } = await import("../../src/lib/duel/registry");
  const { arcadeGroupInfo, arcadeGroupOf } = await import("../../src/lib/duel/arcadeGroups");
  mkdirSync(PREVIEW, { recursive: true });
  const types = Object.keys(written);
  const rowH = 208 + 24;
  const sheet = createCanvas(208 + 16 + 64 + 16 + 34 + 24, types.length * rowH);
  const g = sheet.getContext("2d");
  g.fillStyle = "#1a1a1f";
  g.fillRect(0, 0, sheet.width, sheet.height);
  for (const [i, type] of types.entries()) {
    const img = await loadImage(readFileSync(join(OUT_DIR, `${type}.webp`)));
    const y = i * rowH + 12;
    g.drawImage(img, 0, y, 208, 208);
    const group = arcadeGroupOf(type);
    const colour = group ? arcadeGroupInfo(group).colour : (CATEGORY_HEX[PUZZLE_REGISTRY[type as keyof typeof PUZZLE_REGISTRY]?.category ?? "arcade"] ?? "#fff");
    for (const [x, size] of [[224, 64], [304, 34]] as const) {
      const b = Math.max(1.5, Math.round(size * 0.045 * 2) / 2);
      g.save();
      g.beginPath();
      g.roundRect(x, y, size, size, size * 0.28);
      g.clip();
      g.fillStyle = "#000";
      g.fillRect(x, y, size, size);
      g.drawImage(img, x + b, y + b, size - 2 * b, size - 2 * b);
      g.restore();
      g.beginPath();
      g.roundRect(x + b / 2, y + b / 2, size - b, size - b, size * 0.28 - b / 2);
      g.strokeStyle = colour;
      g.lineWidth = b;
      g.stroke();
    }
    g.fillStyle = "#ccc";
    g.font = "12px sans-serif";
    g.fillText(type, 224, y + 90);
  }
  writeFileSync(join(PREVIEW, "preview.png"), await sheet.encode("png"));
  console.log(`preview: ${join(PREVIEW, "preview.png")}`);
}
for (const [type, bytes] of Object.entries(written)) console.log(`${type.padEnd(12)} ${(bytes / 1024).toFixed(1)} KB`);
if (errors.length) {
  console.log(`FAIL: page errors while drawing:\n  ${errors.join("\n  ")}`);
  process.exit(1);
}
console.log(`wrote ${Object.keys(written).length} tile images to ${OUT_DIR} and ${DATA}`);
process.exit(0);
