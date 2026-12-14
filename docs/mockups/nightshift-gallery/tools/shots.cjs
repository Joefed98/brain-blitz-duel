/**
 * Night Shift gallery (mockups only): screenshots every frame index.html lists (window.__frames) and each TODAY at its
 * real size, device scale 2, into shots/<id>.png, and fails on a page error, a network request, any HTML text cut
 * off or ending in an ellipsis, canvas text under 10 px, a thief under 8 % or over 10 % of the screen's width, a view
 * that stops more than 16 px above the arena's foot, or (round 2's follow camera) a thief outside the view under the HUD
 * on any frame but the spotted hold, the win (he has left by the exit) and the loss once the run is over (the camera
 * pans up to the battery and the shut exit; a cyan edge marker points to him). A design tool.
 *
 *   NODE_PATH=$(npm root -g) node docs/mockups/nightshift-gallery/tools/shots.cjs [--check]
 */
const { chromium } = require("playwright");
const path = require("path");
const fs = require("fs");
const dir = path.resolve(__dirname, "..");
const out = path.join(dir, "shots");
const check = process.argv.includes("--check");
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.PLAYWRIGHT_CHROMIUM || "/opt/pw-browsers/chromium",
  });
  fs.mkdirSync(out, { recursive: true });
  let fails = 0;
  const bad = (m) => {
    fails++;
    console.log(m);
  };
  const ctx = await browser.newContext({
    viewport: { width: 2600, height: 1000 },
    deviceScaleFactor: 2,
  });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => bad("pageerror " + e.message));
  page.on("console", (m) => {
    if (m.type() === "error") bad("console " + m.text());
  });
  page.on("request", (r) => {
    if (!r.url().startsWith("file:")) bad("network " + r.url());
  });
  await page.goto("file://" + path.join(dir, "index.html"));
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(600);
  const frames = await page.evaluate(() => window.__frames);
  // Every phone drawn at one frozen clock, scrolled into view first so each one draws.
  const ids = await page.evaluate(() =>
    [...document.querySelectorAll(".ph")].map((e) => e.id).filter(Boolean),
  );
  for (const id of ids) {
    if (id.includes("live")) continue;
    const el = page.locator("#" + id);
    await el.scrollIntoViewIfNeeded();
    await page.evaluate(() => window.__freeze(1.0));
    if (!check) await el.screenshot({ path: path.join(out, id + ".png") });
  }
  const res = await page.evaluate(() => {
    const out = [];
    for (const el of document.querySelectorAll(".ph *, .bank *")) {
      if (el.closest("[hidden]")) continue;
      const t = [...el.childNodes]
        .filter((n) => n.nodeType === 3)
        .map((n) => n.textContent)
        .join("")
        .trim();
      if (!t) continue;
      if (/…|\.\.\./.test(t)) out.push("ellipsis: " + t);
      const cs = getComputedStyle(el);
      if (parseFloat(cs.fontSize) < 10) out.push(`small: "${t}" ${cs.fontSize}`);
      if (cs.display === "inline") continue;
      if (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 2)
        out.push(
          `cut: "${t}" ${el.scrollWidth}x${el.scrollHeight} in ${el.clientWidth}x${el.clientHeight}`,
        );
    }
    for (const h of document.querySelectorAll(".ns-hud"))
      if (h.scrollWidth > h.clientWidth + 1)
        out.push(`hud overflows ${h.scrollWidth} > ${h.clientWidth}`);
    for (const [k, v] of window.__canvasText) {
      if (v.size < 10) out.push(`canvas text under 10 px: ${k}`);
      if (/…|\.\.\./.test(v.s)) out.push("canvas ellipsis: " + v.s);
    }
    const objs = Object.entries(window.__objects).map(([k, v]) => ({ k, ...v }));
    const fill = window.__fill;
    const cam = window.__cam;
    return { out, objs, fill, cam };
  });
  for (const m of res.out) bad("TEXT " + m);
  const shares = new Set();
  for (const o of res.objs) {
    shares.add(`${o.k.split(":")[1]} at ${o.screenW}: ${o.w} px = ${(o.share * 100).toFixed(1)} %`);
    if (o.k.endsWith(":player") && (o.share < 0.08 || o.share > 0.1))
      bad(`player ${o.k} ${(o.share * 100).toFixed(1)} %`);
  }
  const gaps = new Set();
  for (const [k, v] of Object.entries(res.fill)) {
    gaps.add(
      `${k.replace(/^ns-.*-(\d+x\d+)$/, "$1")}: view ${v.viewTop} to ${v.viewBottom} of ${v.arena} (foot ${v.gap} px), tile ${v.tile} px`,
    );
    if (v.gap > 16) bad(`floor gap ${k} ${v.gap}`);
  }
  for (const [k, v] of Object.entries(res.cam)) {
    if (/-(spotted|win-\d|loss-[234])-/.test(k)) continue;
    const y = v.player[1],
      x = v.player[0],
      f = res.fill[k];
    if (
      x < 0 ||
      x > Number(k.match(/(\d+)x\d+$/)[1]) ||
      y < f.viewTop + 10 ||
      y > f.viewBottom - 10
    )
      bad(`thief out of view ${k}: ${Math.round(x)},${Math.round(y)}`);
  }
  console.log("sizes:", [...shares].join("; "));
  console.log("floor:", [...gaps].join("; "));
  if (!check) {
    await page.screenshot({ path: path.join(out, "page.png"), fullPage: true, scale: "css" });
  }
  await browser.close();
  console.log(`${frames.length} frames, ${fails} problems`);
  process.exit(fails ? 1 : 0);
})();
