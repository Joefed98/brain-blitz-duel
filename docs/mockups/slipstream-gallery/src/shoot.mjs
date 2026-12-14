// Screenshots and checks for the Slipstream gallery. Serves docs/mockups/slipstream-gallery over a local HTTP server, opens
// each shot in headless Chromium (SwiftShader WebGL) at 375×667 and 390×844, and writes PNGs to
// screenshots/slipstream-gallery/. Frame strips step the page's virtual clock (window.__mock.setT) and join the frames
// side by side. Every page load fails the run on a console error, a page error, any text under 10 px, or text cut
// with "…".
//
//   node docs/mockups/slipstream-gallery/src/shoot.mjs [filter]
import { chromium } from "playwright";
import { createServer } from "node:http";
import { readFileSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, extname } from "node:path";
import { fileURLToPath } from "node:url";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { SHOTS } from "./shots.mjs";

const SRC = dirname(fileURLToPath(import.meta.url));
const ROOT = join(SRC, "..");
const OUT = join(SRC, "../../../../screenshots/slipstream-gallery");
mkdirSync(OUT, { recursive: true });
const filter = process.argv[2] || "";
const SIZES = [
  [375, 667],
  [390, 844],
];
const TYPES = { ".html": "text/html", ".webp": "image/webp", ".png": "image/png", ".woff2": "font/woff2", ".jpg": "image/jpeg" };
const SHOTS_DIR = join(ROOT, "../../../screenshots");
const server = createServer((req, res) => {
  const u = decodeURIComponent(req.url.split("?")[0]);
  // the index's pictures (../../../screenshots/… from the gallery folder)
  const p = u.startsWith("/screenshots/") ? join(SHOTS_DIR, u.slice("/screenshots/".length)) : join(ROOT, u);
  if (!(p.startsWith(ROOT) || p.startsWith(SHOTS_DIR)) || !existsSync(p)) {
    res.writeHead(404);
    return res.end();
  }
  res.writeHead(200, { "content-type": TYPES[extname(p)] || "application/octet-stream" });
  res.end(readFileSync(p));
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const ORIGIN = `http://127.0.0.1:${server.address().port}`;

const browser = await chromium.launch({
  executablePath: "/opt/pw-browsers/chromium",
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
});
const problems = [];
const checked = new Set();

async function open(page, url) {
  const errs = [];
  page.removeAllListeners("console");
  page.removeAllListeners("pageerror");
  page.on("console", (m) => m.type() === "error" && errs.push(m.text()));
  page.on("pageerror", (e) => errs.push(String(e)));
  await page.goto(ORIGIN + "/" + url, { waitUntil: "load" });
  await page.waitForFunction(() => window.__mock && window.__mock.ready, null, { timeout: 60000 });
  await page.waitForFunction(() => (window.__texLoaded || 0) >= (window.__texWanted || 0), null, { timeout: 30000 });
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
      const cs = getComputedStyle(el);
      if (cs.visibility === "hidden" || cs.display === "none") continue;
      let o = el;
      let hidden = false;
      while (o) {
        const c = getComputedStyle(o);
        if (c.opacity === "0" || c.visibility === "hidden" || c.display === "none") hidden = true;
        o = o.parentElement;
      }
      if (hidden) continue;
      const fs = parseFloat(cs.fontSize);
      if (fs < 10) bad.push(`text under 10 px (${fs}px): "${s.slice(0, 40)}"`);
      if (s.includes("…") || s.includes("...")) bad.push(`text cut with an ellipsis: "${s.slice(0, 40)}"`);
      if (cs.textOverflow === "ellipsis" && el.scrollWidth > el.clientWidth + 1) bad.push(`text overflows its box: "${s.slice(0, 40)}"`);
    }
    return bad;
  });
}

for (const shot of SHOTS) {
  if (filter && !shot.name.includes(filter)) continue;
  for (const [w, h] of shot.sizes || SIZES) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: shot.dpr || 2 });
    const page = await ctx.newPage();
    const sep = shot.url.includes("?") ? "&" : "?";
    if (!shot.strip) {
      const url = shot.t !== undefined ? `${shot.url}${sep}t=${shot.t}` : shot.url;
      const errs = await open(page, url);
      if (shot.t !== undefined) await page.evaluate((t) => window.__mock.setT(t), shot.t);
      await page.waitForTimeout(shot.wait || 250);
      const file = join(OUT, `${shot.name}-${w}x${h}.png`);
      mkdirSync(dirname(file), { recursive: true });
      await page.screenshot({ path: file });
      const bad = await textCheck(page);
      for (const e of [...errs, ...bad]) problems.push(`${shot.name} ${w}x${h}: ${e}`);
      checked.add(shot.url.split("?")[0]);
      console.log(`${shot.name}-${w}x${h}.png${errs.length + bad.length ? "  PROBLEMS" : ""}`);
    } else {
      const errs = await open(page, `${shot.url}${sep}t=${shot.strip[0]}`);
      const frames = [];
      for (const t of shot.strip) {
        await page.evaluate((tt) => window.__mock.setT(tt), t);
        await page.waitForTimeout(120);
        frames.push(await page.screenshot());
        const bad = await textCheck(page);
        for (const e of bad) problems.push(`${shot.name} ${w}x${h} t=${t}: ${e}`);
      }
      for (const e of errs) problems.push(`${shot.name} ${w}x${h}: ${e}`);
      // join the frames side by side at half size, each labelled with its time
      const imgs = await Promise.all(frames.map((b) => loadImage(b)));
      const fw = Math.round(imgs[0].width / 2);
      const fh = Math.round(imgs[0].height / 2);
      const gap = 8;
      const c = createCanvas(imgs.length * fw + (imgs.length + 1) * gap, fh + 2 * gap + 22);
      const g = c.getContext("2d");
      g.fillStyle = "#07070a";
      g.fillRect(0, 0, c.width, c.height);
      imgs.forEach((im, i) => {
        g.drawImage(im, gap + i * (fw + gap), gap, fw, fh);
        g.fillStyle = "#b5c6dd";
        g.font = "600 14px sans-serif";
        g.fillText(`${shot.strip[i].toFixed(1)} s`, gap + i * (fw + gap), fh + gap + 17);
      });
      mkdirSync(dirname(join(OUT, shot.name)), { recursive: true });
      writeFileSync(join(OUT, `${shot.name}-${w}x${h}-strip.png`), c.toBuffer("image/png"));
      checked.add(shot.url.split("?")[0]);
      console.log(`${shot.name}-${w}x${h}-strip.png (${imgs.length} frames)${errs.length ? "  PROBLEMS" : ""}`);
    }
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
console.log("no console errors, no text under 10 px, nothing cut with an ellipsis");
