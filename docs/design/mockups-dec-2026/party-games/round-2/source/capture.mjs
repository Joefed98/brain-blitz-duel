// Draws every frame with the pre-installed Chromium: node round-2/source/capture.mjs [game[/frame]] ... Three pages at a time; three.js runs on software WebGL.
// Fails on a page error, a request that isn't local, "…", text under 28 px on the TV or 13 px on a phone, text past the edge, or two texts overlapping.
import { createRequire } from "node:module";
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
const { chromium } = createRequire(import.meta.url)("playwright");
const src = path.dirname(fileURLToPath(import.meta.url)), home = path.dirname(src), site = path.dirname(home), three = path.dirname(path.dirname(createRequire(import.meta.url).resolve("three")));
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg" };
const server = http.createServer((q, s) => { const u = decodeURIComponent(new URL(q.url, "http://x").pathname), f = u.startsWith("/three/") ? path.join(three, u.slice(7)) : path.join(site, u); fs.readFile(f, (e, b) => (e ? (s.writeHead(404), s.end()) : (s.writeHead(200, { "content-type": types[path.extname(f)] ?? "text/plain" }), s.end(b)))); }).listen(0);
const base = `http://localhost:${server.address().port}`;
const games = fs.readdirSync(`${src}/games`).filter((f) => f.endsWith(".js")).map((f) => f.slice(0, -3));
const want = process.argv.slice(2);
const browser = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium", args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
let bad = 0, n = 0; const jobs = [];
for (const game of games) {
  if (want.length && !want.some((w) => w.split("/")[0] === game)) continue;
  // The list of frames is read from the page itself, so a game file stays the only place that names them.
  const probe = await browser.newPage(); await probe.goto(`${base}/round-2/source/frame.html?f=${game}/none`).catch(() => {});
  const list = await probe.evaluate(async (g) => Object.entries((await import(`/round-2/source/games/${g}.js`)).frames).map(([id, f]) => ({ id, kind: f.kind, w: f.w ?? 1920, h: f.h ?? 1080 })), game);
  await probe.close(); fs.mkdirSync(`${home}/frames/${game}`, { recursive: true });
  for (const f of list) if (!want.length || want.some((w) => w === game || w === `${game}/${f.id}`)) jobs.push([game, f]);
}
async function one([game, f]) {
    const page = await browser.newPage({ viewport: { width: f.w, height: f.h }, deviceScaleFactor: f.kind === "ph" ? 2 : 1 });
    const why = []; page.on("pageerror", (e) => why.push(e.message)); page.on("requestfailed", (r) => why.push("failed " + r.url())); page.on("response", (r) => r.status() >= 400 && why.push(r.status() + " " + r.url()));
    await page.goto(`${base}/round-2/source/frame.html?f=${game}/${f.id}`);
    await Promise.race([page.waitForFunction("window.__ready", null, { timeout: 50000 }).catch(() => why.push("never ready")), new Promise((ok) => { const t = setInterval(() => { if (why.length) { clearInterval(t); ok(); } }, 200); page.on("close", () => clearInterval(t)); })]);
    why.push(...(await page.evaluate(({ min, w, h }) => {
      const out = [], boxes = [], walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      while (walk.nextNode()) {
        const t = walk.currentNode, s = t.data.trim(), p = t.parentElement;
        if (!s || p.closest("script,style")) continue;
        const size = parseFloat(getComputedStyle(p).fontSize), r = document.createRange(); r.selectNodeContents(t);
        if (/…|\.\.\./.test(s)) out.push(`cut text "${s}"`);
        if (size < min) out.push(`"${s}" at ${size}px`);
        if (/^[A-Z]{4,}$/.test(s)) out.push(`typed capitals "${s}"`);
        for (const b of r.getClientRects()) {
          if (b.left < 0 || b.top < 0 || b.right > w + 0.5 || b.bottom > h + 0.5) out.push(`"${s}" past the edge`);
          const pad = b.height * 0.18, me = { s, p, l: b.left, r: b.right, t: b.top + pad, b: b.bottom - pad };
          for (const o of boxes) if (o.p !== p && !p.closest("[data-over]") && me.l < o.r - 1 && me.r > o.l + 1 && me.t < o.b && me.b > o.t) out.push(`"${s}" over "${o.s}"`);
          if (!p.closest("[data-over]")) boxes.push(me);
        }
      }
      return [...new Set(out)];
    }, { min: f.kind === "tv" ? 28 : 13, w: f.w, h: f.h })));
    const file = `${home}/frames/${game}/${f.id}.png`; await page.screenshot({ path: file }); await page.close(); n++;
    if (why.length) { bad++; console.log(`FAIL ${game}/${f.id}\n  ${why.join("\n  ")}`); }
}
await Promise.all(Array.from({ length: 3 }, async () => { while (jobs.length) await one(jobs.shift()); }));
console.log(`${n} frames, ${bad} with a problem`);
await browser.close(); server.close(); process.exit(bad ? 1 : 0);
