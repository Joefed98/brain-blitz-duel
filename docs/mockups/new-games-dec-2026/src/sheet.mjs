// One contact sheet per game, round 2 beside round 3: four rows (round 2 at 390×844, round 3 at 390×844, round 2 at
// 375×667, round 3 at 375×667), each picture under its state's name, round 3 with its caption (from the page's
// "// captions:" header). Round 2's pictures are kept in screenshots/new-games-dec-2026/round-2/<id>/.
// Writes screenshots/new-games-dec-2026/<id>-sheet.png.
//
//   node docs/mockups/new-games-dec-2026/src/sheet.mjs [id…]
// The Reactor's round 4 compares round 3 with each layout option: OPTION=<a|b|c> reads <id>/ (a, the pick) or
// <id>/option-<x>/ and the page's "// captions-<x>:" header, and writes <id>-sheet.png (a) or <id>-sheet-option-<x>.png.
import { createRequire } from "node:module";
import { readFileSync, existsSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { GAMES, STATES, STATE_NAMES } from "./games.mjs";

const { chromium } = createRequire(import.meta.url)("playwright");
const SRC = dirname(fileURLToPath(import.meta.url));
const OUT = join(SRC, "../../../../screenshots/new-games-dec-2026");
const want = process.argv.slice(2);
const OPTION = process.env.OPTION || "";
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH, args: ["--no-sandbox"] } : {});
const SCALE = 0.62; // CSS px per picture px at 1×: 390 → 242
const GAP = 14;
const esc = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;");
for (const g of GAMES) {
  if (want.length && !want.includes(g.id)) continue;
  const RX = g.id === "reactor";
  const dir = RX && OPTION && OPTION !== "a" ? join(OUT, g.id, "option-" + OPTION) : join(OUT, g.id);
  if (!existsSync(join(dir, `${g.id}-start-390x844.png`))) { console.log(`${g.id}: no pictures yet`); continue; }
  const src = readFileSync(join(SRC, "pages", g.id + ".js"), "utf8");
  const capKey = RX && OPTION && OPTION !== "a" ? `captions-${OPTION}` : "captions";
  const caps = JSON.parse((src.match(new RegExp(`^// ${capKey}: (.*)$`, "m")) || [, "{}"])[1]);
  // Games redrawn in the round-4 look round compare round 3 (archived in round-3/) with round 4.
  const R4 = ["divide", "outpost", "reactor"].includes(g.id);
  const r2 = join(OUT, R4 ? "round-3" : "round-2", g.id);
  const OPTN = { a: "OPTION A · MACHINES ON THE CONDUITS (PICK)", b: "OPTION B · ONE TUBE AND ONE KEY PER SYSTEM", c: "OPTION C · MACHINES INSIDE THEIR KEYS" };
  const [BL, AL] = RX ? ["ROUND 3 (SIGNED)", "ROUND 4 · MORE MACHINES · " + OPTN[OPTION || "a"]] : R4 ? ["ROUND 3 (SIGNED-OFF PASS)", "ROUND 4 · LOOK ROUND"] : ["ROUND 2 (TODAY)", "ROUND 3"];
  const img = (d, st, w, h) => { const f = join(d, `${g.id}-${st}-${w}x${h}.png`); return existsSync(f) ? `data:image/png;base64,${readFileSync(f).toString("base64")}` : null; };
  const row = (d, w, h, label, cap) => `<div class="lab${cap ? " r3" : ""}">${label}</div><div class="row">${STATES.map((st, i) => { const src = img(d, st, w, h); return `${st === "easy" ? '<div class="div"></div>' : ""}<figure><div class="t ${i >= STATES.indexOf("easy") ? "lv" : ""}">${STATE_NAMES[st]}</div>${src ? `<img src="${src}" width="${Math.round(w * SCALE)}" height="${Math.round(h * SCALE)}">` : `<div class="none" style="width:${Math.round(w * SCALE)}px;height:${Math.round(h * SCALE)}px">not drawn before</div>`}${cap ? `<figcaption>${esc(caps[st] || "")}</figcaption>` : ""}</figure>`; }).join("")}</div>`;
  const W = STATES.length * (Math.round(390 * SCALE) + GAP) + GAP + 20;
  const html = `<style>
  body{margin:0;background:#06080f;color:#eef2ff;font-family:"Archivo",system-ui,sans-serif;padding:22px ${GAP}px 24px}
  h1{margin:0 0 2px;font-size:34px;font-weight:800}h1 small{font-size:16px;font-weight:600;color:#8f9bbf;margin-left:12px}
  p.g{margin:0 0 14px;font-size:16px;color:#b5c6dd}
  .lab{font-size:15px;font-weight:800;color:#8f9bbf;letter-spacing:1px;margin:14px 0 6px}.lab.r3{color:#e2c07a}.none{display:grid;place-items:center;border-radius:14px;border:1px dashed #33415f;color:#8f9bbf;font-size:13px}
  .row{display:flex;gap:${GAP}px;align-items:flex-start}.div{width:1px;align-self:stretch;background:#e2c07a55;margin:0 4px}
  figure{margin:0}.t{font-size:15px;font-weight:800;text-align:center;margin-bottom:5px;color:#b5c6dd;text-transform:uppercase;letter-spacing:.6px}.t.lv{color:#e2c07a}
  img{display:block;border-radius:14px}figcaption{margin-top:6px;font-size:13px;line-height:16px;font-weight:600;color:#b5c6dd;width:${Math.round(390 * SCALE)}px}
  </style><h1>${esc(g.name)}<small>${esc(g.kind)}${RX ? " · round 4, option " + (OPTION || "a").toUpperCase() : ""}</small></h1><p class="g">${esc(g.goal)}</p>${row(r2, 390, 844, BL + " · 390 × 844")}${row(dir, 390, 844, AL + " · 390 × 844", true)}${row(r2, 375, 667, BL + " · 375 × 667")}${row(dir, 375, 667, AL + " · 375 × 667", true)}`;
  const pg = await browser.newPage({ viewport: { width: W, height: 200 }, deviceScaleFactor: 1 });
  await pg.setContent(html);
  await pg.waitForTimeout(300);
  const buf = await pg.screenshot({ fullPage: true });
  const name = RX && OPTION && OPTION !== "a" ? `${g.id}-sheet-option-${OPTION}.png` : `${g.id}-sheet.png`;
  writeFileSync(join(OUT, name), buf);
  await pg.close();
  console.log(name);
}
await browser.close();
