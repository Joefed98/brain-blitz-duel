// Usage: node scripts/transitions-clips.cjs <origin> <outdir>
// Records the game tile's flight at 375x667 and 390x844, dark and light, normal and reduced motion: Games -> a game's page ->
// Back -> the page again -> Back (by tap), then a tab change to show it stays instant. One mp4 per combination, a filmstrip of
// each of the first two transitions (open, Back), and timings.json. Lane D, 29 Nov 2026. Frames come from Chromium's
// screencast over CDP (every visual change, so a 280 ms flight is several frames), assembled with ffmpeg: Playwright's own
// video recorder needs an ffmpeg build this environment doesn't carry.
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const pw = fs.existsSync(process.cwd() + "/node_modules/playwright") ? process.cwd() + "/node_modules/playwright" : "playwright";
const { chromium } = require(pw);
const [origin, out] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const FLAGS = () => {
  window.__DUELZ_ALLOW_TRANSITIONS__ = true;
  window.__DUELZ_ALLOW_SPLASH__ = false;
  try { localStorage.setItem("duelz-terms:v1", JSON.stringify({ at: "2026-11-01" })); } catch {}
  // When each view transition starts (epoch ms), so a filmstrip is cut at the real flight.
  window.__vtAt = [];
  const real = document.startViewTransition && document.startViewTransition.bind(document);
  if (real) document.startViewTransition = (arg) => { window.__vtAt.push(Date.now()); return real(arg); };
};
async function record(page, ctx) {
  const cdp = await ctx.newCDPSession(page);
  const frames = [];
  cdp.on("Page.screencastFrame", (e) => {
    frames.push({ ts: e.metadata.timestamp, data: e.data });
    cdp.send("Page.screencastFrameAck", { sessionId: e.sessionId }).catch(() => {});
  });
  await cdp.send("Page.startScreencast", { format: "jpeg", quality: 85, everyNthFrame: 1 });
  return { frames, async stop() { await cdp.send("Page.stopScreencast").catch(() => {}); } };
}
function toVideo(frames, mp4) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "vt-frames-"));
  const lines = [];
  frames.forEach((f, i) => {
    const file = path.join(dir, `f${String(i).padStart(5, "0")}.jpg`);
    fs.writeFileSync(file, Buffer.from(f.data, "base64"));
    const next = frames[i + 1];
    lines.push(`file '${file}'`, `duration ${(next ? Math.max(0.001, next.ts - f.ts) : 0.6).toFixed(4)}`);
  });
  lines.push(`file '${path.join(dir, `f${String(frames.length - 1).padStart(5, "0")}.jpg`)}'`);
  const list = path.join(dir, "list.txt");
  fs.writeFileSync(list, lines.join("\n"));
  execFileSync("ffmpeg", ["-hide_banner", "-nostdin", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", list,
    "-vf", "fps=25,scale=trunc(iw/2)*2:trunc(ih/2)*2,format=yuv420p", "-c:v", "libx264", "-crf", "26", "-preset", "veryfast", "-movflags", "+faststart", mp4]);
  fs.rmSync(dir, { recursive: true, force: true });
}
(async () => {
  const browser = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" });
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await ctx.newPage();
    await page.addInitScript(FLAGS);
    for (const p of ["/", "/practice", "/practice?page=tubes"]) {
      await page.goto(origin + p, { waitUntil: "load", timeout: 180000 });
      await page.waitForTimeout(2500);
    }
    await ctx.close();
  }
  const timings = {};
  for (const [w, h] of [[375, 667], [390, 844]]) {
    for (const scheme of ["dark", "light"]) {
      for (const reduced of [false, true]) {
        if (reduced && scheme === "light") continue; // reduced motion is shown in dark only
        const name = `tile-flight-${w}x${h}-${scheme}-${reduced ? "reduced" : "normal"}`;
        const ctx = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: scheme, reducedMotion: reduced ? "reduce" : "no-preference" });
        const page = await ctx.newPage();
        await page.addInitScript(FLAGS);
        await page.addInitScript((s) => { document.addEventListener("DOMContentLoaded", () => document.documentElement.setAttribute("data-theme", s)); }, scheme);
        await page.goto(origin + "/practice", { waitUntil: "load", timeout: 180000 });
        await page.waitForSelector("[data-practice-game] button");
        await page.waitForTimeout(800);
        const rec = await record(page, ctx);
        const marks = [];
        const mark = (label) => marks.push({ label, at: Date.now() / 1000 });
        const tile = () => page.locator("[data-practice-game] button").first();
        await page.waitForTimeout(1000);
        mark("tap a tile");
        await tile().click();
        await page.waitForSelector("[data-game-page]", { timeout: 60000 });
        await page.waitForTimeout(1500);
        mark("Back");
        await page.locator("[data-game-page-back]").click();
        await page.waitForSelector("[data-practice-game]", { timeout: 60000 });
        await page.waitForTimeout(1500);
        mark("tap the tile again");
        await tile().click();
        await page.waitForSelector("[data-game-page]", { timeout: 60000 });
        await page.waitForTimeout(1500);
        mark("Back again");
        await page.locator("[data-game-page-back]").click();
        await page.waitForSelector("[data-practice-game]", { timeout: 60000 });
        await page.waitForTimeout(1500);
        mark("a tab change (instant)");
        await page.locator("[data-app-tabbar] [data-tab='play']").first().click();
        await page.waitForTimeout(1800);
        await rec.stop();
        const vtAt = await page.evaluate(() => window.__vtAt).catch(() => []);
        await ctx.close();
        const t0 = rec.frames[0].ts;
        const mp4 = path.join(out, name + ".mp4");
        toVideo(rec.frames, mp4);
        timings[name] = marks.map((m) => ({ label: m.label, seconds: +(m.at - t0).toFixed(2) }));
        timings[name].push({ label: "view transitions start (s into the clip)", seconds: vtAt.map((ms) => +(ms / 1000 - t0).toFixed(2)) });
        ["open", "back"].forEach((kind, i) => {
          if (vtAt[i] === undefined) return;
          const at = vtAt[i] / 1000 - t0;
          const strip = path.join(out, `${name}-filmstrip-${kind}.png`);
          execFileSync("ffmpeg", ["-hide_banner", "-nostdin", "-v", "error", "-y", "-ss", Math.max(0, at - 0.08).toFixed(2), "-t", "0.56", "-i", mp4,
            "-vf", `fps=25,scale=${Math.round(w / 2)}:-1,tile=12x1`, "-frames:v", "1", strip]);
        });
        console.log(name, rec.frames.length, "frames", fs.statSync(mp4).size, "bytes", vtAt.length, "transitions");
      }
    }
  }
  fs.writeFileSync(path.join(out, "timings.json"), JSON.stringify(timings, null, 2));
  await browser.close();
})();
