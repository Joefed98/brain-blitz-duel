// One short animated clip per game: opens <id>.html?s=clip at 390×844, steps the page's clock from 0 to 8 s
// (window.__mock.setT) at 20 frames a second, and films it with ffmpeg into
//   screenshots/new-games-dec-2026/clips/<id>.mp4  (780×1688, H.264, for a sharp look)
//   screenshots/new-games-dec-2026/clips/<id>.gif  (390×844, 10 fps, plays inline on GitHub)
// Every whole second it runs the same text checks as shoot.mjs (no text under 10 px, nothing cut with "…") and fails the
// run on a console or page error or any network request.
//
//   node docs/mockups/new-games-dec-2026/src/clip.mjs [id…]
import { createRequire } from "node:module";
import { createServer } from "node:http";
import { readFileSync, existsSync, mkdirSync, rmSync, statSync } from "node:fs";
import { dirname, join, extname } from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { GAMES } from "./games.mjs";

const { chromium } = createRequire(import.meta.url)("playwright");
const SRC = dirname(fileURLToPath(import.meta.url));
const ROOT = join(SRC, "..");
const OUT = join(SRC, "../../../../screenshots/new-games-dec-2026/clips");
const want = process.argv.slice(2);
const FPS = 20, SECS = 8;
mkdirSync(OUT, { recursive: true });
const TYPES = { ".html": "text/html", ".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg", ".woff2": "font/woff2" };
const server = createServer((req, res) => {
  const p = join(ROOT, decodeURIComponent(req.url.split("?")[0]));
  if (!p.startsWith(ROOT) || !existsSync(p)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "content-type": TYPES[extname(p)] || "application/octet-stream" });
  res.end(readFileSync(p));
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const ORIGIN = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH, args: ["--no-sandbox"] } : {});
const problems = [];

const textCheck = (page) => page.evaluate(() => {
  const bad = [];
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let n;
  while ((n = walk.nextNode())) {
    const s = n.textContent.trim();
    if (!s) continue;
    const el = n.parentElement;
    if (el.closest("style,script")) continue;
    let o = el, hidden = false;
    while (o && o.nodeType === 1) { const c = getComputedStyle(o); if (c.opacity === "0" || c.visibility === "hidden" || c.display === "none") hidden = true; o = o.parentElement; }
    if (hidden) continue;
    let fs = parseFloat(getComputedStyle(el).fontSize);
    if (el instanceof SVGElement) { const m = el.getScreenCTM && el.getScreenCTM(); if (m) fs *= Math.hypot(m.a, m.b); if (!el.getBoundingClientRect().width) continue; }
    if (fs < 9.95) bad.push(`text under 10 px (${fs.toFixed(1)}px): "${s.slice(0, 40)}"`);
    if (s.includes("…") || s.includes("...")) bad.push(`text cut with an ellipsis: "${s.slice(0, 40)}"`);
  }
  return bad;
});

for (const g of GAMES) {
  if (want.length && !want.includes(g.id)) continue;
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  const errs = [];
  page.on("console", (m) => m.type() === "error" && errs.push(m.text()));
  page.on("pageerror", (e) => errs.push(String(e)));
  page.on("request", (r) => { const u = r.url(); if (!u.startsWith(ORIGIN) && !u.startsWith("data:")) errs.push(`network request: ${u}`); });
  await page.goto(`${ORIGIN}/${g.id}.html?s=clip&t=0`, { waitUntil: "load" });
  await page.waitForFunction(() => window.__mock && window.__mock.ready, null, { timeout: 30000 });
  const tmp = join(tmpdir(), `clip-${g.id}-${process.pid}`);
  rmSync(tmp, { recursive: true, force: true });
  mkdirSync(tmp, { recursive: true });
  const N = FPS * SECS;
  for (let i = 0; i < N; i++) {
    await page.evaluate((t) => window.__mock.setT(t), i / FPS);
    await page.waitForFunction(() => [...document.images].every((im) => im.complete && im.naturalWidth > 0), null, { timeout: 30000 });
    await page.screenshot({ path: join(tmp, `f${String(i).padStart(4, "0")}.png`) });
    if (i % FPS === 0) for (const b of await textCheck(page)) problems.push(`${g.id} clip t=${i / FPS}s: ${b}`);
  }
  for (const e of errs) problems.push(`${g.id} clip: ${e}`);
  await ctx.close();
  const mp4 = join(OUT, `${g.id}.mp4`), gif = join(OUT, `${g.id}.gif`);
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", String(FPS), "-i", join(tmp, "f%04d.png"), "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "26", "-preset", "slow", "-movflags", "+faststart", mp4]);
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", String(FPS), "-i", join(tmp, "f%04d.png"), "-vf", "fps=10,scale=390:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=160:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle", gif]);
  rmSync(tmp, { recursive: true, force: true });
  console.log(`${g.id}: ${N} frames, mp4 ${(statSync(mp4).size / 1024).toFixed(0)} KB, gif ${(statSync(gif).size / 1024).toFixed(0)} KB`);
}
await browser.close();
server.close();
if (problems.length) { console.log("PROBLEMS:\n" + problems.join("\n")); process.exit(1); }
console.log("clips clean: no console errors, no network requests, no text under 10 px, nothing cut with an ellipsis");
