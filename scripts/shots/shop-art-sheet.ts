/**
 * The shop art build's review sheets (24 Dec 2026): each item in four columns: today, the art director's concept, the
 * first build and this pass, the last two as the app draws them (their shop pictures, docs/design/shop-art-dec24/stills;
 * the first build's are read out of git at FIRST_BUILD). The first two are cut from
 * the brief's own sheets (origin/codex/shop-art-dec24, docs/design/shop-art-dec24/{upgrades,ideas}.png), which aren't on
 * this branch: read them out with `git show` into a folder and pass it.
 *
 *   bun scripts/shots/shop-art-sheet.ts <1..5 | fallback | all> --concepts=<folder> [--out=docs/design/shop-art-dec24/build]
 *
 * `fallback` draws the fallback list (FALLBACK in scripts/shop-art-notes.ts): this pass beside the AI-generated concept.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { createCanvas, loadImage } from "@napi-rs/canvas";
import { chromium } from "playwright";

import { CHROMIUM, harnessPage, startHarnessServer } from "../player-card-lib";
import { STILLS_DIR, builtStill } from "../shop-art-stills";

const arg = (k: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const OUT = arg("out") ?? "docs/design/shop-art-dec24/build";

/** The brief's rows, top to bottom (y of each rule on upgrades.png), two items a row. */
const ROW_Y = [146, 458, 771, 1084, 1397, 1710, 2023, 2336, 2649, 3111, 3574, 4037, 4450, 4863, 5276, 5739, 6202, 6615, 7028, 7441, 7754];
const UPGRADES: readonly (readonly [string, string])[] = [
  ["card-art.grid", "Grid"], ["card-art.circuit", "Circuit"], ["card-art.dots", "Dots"], ["card-art.tier.charge", "Charge"],
  ["card-art.tier.surge", "Surge"], ["card-art.emerald", "Emerald"], ["card-art.lava", "Lava"], ["card-art.neon-city", "Neon City"],
  ["card-art.frost", "Frost"], ["card-art.static", "Static"], ["card-art.neon-pulse", "Neon Pulse"], ["frame.bronze", "Bronze"],
  ["frame.silver", "Silver"], ["frame.gold", "Gold"], ["frame.obsidian", "Obsidian"], ["frame.diamond", "Diamond"],
  ["frame.neon-circuit", "Neon Circuit"], ["name-colour.chrome", "Chrome"], ["name-colour.sapphire", "Sapphire"], ["name-colour.amethyst", "Amethyst"],
  ["name-colour.neon-red", "Neon Red"], ["name-colour.electric-orange", "Electric Orange"], ["game-skin.crazy-golf.watermelon", "Watermelon"], ["game-skin.crazy-golf.disco", "Disco"],
  ["game-skin.cue-ball.pixel-pool", "Pixel Pool"], ["game-skin.top-bins.comet", "Comet"], ["game-skin.top-bins.retro-leather", "Retro Leather"], ["game-skin.apex.racing-stripes", "Racing Stripes"],
  ["game-skin.curl-champ.glacier", "Glacier"], ["avatar-finish.carbon", "Carbon"], ["avatar-finish.neon-glow", "Neon Glow"], ["avatar-accessory.neon-bolt", "Neon Bolt"],
  ["reaction.captains-calls", "Captain's Calls"], ["celebration.spotlight", "Spotlight"], ["celebration.fireworks", "Fireworks"], ["celebration.shockwave", "Shockwave"],
  ["celebration.circuit-overload", "Circuit Overload"], ["tile-style.circuit-trace", "Circuit Trace"], ["frame.championship", "Championship"], ["frame.s1-surge", "Season 1 Surge"],
];
/** The four new items on ideas.png (x, y, w, h of the picture). */
const NEW: Readonly<Record<string, readonly [string, number, number, number, number]>> = {
  "card-art.event-horizon": ["Event Horizon", 52, 208, 692, 258],
  "card-art.maple-dusk": ["Maple Dusk", 847, 208, 692, 258],
  "frame.firebird": ["Firebird", 847, 597, 692, 258],
  "card-back.twin-currents": ["Twin Currents", 1060, 983, 265, 260],
};
/** Every item with a concept picture and its name, new items last. */
export const CONCEPT_ITEMS: readonly (readonly [string, string])[] = [...UPGRADES, ...Object.entries(NEW).map(([id, [n]]) => [id, n] as const)];
/** What is on each sheet: the first eight, one or two of each kind, then every ten. */
export const SHEETS: readonly (readonly string[])[] = [
  ["card-art.grid", "card-art.circuit", "frame.gold", "frame.obsidian", "name-colour.sapphire", "game-skin.crazy-golf.watermelon", "game-skin.top-bins.retro-leather", "avatar-finish.carbon"],
  ["card-art.dots", "card-art.static", "card-art.lava", "card-art.neon-pulse", "card-art.frost", "card-art.tier.charge", "card-art.emerald", "card-art.neon-city", "card-art.tier.surge", "avatar-finish.neon-glow"],
  ["frame.bronze", "frame.silver", "frame.diamond", "frame.neon-circuit", "frame.s1-surge", "frame.championship", "name-colour.chrome", "name-colour.amethyst", "name-colour.neon-red", "name-colour.electric-orange"],
  ["game-skin.crazy-golf.disco", "game-skin.cue-ball.pixel-pool", "game-skin.top-bins.comet", "game-skin.apex.racing-stripes", "game-skin.curl-champ.glacier", "avatar-accessory.neon-bolt", "reaction.captains-calls", "tile-style.circuit-trace", "celebration.spotlight", "celebration.fireworks"],
  ["celebration.shockwave", "celebration.circuit-overload", "card-art.event-horizon", "card-art.maple-dusk", "frame.firebird", "card-back.twin-currents"],
];
/** Where the built item departs from the concept on purpose, or how it moves. */
import { FALLBACK, NOTES } from "../shop-art-notes";

/** The commit the first build was finished at. */
const FIRST_BUILD = "f65bc1675";
function firstBuild(id: string): string {
  const p = Bun.spawnSync(["git", "show", `${FIRST_BUILD}:${STILLS_DIR}/${id}.webp`]);
  if (!p.success) throw new Error(`no first build of ${id} at ${FIRST_BUILD}`);
  return `data:image/webp;base64,${Buffer.from(p.stdout).toString("base64")}`;
}

type Img = Awaited<ReturnType<typeof loadImage>>;
/** A cut of a sheet as a data URL, its flat surround trimmed. */
function cut(img: Img, x: number, y: number, w: number, h: number): string {
  const c = createCanvas(w, h);
  const g = c.getContext("2d");
  g.drawImage(img, x, y, w, h, 0, 0, w, h);
  const d = g.getImageData(0, 0, w, h).data;
  let [x0, y0, x1, y1] = [w, h, 0, 0];
  for (let i = 0; i < w * h; i++) {
    const p = i * 4;
    if (Math.abs(d[p]! - d[0]!) + Math.abs(d[p + 1]! - d[1]!) + Math.abs(d[p + 2]! - d[2]!) < 9) continue;
    const [px, py] = [i % w, Math.floor(i / w)];
    x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py);
  }
  const t = createCanvas(x1 - x0 + 1, y1 - y0 + 1);
  t.getContext("2d").drawImage(c, -x0, -y0);
  return t.toDataURL("image/png");
}

/** The two pictures of an item on the brief's sheets: today's (none for a new item) and the concept. */
async function cuts(dir: string, id: string): Promise<{ name: string; today: string | null; concept: string }> {
  const sheet = async (n: string) => (SHEET_CACHE[n] ??= await loadImage(readFileSync(join(dir, n))));
  const fresh = NEW[id];
  if (fresh) return { name: fresh[0], today: null, concept: cut(await sheet("ideas.png"), fresh[1], fresh[2], fresh[3], fresh[4]) };
  const i = UPGRADES.findIndex(([u]) => u === id);
  if (i < 0) throw new Error(`no concept for ${id}`);
  const up = await sheet("upgrades.png");
  const [x, y, h] = [(i % 2) * 950, ROW_Y[i >> 1]! + 56, ROW_Y[(i >> 1) + 1]! - ROW_Y[i >> 1]! - 56 - (id === "frame.neon-circuit" ? 200 : id === "game-skin.curl-champ.glacier" ? 112 : 60)]; // (their captions take two lines)
  return { name: UPGRADES[i]![1], today: cut(up, x + 16, y, 440, h), concept: cut(up, x + 498, y, 432, h) };
}
const SHEET_CACHE: Record<string, Img> = {};
/** The concept picture alone, as image bytes (scripts/shots/shop-art-fallback.ts). */
export async function conceptCut(dir: string, id: string): Promise<Buffer> {
  return Buffer.from((await cuts(dir, id)).concept.split(",")[1]!, "base64");
}

if (import.meta.main) {
  const dir = arg("concepts");
  const which = process.argv.slice(2).filter((a) => !a.startsWith("--"));
  if (!dir || !which.length) throw new Error("usage: shop-art-sheet.ts <1..5 | fallback | all> --concepts=<folder>");
  mkdirSync(OUT, { recursive: true });
  const server = startHarnessServer();
  const browser = await chromium.launch(CHROMIUM ? { executablePath: CHROMIUM } : {});
  const page = await browser.newPage({ viewport: { width: 1700, height: 900 } });
  const names = which[0] === "all" ? [...SHEETS.map((_, i) => String(i + 1)), ...(Object.keys(FALLBACK).length ? ["fallback"] : [])] : which;
  for (const n of names) {
    const spare = n === "fallback";
    const rows: string[] = [];
    for (const id of spare ? Object.keys(FALLBACK) : SHEETS[Number(n) - 1]!) {
      const art = await cuts(dir, id);
      const today = art.today ? `<img src="${art.today}">` : `<p class="new">New item</p>`;
      const mine = `data:image/webp;base64,${readFileSync(builtStill(id)).toString("base64")}`;
      const head = `<h2>${art.name} <small>${id}</small>${FALLBACK[id] ? ` <b>On the fallback list</b>` : ""}</h2>`;
      if (spare) rows.push(`<section>${head}<div class="r two"><div><img src="${mine}"></div><div><img src="${art.concept}"></div></div><p>${FALLBACK[id]}</p></section>`);
      else rows.push(`<section>${head}<div class="r"><div>${today}</div><div><img src="${art.concept}"></div><div><img src="${firstBuild(id)}"></div><div><img src="${mine}"></div></div><p>${NOTES[id] ?? ""}${FALLBACK[id] ? ` ${FALLBACK[id]}` : ""}</p></section>`);
    }
    const css = `body{background:#070b1a}.s{width:1700px;box-sizing:border-box;padding:28px 30px}h1{font-size:30px;margin:0 0 18px}h2{font-size:19px;margin:0 0 8px}small{font-size:12px;font-weight:500;opacity:.55;margin-left:8px}.r,.h{display:grid;grid-template-columns:350px 350px 440px 440px;gap:20px;align-items:center}.h{font-weight:700;font-size:15px;color:#22e4ff}section{border-top:1px solid #26304f;padding:16px 0 12px}.r>div{display:flex;justify-content:center}.r img{max-width:100%;max-height:420px;border-radius:10px;display:block}section p{margin:9px 0 0;font-size:14px;line-height:1.45;color:#b8c2dc}.new{font-size:15px;opacity:.6}h2 b{font-size:12px;color:#ffb21e;margin-left:10px}.two{grid-template-columns:800px 800px}.two img{max-height:520px;width:100%;object-fit:contain}`;
    server.setPage(harnessPage(`<div class="s">${spare ? `<h1>Shop art build: the fallback list</h1><div class="h two"><span>This pass (modelled and rendered in Blender)</span><span>Concept (AI-GENERATED picture; not wired in)</span></div>` : `<h1>Shop art build, sheet ${n} of ${SHEETS.length}</h1><div class="h"><span>Today</span><span>Concept (AI-generated sketch)</span><span>First build</span><span>This pass</span></div>`}${rows.join("")}</div>`, { extraCss: css }));
    await page.goto(server.url, { waitUntil: "networkidle" });
    const png = await page.locator(".s").screenshot();
    const img = await loadImage(png);
    const c = createCanvas(img.width, img.height);
    c.getContext("2d").drawImage(img, 0, 0);
    const file = join(OUT, spare ? "sheet-fallback.webp" : `sheet-${n}.webp`);
    writeFileSync(file, await c.encode("webp", 86));
    console.log(file, `${img.width}x${img.height}`);
  }
  await browser.close();
  server.stop();
}
