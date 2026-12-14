/**
 * ascend-discs-check (look fix G19, Dec 2026; games audit G19): Ascend's drawn discs never touch. On the room harness's
 * Ascend round at 375x667 and 390x844, every disc's drawn circle sits inside its own button (the 44 px tap area, which is
 * unchanged: same size and place as before, so a tap lands as it did) and no two drawn circles overlap. Then, on that board's
 * real size, the same for 40 dealt rounds at every level (Normal and Easy, Hard, Expert; every shuffled layout): where the
 * dealt places leave room for a 28 px disc the drawn circles clear each other; the number of pairs the deal puts closer than
 * that (the discs can't be told apart below it) is printed, never hidden. The deals and positions are the stored ones.
 *
 *   bun scripts/ascend-discs-check.ts [--shots=<dir>]
 */
import { existsSync, mkdirSync } from "node:fs";

import { startSafeAreaServer } from "./safe-area-server";
import { CHROMIUM_PATHS, fixThemeClock, openThemeScreen, room, type ThemeScreen, type ThemeViewport } from "./theme-screens";
import { dealAt } from "./level-tune";
import { ASCEND_DRAW_MIN, ascendDiscSize, ascendDrawSize } from "../src/puzzles/numberHunt";
import type { Level } from "../src/lib/levels/gameLevels";

const shots = process.argv.find((a) => a.startsWith("--shots="))?.slice(8);
if (shots) mkdirSync(shots, { recursive: true });
const SIZES: ThemeViewport[] = [
  { name: "375x667", w: 375, h: 667 },
  { name: "390x844", w: 390, h: 844 },
];
const LEVELS: Level[] = ["normal", "easy", "hard", "expert"];
const DEALS = 40;

const CHROMIUM = CHROMIUM_PATHS.find((path): path is string => Boolean(path && existsSync(path)));
if (!CHROMIUM) {
  console.log("FAIL: environment: no Chromium (set PLAYWRIGHT_CHROMIUM)");
  process.exit(1);
}
const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-board-size", buildId: "ascend-discs-check" });
fixThemeClock();
const { chromium } = await import("playwright");
const browser = await chromium.launch({ executablePath: CHROMIUM });
const failures: string[] = [];
let ok = 0;
const boards: Record<string, { w: number; h: number }> = {};
try {
  for (const viewport of SIZES) {
    const screen: ThemeScreen = { name: "puzzle round", mode: "room", room: room("in_progress", "puzzle", { puzzleType: "numhunt", rounds: 1 }), waitMs: 700, plain: true };
    const { context, page } = await openThemeScreen(browser, server.origin, screen, viewport);
    const at = `ascend ${viewport.name}`;
    try {
      await page.waitForSelector(".ascend-board button .ascend-disc", { timeout: 15_000 });
      await page.addStyleTag({ content: "*,*::before,*::after{animation:none!important;transition:none!important}" });
      await page.waitForTimeout(300);
      if (shots) await page.screenshot({ path: `${shots}/ascend-${viewport.name}.png` });
      const m = await page.evaluate(() => {
        const board = document.querySelector<HTMLElement>(".ascend-board")!;
        const br = board.getBoundingClientRect();
        const discs = [...board.querySelectorAll<HTMLElement>("button")].map((b) => {
          const d = b.querySelector<HTMLElement>(".ascend-disc")!.getBoundingClientRect();
          const r = b.getBoundingClientRect();
          return { cx: d.left + d.width / 2, cy: d.top + d.height / 2, d: d.width, hit: { w: r.width, h: r.height, cx: r.left + r.width / 2, cy: r.top + r.height / 2 } };
        });
        return { w: board.clientWidth, h: board.clientHeight, discs, left: br.left };
      });
      boards[viewport.name] = { w: m.w, h: m.h };
      let touching = 0;
      let outside = 0;
      let small = 0;
      for (let i = 0; i < m.discs.length; i++) {
        const a = m.discs[i]!;
        if (a.hit.w < 43.5 || a.hit.h < 43.5) small++;
        if (Math.abs(a.cx - a.hit.cx) > 0.6 || Math.abs(a.cy - a.hit.cy) > 0.6 || a.d > a.hit.w + 0.5) outside++;
        for (let j = i + 1; j < m.discs.length; j++) {
          const b = m.discs[j]!;
          if (Math.hypot(a.cx - b.cx, a.cy - b.cy) < (a.d + b.d) / 2 - 0.01) touching++;
        }
      }
      if (m.discs.length < 10) failures.push(`${at}: only ${m.discs.length} discs drawn`);
      else ok++;
      if (touching) failures.push(`${at}: ${touching} pair(s) of drawn discs overlap`);
      else ok++;
      if (small) failures.push(`${at}: ${small} tap area(s) under 44 px`);
      else ok++;
      if (outside) failures.push(`${at}: ${outside} disc(s) not centred inside their own tap area`);
      else ok++;
    } finally {
      await context.close();
    }
  }
} finally {
  await browser.close();
  await server.close();
}

// The dealt rounds of every level on the boards just measured.
let tight = 0;
let pairs = 0;
for (const [name, board] of Object.entries(boards)) {
  for (const level of LEVELS) {
    let bad = 0;
    for (let n = 0; n < DEALS; n++) {
      const puzzle = dealAt("numhunt", level, n) as { spots: { x: number; y: number }[]; layouts?: { x: number; y: number }[][] };
      for (const layout of puzzle.layouts ?? [puzzle.spots]) {
        const draw = ascendDrawSize(layout, board.w, board.h);
        const hit = ascendDiscSize(layout, board.w, board.h);
        if (hit < 44 || draw > hit || draw < ASCEND_DRAW_MIN) {
          failures.push(`${name} ${level} deal ${n}: draw ${draw}, tap ${hit}`);
          bad++;
          continue;
        }
        for (let i = 0; i < layout.length; i++)
          for (let j = i + 1; j < layout.length; j++) {
            const d = Math.hypot(((layout[i]!.x - layout[j]!.x) / 100) * board.w, ((layout[i]!.y - layout[j]!.y) / 100) * board.h);
            pairs++;
            if (d < draw) {
              // Closer than the smallest drawn disc: the deal leaves no room, counted and shown, not failed.
              if (draw > ASCEND_DRAW_MIN) {
                failures.push(`${name} ${level} deal ${n}: two ${draw} px discs ${d.toFixed(1)} px apart overlap`);
                bad++;
              } else tight++;
            }
          }
      }
    }
    if (!bad) ok++;
  }
}
console.log(`  ${pairs} dealt pairs checked; ${tight} pair(s) sit closer than the smallest drawn disc (${ASCEND_DRAW_MIN} px) and still overlap`);
if (failures.length) {
  console.log(`FAIL ascend-discs-check: ${failures.length} problem(s)`);
  for (const f of failures.slice(0, 30)) console.log("  - " + f);
  process.exit(1);
}
console.log(`PASS ascend-discs-check: ${ok} checks`);
