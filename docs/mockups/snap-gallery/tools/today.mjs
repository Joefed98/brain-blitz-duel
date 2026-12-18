// Draws TODAY: the first half's real Snap and Trio stages and reveals (unregistered) in the app's game frame, from the
// real deals in assets/data.json, on a fake clock, at 375x667 and 390x844 (@2x). Needs the Vite dev server:
//   bunx vite dev --port 5199 --host 127.0.0.1   then   node docs/mockups/snap-gallery/tools/today.mjs [--url=http://127.0.0.1:5199]
import { createRequire } from "node:module";
import fs from "node:fs";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const url = (process.argv.find((a) => a.startsWith("--url=")) ?? "--url=http://127.0.0.1:5199").slice(6);
const snap = JSON.parse(fs.readFileSync("docs/mockups/snap-gallery/assets/data.json", "utf8"));
const trio = JSON.parse(fs.readFileSync("docs/mockups/trio-gallery/assets/data.json", "utf8"));
const T0 = 1_800_000_000_000;
const browser = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium", args: ["--no-sandbox"] });
const problems = [];

async function open(size, game, part, o) {
  const page = await browser.newPage({ viewport: { width: size[0], height: size[1] }, deviceScaleFactor: 2 });
  page.on("pageerror", (e) => problems.push(`${game} ${part}: ${e.message}`));
  await page.clock.install({ time: T0 });
  await page.goto(`${url}/practice`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(2500);
  await page.evaluate(async ({ game, part, o, T0 }) => {
    const m = await import(/* @vite-ignore */ "/docs/mockups/snap-gallery/tools/today-mount.tsx");
    m.mountToday({ game, part, puzzle: o.puzzle, startedAt: T0, answer: o.answer, extra: o.extra, label: o.label, level: o.level });
  }, { game, part, o, T0 });
  if (game === "snap") await page.addStyleTag({ content: "[data-puzzle-play]{--category-accent:var(--category-speed)!important}" });
  await page.waitForTimeout(400);
  return page;
}
const click = (page, sel) => page.evaluate((sel) => document.querySelector(sel)?.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true })), sel);

async function snapAt(size, id, t) {
  const run = snap.runs.great;
  const page = await open(size, "snap", "stage", { puzzle: snap.puzzle, label: "Practice" });
  let now = 0;
  for (const tap of run.taps) { if (tap > t) break; await page.clock.runFor(tap - now); now = tap; await click(page, "[data-snap-tap]"); }
  await page.clock.runFor(t - now);
  await page.waitForTimeout(150);
  await page.screenshot({ path: `docs/mockups/snap-gallery/today/snap-${id}-${size[0]}x${size[1]}.jpg`, type: "jpeg", quality: 88 });
  await page.close();
}
async function snapReveal(size) {
  const run = snap.runs.great;
  const page = await open(size, "snap", "reveal", { puzzle: snap.puzzle, answer: run.answer, label: "Practice", extra: { perCard: run.perCard, wrong: run.wrong } });
  await page.screenshot({ path: `docs/mockups/snap-gallery/today/snap-reveal-${size[0]}x${size[1]}.jpg`, type: "jpeg", quality: 88 });
  await page.close();
}
async function trioAt(size, lv, id, claimsDone, wrongNow) {
  const d = trio[lv].good;
  const page = await open(size, "trio", "stage", { puzzle: d.puzzle, label: "Practice", level: lv === "easy" ? "easy" : undefined });
  let now = 0;
  for (let i = 1; i <= claimsDone; i++) {
    const s = d.steps[i]; await page.clock.runFor(s.t - now); now = s.t;
    for (const slot of s.claim) await click(page, `[data-trio-card="${slot}"]`);
  }
  if (wrongNow) {
    const table = d.steps[claimsDone].table;
    const slots = await page.evaluate(async (table) => {
      const { isTrio, trioDims } = await import(/* @vite-ignore */ "/src/lib/duel/trio.ts");
      for (let a = 0; a < 12; a++) for (let b = a + 1; b < 12; b++) for (let c = b + 1; c < 12; c++)
        if (table[a] != null && table[b] != null && table[c] != null && !isTrio(table[a], table[b], table[c], trioDims({ level: table.level }))) return [a, b, c];
    }, table);
    await page.clock.runFor(1200); now += 1200;
    for (const slot of slots) await click(page, `[data-trio-card="${slot}"]`);
    await page.clock.runFor(900);
  } else await page.clock.runFor(300);
  await page.waitForTimeout(150);
  await page.screenshot({ path: `docs/mockups/trio-gallery/today/trio-${lv}-${id}-${size[0]}x${size[1]}.jpg`, type: "jpeg", quality: 88 });
  await page.close();
}
async function trioReveal(size, lv) {
  const d = trio[lv].good;
  const page = await open(size, "trio", "reveal", { puzzle: d.puzzle, answer: "", label: "Practice", extra: { foundAt: d.claims.filter((_, i) => d.steps[i + 1].outcome === "found").map((c) => c.t), wrongAt: d.claims.filter((_, i) => d.steps[i + 1].outcome === "wrong").map((c) => c.t) } });
  await page.screenshot({ path: `docs/mockups/trio-gallery/today/trio-${lv}-reveal-${size[0]}x${size[1]}.jpg`, type: "jpeg", quality: 88 });
  await page.close();
}
for (const size of [[375, 667], [390, 844]]) {
  await snapAt(size, "early", 12_000);
  await snapAt(size, "rule", snap.puzzle.at[20] + 200);
  await snapAt(size, "late", snap.puzzle.at[52] + 300);
  await snapReveal(size);
  for (const lv of ["easy", "normal"]) {
    await trioAt(size, lv, "early", 2, false);
    await trioAt(size, lv, "late", lv === "easy" ? 6 : 12, false);
    await trioAt(size, lv, "lock", 1, true);
    await trioReveal(size, lv);
  }
}
await browser.close();
if (problems.length) { console.log("PROBLEMS\n" + problems.join("\n")); process.exitCode = 1; } else console.log("ok");
