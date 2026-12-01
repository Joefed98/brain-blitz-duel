/**
 * Measures each frame's inner window (stage 6): the inside edge of its bars, in card units, from today's drawings
 * (the live FRAMES, liveArt.ts) rendered alone in headless Chromium at 4 px a unit with motion off. The card art is
 * clipped to this window, so nothing shows past the frame or under its bars. Writes
 * src/design/identity/card/frameWindows.data.ts; `--check` measures again and fails on any difference
 * (card-art-fit-check calls measureFrameWindows too).
 *
 *   bun scripts/card-frame-windows.ts [--check]
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { createCanvas, loadImage } from "@napi-rs/canvas";
import type { Page } from "playwright";

import { fill } from "../src/design/identity/PlayerCard";
import { FRAMES } from "../src/design/identity/liveArt";
import { CHROMIUM, harnessPage, startHarnessServer } from "./player-card-lib";

export const WINDOWS_FILE = join(import.meta.dir, "../src/design/identity/card/frameWindows.data.ts");
const SCALE = 4;
/** Sample lines a quarter and three quarters across (and a third and two thirds down), clear of centred plates and tabs. */
const COLS = [0.25, 0.75];
const ROWS = [1 / 3, 2 / 3];

type Box4 = [number, number, number, number];
/**
 * Every live frame's inner window, [top, right, bottom, left] in card units rounded up to the half unit: `art`, the
 * inside of its bars (sampled clear of centred plates and tabs); `content`, the same with the centre lines too, so the
 * card's text and pins keep clear of a plate (SEASON 1, TOP 500) or a tab (FOUNDER).
 */
export async function measureFrameWindows(page: Page, base: string, setPage: (html: string) => void): Promise<Record<string, { art: Box4; content: Box4 }>> {
  const out: Record<string, { art: Box4; content: Box4 }> = {};
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const [id, frame] of Object.entries(FRAMES)) {
    const svg = `<svg id="f" width="${300 * SCALE}" height="${112 * SCALE}" viewBox="0 0 300 112" style="display:block;overflow:hidden">${fill(frame.markup, "m-", "#0001")}</svg>`;
    setPage(harnessPage(svg, { extraCss: "html,body{background:transparent!important}" }));
    await page.goto(`${base}/`);
    await page.waitForTimeout(80);
    const png = await (await page.$("#f"))!.screenshot({ omitBackground: true, animations: "disabled" });
    const img = await loadImage(png);
    const c = createCanvas(img.width, img.height);
    const ctx = c.getContext("2d");
    ctx.drawImage(img, 0, 0);
    const { data, width, height } = ctx.getImageData(0, 0, img.width, img.height);
    const a = (x: number, y: number) => data[(y * width + x) * 4 + 3]!;
    const inward = (from: number, to: number, at: (i: number) => number) => {
      // From the middle outwards: the first pixel of the frame met.
      const step = to > from ? 1 : -1;
      for (let i = from; i !== to; i += step) if (at(i) > 40) return i;
      return to;
    };
    const edges = (cols: number[], rows: number[]): Box4 => {
      let top = 0, bottom = 0, left = 0, right = 0;
      for (const fx of cols) {
        const x = Math.min(width - 1, Math.round(width * fx));
        top = Math.max(top, inward(Math.floor(height / 2), -1, (y) => a(x, y)) + 1);
        bottom = Math.max(bottom, height - inward(Math.floor(height / 2), height, (y) => a(x, y)));
      }
      for (const fy of rows) {
        const y = Math.min(height - 1, Math.round(height * fy));
        left = Math.max(left, inward(Math.floor(width / 2), -1, (x) => a(x, y)) + 1);
        right = Math.max(right, width - inward(Math.floor(width / 2), width, (x) => a(x, y)));
      }
      const units = (px: number) => Math.max(1, Math.ceil((px / SCALE) * 2) / 2);
      return [units(top), units(right), units(bottom), units(left)];
    };
    const content: Box4 = edges([...COLS, 0.4, 0.5, 0.6], [...ROWS, 0.5]);
    const art = edges(COLS, ROWS);
    out[id] = { art, content: content.map((v, i) => Math.max(v, art[i]!)) as Box4 };
  }
  return out;
}

export function windowsSource(w: Record<string, { art: Box4; content: Box4 }>): string {
  const rows = Object.entries(w).map(([id, v]) => `  "${id}": { art: [${v.art.join(", ")}], content: [${v.content.join(", ")}] },`);
  return `/**
 * Each frame's inner window (stage 6), [top, right, bottom, left] in card units of the 300 × 112 card: \`art\`, the inside
 * edge of its bars, which the card art is clipped to; \`content\`, clear of its centred plates and tabs too, which the
 * card's avatar, text and pins keep inside. Measured from today's drawings by bun scripts/card-frame-windows.ts
 * (do not edit by hand; card-art-fit-check measures again).
 */
export const FRAME_WINDOWS: Record<string, { art: readonly [number, number, number, number]; content: readonly [number, number, number, number] }> = {
${rows.join("\n")}
};
`;
}

if (import.meta.main) {
  const { chromium } = await import("playwright");
  const server = startHarnessServer();
  const browser = await chromium.launch({ executablePath: CHROMIUM });
  const page = await browser.newPage();
  try {
    const w = await measureFrameWindows(page, server.url, server.setPage);
    const src = windowsSource(w);
    if (process.argv.includes("--check")) {
      const same = readFileSync(WINDOWS_FILE, "utf8") === src;
      console.log(same ? "PASS frame windows match the drawings" : "FAIL frameWindows.data.ts is out of date: run bun scripts/card-frame-windows.ts");
      if (!same) process.exitCode = 1;
    } else {
      writeFileSync(WINDOWS_FILE, src);
      for (const [id, v] of Object.entries(w)) console.log(id.padEnd(22), v.art.join(" "), "|", v.content.join(" "));
    }
  } finally {
    await browser.close();
    server.stop();
  }
}
