// Round-3 picture sheets for docs/mockups/cards-board-gallery (Dec 2026; a tool, not a check).
// Usage: bun scripts/shots/cards-board-gallery-sheets.mjs [--round=4]  (after cards-board-redesign-gallery.mjs --out=round-3)
// Loads sheet.html for each game in headless Chromium, fails on page errors, network requests, missing pictures or
// text under 10 px, and writes screenshots/cards-board-gallery/round-3/sheet-<game>.png (dark, DPR 2).
import { chromium } from "playwright";
const REPO = "/home/user/brain-blitz-duel";
const DIR = `${REPO}/docs/mockups/cards-board-gallery`;
const ROUND = (process.argv.find((a) => a.startsWith("--round=")) ?? "--round=3").slice(8);
const OUT = `${REPO}/screenshots/cards-board-gallery/round-${ROUND}`;
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM ?? "/opt/pw-browsers/chromium" });
let bad = 0;
for (const game of ROUND === "4" ? ["mahjong"] : ["freecell", "summit", "fivehands", "mahjong"]) {
  const page = await browser.newPage({ viewport: { width: 2400, height: 800 }, deviceScaleFactor: 2 });
  const errs = [];
  page.on("pageerror", (e) => errs.push("pageerror " + e.message));
  page.on("console", (m) => m.type() === "error" && errs.push("console " + m.text()));
  page.on("requestfailed", (r) => errs.push("requestfailed " + r.url()));
  page.on("request", (r) => !r.url().startsWith("file:") && !r.url().startsWith("data:") && errs.push("network " + r.url()));
  await page.goto(`file://${DIR}/sheet.html?game=${game}&round=${ROUND}`);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForFunction(() => [...document.images].every((i) => i.complete));
  const probs = await page.evaluate(() => {
    const out = [];
    for (const i of document.images) if (!i.naturalWidth) out.push("missing picture " + i.src);
    for (const e of document.querySelectorAll(".sheet *")) {
      if (e.children.length || !e.textContent.trim()) continue;
      if (parseFloat(getComputedStyle(e).fontSize) < 10) out.push("under 10px: " + e.textContent.slice(0, 40));
      if (e.textContent.includes("…")) out.push("ellipsis: " + e.textContent.slice(0, 40));
    }
    return out;
  });
  const all = [...errs, ...probs];
  if (all.length) { bad++; console.log(`FAIL sheet ${game}\n  ` + all.join("\n  ")); }
  else console.log(`ok sheet ${game}`);
  await page.locator(".sheet").screenshot({ path: `${OUT}/sheet-${game}.png` });
  await page.close();
}
await browser.close();
if (bad) { console.log(`FAIL: ${bad} sheets with problems`); process.exit(1); }
console.log("PASS: every sheet loads with all its pictures, no errors, no network, no text under 10 px");
