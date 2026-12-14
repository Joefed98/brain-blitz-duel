/**
 * Word Thief gallery (mockups only): screenshots every frame index.html lists (window.__frames) at its real size,
 * device scale 2, into shots/<id>.webp, and fails on a page error, a network request, or any text cut off (an element
 * whose text is wider or taller than its box, or an ellipsis). A design tool.
 *
 *   node docs/mockups/wordthief-gallery/tools/shots.cjs [--check]
 */
const { chromium } = require("playwright");
const path = require("path");
const fs = require("fs");
const dir = path.resolve(__dirname, "..");
const out = path.join(dir, "shots");
const check = process.argv.includes("--check");
const CUT = () => {
  const bad = [];
  for (const el of document.querySelectorAll("#shot *")) {
    const t = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join("").trim();
    if (!t) continue;
    if (/…|\.\.\./.test(t)) bad.push("ellipsis: " + t);
    const cs = getComputedStyle(el);
    if (cs.display === "inline") continue;
    if (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 2) bad.push(`cut: "${t}" ${el.scrollWidth}x${el.scrollHeight} in ${el.clientWidth}x${el.clientHeight}`);
  }
  for (const el of document.querySelectorAll("#shot .wt-bank, #shot .wt-tray, #shot .ph-stage, #shot .ph-ctrl"))
    if (el.scrollHeight > el.clientHeight + 2 || el.scrollWidth > el.clientWidth + 2) bad.push(`overflow: ${el.className} ${el.scrollWidth}x${el.scrollHeight} in ${el.clientWidth}x${el.clientHeight}`);
  const ph = document.querySelector("#shot");
  if (ph.scrollHeight > ph.clientHeight + 1) bad.push(`phone overflows: ${ph.scrollHeight} > ${ph.clientHeight}`);
  return bad;
};
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM || "/opt/pw-browsers/chromium" });
  fs.mkdirSync(out, { recursive: true });
  let fails = 0;
  const ctx = await browser.newContext({ viewport: { width: 860, height: 900 } });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => { fails++; console.log("pageerror index", e.message); });
  page.on("request", (r) => { if (!r.url().startsWith("file:")) { fails++; console.log("network", r.url()); } });
  await page.goto("file://" + path.join(dir, "index.html"));
  await page.waitForTimeout(400);
  const frames = await page.evaluate(() => window.__frames || []);
  if (!check) { await page.setViewportSize({ width: 860, height: 900 }); await page.screenshot({ path: path.join(out, "page.png"), fullPage: true }); }
  await ctx.close();
  for (const f of frames) {
    const c = await browser.newContext({ viewport: { width: f.w, height: f.h }, deviceScaleFactor: 2 });
    const p = await c.newPage();
    p.on("pageerror", (e) => { fails++; console.log("pageerror", f.id, e.message); });
    await p.goto("file://" + path.join(dir, "index.html") + "?shot=" + encodeURIComponent(f.id));
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(250 + (f.wait || 0) + 800);
    const bad = await p.evaluate(CUT);
    for (const b of bad) { fails++; console.log("TEXT", f.id, b); }
    if (!check) await p.locator("#shot").screenshot({ path: path.join(out, f.id + ".png") });
    await c.close();
  }
  await browser.close();
  console.log(`${frames.length} frames, ${fails} problems`);
  process.exit(fails ? 1 : 0);
})();
