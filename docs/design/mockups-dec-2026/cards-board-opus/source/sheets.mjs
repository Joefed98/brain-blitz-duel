/**
 * The comparison sheets: this pass's mid-play, Codex's round-2 mid-play and today's live game, side by side, at both sizes.
 *   node sheets.mjs --codex=<Codex's round-2 folder> --live=<a folder of <game>-<WxH>.png pictures of the running game>
 */
import { mkdirSync, readFileSync, existsSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const { chromium } = createRequire(import.meta.url)("playwright");
const here = dirname(fileURLToPath(import.meta.url)), arg = (n) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const out = join(here, "../sheets"), codex = arg("codex"), live = arg("live");
mkdirSync(out, { recursive: true });
const uri = (f) => { if (!existsSync(f)) throw new Error(`no ${f}`); return `data:image/${f.endsWith("jpg") ? "jpeg" : "png"};base64,${readFileSync(f).toString("base64")}`; };
const GAMES = {
  tripeaks: ["Summit", "Live: after three plays"],
  freecell: ["Free Cell", "Live: at the deal"],
  fivehands: ["Five Hands", "Live: at its column pick"],
  rummy: ["Rummy Rush", "Live: at the deal"],
  mahjong: ["Mahjong Solitaire", "Live: near the start"],
};
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM ?? "/opt/pw-browsers/chromium" });
await Promise.all(Object.entries(GAMES).map(async ([g, [name, note]]) => {
  const page = await browser.newPage({ viewport: { width: 1290, height: 1750 }, deviceScaleFactor: 1.6 });
  const row = ([w, h]) => `<section><h2>${w} × ${h}</h2><div>${[
    ["This pass, mid-play", join(here, `../screens/${g}-mid-${w}x${h}.jpg`)],
    ["Codex round 2, mid-play", join(codex, `${g}-mid-${w}x${h}.png`)],
    [note, join(live, `${g}-${w}x${h}.png`)],
  ].map(([t, f]) => `<figure><img src="${uri(f)}" width="${w}" height="${h}"><figcaption>${t}</figcaption></figure>`).join("")}</div></section>`;
  await page.setContent(`<style>body{margin:0;padding:28px 32px;background:#15181C;color:#F3F1EA;font:500 17px/1.3 Archivo,"Liberation Sans",Arial,sans-serif;width:1226px}h1{font-size:28px;margin:0 0 14px}h2{font-size:18px;margin:14px 0 8px;color:#C9C4B4}section div{display:flex;gap:28px}figure{margin:0}img{display:block;border-radius:6px}figcaption{margin-top:8px}</style><h1>${name}</h1>${row([375, 667])}${row([390, 844])}`);
  await page.screenshot({ path: join(out, `${g}.jpg`), type: "jpeg", quality: 90, fullPage: true });
}));
await browser.close();
