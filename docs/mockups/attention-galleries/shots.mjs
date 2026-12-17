// Screenshots for the attention galleries: every listed page and state at 375×667 and 390×844, DPR 2.
// Run from the repo root:  node docs/mockups/attention-galleries/shots.mjs [game …]
// Pages are opened from disk (file://); nothing is fetched from the network.
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const here = dirname(fileURLToPath(import.meta.url));
const out = resolve(here, "../../../screenshots/attention-galleries");
mkdirSync(out, { recursive: true });

const SIZES = [
  { w: 375, h: 667 },
  { w: 390, h: 844 },
];

// [game, file, query, name, extra wait ms]
const SHOTS = [
  ["double-take", "double-take.html", "scene=harbour&state=play", "double-take-harbour-play", 0],
  ["double-take", "double-take.html", "scene=market&state=play", "double-take-market-play", 0],
  ["double-take", "double-take.html", "scene=camp&state=play", "double-take-camp-play", 0],
  ["double-take", "double-take.html", "scene=harbour&state=play&areas=1", "double-take-tap-areas", 0],
  ["double-take", "double-take.html", "scene=harbour&state=win", "double-take-win", 2600],
  ["double-take", "double-take.html", "scene=harbour&state=loss", "double-take-loss", 1200],
  ["double-take", "double-take.html", "scene=harbour&state=play&level=easy", "double-take-easy", 0],
  ["double-take", "double-take.html", "scene=harbour&state=play&level=expert", "double-take-expert", 0],
  ["labyrinth", "labyrinth.html", "level=easy", "labyrinth-a-easy", 0],
  ["labyrinth", "labyrinth.html", "level=normal", "labyrinth-a-normal", 0],
  ["labyrinth", "labyrinth.html", "level=hard", "labyrinth-a-hard", 0],
  ["labyrinth", "labyrinth.html", "level=expert", "labyrinth-a-expert", 0],
  ["labyrinth", "labyrinth.html", "level=expert&state=win", "labyrinth-a-win", 2200],
  ["labyrinth", "labyrinth.html", "level=hard&state=loss", "labyrinth-a-loss", 900],
  ["gates", "labyrinth-gates.html", "demo=play", "labyrinth-b-gates-play", 0],
  ["gates", "labyrinth-gates.html", "demo=wait", "labyrinth-b-gates-wait", 0],
  ["gates", "labyrinth-gates.html", "demo=win", "labyrinth-b-gates-win", 2400],
  ["gates", "labyrinth-gates.html", "demo=loss", "labyrinth-b-gates-loss", 900],
  ["bomb", "bomb-defusal.html", "state=play", "bomb-normal-play", 0],
  ["bomb", "bomb-defusal.html", "state=win", "bomb-win", 900],
  ["bomb", "bomb-defusal.html", "state=loss&t=flash", "bomb-loss-flash", 0],
  ["bomb", "bomb-defusal.html", "state=loss", "bomb-loss-playback", 4200],
  ["matchmaker", "matchmaker.html", "level=normal&state=preview", "matchmaker-preview", 0],
  ["matchmaker", "matchmaker.html", "level=normal&state=play", "matchmaker-normal-play", 0],
  ["matchmaker", "matchmaker.html", "level=easy&state=play", "matchmaker-easy", 0],
  ["matchmaker", "matchmaker.html", "level=expert&state=play", "matchmaker-expert", 0],
  ["matchmaker", "matchmaker.html", "level=normal&state=win", "matchmaker-win", 900],
  ["matchmaker", "matchmaker.html", "level=normal&state=loss", "matchmaker-loss", 1200],
  ["cups", "three-cups.html", "level=easy&state=show", "cups-easy-show", 0],
  ["cups", "three-cups.html", "level=normal&state=swap", "cups-normal-swap", 0],
  ["cups", "three-cups.html", "level=expert&state=pick", "cups-expert-pick", 0],
  ["cups", "three-cups.html", "level=normal&state=win", "cups-win", 1600],
  ["cups", "three-cups.html", "level=normal&state=loss", "cups-loss", 1400],
  ["common", "common-ground.html", "level=easy&state=play", "common-ground-easy", 0],
  ["common", "common-ground.html", "level=expert&state=play", "common-ground-expert", 0],
  ["common", "common-ground.html", "level=normal&state=wrong", "common-ground-wrong", 0],
  ["common", "common-ground.html", "level=normal&state=win", "common-ground-win", 1500],
  ["common", "common-ground.html", "level=normal&state=loss", "common-ground-loss", 1200],
];

const only = new Set(process.argv.slice(2));
const browser = await chromium.launch();
const made = [];
for (const size of SIZES) {
  const context = await browser.newContext({ viewport: { width: size.w, height: size.h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  const page = await context.newPage();
  page.on("pageerror", (e) => console.error("pageerror", e.message));
  page.on("console", (m) => { if (m.type() === "error") console.error("console", m.text()); });
  for (const [game, file, query, name, wait] of SHOTS) {
    if (only.size && !only.has(game)) continue;
    const url = pathToFileURL(join(here, file)).href + "?" + query + "&shot=1";
    await page.goto(url);
    await page.waitForFunction(() => window.__agReady === true, null, { timeout: 15000 });
    if (wait) await page.waitForTimeout(wait);
    // No text may be cut or end in "…".
    const cut = await page.evaluate(() => {
      const bad = [];
      for (const el of document.querySelectorAll("body *")) {
        if (el.children.length) continue;
        const t = el.textContent || "";
        if (t.includes("…")) bad.push("ellipsis: " + t);
        const cs = getComputedStyle(el);
        if (cs.textOverflow === "ellipsis") bad.push("text-overflow: " + t);
        if (t.trim() && el.scrollWidth > el.clientWidth + 1 && cs.overflow !== "visible" && el.clientWidth > 0) bad.push("overflow: " + t);
      }
      return bad;
    });
    if (cut.length) console.warn(name, size.w, cut);
    const path = join(out, `${name}-${size.w}x${size.h}.png`);
    await page.screenshot({ path });
    made.push(path);
  }
  await context.close();
}
await browser.close();
console.log(made.map((p) => p.replace(resolve(here, "../../..") + "/", "")).join("\n"));
