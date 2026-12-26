/**
 * hud-contrast-check (look fix G11, Dec 2026; games audit G11): the coloured numbers in a live puzzle round's
 * label-and-value pills (and the labels of its Undo / Reset buttons) read at 4.5:1 or more against what is drawn behind
 * them, for the games the audit named. The text colour is the element's computed colour; the background is sampled from a
 * screenshot beside the glyphs (the pill's own padding), so a gradient, a translucent chip and a tint all count. Pass
 * `--scan` to print every text under 4.5:1 in the round instead of judging.
 *
 *   bun scripts/hud-contrast-check.ts [--scan] [--shots=<dir>]
 */
import { existsSync, mkdirSync } from "node:fs";
import { createCanvas, loadImage } from "@napi-rs/canvas";

import { startSafeAreaServer } from "./safe-area-server";
import { CHROMIUM_PATHS, fixThemeClock, openThemeScreen, room, type ThemeScreen, type ThemeViewport } from "./theme-screens";

const scan = process.argv.includes("--scan");
const shots = process.argv.find((a) => a.startsWith("--shots="))?.slice(8);
if (shots) mkdirSync(shots, { recursive: true });
const SIZES: ThemeViewport[] = [
  { name: "375x667", w: 375, h: 667 },
  { name: "390x844", w: 390, h: 844 },
];
const TYPES = ["unblock", "iceslide", "pipes", "push", "gravity", "letterwheel", "tilegrid", "wordslide", "wordhunt", "wordsmith", "laser"];

const CHROMIUM = CHROMIUM_PATHS.find((path): path is string => Boolean(path && existsSync(path)));
if (!CHROMIUM) {
  console.log("FAIL: environment: no Chromium (set PLAYWRIGHT_CHROMIUM)");
  process.exit(1);
}
const lum = (c: [number, number, number]) => {
  const f = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]);
};
const ratio = (a: [number, number, number], b: [number, number, number]) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
};
const rgb = (s: string): [number, number, number] => {
  const m = s.match(/[\d.]+/g)!.map(Number);
  // A colour-mix result is computed as "color(srgb 0.76 0.55 1)", channels 0 to 1.
  const k = s.startsWith("color(") ? 255 : 1;
  return [m[0]! * k, m[1]! * k, m[2]! * k];
};

const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-board-size", buildId: "hud-contrast-check" });
fixThemeClock();
const { chromium } = await import("playwright");
const browser = await chromium.launch({ executablePath: CHROMIUM });
const failures: string[] = [];
let judged = 0;
let pills = 0;
try {
  for (const viewport of SIZES)
    for (const type of TYPES) {
      const key = `${type} ${viewport.name}`;
      const screen: ThemeScreen = { name: "puzzle round", mode: "room", room: room("in_progress", "puzzle", { puzzleType: type, rounds: 1, answer: "" }), waitMs: 700, plain: true };
      try {
        const { context, page } = await openThemeScreen(browser, server.origin, screen, viewport);
        try {
          await page.waitForSelector("[data-goal-line], .jz-status", { timeout: 15_000 }).catch(() => null);
          await page.addStyleTag({ content: "*,*::before,*::after{animation:none!important;transition:none!important}" });
          const targets = await page.evaluate(() => {
            const out: { text: string; color: string; x: number; y: number; w: number; h: number; kind: string }[] = [];
            const push = (el: Element, kind: string) => {
              const r = el.getBoundingClientRect();
              if (r.width < 2 || r.height < 2) return;
              out.push({ text: (el.textContent ?? "").trim(), color: getComputedStyle(el).color, x: r.left, y: r.top, w: r.width, h: r.height, kind });
            };
            document.querySelectorAll(".jz-status-value").forEach((e) => push(e, "value"));
            // Changed 24 Dec 2026 (Joe's standing rule): the signed looks draw one count on the background in place of the pills, so its words and figures are read too; before: .jz-status-value only.
            document.querySelectorAll("[data-play-count], [data-play-count] *").forEach((e) => {
              if ([...e.childNodes].some((n) => n.nodeType === 3 && (n.textContent ?? "").trim()) && !e.closest(".sr-only")) push(e, "count");
            });
            document.querySelectorAll("button").forEach((b) => {
              if (/^(undo|reset)$/i.test((b.textContent ?? "").trim())) push(b, "button");
            });
            return out;
          });
          if (shots) await page.screenshot({ path: `${shots}/hud-${type}-${viewport.name}.png` });
          const png = await loadImage(await page.screenshot());
          const canvas = createCanvas(png.width, png.height);
          const g = canvas.getContext("2d");
          g.drawImage(png, 0, 0);
          const scale = png.width / viewport.w;
          for (const t of targets) {
            if (!t.text) continue;
            // The background: pixels 2 px outside the text box left and right (the pill's padding), at mid height.
            const samples: [number, number, number][] = [];
            // A count's own small picture may stand beside its words, so a count is read just above and below them instead.
            const at = t.kind === "count" ? [[t.w / 2, -2], [t.w / 2, t.h + 2]] : [[-3, t.h / 2], [t.w + 3, t.h / 2]];
            for (const [dx, dy] of at as [number, number][]) {
              const px = Math.round((t.x + dx) * scale);
              const py = Math.round((t.y + dy) * scale);
              if (px < 0 || px >= png.width || py < 0 || py >= png.height) continue;
              const d = g.getImageData(px, py, 1, 1).data;
              samples.push([d[0]!, d[1]!, d[2]!]);
            }
            if (!samples.length) continue;
            const fg = rgb(t.color);
            const worst = Math.min(...samples.map((s) => ratio(fg, s)));
            if (t.kind !== "button") pills++;
            if (scan) console.log(`  ${key}: ${t.kind} "${t.text}" ${worst.toFixed(2)}:1`);
            judged++;
            if (worst < 4.5) {
              if (scan) console.log(`${key}: ${t.kind} "${t.text}" ${worst.toFixed(2)}:1 (${t.color})`);
              else failures.push(`${key}: ${t.kind} "${t.text}" reads ${worst.toFixed(2)}:1, under 4.5:1 (${t.color})`);
            }
          }
        } finally {
          await context.close();
        }
      } catch (e) {
        failures.push(`${key}: ${(e as Error).message.split("\n")[0]}`);
      }
    }
} finally {
  await browser.close();
  await server.close();
}
if (scan) process.exit(0);
if (pills === 0) failures.push("no count or label-and-value pill was drawn in any round");
if (failures.length) {
  console.log(`FAIL hud-contrast-check: ${failures.length} problem(s) in ${judged} texts`);
  for (const f of failures) console.log("  - " + f);
  process.exit(1);
}
console.log(`PASS hud-contrast-check: ${judged} texts (${pills} counts and pill values) at 4.5:1 or more`);
