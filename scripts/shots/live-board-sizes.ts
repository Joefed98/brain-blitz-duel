/**
 * Every active puzzle's live board size (boardBox, the box the tray hugs) at 414×896 and 375×667, on the check harness
 * (practice, the game's deal at seed 41, no Supabase), so two trees can be compared where frame-probe's real-server deal
 * can't run (no sign-in in a cloud container). A tool, not a check:
 *
 *   bun scripts/shots/live-board-sizes.ts --json=<file>                      (in each tree: base, then this one)
 *   bun scripts/shots/live-board-sizes.ts --compare=<base json> --json=<this tree's json>
 *
 * --compare fails unless every board is at least the base's width and height (0.5 px).
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import type { Browser } from "playwright";

import { ACTIVE_PUZZLE_TYPES, puzzleInfo } from "../../src/lib/duel/catalogue";
import { generatePuzzle } from "../../src/lib/duel/generate.server";
import { withSeededRandom } from "../../src/lib/duel/random";
import { splitPuzzle } from "../../src/lib/duel/secrets";
import { startSafeAreaServer } from "../safe-area-server";
import { CHROMIUM_PATHS, fixThemeClock, openThemeScreen } from "../theme-screens";

const args = process.argv.slice(2);
const opt = (name: string) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
type Sizes = Record<string, { w: number; h: number } | string>;

const compare = opt("compare");
if (compare && opt("json") && existsSync(opt("json")!)) {
  const base = JSON.parse(readFileSync(compare, "utf8")) as Sizes;
  const now = JSON.parse(readFileSync(opt("json")!, "utf8")) as Sizes;
  const fails: string[] = [];
  let n = 0;
  for (const [k, b] of Object.entries(base)) {
    const a = now[k];
    if (typeof b === "string") continue;
    if (!a || typeof a === "string") {
      fails.push(`${k}: not measured (${a ?? "missing"})`);
      continue;
    }
    n++;
    if (a.w < b.w - 0.5 || a.h < b.h - 0.5) fails.push(`${k}: ${a.w}×${a.h}, base ${b.w}×${b.h}`);
  }
  for (const f of fails) console.log(`  ${f}`);
  console.log(fails.length ? `FAIL: live-board-sizes: ${fails.length} board(s) smaller or missing` : `PASS: live-board-sizes: ${n} boards at least the base's size`);
  process.exit(fails.length ? 1 : 0);
}

const types = ACTIVE_PUZZLE_TYPES.filter((t) => puzzleInfo(t).category !== "arcade" && (!args.filter((a) => !a.startsWith("--")).length || args.includes(t)));
const SIZES: [number, number][] = [
  [414, 896],
  [375, 667],
];
const CHROMIUM = CHROMIUM_PATHS.find((p): p is string => Boolean(p && existsSync(p)));
if (!CHROMIUM) throw new Error("no Chromium");
const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-board-sizes", buildId: "board-sizes" });
fixThemeClock();
const { chromium } = await import("playwright");
const browser: Browser = await chromium.launch({ executablePath: CHROMIUM });
const out: Sizes = {};
for (const game of types) {
  const [w0, h0] = SIZES[0]!;
  try {
    const pub = splitPuzzle(withSeededRandom(41, () => generatePuzzle(game))).pub;
    const { context, page } = await openThemeScreen(
      browser,
      server.origin,
      {
        name: game,
        mode: "practice",
        search: { page: game },
        plain: true,
        go: async (p) => {
          await p.locator("[data-game-page-play]").first().click({ timeout: 30_000 });
          await p.locator("[data-game-stage]").waitFor({ timeout: 30_000 });
          await p.locator("[data-game-tray][data-placed]").waitFor({ state: "attached", timeout: 30_000 }).catch(() => undefined);
          await p.waitForTimeout(1500);
        },
      },
      { name: `${w0}x${h0}`, w: w0, h: h0, scale: 1 },
      async (ctx) => {
        await ctx.addInitScript(
          ([g, p]) => {
            let held: { puzzles?: Record<string, unknown> } | undefined;
            Object.defineProperty(window, "__harness", {
              configurable: true,
              get: () => held,
              set: (v) => {
                held = v;
                if (held?.puzzles) held.puzzles[g as string] = p;
              },
            });
          },
          [game, pub] as const,
        );
      },
    );
    for (const [w, h] of SIZES) {
      if (w !== w0 || h !== h0) {
        await page.setViewportSize({ width: w, height: h });
        await page.waitForTimeout(800);
      }
      // What the arena draws: the union of its visible leaves, its status pills aside (the frame's slot carries them) (boardBox's own reading in spirit, the same in both trees).
      const box = await page.evaluate(() => {
        const arena = document.querySelector("[data-game-stage] [data-game-arena]");
        if (!arena) return null;
        const rs = [...arena.querySelectorAll("*")]
          .filter((el) => (el.children.length === 0 || el.matches("canvas, svg, button, img")) && !el.closest("svg *") && !el.closest("[data-hud-pills]"))
          .filter((el) => {
            const s = getComputedStyle(el);
            return s.display !== "none" && s.visibility !== "hidden";
          })
          .map((el) => el.getBoundingClientRect())
          .filter((r) => r.width > 0 && r.height > 0);
        if (!rs.length) return null;
        const w = Math.max(...rs.map((r) => r.right)) - Math.min(...rs.map((r) => r.left));
        const h = Math.max(...rs.map((r) => r.bottom)) - Math.min(...rs.map((r) => r.top));
        return { w: Math.round(w * 10) / 10, h: Math.round(h * 10) / 10 };
      });
      out[`${game} ${w}x${h}`] = box ?? "no board";
    }
    await context.close();
    console.log(game);
  } catch (e) {
    out[`${game}`] = `harness: ${String((e as Error).message).split("\n")[0]}`;
  }
}
await browser.close();
await server.close();
writeFileSync(opt("json") ?? "live-board-sizes.json", JSON.stringify(out, null, 1));
process.exit(0);
