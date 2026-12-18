// Mockup check and shots for docs/mockups/cards-board-gallery (Dec 2026; a tool, not a check). Usage: bun scripts/shots/cards-board-redesign-gallery.mjs [pages…] [--no-shots] [--out=round-2]
// Loads each mockup page in headless Chromium at both sizes: fails on page errors, console errors, failed or network
// requests, any text under 10 px, any "…" or text-overflow: ellipsis, or text cut by its box; then screenshots each phone.
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
const REPO = "/home/user/brain-blitz-duel";
const DIR = `${REPO}/docs/mockups/cards-board-gallery`;
const SUB = (process.argv.find((a) => a.startsWith("--out=")) ?? "").slice(6);
const OUT = `${REPO}/screenshots/cards-board-gallery${SUB ? "/" + SUB : ""}`;
const SHOOT = !process.argv.includes("--no-shots");
const pages = process.argv.slice(2).filter((a) => !a.startsWith("--"));
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM ?? "/opt/pw-browsers/chromium" });
let bad = 0;
for (const pg of pages.length ? pages : ["index", "freecell", "summit", "fivehands", "mahjong"]) {
  for (const size of ["375x667", "390x844"]) {
    const page = await browser.newPage({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 2 });
    const errs = [];
    page.on("pageerror", (e) => errs.push("pageerror " + e.message));
    page.on("console", (m) => m.type() === "error" && errs.push("console " + m.text()));
    page.on("requestfailed", (r) => errs.push("requestfailed " + r.url()));
    page.on("request", (r) => !r.url().startsWith("file:") && !r.url().startsWith("data:") && errs.push("network " + r.url()));
    await page.goto(`file://${DIR}/${pg}.html?size=${size}`);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForFunction(() => [...document.images].every((i) => i.complete));
    await page.waitForTimeout(300);
    const probs = await page.evaluate(() => {
      const out = [];
      if (![...document.fonts].some((f) => f.family.includes("Archivo") && f.status === "loaded")) out.push("Archivo not loaded");
      const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      let n;
      while ((n = walk.nextNode())) {
        const t = n.textContent.trim();
        if (!t || n.parentElement.closest("script,style")) continue;
        const e = n.parentElement;
        const cs = getComputedStyle(e);
        const fs = parseFloat(cs.fontSize);
        if (fs < 10) out.push(`under 10px (${fs}): ${t.slice(0, 40)}`);
        if (t.includes("…")) out.push(`ellipsis char: ${t.slice(0, 40)}`);
        if (cs.textOverflow === "ellipsis") out.push(`text-overflow ellipsis: ${t.slice(0, 40)}`);
        if (e.scrollWidth > e.clientWidth + 1 && cs.overflow !== "visible" && cs.whiteSpace === "nowrap") out.push(`cut: ${t.slice(0, 40)}`);
        // Text inside a phone must stay inside the phone.
        const ph = e.closest("[data-phone]");
        if (ph) {
          const r = document.createRange(); r.selectNodeContents(n);
          const a = r.getBoundingClientRect(), b = ph.getBoundingClientRect();
          if (a.width && (a.left < b.left - 0.5 || a.right > b.right + 0.5)) out.push(`outside phone: ${t.slice(0, 40)}`);
        }
      }
      for (const t of document.querySelectorAll("svg text")) {
        const fs = parseFloat(t.getAttribute("font-size") || getComputedStyle(t).fontSize);
        if (fs < 10) out.push(`svg text under 10px: ${t.textContent}`);
      }
      return out;
    });
    const all = [...errs, ...probs];
    if (all.length) { bad++; console.log(`FAIL ${pg} ${size}\n  ` + all.join("\n  ")); }
    else console.log(`ok ${pg} ${size}`);
    if (SHOOT && pg !== "index") {
      const figs = page.locator("[data-shot]");
      const count = await figs.count();
      for (let i = 0; i < count; i++) {
        const f = figs.nth(i);
        const id = await f.getAttribute("data-shot");
        await f.locator("[data-phone]").screenshot({ path: `${OUT}/${pg}-${id}-${size}.png` });
      }
    }
    if (SHOOT && pg === "index" && size === "390x844") await page.screenshot({ path: `${OUT}/index-overview.png`, fullPage: true });
    await page.close();
  }
}
await browser.close();
console.log(bad ? `FAIL: ${bad} page loads with problems` : "PASS: every page loads with no errors, no network, no text under 10 px, nothing cut");
process.exit(bad ? 1 : 0);
