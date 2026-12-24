/**
 * The game tiles' photographs (24 Dec 2026; a tool, not a check): each game's tile and poster are cut from the real game,
 * mid-play, at the moment scripts/shots/tile-scenes/photoSpecs.ts names. This plays the game in the dev server (the looks
 * build's own recipes, scripts/shots/round-ends/<id>.ts, or a play of the spec's own), photographs the whole screen at
 * five times its size into .shots/tile-photos/ (never committed), and cuts the spec's square out of it into
 * scripts/shots/tile-scenes/photos/<type>.webp, which tile-scenes.ts then lights and exports.
 *
 *   bun scripts/shots/tile-photos.ts <type> [<type> …] --dpr=5 [--url=<origin of a running dev server>] [--n=3] [--cut]
 *
 * --cut: only cut again from the last whole-screen photograph (after moving a spec's square). Then:
 *   bun scripts/shots/tile-scenes.ts <type> … && TILE_POSTER=1 bun scripts/shots/tile-scenes.ts <type> …
 */
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { createCanvas, loadImage } from "@napi-rs/canvas";
import { chromium, type Browser } from "playwright";

import type { PuzzleType } from "../../src/lib/duel/types";
import { newRun, ready, startServer } from "./capture";
import { DRIVERS } from "./drivers";
import { exampleFor } from "./examples";
import type { Recipes } from "./round-ends/recipe";
import { PHOTO_SPECS, type PhotoSpec } from "./tile-scenes/photoSpecs";
import { PHOTO_PLAYS } from "./tilePhotoPlays";

const args = process.argv.slice(2);
const opt = (name: string) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const types = args.filter((a) => !a.startsWith("--")) as PuzzleType[];
const RAW = ".shots/tile-photos";
const OUT = "scripts/shots/tile-scenes/photos";
const PHONE = [390, 844] as const;
/** The cut's side: the poster's own size. */
const SIDE = 1040;
const QUALITIES = [88, 82, 76, 70, 62];
const MAX_BYTES = 110_000;

async function take(browser: Browser, origin: string, type: PuzzleType, spec: PhotoSpec): Promise<void> {
  const shot = spec.shot ?? "easy";
  const file = join(import.meta.dir, "round-ends", `${type}.ts`);
  const recipe = existsSync(file) ? ((await import(file)) as { default: Recipes }).default[shot] : undefined;
  const own = PHOTO_PLAYS[type];
  const driver = own || recipe ? undefined : DRIVERS[type];
  const level = own ? (own.level ?? null) : (recipe?.level ?? null);
  const full = level ? null : exampleFor(type);
  const run = await newRun(browser, origin, type, spec.size ?? PHONE, {
    level,
    seed: (own ?? recipe)?.seed?.(full) ?? driver?.seedMid?.(full),
    audit: (own ?? recipe)?.audit?.(full) ?? driver?.audit?.(full, "mid"),
  });
  try {
    await ready(run);
    run.page.setDefaultTimeout(20_000);
    const ctx = { page: run.page, puzzle: full, wait: (ms: number) => run.page.waitForTimeout(ms) };
    await (own ?? recipe)?.play?.(ctx);
    await driver?.partial?.(ctx);
    if (spec.hide) await run.page.addStyleTag({ content: `${spec.hide}{visibility:hidden!important}` });
    await run.page.waitForTimeout(spec.settleMs ?? 1500);
    writeFileSync(join(RAW, `${type}.png`), await run.page.screenshot());
  } finally {
    await run.close();
  }
}

async function cut(type: PuzzleType, spec: PhotoSpec): Promise<void> {
  const img = await loadImage(join(RAW, `${type}.png`));
  const k = img.width / (spec.size ?? PHONE)[0];
  const [x, y, side] = spec.cut;
  const canvas = createCanvas(SIDE, SIDE);
  const c = canvas.getContext("2d");
  c.imageSmoothingQuality = "high";
  c.drawImage(img, x * k, y * k, side * k, side * k, 0, 0, SIDE, SIDE);
  let webp: Buffer | null = null;
  for (const q of QUALITIES) {
    webp = await canvas.encode("webp", q);
    if (webp.length <= MAX_BYTES) break;
  }
  writeFileSync(join(OUT, `${type}.webp`), webp!);
  console.log(`${type}: cut ${side} px at ${x}, ${y} (${Math.round(webp!.length / 1024)} KB)`);
}

mkdirSync(RAW, { recursive: true });
mkdirSync(OUT, { recursive: true });
const missing = types.filter((t) => !PHOTO_SPECS[t]);
if (!types.length || missing.length) {
  console.log(missing.length ? `no spec in photoSpecs.ts for ${missing.join(", ")}` : "name a game id");
  process.exit(1);
}
let failed = 0;
if (!args.includes("--cut")) {
  const { origin, proc } = await startServer();
  const browser = await chromium.launch({ executablePath: process.env["PLAYWRIGHT_CHROMIUM"] ?? "/opt/pw-browsers/chromium" });
  const queue = [...types];
  const work = async () => {
    for (let type = queue.shift(); type; type = queue.shift())
      try {
        await take(browser, origin, type, PHOTO_SPECS[type]!);
        await cut(type, PHOTO_SPECS[type]!);
      } catch (error) {
        failed++;
        console.log(`${type}: ${String((error as Error).message ?? error).split("\n")[0]}`);
      }
  };
  await Promise.all(Array.from({ length: Number(opt("n") ?? 3) }, work));
  await browser.close();
  if (proc?.pid) process.kill(-proc.pid);
} else for (const type of types) await cut(type, PHOTO_SPECS[type]!);
process.exit(failed ? 1 : 0);
