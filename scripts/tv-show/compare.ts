/**
 * Each screen of the TV game show as built, beside its signed sheet (docs/live/tv-show.md): a picture of every scene at the
 * television's size and a sheet of pairs. A tool, not a check.
 *
 *   bun scripts/tv-show/compare.ts --signed=<the round-3 folder> [--out=<dir>] [--size=1280x720] [--only=live8,win4] [--tabs=3]
 *
 * The signed pictures are on claude/tv-show-mockups-dec24 and stay there: docs/design/mockups-dec-2026/tv-show/round-3.
 */
import { createCanvas, loadImage, type Image } from "@napi-rs/canvas";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";
import { chromiumPath } from "../arcade-viewport-lib";
import { startSafeAreaServer } from "../safe-area-server";
import { cardsOf, farOf, liveOf, replayOf, shotView } from "./cast";
import { SCENES, type Scene } from "./scenes";
import { openTv, settled } from "./stage";

const arg = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const signed = arg("signed");
const out = arg("out") ?? "screenshots/tv-show-jan-2027";
const [width, height] = (arg("size") ?? "1920x1080").split("x").map(Number) as [number, number];
const only = arg("only")?.split(",");
const scenes = SCENES.filter((s) => !only || only.includes(s.id));

mkdirSync(`${out}/${width}`, { recursive: true });
const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-tv-show", buildId: "tv-show" });
const browser = await chromium.launch({ executablePath: chromiumPath() });
const made = new Map<string, Buffer>();

async function shoot(scene: Scene): Promise<void> {
  const { players } = scene.shot;
  // What comes after the play is shown to a TV that was there for it.
  const played = scene.live && scene.beat !== "live";
  const first = shotView(played ? { ...scene.shot, phase: "puzzle", at: undefined, leaves: 30_000 } : scene.shot);
  const tv = await openTv(browser, server.origin, first, { width, height, cards: cardsOf(players), replay: scene.run ? replayOf(players) : null });
  await tv.page.waitForSelector("[data-tv-beat]", { timeout: 30_000 });
  // The line carries on saying things while the code loads, and the room's clock runs: put it back where the picture is.
  if (scene.live) tv.say(scene.live === "far" ? { m: "far", s: farOf(players) } : { m: "live", s: liveOf(players, scene.live === "late") });
  await tv.page.waitForTimeout(300);
  tv.view(shotView(scene.shot));
  await tv.page.waitForSelector(`[data-tv-beat="${scene.beat}"]`, { timeout: 5_000 }).catch(() => console.log(`  ${scene.id}: never came to ${scene.beat}`));
  await settled(tv.page, scene.beat === "lineup" || scene.beat === "winner" ? 1_200 : 1_000);
  if (tv.errors.length) console.log(`  ${scene.id}: ${tv.errors.join(" | ")}`);
  const png = await tv.page.screenshot({ type: "png" });
  made.set(scene.id, png);
  const img = await loadImage(png);
  const c = createCanvas(img.width, img.height);
  c.getContext("2d").drawImage(img, 0, 0);
  writeFileSync(`${out}/${width}/${scene.id}.webp`, c.toBuffer("image/webp", 86));
  await tv.close();
}

try {
  const queue = [...scenes];
  // The first one alone, so the page's code is built once.
  await shoot(queue.shift()!);
  await Promise.all(Array.from({ length: Number(arg("tabs") ?? 3) }, async () => {
    for (let s = queue.shift(); s; s = queue.shift()) await shoot(s);
  }));
} finally {
  await browser.close();
  await server.close();
}

/** Pairs: signed on the left, built on the right. */
async function sheet(name: string, list: Scene[]): Promise<void> {
  const w = 1200;
  const h = (w * 9) / 16;
  const pairs = await Promise.all(list.map(async (s) => {
    const file = s.sheet && signed ? `${signed}/${s.sheet}.webp` : null;
    return { s, was: file && existsSync(file) ? await loadImage(readFileSync(file)) : null, is: await loadImage(made.get(s.id)!) };
  }));
  const c = createCanvas(w * 2 + 60, 20 + pairs.length * (h + 64));
  const g = c.getContext("2d");
  g.fillStyle = "#06080F";
  g.fillRect(0, 0, c.width, c.height);
  pairs.forEach(({ s, was, is }, i) => {
    const y = 20 + i * (h + 64);
    g.fillStyle = "#EEF2FF";
    g.font = "600 28px sans-serif";
    g.fillText(was ? `${s.title}: signed` : `${s.title}: nothing was drawn for it`, 20, y + 32);
    g.fillText(`built, ${width} × ${height}`, w + 40, y + 32);
    const draw = (img: Image, x: number) => g.drawImage(img, x, y + 48, w, h);
    if (was) draw(was, 20);
    draw(is, w + 40);
  });
  writeFileSync(`${out}/${name}-${width}x${height}.webp`, c.toBuffer("image/webp", 80));
}
if (signed) {
  const groups: [string, (s: Scene) => boolean][] = [["pairs-4", (s) => !!s.sheet && s.shot.players === 4], ["pairs-8", (s) => !!s.sheet && s.shot.players === 8], ["pairs-16", (s) => !!s.sheet && s.shot.players === 16], ["undrawn", (s) => !s.sheet]];
  for (const [name, test] of groups) {
    const list = scenes.filter(test);
    if (list.length) await sheet(name, list);
  }
}
console.log(`  ${made.size} screens at ${width} × ${height} in ${out}`);
process.exit(0);
