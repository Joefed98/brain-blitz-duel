/**
 * Stage 12 A4: the light pass on Clutch, Captain's Calls, Neon Signs and Circuit Trace, before (live) and after (the
 * renders in docs/art/blender/light-pass/, not wired), each emote as the app draws it with its word over the plate.
 *
 *   bun scripts/shots/a4-light-pass-shots.ts   writes screenshots/stage12-a4-dec-2026/light-pass-before-after.png
 */
import { chromium } from "playwright";
import { CHROMIUM } from "../player-card-lib";
import { readFileSync } from "node:fs";
import * as R from "../../src/design/identity/redrawnArt.data";
const ROOT = new URL("../..", import.meta.url).pathname.replace(/\/$/, "");
const LP = `${ROOT}/docs/art/blender/light-pass`;
const data = (p: string) => `data:image/webp;base64,${readFileSync(p).toString("base64")}`;
const swap = (svg: string, after: boolean) =>
  svg.replace(/href="\/cosmetics\/redrawn\/([\w.-]+)\.webp"/g, (_, n: string) => `href="${after && n.startsWith("emote2.") && !n.startsWith("emote2.key") ? data(`${LP}/${n.replace("emote2.", "emote4.")}.webp`) : data(`${ROOT}/public/cosmetics/redrawn/${n}.webp`)}"`);
const packs = ["reaction.clutch", "reaction.captains-calls", "reaction.neon-signs"];
const row = (after: boolean) => packs.map((id) => `<div class="pack">${(R.REDRAWN_REACTIONS as Record<string, { svg: string }[]>)[id]!.map((e) => `<span class="e">${swap(e.svg, after)}</span>`).join("")}</div>`).join("");
const tile = (p: string) => `<img src="${data(p)}" width="135" height="135">`;
const font = data(`${ROOT}/public/fonts/archivo-var-latin.woff2`).replace("image/webp", "font/woff2");
const html = `<html><head><style>@font-face{font-family:Archivo;src:url(${font})}body{margin:0;background:#0B0D16;color:#EEF2FF;font:600 15px Archivo;padding:18px;width:900px}
h2{font:800 17px Archivo;margin:6px 0 10px}.cols{display:flex;gap:30px}.col{flex:1}.pack{display:flex;flex-wrap:wrap;gap:10px;margin:0 0 14px;align-items:center}.e svg{transform:scale(1.6);transform-origin:left top;margin:0 60px 30px 0}</style></head>
<body><div class="cols"><div class="col"><h2>Before (live today)</h2>${row(false)}${tile(`${ROOT}/public/cosmetics/redrawn/tile2.circuit.webp`)}</div><div class="col"><h2>After (light pass, not wired)</h2>${row(true)}${tile(`${LP}/tile4.circuit.webp`)}</div></div></body></html>`;
const b = await chromium.launch({ executablePath: CHROMIUM });
const p = await b.newPage({ viewport: { width: 940, height: 600 }, deviceScaleFactor: 2 });
await p.setContent(html);
await p.waitForTimeout(400);
await p.screenshot({ path: `${ROOT}/screenshots/stage12-a4-dec-2026/light-pass-before-after.png`, fullPage: true });
await b.close();
