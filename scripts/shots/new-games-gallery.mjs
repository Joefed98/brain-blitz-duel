// Gallery shots and checks for the Rummy Rush and Hundred Metres mockups (Dec 2026; a tool, not a check), on the
// signed-off Cards & Board gallery's rules (scripts/shots/cards-board-redesign-gallery.mjs, PR #713).
// Usage: bun scripts/shots/new-games-gallery.mjs --gallery=rummyrush|hundredmetres [--no-shots]
// Loads docs/mockups/<gallery>-gallery/index.html in headless Chromium at both sizes: fails on page errors, console
// errors, failed or network requests, any text under 10 px, any "…" or text-overflow: ellipsis, text cut by its box or
// text outside its phone; writes each phone to screenshots/<gallery>-gallery/, then draws sheet.html into sheet.png.
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
const REPO = resolve(import.meta.dir, "../..");
const G = (process.argv.find((a) => a.startsWith("--gallery=")) ?? "").slice(10);
if (!["rummyrush", "hundredmetres"].includes(G)) throw new Error("--gallery=rummyrush|hundredmetres");
const DIR = `${REPO}/docs/mockups/${G}-gallery`;
const OUT = `${REPO}/screenshots/${G}-gallery`;
const SHOOT = !process.argv.includes("--no-shots");
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM ?? "/opt/pw-browsers/chromium" });
let bad = 0;
const watch = (page) => {
  const errs = [];
  page.on("pageerror", (e) => errs.push("pageerror " + e.message));
  page.on("console", (m) => m.type() === "error" && errs.push("console " + m.text()));
  page.on("requestfailed", (r) => errs.push("requestfailed " + r.url()));
  page.on("request", (r) => !r.url().startsWith("file:") && !r.url().startsWith("data:") && errs.push("network " + r.url()));
  return errs;
};
const textProblems = () => {
  const out = [];
  if (![...document.fonts].some((f) => f.family.includes("Archivo") && f.status === "loaded")) out.push("Archivo not loaded");
  for (const i of document.images) if (!i.naturalWidth) out.push("missing picture " + i.src);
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
    if (e.scrollWidth > e.clientWidth + 1 && cs.whiteSpace === "nowrap" && cs.display !== "inline") out.push(`cut: ${t.slice(0, 40)}`);
    // Text clipped by any box that hides its overflow (a felt, a picture, a phone).
    {
      const r = document.createRange(); r.selectNodeContents(n);
      const a = r.getBoundingClientRect();
      for (let up = e; up && up !== document.body && a.width; up = up.parentElement) {
        const ov = getComputedStyle(up).overflow;
        if (ov === "visible") continue;
        const b = up.getBoundingClientRect();
        if (a.left < b.left - 0.5 || a.right > b.right + 0.5 || a.top < b.top - 0.5 || a.bottom > b.bottom + 0.5) { out.push(`clipped: ${t.slice(0, 40)}`); break; }
      }
    }
    // A label that wrapped onto two lines where it was set to stay on one.
    if (e.dataset.fit && cs.whiteSpace === "normal" && e.getBoundingClientRect().height > parseFloat(cs.lineHeight) * 1.5 && e.closest(".rvpic,.mat")) out.push(`wrapped: ${t.slice(0, 40)}`);
    const ph = e.closest("[data-phone]");
    if (ph) {
      const r = document.createRange(); r.selectNodeContents(n);
      const a = r.getBoundingClientRect(), b = ph.getBoundingClientRect();
      if (a.width && (a.left < b.left - 0.5 || a.right > b.right + 0.5 || a.top < b.top - 0.5 || a.bottom > b.bottom + 0.5)) out.push(`outside phone: ${t.slice(0, 40)}`);
    }
  }
  return out;
};
for (const size of ["375x667", "390x844"]) {
  const page = await browser.newPage({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 2 });
  const errs = watch(page);
  await page.goto(`file://${DIR}/index.html?size=${size}`);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForFunction(() => [...document.images].every((i) => i.complete) && !document.querySelector("[data-pending]"), null, { timeout: 30_000 });
  await page.waitForTimeout(300);
  const all = [...errs, ...(await page.evaluate(textProblems))];
  if (all.length) { bad++; console.log(`FAIL ${G} ${size}\n  ` + all.join("\n  ")); }
  else console.log(`ok ${G} ${size}`);
  if (SHOOT) {
    const figs = page.locator("[data-shot]");
    for (let i = 0; i < (await figs.count()); i++) {
      const f = figs.nth(i);
      const id = await f.getAttribute("data-shot");
      await f.locator("[data-phone]").screenshot({ path: `${OUT}/${G === "rummyrush" ? "rummy" : "sprint"}-${id}-${size}.png` });
    }
  }
  await page.close();
}
if (SHOOT) {
  const page = await browser.newPage({ viewport: { width: 2800, height: 900 }, deviceScaleFactor: 2 });
  const errs = watch(page);
  await page.goto(`file://${DIR}/sheet.html`);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForFunction(() => [...document.images].every((i) => i.complete));
  const all = [...errs, ...(await page.evaluate(textProblems))];
  if (all.length) { bad++; console.log(`FAIL ${G} sheet\n  ` + all.join("\n  ")); }
  else console.log(`ok ${G} sheet`);
  await page.locator(".sheet").screenshot({ path: `${OUT}/sheet.png` });
  await page.close();
}
await browser.close();
console.log(bad ? `FAIL: ${bad} loads with problems` : "PASS: every page loads with no errors, no network, no text under 10 px, nothing cut");
process.exit(bad ? 1 : 0);
