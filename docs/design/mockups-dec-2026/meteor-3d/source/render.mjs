/**
 * Draws the clips: `node render.mjs <clip> [--still=frame,frame] [--ratio=2] [--facts=runs]`. Bundles the page with bun, opens it in the
 * pre-installed Chromium, has several pages each draw a share of the frames, and joins them with ffmpeg.
 */
import { createRequire } from "node:module";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const here = dirname(fileURLToPath(import.meta.url)), root = resolve(here, "../../../../..");
const args = process.argv.slice(2), names = args.filter((a) => !a.startsWith("--")), opt = Object.fromEntries(args.filter((a) => a.startsWith("--")).map((a) => { const s = a.slice(2), i = s.indexOf("="); return i < 0 ? [s, "1"] : [s.slice(0, i), s.slice(i + 1)]; }));
const tmp = opt.tmp ?? "/tmp/meteor-3d"; mkdirSync(tmp, { recursive: true });
const js = join(tmp, `page-${process.pid}.js`);
const b = spawnSync("bun", [join(here, "bundle.ts"), js], { cwd: here, encoding: "utf8" }); if (b.status) throw new Error(b.stderr + b.stdout);
const font = readFileSync(join(root, "public/fonts/archivo-var-latin.woff2")).toString("base64");
const html = `<!doctype html><style>@font-face{font-family:Archivo;src:url(data:font/woff2;base64,${font});font-weight:100 900;font-stretch:62% 125%}@font-face{font-family:ArchivoWide;src:url(data:font/woff2;base64,${font});font-weight:100 900;font-variation-settings:"wdth" 122}</style><canvas></canvas><script>${readFileSync(js, "utf8").replaceAll("</script", "<\\/script")}</script>`;
const browser = await chromium.launch();
const open = async () => { const p = await browser.newPage(); p.on("pageerror", (e) => console.error("PAGE", e.message)); await p.setContent(html); await p.evaluate(() => window.ready); return p; };
if (opt.facts) {
  const asks = [["box"], ["cube"], ["drum"], ["cube", { lean: 0, early: 0, soft: 0.3 }]];
  await Promise.all(asks.map(async ([k, r]) => { const p = await open(); console.log(JSON.stringify(await p.evaluate(([a, n, b]) => window.picture(a, n, b), [k, Number(opt.facts), r]))); }));
}
for (const name of names) {
  const ratio = Number(opt.ratio ?? 2), began = Date.now();
  if (opt.still) { const p = await open(); for (const i of opt.still.split(",")) writeFileSync(join(opt.out ?? tmp, `${name}-${i}.png`), Buffer.from(await p.evaluate(([n, k, r]) => window.frame(n, k, r, true), [name, Number(i), ratio]), "base64")); continue; }
  const p0 = await open(); const secs = Number(opt.secs), n = Math.round(secs * 60), dir = join(tmp, name); rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
  let next = 0; const N = Number(opt.jobs ?? 4);
  const pages = [p0, ...(await Promise.all(Array.from({ length: N - 1 }, open)))];
  await Promise.all(pages.map(async (p) => { while (next < n) { const i = next++; writeFileSync(join(dir, `${String(i).padStart(5, "0")}.jpg`), Buffer.from(await p.evaluate(([m, k, r]) => window.frame(m, k, r), [name, i, ratio]), "base64")); } }));
  const out = join(opt.out ?? tmp, `${name}.mp4`);
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", "60", "-i", join(dir, "%05d.jpg"), "-c:v", "libx264", "-preset", "slow", "-tune", "animation", "-crf", opt.crf ?? "25", "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-an", out]);
  rmSync(dir, { recursive: true, force: true });
  console.log(name, `${n} frames`, `${((Date.now() - began) / 1000).toFixed(0)} s`);
  await Promise.all(pages.map((p) => p.close()));
}
await browser.close();
