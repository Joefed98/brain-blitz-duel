// Screenshots and checks for the new-games gallery. Serves docs/mockups/new-games-dec-2026 over a local HTTP server, opens
// each game's page in headless Chromium for all nine states at 390×844 and 375×667 (2×), and writes PNGs to
// screenshots/new-games-dec-2026/<id>/. Every load fails the run on a console error, a page error, any text under 10 px,
// text cut with "…", or HTML drawn past the screen's edge. Nothing is fetched from the network.
//
//   node docs/mockups/new-games-dec-2026/src/shoot.mjs [id…]
// OPTION=<b|c> shoots a page's layout option (?o=<x>) into screenshots/new-games-dec-2026/<id>/option-<x>/ (The Reactor,
// round 4); without it the page's own pick is shot into <id>/. A page that lists its keys on the control band
// (data-keys: [name, width, height]) also fails the run on any key under 44 px either way.
import { createRequire } from "node:module";
import { createServer } from "node:http";
import { readFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname, join, extname } from "node:path";
import { fileURLToPath } from "node:url";
import { GAMES, STATES, SIZES } from "./games.mjs";

const { chromium } = createRequire(import.meta.url)("playwright");
const SRC = dirname(fileURLToPath(import.meta.url));
const ROOT = join(SRC, "..");
const OUTROOT = join(SRC, "../../../../screenshots/new-games-dec-2026");
const want = process.argv.slice(2);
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
const OPTION = process.env.OPTION || "";

async function textCheck(page) {
  return page.evaluate(() => {
    const bad = [];
    const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = walk.nextNode())) {
      const s = n.textContent.trim();
      if (!s) continue;
      const el = n.parentElement;
      if (el.closest("style,script")) continue;
      let o = el, hidden = false;
      while (o && o.nodeType === 1) {
        const c = getComputedStyle(o);
        if (c.opacity === "0" || c.visibility === "hidden" || c.display === "none") hidden = true;
        o = o.parentElement;
      }
      if (hidden) continue;
      const cs = getComputedStyle(el);
      let fs = parseFloat(cs.fontSize);
      if (el instanceof SVGElement) {
        const m = el.getScreenCTM && el.getScreenCTM();
        if (m) fs = fs * Math.hypot(m.a, m.b);
        if (!el.getBoundingClientRect().width) continue;
      }
      if (fs < 9.95) bad.push(`text under 10 px (${fs.toFixed(1)}px): "${s.slice(0, 40)}"`);
      if (s.includes("…") || s.includes("...")) bad.push(`text cut with an ellipsis: "${s.slice(0, 40)}"`);
      if (!(el instanceof SVGElement)) {
        if (el.scrollWidth > el.clientWidth + 1 && (cs.overflow === "hidden" || cs.textOverflow === "ellipsis")) bad.push(`text overflows its box: "${s.slice(0, 40)}"`);
        const r = el.getBoundingClientRect();
        if (r.width && (r.right > innerWidth + 0.5 || r.left < -0.5)) bad.push(`text off the screen's side: "${s.slice(0, 40)}"`);
      } else {
        const r = el.getBoundingClientRect();
        if (r.width && (r.right > innerWidth + 1 || r.left < -1)) bad.push(`svg text off the screen's side: "${s.slice(0, 40)}"`);
      }
    }
    for (const el of document.querySelectorAll("#app *")) {
      if (el.closest("svg")) continue;
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      if (r.right > innerWidth + 1 || r.left < -1 || r.bottom > innerHeight + 1 || r.top < -1) {
        bad.push(`drawn past the screen's edge: <${el.tagName.toLowerCase()} class="${el.getAttribute("class") || ""}"> ${Math.round(r.left)}..${Math.round(r.right)} x ${Math.round(r.top)}..${Math.round(r.bottom)}`);
        break;
      }
    }
    const band = document.querySelector(".band[data-keys]");
    if (band) for (const [k, w, h] of JSON.parse(band.dataset.keys)) if (w < 44 || h < 44) bad.push(`key under 44 px: ${k} ${w}x${h}`);
    return bad;
  });
}

let count = 0;
for (const g of GAMES) {
  if (want.length && !want.includes(g.id)) continue;
  if (!existsSync(join(ROOT, g.id + ".html"))) { console.log(`${g.id}: no page yet`); continue; }
  const out = OPTION ? join(OUTROOT, g.id, "option-" + OPTION) : join(OUTROOT, g.id);
  mkdirSync(out, { recursive: true });
  for (const [w, h] of SIZES) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
    const page = await ctx.newPage();
    for (const st of STATES) {
      const errs = [];
      page.removeAllListeners("console"); page.removeAllListeners("pageerror"); page.removeAllListeners("request");
      page.on("console", (m) => m.type() === "error" && errs.push(m.text()));
      page.on("pageerror", (e) => errs.push(String(e)));
      page.on("request", (r) => { const u = r.url(); if (!u.startsWith(ORIGIN) && !u.startsWith("data:")) errs.push(`network request: ${u}`); });
      await page.goto(`${ORIGIN}/${g.id}.html?s=${st}${OPTION ? "&o=" + OPTION : ""}`, { waitUntil: "load" });
      await page.waitForFunction(() => window.__mock && window.__mock.ready, null, { timeout: 30000 });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForFunction(() => [...document.images].every((i) => i.complete && i.naturalWidth > 0), null, { timeout: 30000 });
      await page.waitForTimeout(120);
      await page.screenshot({ path: join(out, `${g.id}-${st}-${w}x${h}.png`) });
      const bad = await textCheck(page);
      for (const e of [...errs, ...bad]) problems.push(`${g.id} ${st} ${w}x${h}: ${e}`);
      count++;
    }
    await ctx.close();
  }
  console.log(`${g.id}: ${STATES.length * SIZES.length} pictures`);
}
await browser.close();
server.close();
console.log(`\n${count} pictures taken`);
if (problems.length) { console.log("PROBLEMS:\n" + problems.join("\n")); process.exit(1); }
console.log("no console errors, no network requests, no text under 10 px, nothing cut with an ellipsis, nothing past the screen's edge, no key under 44 px");
