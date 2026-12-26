// node shoot.mjs [name ...]: draws the overlays on the renders and saves frames/<name>.webp at two pixels to one.
import { createRequire } from "node:module"; import fs from "node:fs"; import path from "node:path"; import { fileURLToPath, pathToFileURL } from "node:url"; import { execFileSync } from "node:child_process";
const require = createRequire("/opt/node22/lib/node_modules/"); let pw; try { pw = require("playwright"); } catch { pw = createRequire(import.meta.url)("playwright"); }
import { FRAMES } from "./frames.mjs";
const D = path.dirname(fileURLToPath(import.meta.url)), OUT = path.join(D, "../../frames"), R = path.join(OUT, "render"), M = {};
for (const f of fs.readdirSync(R)) if (f.endsWith(".json")) M[f.slice(0, -5)] = JSON.parse(fs.readFileSync(path.join(R, f)));
const F = FRAMES(M), want = process.argv.slice(2), names = Object.keys(F).filter((n) => (!want.length || want.some((w) => n.startsWith(w))));
const b = await pw.chromium.launch(), PY = process.env.PY ?? "python3", tmp = path.join(D, ".frame.html"); let bad = 0;
const page = await b.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 2 }), p1 = await b.newPage({ viewport: { width: 1920, height: 1080 } });
for (const n of names) {
  const p = /tv|course/.test(n) ? p1 : page; fs.writeFileSync(tmp, `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="frames.css">${F[n]}`); await p.goto(pathToFileURL(tmp).href); await p.evaluate(() => document.fonts.ready);
  const cut = await p.evaluate(() => [...document.querySelectorAll("b,span,em,u,.nm,.sc,.hint,.cap2,.led,.tag,.pin")].filter((e) => { const r = e.getBoundingClientRect(), a = e.closest(".phone,.tv").getBoundingClientRect(); return e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== "inline" || r.left < a.left - 1 || r.right > a.right + 1; }).map((e) => e.className + ":" + e.textContent));
  if (cut.length) { bad++; console.log("CUT", n, cut); } await p.locator(".phone,.tv").first().screenshot({ path: path.join(OUT, n + ".png") });
}
await b.close(); fs.unlinkSync(tmp);
execFileSync(PY, ["-c", "import sys\nfrom PIL import Image\nfor f in sys.argv[1:]: Image.open(f).convert('RGB').save(f[:-3]+'webp',quality=88,method=5)", ...names.map((n) => path.join(OUT, n + ".png"))]); for (const n of names) fs.unlinkSync(path.join(OUT, n + ".png"));
console.log(names.length, "frames", bad ? bad + " with cut text" : "no cut text");
