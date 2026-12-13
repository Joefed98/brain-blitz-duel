// Screenshots of every gallery page at 390×844 (and 1920×1080 for the TV pages), still mode (the animations' end
// state, as reduced motion shows it). Usage: node _build/shots.mjs [slug-prefix…]
import { chromium } from "playwright";
import { readFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "..");
const out = resolve(root, "../../../screenshots/wave-1-galleries");
mkdirSync(out, { recursive: true });
const want = process.argv.slice(2);
const manifest = JSON.parse(readFileSync(resolve(here, "manifest.json"), "utf8")).filter((p) => !want.length || want.some((w) => p.slug.startsWith(w)));
const browser = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" });
for (const p of manifest) {
  for (const [vw, vh, tag] of (p.sizes ? p.sizes.map(([w, h]) => [w, h, `-${w}x${h}`]) : [[p.tv ? 1920 : 390, p.tv ? 1080 : 844, ""]])) {
  const page = await browser.newPage({ viewport: { width: vw + 400, height: vh + 300 }, deviceScaleFactor: 1, reducedMotion: "reduce" });
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  for (const s of p.states) {
    await page.goto(`file://${root}/${p.slug}.html?still${p.sizes ? `&w=${vw}&h=${vh}` : ""}${s ? "#" + s : ""}`);
    await page.evaluate(() => window.layout && window.layout());
    if (s) await page.evaluate((x) => window.setState(x), s);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(250);
    // cut text check: any element whose text overflows its box sideways
    const cut = await page.evaluate(() => [...document.querySelectorAll(".phone *, .tv *")].filter((e) => e.children.length === 0 && e.textContent.trim() && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow !== "visible" && !e.closest('[aria-hidden="true"]')).map((e) => e.textContent.trim().slice(0, 40)));
    const name = `${p.slug}${tag}${s ? "-" + s : ""}.png`;
    const clear = await page.evaluate(() => window.CLEARANCE ?? null);
    mkdirSync(resolve(out, p.dir || "."), { recursive: true });
    await page.screenshot({ path: resolve(out, p.dir || ".", name), clip: { x: 0, y: 0, width: vw, height: vh } });
    console.log(name, clear !== null ? "clearance " + clear : "", cut.length ? "CUT: " + cut.join(" | ") : "", errors.length ? "ERR: " + errors.join(" | ") : "");
  }
  await page.close();
  }
}
await browser.close();
