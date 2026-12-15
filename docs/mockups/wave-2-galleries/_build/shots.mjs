// Pictures of every gallery page (phones at 375×667 and 390×844, TV pages at 1920×1080) in still mode (as reduced motion
// shows it), with the checks: page or console errors, text under 10 px, text cut sideways, any "…", text cut off at the
// screen's bottom. Usage: node _build/shots.mjs [slug-prefix…]. Exits 1 if any check fails.
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
import { readFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "..");
const out = resolve(root, "../../../screenshots/wave-2-galleries");
mkdirSync(out, { recursive: true });
const want = process.argv.slice(2);
const manifest = JSON.parse(readFileSync(resolve(here, "manifest.json"), "utf8")).filter((p) => !want.length || want.some((w) => p.slug.startsWith(w)));
const browser = await chromium.launch();
let bad = 0;
const net = [];
for (const p of manifest) {
  for (const [vw, vh] of p.sizes) {
    const page = await browser.newPage({ viewport: { width: vw + 400, height: vh + 300 }, deviceScaleFactor: 1, reducedMotion: "reduce" });
    const errors = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
    page.on("requestfailed", (r) => errors.push("failed " + r.url()));
    page.on("request", (r) => { if (!r.url().startsWith("file:") && !r.url().startsWith("data:")) net.push(r.url()); });
    for (const s of p.states) {
      await page.goto(`file://${root}/${p.slug}.html?still&w=${vw}&h=${vh}${s ? "#" + s : ""}`);
      await page.evaluate(() => document.fonts.ready);
      if (s) await page.evaluate((x) => window.setState(x), s);
      await page.waitForTimeout(200);
      const r = await page.evaluate(([W, H]) => {
        const frame = [...document.querySelectorAll(".phone, .tv")].find((f) => getComputedStyle(f).display !== "none");
        const els = [...frame.querySelectorAll("*")].filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()));
        const vis = els.filter((e) => { const b = e.getBoundingClientRect(); const cs = getComputedStyle(e); return b.width > 0 && b.height > 0 && cs.visibility !== "hidden" && +cs.opacity !== 0 && b.right > 0 && b.left < W && b.top < H && b.bottom > 0; });
        const t = (e) => e.textContent.trim().slice(0, 30);
        return {
          small: vis.filter((e) => parseFloat(getComputedStyle(e).fontSize) < 10).map((e) => t(e) + "@" + getComputedStyle(e).fontSize),
          cut: vis.filter((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow !== "visible").map(t),
          ell: vis.filter((e) => e.textContent.includes("…")).map(t),
          side: vis.filter((e) => { const b = e.getBoundingClientRect(); return b.left < -0.5 || b.right > W + 0.5; }).map(t),
          bottom: vis.filter((e) => { const b = e.getBoundingClientRect(); return b.bottom > H + 0.5 && !e.closest(".scroll"); }).map(t),
        };
      }, [vw, vh]);
      const name = `${p.slug}${p.tv ? "" : `-${vw}x${vh}`}${s ? "-" + s : ""}.png`;
      mkdirSync(resolve(out, p.dir || "."), { recursive: true });
      await page.screenshot({ path: resolve(out, p.dir || ".", name), clip: { x: 0, y: 0, width: vw, height: vh } });
      const probs = Object.entries(r).filter(([, v]) => v.length).map(([k, v]) => `${k.toUpperCase()}: ${v.join(" | ")}`);
      if (errors.length) probs.push("ERR: " + errors.join(" | "));
      if (probs.length) bad++;
      console.log(name, probs.join("  "));
    }
    await page.close();
  }
}
await browser.close();
if (net.length) { console.log("NETWORK:", [...new Set(net)].join(" ")); bad++; }
console.log(bad ? `${bad} problem shots` : "all clean");
process.exit(bad ? 1 : 0);
