/**
 * The fallback pictures (Joe, 24 Dec 2026): for each item on the fallback list (FALLBACK in scripts/shop-art-notes.ts),
 * the AI-GENERATED concept picture cut out of the brief's sheet and set at the size and on the ground of the item's own
 * shop still (docs/design/shop-art-dec24/stills), with no motion. They are for Joe and his adviser to decide on: nothing
 * in the app, the builders or the shop reads this folder.
 *
 *   bun scripts/shots/shop-art-fallback.ts --concepts=<folder holding upgrades.png and ideas.png>
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { createCanvas, loadImage } from "@napi-rs/canvas";

import { FALLBACK } from "../shop-art-notes";
import { STILLS_DIR } from "../shop-art-stills";
import { conceptCut } from "./shop-art-sheet";

export const FALLBACK_DIR = "docs/design/shop-art-dec24/fallback";

if (import.meta.main) {
  const dir = process.argv.find((a) => a.startsWith("--concepts="))?.slice(11);
  if (!dir) throw new Error("usage: shop-art-fallback.ts --concepts=<folder>");
  mkdirSync(FALLBACK_DIR, { recursive: true });
  for (const id of Object.keys(FALLBACK)) {
    if (id.startsWith("game-skin.")) throw new Error(`${id}: a game skin has no fallback, it must be the game's own drawing`);
    const own = await loadImage(readFileSync(join(STILLS_DIR, `${id}.webp`)));
    const pic = await loadImage(await conceptCut(dir, id));
    const c = createCanvas(own.width, own.height);
    const g = c.getContext("2d");
    const [cx, cy] = [own.width / 2, own.height * 0.38];
    const ground = g.createRadialGradient(cx, cy, 0, cx, cy, own.width * 0.8);
    ground.addColorStop(0, "#1a2350");
    ground.addColorStop(0.55, "#0c1230");
    ground.addColorStop(1, "#070a1c");
    g.fillStyle = ground;
    g.fillRect(0, 0, own.width, own.height);
    const k = Math.min((own.width * (640 / 720)) / pic.width, (own.height * 0.9) / pic.height);
    const [w, h] = [pic.width * k, pic.height * k];
    g.imageSmoothingQuality = "high";
    g.beginPath();
    g.roundRect((own.width - w) / 2, (own.height - h) / 2, w, h, 18);
    g.clip();
    g.drawImage(pic, (own.width - w) / 2, (own.height - h) / 2, w, h);
    const file = join(FALLBACK_DIR, `${id}.AI-GENERATED.webp`);
    writeFileSync(file, await c.encode("webp", 88));
    console.log(file, `${own.width}x${own.height}, from ${pic.width}x${pic.height}`);
  }
}
