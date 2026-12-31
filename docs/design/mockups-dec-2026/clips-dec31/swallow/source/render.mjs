/** Draws the clips: `node render.mjs OUT_DIR <clip…> [--still=seconds,…] [--ratio=2] [--jobs=4]`. Expects WORK/art (bake.cjs) and WORK/rec (record.ts); WORK is $SWALLOW_WORK. */
import { createServer } from "node:http"; import { createRequire } from "node:module"; import { execFileSync, spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"; import { dirname, join, resolve } from "node:path"; import { fileURLToPath } from "node:url";
const require = createRequire(import.meta.url), { chromium } = require("playwright"), here = dirname(fileURLToPath(import.meta.url)), root = resolve(here, "../../../../../.."), work = process.env.SWALLOW_WORK;
const args = process.argv.slice(2), opt = Object.fromEntries(args.filter((a) => a.startsWith("--")).map((a) => a.slice(2).split("="))), [out, ...names] = args.filter((a) => !a.startsWith("--")); mkdirSync(out, { recursive: true });
const js = join(work, `page-${process.pid}.js`), b = spawnSync("bun", [join(here, "bundle.ts"), join(here, opt.page ?? "clips.ts"), js], { cwd: here, encoding: "utf8" }); if (b.status) throw new Error(b.stderr + b.stdout);
const html = `<!doctype html><style>@font-face{font-family:Archivo;src:url(/font);font-weight:100 900;font-stretch:62% 125%}@font-face{font-family:ArchivoWide;src:url(/font);font-weight:100 900;font-variation-settings:"wdth" 122}</style><canvas></canvas><script type="module" src="/page.js"></script>`;
const server = createServer((q, r) => { const u = decodeURIComponent(q.url.split("?")[0]); const f = u === "/font" ? join(root, "public/fonts/archivo-var-latin.woff2") : u === "/page.js" ? js : join(work, u); if (u === "/") { r.setHeader("content-type", "text/html"); return r.end(html); } if (!existsSync(f)) { r.statusCode = 404; return r.end(); } r.setHeader("content-type", u.endsWith(".js") ? "text/javascript" : u.endsWith(".json") ? "application/json" : u.endsWith(".png") ? "image/png" : "font/woff2"); r.end(readFileSync(f)); });
await new Promise((ok) => server.listen(0, ok)); const url = `http://127.0.0.1:${server.address().port}/`, browser = await chromium.launch();
const open = async () => { const p = await browser.newPage(); p.on("pageerror", (e) => console.error("PAGE", e.message)); p.on("console", (m) => m.type() === "error" && console.error("LOG", m.text())); await p.goto(url); await p.waitForFunction(() => window.ready); await p.evaluate(() => window.ready); return p; };
const ratio = Number(opt.ratio ?? 2), p0 = await open(), secs = await p0.evaluate(() => window.ready);
if (opt.eval) console.log(JSON.stringify(await p0.evaluate(opt.eval)));
if (opt.poster) { const [w, h, r] = opt.poster.split("x").map(Number); writeFileSync(join(out, "map.jpg"), Buffer.from(await p0.evaluate((a) => window.poster(...a), [w, h, r]), "base64")); }
const pages = [p0]; while (!opt.still && names.length && pages.length < Number(opt.jobs ?? 4)) pages.push(await open());
for (const name of names) {
  if (opt.still) { for (const t of opt.still.split(",")) writeFileSync(join(out, `${name}-${t}.jpg`), Buffer.from(await p0.evaluate(([n, k, r]) => window.frame(n, k, r), [name, Math.round(Number(t) * 60), ratio]), "base64")); continue; }
  const n = Math.round(secs[name] * 60), began = Date.now(), done = new Map(); let next = 0, wrote = 0;
  const ff = spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", "60", "-c:v", "mjpeg", "-i", "-", "-c:v", "libx264", "-preset", opt.preset ?? "medium", "-crf", opt.crf ?? "26", "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-an", join(out, `${name}.mp4`)], { stdio: ["pipe", "inherit", "inherit"] });
  const flush = async () => { while (done.has(wrote)) { const f = done.get(wrote); done.delete(wrote++); if (!ff.stdin.write(f)) await new Promise((ok) => ff.stdin.once("drain", ok)); } }; let lock = Promise.resolve();
  await Promise.all(pages.map(async (p) => { while (next < n) { const i = next++; while (i > wrote + 60) await new Promise((ok) => setTimeout(ok, 20)); done.set(i, Buffer.from(await p.evaluate(([m, k, r]) => window.frame(m, k, r), [name, i, ratio]), "base64")); lock = lock.then(flush); } })); await lock; ff.stdin.end(); await new Promise((ok) => ff.on("close", ok)); console.log(name, n, "frames", ((Date.now() - began) / 1000).toFixed(0), "s");
}
void execFileSync; await browser.close(); server.close();
