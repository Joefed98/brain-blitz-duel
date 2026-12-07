/**
 * trophy-shelf-fit-check (cleanup pass, 1 Dec 2026; display only; headless Chromium, ~5 s). Profile's trophy shelf
 * (TrophyShelf in TournamentHub.tsx, `.tn-shelf` in polish-layout/profile.css): its pieces are shown WHOLE or not at all.
 * Joe saw the 4th piece half hidden behind the "Trophies 3" label (the row was `overflow: hidden` with pieces that did not
 * fit cut in half at its edge). Drawn here with the real tokens and profile.css and the component's own markup (a `ul.tn-shelf-row`
 * of five `li.tn-shelf-piece`, 48, 44, 48, 36 and 48 px art, then the count button) at 320, 360, 375, 390 and 414 px:
 *  - every piece is wholly inside the row or wholly below it (hidden on the clipped second line), never straddling its edge;
 *  - the first two pieces always show; the count label never overlaps the row; the row stays one 48 px line.
 *
 *   bun scripts/trophy-shelf-fit-check.ts [--css=<path to an older profile.css>]
 */
import { existsSync, readFileSync } from "node:fs";
import { chromium } from "playwright";

const CHROMIUM = [process.env.PLAYWRIGHT_CHROMIUM, "/opt/pw-browsers/chromium", "/usr/bin/chromium"].find((p): p is string => Boolean(p && existsSync(p)));
const cssArg = process.argv.find((a) => a.startsWith("--css="))?.slice(6);
// tokens.css names the app's Archivo by site path (url("/fonts/…")), which a page made with setContent (about:blank) can't
// load, so the count label was drawn in whatever sans this machine falls back to, and that font's width decides how many
// pieces fit. The two files are inlined here so the label is as wide as the app's own.
const tokens = readFileSync("src/design/tokens.css", "utf8").replace(
  /url\("\/fonts\/(archivo-var-[a-z-]+\.woff2)"\)/g,
  (_m, file: string) => `url("data:font/woff2;base64,${readFileSync(`public/fonts/${file}`).toString("base64")}")`,
);
const profile = cssArg ? readFileSync(cssArg, "utf8") : readFileSync("src/polish-layout/profile.css", "utf8");
const ART = [48, 44, 48, 36, 48];
const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>${tokens}\n${profile}
html,body{margin:0;background:#07070A;color:#F5F5F7;font-family:system-ui}.page{padding:16px}.jz-panel{box-sizing:border-box;border:1px solid #333;border-radius:12px}
.art{display:block;background:#E2C07A;border-radius:50%}</style></head><body><div class="page">
<section class="tn-shelf jz-panel" data-trophy-shelf="5"><ul class="tn-shelf-row">${ART.map((n, i) => `<li class="tn-shelf-piece" data-i="${i}"><span class="art" style="width:${n}px;height:${n}px"></span></li>`).join("")}</ul>
<button type="button" class="tn-shelf-count" data-count>Trophies 3 ›</button></section></div></body></html>`;

let passes = 0;
const failures: string[] = [];
const check = (ok: boolean, label: string) => {
  if (ok) passes++;
  else {
    failures.push(label);
    console.log(`  FAIL ${label}`);
  }
};

const browser = await chromium.launch({ executablePath: CHROMIUM });
try {
  for (const w of [320, 360, 375, 390, 414]) {
    const page = await browser.newPage({ viewport: { width: w, height: 700 } });
    await page.setContent(html);
    await page.evaluate(() => document.fonts.load('600 15px "Archivo"', "Trophies 3 ›").then(() => document.fonts.ready));
    check(await page.evaluate(() => document.fonts.check('600 15px "Archivo"', "Trophies 3 ›")), `${w} px: the app's Archivo is loaded for the count label`);
    const m = await page.evaluate(() => {
      const row = document.querySelector(".tn-shelf-row")!.getBoundingClientRect();
      const count = document.querySelector("[data-count]")!.getBoundingClientRect();
      const pieces = [...document.querySelectorAll(".tn-shelf-piece")].map((p) => {
        const r = p.getBoundingClientRect();
        return { left: r.left, right: r.right, top: r.top, bottom: r.bottom };
      });
      const env = { font: getComputedStyle(document.querySelector("[data-count]")!).fontFamily, dpr: window.devicePixelRatio, ua: navigator.userAgent };
      return { row: { left: row.left, right: row.right, top: row.top, bottom: row.bottom, h: row.height }, count: { left: count.left, right: count.right }, pieces, env };
    });
    const eps = 0.5;
    const state = m.pieces.map((p) => {
      const inside = p.left >= m.row.left - eps && p.right <= m.row.right + eps && p.top >= m.row.top - eps && p.bottom <= m.row.bottom + eps;
      const outside = p.top >= m.row.bottom - eps || p.left >= m.row.right - eps;
      return inside ? "in" : outside ? "out" : "PARTIAL";
    });
    check(!state.includes("PARTIAL"), `${w} px: every piece is whole or hidden, none half cut (${state.join(" ")})`);
    check(
      state[0] === "in" && state[1] === "in",
      `${w} px: the first two pieces show (${state.join(" ")}; row ${(m.row.right - m.row.left).toFixed(1)} px, count label ${(m.count.right - m.count.left).toFixed(1)} px, font ${m.env.font}, dpr ${m.env.dpr}, ${m.env.ua})`,
    );
    check(m.row.right <= m.count.left + eps, `${w} px: the row ends ${(m.count.left - m.row.right).toFixed(1)} px before the count label`);
    check(Math.abs(m.row.h - 48) < 1, `${w} px: the row is one 48 px line (${m.row.h.toFixed(0)} px)`);
    await page.close();
  }
} finally {
  await browser.close();
}
console.log(`${failures.length ? "FAIL" : "PASS"} trophy-shelf-fit-check: ${passes} checks passed, ${failures.length} failed`);
process.exit(failures.length ? 1 : 0);
