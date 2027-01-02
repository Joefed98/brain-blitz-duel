// Draws every frame with the pre-installed Chromium: node source/capture.mjs [game[/frame]] ...
// Fails on a page error, a request that isn't local, "…", text under 28 px on the TV or 13 px on a phone, text past the edge, or two texts overlapping.
import { createRequire } from "node:module";
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
const { chromium } = createRequire(import.meta.url)("playwright");
const src = path.dirname(fileURLToPath(import.meta.url)), home = path.dirname(src);
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg" };
const server = http.createServer((q, s) => { const f = path.join(home, decodeURIComponent(new URL(q.url, "http://x").pathname)); fs.readFile(f, (e, b) => (e ? (s.writeHead(404), s.end()) : (s.writeHead(200, { "content-type": types[path.extname(f)] ?? "text/plain" }), s.end(b)))); }).listen(0);
const base = `http://localhost:${server.address().port}`;
const games = ["storm", "tall", "talk", "loud", "boat", "ring", "night"].filter((g) => fs.existsSync(`${src}/games/${g}.js`));
const want = process.argv.slice(2);
const browser = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" });
let bad = 0, n = 0;
for (const game of games) {
  if (want.length && !want.some((w) => w.split("/")[0] === game)) continue;
  const probe = await browser.newPage(); await probe.goto(`${base}/source/kit.css`);
  const list = await probe.evaluate(async (u) => Object.entries((await import(u)).frames).map(([id, f]) => ({ id, kind: f.kind, w: f.w ?? 1920, h: f.h ?? 1080 })), `${base}/source/games/${game}.js`);
  await probe.close(); fs.mkdirSync(`${home}/frames/${game}`, { recursive: true });
  for (const f of list) {
    if (want.length && !want.some((w) => w === game || w === `${game}/${f.id}`)) continue;
    const page = await browser.newPage({ viewport: { width: f.w, height: f.h }, deviceScaleFactor: f.kind === "ph" ? 2 : 1 });
    const why = []; page.on("pageerror", (e) => why.push(e.message)); page.on("requestfailed", (r) => why.push("failed " + r.url())); page.on("response", (r) => r.status() >= 400 && why.push(r.status() + " " + r.url()));
    await page.goto(`${base}/source/frame.html?f=${game}/${f.id}`);
    await page.waitForFunction("window.__ready", null, { timeout: 15000 }).catch(() => why.push("never ready"));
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
}
console.log(`${n} frames, ${bad} with a problem`);
await browser.close(); server.close(); process.exit(bad ? 1 : 0);
