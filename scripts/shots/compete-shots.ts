/**
 * Review frames for stage 10 PR 10.4 (4 Dec 2026): Compete's standing, the tier's wash and the Tournaments section,
 * as scripts/screens/compete-s10.ts draws them (a Volt player with the strip, the week's schedule open, a Storm
 * player's wash, placement, and a player neither ranked play nor tournaments are open to), full page, dark and light.
 *
 *   bun scripts/shots/compete-shots.ts [--out=<dir>] [--sizes=390x844,375x667] [--dpr=2]
 *
 * Writes <out>/<n>-<view>-<theme>-<size>.png, the page from the top down to stage 7's boards (unchanged here), and
 * prints, for each frame, any text cut short (a leaf element whose text is wider than its box) and any "…" above them,
 * and the lowest contrast of any text in the standing panel against the pixels drawn behind it (the tier's wash and
 * tint included; Joe's 4.5:1).
 */
import { existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";

import { createCanvas, loadImage } from "@napi-rs/canvas";
import { chromium } from "playwright";

import { startSafeAreaServer } from "../safe-area-server";
import { CHROMIUM_PATHS, fixThemeClock, openThemeScreen, type ThemeScreen, type ThemeViewport } from "../theme-screens";
import competeS10 from "../screens/compete-s10";

const args = process.argv.slice(2);
const opt = (name: string) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const out = opt("out") ?? ".shots/compete";
const dpr = Number(opt("dpr") ?? 2);
const sizes: ThemeViewport[] = (opt("sizes") ?? "390x844,375x667").split(",").map((s) => {
  const m = /^(\d+)x(\d+)$/.exec(s)!;
  return { name: s, w: Number(m[1]), h: Number(m[2]), scale: dpr };
});

const screens = competeS10();
const byName = (name: string): ThemeScreen => {
  const found = screens.find((s) => s.name === name);
  if (!found) throw new Error(`no screen named ${name}`);
  return found;
};
const themed = (s: ThemeScreen, theme: "dark" | "light"): ThemeScreen => {
  const { __harnessTheme: _theme, ...globals } = (s.globals ?? {}) as Record<string, unknown>;
  return { ...s, globals: theme === "light" ? { ...globals, __harnessTheme: "light" } : globals };
};
const base: [string, ThemeScreen][] = [
  ["1-volt-strip", byName("compete s10: the standing, its wash and the strip")],
  ["2-schedule-open", byName("compete s10: the week's schedule under the strip")],
  ["3-storm-wash", byName("compete s10: a Storm player's wash")],
  ["4-placement", byName("compete s10: placement, no wash")],
  ["5-not-open", byName("compete s10: not open, the calm panel and card")],
];
const frames: [string, ThemeScreen][] = base.flatMap(([file, s]) => (["dark", "light"] as const).map((t): [string, ThemeScreen] => [`${file}-${t}`, themed(s, t)]));

const lum = ([r, g, b]: number[]) => {
  const c = (v: number) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4);
  return 0.2126 * c(r) + 0.7152 * c(g) + 0.0722 * c(b);
};
const ratio = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
/**
 * The lowest contrast of any text against what is drawn behind it: `png` is the page with that text hidden, so every
 * pixel in a line's box is background; the box's worst pixel counts.
 */
async function lowestContrast(png: Buffer, texts: { text: string; color: string; x: number; y: number; w: number; h: number }[], scale: number): Promise<string> {
  if (texts.length === 0) return "no panel text";
  const img = await loadImage(png);
  const canvas = createCanvas(img.width, img.height);
  const ctx = canvas.getContext("2d");
  ctx.drawImage(img, 0, 0);
  const all: { r: number; text: string }[] = [];
  for (const t of texts) {
    // rgb(r g b) in 0–255, or color(srgb r g b) in 0–1 (a color-mix's computed value).
    const nums = (t.color.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number);
    const rgb = t.color.startsWith("color(") ? nums.map((v) => Math.round(v * 255)) : nums;
    const x = Math.max(0, Math.floor(t.x * scale)), y = Math.max(0, Math.floor(t.y * scale));
    const w = Math.min(img.width - x, Math.ceil(t.w * scale)), h = Math.min(img.height - y, Math.ceil(t.h * scale));
    if (w <= 0 || h <= 0) continue;
    const data = ctx.getImageData(x, y, w, h).data;
    const tl = lum(rgb);
    let r = Infinity;
    for (let i = 0; i < data.length; i += 4) r = Math.min(r, ratio(tl, lum([data[i], data[i + 1], data[i + 2]])));
    all.push({ r, text: t.text });
  }
  all.sort((a, b) => a.r - b.r);
  return all.length ? all.slice(0, 3).map((w) => `${w.r.toFixed(2)}:1 (${w.text})`).join(", ") : "no panel text";
}

mkdirSync(out, { recursive: true });
const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-compete-shots", buildId: "compete-shots" });
fixThemeClock();
const browser = await chromium.launch({ executablePath: CHROMIUM_PATHS.find((p): p is string => Boolean(p && existsSync(p))) });
try {
  for (const [file, screen] of frames)
    for (const viewport of sizes) {
      const { context, page } = await openThemeScreen(browser, server.origin, { ...screen, sizes: [] }, viewport);
      const path = join(out, `${file}-${viewport.name}.png`);
      const report = await page.evaluate(() => {
        // Down to stage 7's boards (unchanged here, and their fixture's long names end in an ellipsis by design).
        const boards = document.querySelector("[data-compete-boards]");
        const end = boards ? boards.getBoundingClientRect().top + window.scrollY - 8 : document.documentElement.scrollHeight;
        const above = (el: Element) => !boards?.contains(el) && el.getBoundingClientRect().top + window.scrollY < end;
        const cut = [...document.querySelectorAll(".cp-page *, header *")]
          .filter((el) => above(el) && el.children.length === 0 && !el.closest(".sr-only") && (el as HTMLElement).scrollWidth > (el as HTMLElement).clientWidth + 0.5)
          .map((el) => el.textContent?.trim())
          .filter(Boolean);
        const text = [...document.querySelectorAll(".cp-page *, header *")].filter((el) => above(el) && el.children.length === 0).map((el) => el.textContent ?? "").join(" ");
        const dots = /…|\.\.\./.test(text);
        // The standing panel's text: each leaf's colour and box, for the contrast against the pixels behind it.
        const texts = [...document.querySelectorAll(".rt-ladder *, .cp-standing *")]
          .filter((el) => el.children.length === 0 && (el.textContent ?? "").trim() && !el.closest(".sr-only, button.jz-button, [data-variant]"))
          .map((el) => {
            const r = el.getBoundingClientRect();
            return { text: (el.textContent ?? "").trim(), color: getComputedStyle(el).color, x: r.left, y: r.top + window.scrollY, w: r.width, h: r.height };
          });
        return { cut, dots, end: Math.ceil(end), texts };
      });
      const png = await page.screenshot({ path, fullPage: true, clip: { x: 0, y: 0, width: viewport.w, height: report.end } });
      // The same page with the panel's text hidden: the pixels behind each line exactly, wash and tint included.
      await page.addStyleTag({ content: ".rt-ladder *, .cp-standing * { color: transparent !important; text-shadow: none !important; }" });
      await page.waitForTimeout(100);
      const behind = await page.screenshot({ fullPage: true, clip: { x: 0, y: 0, width: viewport.w, height: report.end } });
      const low = await lowestContrast(behind, report.texts, viewport.scale);
      console.log(`${path} (cut: ${report.cut.length ? report.cut.join(" | ") : "none"}; "…": ${report.dots ? "YES" : "none"}; lowest contrast: ${low})`);
      await context.close();
    }
} finally {
  await browser.close();
  await server.close();
}
