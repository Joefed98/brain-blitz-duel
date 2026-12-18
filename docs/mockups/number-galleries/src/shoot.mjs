// Screenshots and checks for the Number galleries. Serves docs/mockups/number-galleries over a local HTTP server,
// opens each shot in headless Chromium at 375×667 and 390×844 (2×) and writes PNGs to screenshots/number-galleries/.
// Frame strips step the page's clock (window.__mock.setT) and join the frames side by side, each labelled with its
// time. Every load fails the run on a console error, a page error, any text under 10 px, or text cut with "…".
// Nothing is fetched from the network: any request off the local server fails the run.
//
//   node docs/mockups/number-galleries/src/shoot.mjs [filter]
import { createRequire } from "node:module";
import { createServer } from "node:http";
import { readFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname, join, extname } from "node:path";
import { fileURLToPath } from "node:url";

// --round=2 takes round 2's picture list (src/round2/shots.mjs): today | round 2 pairs, written to round-2/
const ROUND2 = process.argv.includes("--round=2");
const { SHOTS } = await import(ROUND2 ? "./round2/shots.mjs" : "./shots.mjs");

// playwright from the repo's node_modules if installed, else the machine's global copy (NODE_PATH)
const { chromium } = createRequire(import.meta.url)("playwright");

const SRC = dirname(fileURLToPath(import.meta.url));
const ROOT = join(SRC, "..");
const OUT = join(SRC, "../../../../screenshots/number-galleries", ROUND2 ? "round-2" : "");
mkdirSync(OUT, { recursive: true });
const filter = process.argv.slice(2).find((a) => !a.startsWith("--")) || "";
const SIZES = [
  [375, 667],
  [390, 844],
];
const TYPES = { ".html": "text/html", ".png": "image/png", ".woff2": "font/woff2", ".jpg": "image/jpeg" };
const server = createServer((req, res) => {
  const p = join(ROOT, decodeURIComponent(req.url.split("?")[0]));
  if (!p.startsWith(ROOT) || !existsSync(p)) {
    res.writeHead(404);
    return res.end();
  }
  res.writeHead(200, { "content-type": TYPES[extname(p)] || "application/octet-stream" });
  res.end(readFileSync(p));
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const ORIGIN = `http://127.0.0.1:${server.address().port}`;

const browser = await chromium.launch();
const problems = [];
const checked = new Set();

async function open(page, url) {
  const errs = [];
  page.removeAllListeners("console");
  page.removeAllListeners("pageerror");
  page.removeAllListeners("request");
  page.on("console", (m) => m.type() === "error" && errs.push(m.text()));
  page.on("pageerror", (e) => errs.push(String(e)));
  page.on("request", (r) => {
    const u = r.url();
    if (!u.startsWith(ORIGIN) && !u.startsWith("data:")) errs.push(`network request: ${u}`);
  });
  await page.goto(ORIGIN + "/" + url, { waitUntil: "load" });
  await page.waitForFunction(() => window.__mock && window.__mock.ready, null, { timeout: 30000 });
  await page.evaluate(() => document.fonts.ready);
  return errs;
}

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
      let o = el;
      let hidden = false;
      while (o && o.nodeType === 1) {
        const c = getComputedStyle(o);
        if (c.opacity === "0" || c.visibility === "hidden" || c.display === "none") hidden = true;
        o = o.parentElement;
      }
      if (hidden) continue;
      const cs = getComputedStyle(el);
      let fs = parseFloat(cs.fontSize);
      // SVG text is scaled with its drawing: measure the size it is actually drawn at
      if (el instanceof SVGElement) {
        const r = el.getBoundingClientRect();
        const m = el.getScreenCTM && el.getScreenCTM();
        if (m) fs = fs * Math.hypot(m.a, m.b);
        if (!r.width) continue;
      }
      if (fs < 9.95) bad.push(`text under 10 px (${fs.toFixed(1)}px): "${s.slice(0, 40)}"`);
      if (s.includes("…") || s.includes("...")) bad.push(`text cut with an ellipsis: "${s.slice(0, 40)}"`);
      if (!(el instanceof SVGElement)) {
        if (el.scrollWidth > el.clientWidth + 1 && (cs.overflow === "hidden" || cs.textOverflow === "ellipsis")) bad.push(`text overflows its box: "${s.slice(0, 40)}"`);
        const r = el.getBoundingClientRect();
        if (r.width && (r.right > innerWidth + 0.5 || r.left < -0.5)) bad.push(`text off the screen's side: "${s.slice(0, 40)}"`);
      }
    }
    return bad;
  });
}

async function strip(frames, labels, w, h) {
  const pg = await browser.newPage({ viewport: { width: 100, height: 100 }, deviceScaleFactor: 1 });
  const fw = w, fh = h, gap = 12;
  const imgs = frames.map((b, i) => `<figure><img src="data:image/png;base64,${b.toString("base64")}" width="${fw}" height="${fh}"><figcaption>${labels[i]}</figcaption></figure>`).join("");
  await pg.setViewportSize({ width: frames.length * (fw + gap) + gap, height: fh + 2 * gap + 26 });
  await pg.setContent(`<style>body{margin:0;background:#07070a;display:flex;gap:${gap}px;padding:${gap}px;font:600 15px system-ui;color:#b5c6dd}figure{margin:0}figcaption{margin-top:6px}</style>${imgs}`);
  const buf = await pg.screenshot();
  await pg.close();
  return buf;
}

// today | round 2: today's audit frame scaled to the phone's height beside round 2's frame, each with its label
async function pair(todayPng, frame, w, h, cap) {
  const pg = await browser.newPage({ viewport: { width: 100, height: 100 }, deviceScaleFactor: 2 });
  const gap = 12, lab = 26;
  const img = (b) => `data:image/png;base64,${b.toString("base64")}`;
  await pg.setViewportSize({ width: 2 * w + 3 * gap, height: h + lab + 2 * gap });
  await pg.setContent(`<style>body{margin:0;background:#07070a;display:flex;gap:${gap}px;padding:${gap}px;font:700 15px system-ui;color:#b5c6dd}
figure{margin:0;width:${w}px}figcaption{height:${lab}px;line-height:18px;white-space:nowrap}
.box{width:${w}px;height:${h}px;background:#000;display:flex;justify-content:center;border-radius:6px;overflow:hidden}
.box img{height:100%;width:auto;max-width:100%;object-fit:contain;image-rendering:auto}</style>
<figure><figcaption>${cap}</figcaption><div class="box"><img src="${img(todayPng)}"></div></figure>
<figure><figcaption style="color:#7ff0b0">Round 2</figcaption><div class="box"><img src="${img(frame)}"></div></figure>`);
  await pg.waitForTimeout(50);
  const buf = await pg.screenshot();
  await pg.close();
  return buf;
}

for (const shot of SHOTS) {
  if (filter && !shot.name.includes(filter)) continue;
  for (const [w, h] of shot.sizes || SIZES) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
    const page = await ctx.newPage();
    const sep = shot.url.includes("?") ? "&" : "?";
    if (shot.today) {
      const url = shot.t !== undefined ? `${shot.url}${sep}t=${shot.t}` : shot.url;
      const errs = await open(page, url);
      await page.waitForTimeout(150);
      const frame = await page.screenshot();
      const bad = await textCheck(page);
      for (const e of [...errs, ...bad]) problems.push(`${shot.name} ${w}x${h}: ${e}`);
      const lvl = shot.today;
      const todayPng = readFileSync(join(ROOT, "assets/today-levels", `${shot.game}-${lvl}-${w}x${h}.png`));
      const cap = shot.today === shot.url.split("s=")[1] ? `Today (${lvl})` : `Today (${lvl}: the audit has no finish)`;
      const { writeFileSync } = await import("node:fs");
      writeFileSync(join(OUT, `${shot.name}-${w}x${h}.png`), await pair(todayPng, frame, w, h, cap));
      console.log(`round-2/${shot.name}-${w}x${h}.png${errs.length + bad.length ? "  PROBLEMS" : ""}`);
    } else if (!shot.strip) {
      const url = shot.t !== undefined ? `${shot.url}${sep}t=${shot.t}` : shot.url;
      const errs = await open(page, url);
      await page.waitForTimeout(150);
      await page.screenshot({ path: join(OUT, `${shot.name}-${w}x${h}.png`) });
      const bad = await textCheck(page);
      for (const e of [...errs, ...bad]) problems.push(`${shot.name} ${w}x${h}: ${e}`);
      console.log(`${shot.name}-${w}x${h}.png${errs.length + bad.length ? "  PROBLEMS" : ""}`);
    } else {
      const errs = await open(page, `${shot.url}${sep}t=${shot.strip[0]}`);
      const frames = [];
      for (const t of shot.strip) {
        await page.evaluate((tt) => window.__mock.setT(tt), t);
        await page.waitForTimeout(80);
        frames.push(await page.screenshot({ scale: "css" }));
        for (const e of await textCheck(page)) problems.push(`${shot.name} ${w}x${h} t=${t}: ${e}`);
      }
      for (const e of errs) problems.push(`${shot.name} ${w}x${h}: ${e}`);
      const buf = await strip(frames, shot.strip.map((t) => `${t.toFixed(1)} s`), w, h);
      const { writeFileSync } = await import("node:fs");
      writeFileSync(join(OUT, `${shot.name}-${w}x${h}-strip.png`), buf);
      console.log(`${shot.name}-${w}x${h}-strip.png (${frames.length} frames)${errs.length ? "  PROBLEMS" : ""}`);
    }
    checked.add(shot.url.split("?")[0]);
    await ctx.close();
  }
}
await browser.close();
server.close();
console.log(`\n${checked.size} pages checked`);
if (problems.length) {
  console.log("PROBLEMS:\n" + problems.join("\n"));
  process.exit(1);
}
console.log("no console errors, no network requests, no text under 10 px, nothing cut with an ellipsis");
