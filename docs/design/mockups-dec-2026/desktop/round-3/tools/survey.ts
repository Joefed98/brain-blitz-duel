/**
 * Photographs any game's real board with its own Stage and records the board's shape (a mockup tool, not a check).
 *   bun docs/design/mockups-dec-2026/desktop/round-3/tools/survey.ts <out> <WxH> <type,…|all> [scale]
 *   PART=k/n takes a part of the list; TICKS=n runs an arcade game on by n ticks; KEYS="Space:40,ArrowUp:10" presses a key every n ticks.
 *   BOARD=1 plays it to mid-round with the screenshot tool's own driver, sizes the page to the board's shape and saves only the board
 *   (transparent behind a puzzle). WxH's height is then the board's height; the width follows the game.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";
import { CHROMIUM_PATHS } from "../../../../../../scripts/theme-screens";
import { startHarnessServer } from "../../../../../../scripts/shots/downhill-harness-server";
import { generatePuzzle } from "../../../../../../src/lib/duel/generate.server";
import { withSeededRandom } from "../../../../../../src/lib/duel/random";
import {
  PUZZLE_TYPES,
  isRetired,
  puzzleInfo,
  usesArcadeClock,
} from "../../../../../../src/lib/duel/catalogue";
import { DRIVERS } from "../../../../../../scripts/shots/drivers";
import { splitPuzzle } from "../../../../../../src/lib/duel/secrets";

const [out, size, list, scale = "1"] = process.argv.slice(2) as [string, string, string, string?];
const [w, h] = size.split("x").map(Number) as [number, number];
const [k, n] = (process.env.PART ?? "1/1").split("/").map(Number) as [number, number];
const isArcade = (t: (typeof PUZZLE_TYPES)[number]) =>
  puzzleInfo(t).category === "arcade" || usesArcadeClock(t);
const live = PUZZLE_TYPES.filter((t) => !isRetired(t));
const types = (
  list === "all"
    ? live
    : list === "arcade" || list === "puzzles"
      ? live.filter((t) => isArcade(t) === (list === "arcade"))
      : (list.split(",") as typeof live)
).filter((_, i) => i % n === k - 1);
const SEED = Number(process.env.SEED ?? 41);
const BOARD = !!process.env.BOARD;
/** The arcade worlds' own shapes, from an earlier survey (SHAPES=<folder of its .json files>). */
const shape = (t: string): number | null => {
  const f = `${process.env.SHAPES}/${t}.json`;
  const v = existsSync(f) ? (JSON.parse(readFileSync(f, "utf8")).world as number[] | null) : null;
  return v?.[0] ? v[0]! / v[1]! : null;
};
const TICKS = Number(process.env.TICKS ?? 150);
const press = (process.env.KEYS ?? "")
  .split(",")
  .filter(Boolean)
  .map((x) => [x.split(":")[0]!, Number(x.split(":")[1])] as const);
mkdirSync(out, { recursive: true });
const { server, origin } = await startHarnessServer({
  name: `survey-${size}-${k}`,
  entry: "docs/design/mockups-dec-2026/desktop/round-3/tools/survey-page.tsx",
});
const browser = await chromium.launch({
  executablePath: CHROMIUM_PATHS.find((p) => p && existsSync(p))!,
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
for (const type of types) {
  const t0 = Date.now();
  const arcade = isArcade(type);
  const width = BOARD && arcade && shape(type) ? Math.round(shape(type)! * h) : w;
  const ctx = await browser.newContext({
    viewport: { width, height: arcade && BOARD ? h + 20 : h },
    deviceScaleFactor: Number(scale),
  });
  const page = await ctx.newPage();
  const errs: string[] = [];
  page.on("pageerror", (e) => errs.push(e.message.slice(0, 120)));
  try {
    const full: any = withSeededRandom(SEED, () => generatePuzzle(type, { bankSeed: SEED }));
    const driver = BOARD && type !== "tilegrid" ? DRIVERS[type] : undefined;
    if (arcade) await page.clock.install({ time: 1_700_000_000_000 });
    await page.addInitScript(
      ({ type, puzzle, arcade, words, only, seed, audit }) => {
        const g = window as any;
        g.__play = { type, puzzle, arcade, words, seed };
        if (audit) g.__DUELZ_AUDIT_INPUT__ = audit;
        g.__DUELZ_3D__ = [type];
        g.__DUELZ_3D_FULL__ = true;
        if (only) g.__sceneOnly = true;
      },
      {
        type,
        puzzle: (splitPuzzle(full).pub ?? full) as any,
        arcade,
        words: (full.words ?? []).map((x: any) => String(x.word ?? x).toLowerCase()),
        only: !!process.env.SCENE_ONLY,
        seed: (driver?.seedMid?.(full) ?? null) as any,
        audit: (driver?.audit?.(full, "mid") ?? null) as any,
      },
    );
    await page.goto(`${origin}/survey-${size}-${k}.html`);
    let three = false;
    if (arcade) {
      await page.waitForSelector("canvas", { timeout: 30_000 }).catch(() => undefined);
      for (let i = 0; i < 24; i++) {
        three = await page.evaluate(() => document.querySelector("[data-three-shown]") !== null);
        if (three) break;
        await page.clock.runFor(17);
        await page.waitForTimeout(150);
      }
      const end = Date.now() + 25_000;
      for (let i = 0; i < TICKS && Date.now() < end; i++) {
        for (const [key, every] of press) if (i % every === 5) await page.keyboard.press(key);
        await page.clock.runFor(17);
      }
    } else {
      if (BOARD)
        await page.addStyleTag({
          content: "html,body,#root,#root>*,[data-game-region]{background:transparent!important}",
        });
      await page.waitForTimeout(3000);
      await driver
        ?.partial?.({ page, puzzle: full, wait: (ms: number) => page.waitForTimeout(ms) })
        .catch((e) => errs.push(`driver: ${String(e).slice(0, 100)}`));
      if (type === "tilegrid") {
        // The first words of the proof grid, laid by hand (the driver predates the tray's new look).
        const grid = (full.solution as (string | null)[]).map((c) =>
          (c ?? "").trim().replace(".", ""),
        );
        for (const [cell, letter] of [...grid.entries()]
          .filter(([, c]) => c)
          .filter(([at], i, all) => at === all[0]![0] + i)) {
          const i = await page.evaluate(
            (l) =>
              [...document.querySelectorAll("[data-tg-loose]")]
                .find((e) => e.textContent!.trim().startsWith(l))
                ?.getAttribute("data-tg-loose"),
            letter,
          );
          if (!i) continue;
          await page.locator(`[data-tg-loose="${i}"]`).click({ force: true, timeout: 2000 });
          await page.locator(`[data-tg-cell="${cell}"]`).click({ force: true, timeout: 2000 });
        }
      }
      await page.waitForTimeout(900);
    }
    const box =
      BOARD && arcade
        ? await page.evaluate(() => {
            const b = document.querySelector("[data-game-arena]")?.getBoundingClientRect();
            return b && b.width > 9 ? { x: b.x, y: b.y, width: b.width, height: b.height } : null;
          })
        : null;
    await page.screenshot({
      path: `${out}/${type}.png`,
      omitBackground: BOARD && !arcade,
      ...(box ? { clip: box } : {}),
    });
    const m = await page.evaluate(() => {
      const r = (e: Element | null) => {
        const b = e?.getBoundingClientRect();
        return b && { x: b.x, y: b.y, w: b.width, h: b.height };
      };
      const stage = document.querySelector("[data-game-stage]")!;
      let x0 = 1e9,
        y0 = 1e9,
        x1 = -1e9,
        y1 = -1e9;
      for (const e of stage.querySelectorAll("button,canvas,svg,img,[data-cell]")) {
        const b = e.getBoundingClientRect();
        if (b.width < 4 || b.height < 4 || b.width >= innerWidth) continue;
        x0 = Math.min(x0, b.left);
        y0 = Math.min(y0, b.top);
        x1 = Math.max(x1, b.right);
        y1 = Math.max(y1, b.bottom);
      }
      return {
        world: (() => {
          const a = document.querySelector<HTMLElement>("[data-game-arena]");
          const s = a && getComputedStyle(a);
          return (
            s && [s.getPropertyValue("--arena-w"), s.getPropertyValue("--arena-h")].map(Number)
          );
        })(),
        fill: !!document.querySelector("[data-arena-fill],[data-retro-view]"),
        arena: r(document.querySelector("[data-game-arena]")),
        canvas: r(document.querySelector("canvas.puzzle-board")),
        used: { x: x0, y: y0, w: x1 - x0, h: y1 - y0 },
        wide: [...document.querySelectorAll("canvas")].map((c) => r(c)!.w),
      };
    });
    writeFileSync(`${out}/${type}.json`, JSON.stringify({ type, arcade, three, errs, ...m }));
    console.log(
      type,
      three ? "3D" : "",
      JSON.stringify([m.world, m.fill, m.arena?.w ?? m.canvas?.w, m.arena?.h ?? m.canvas?.h]),
      errs[0] ?? "",
      `${((Date.now() - t0) / 1000).toFixed(0)}s`,
    );
  } catch (e) {
    console.log("FAILED", type, String(e).slice(0, 160));
  }
  await ctx.close();
}
await browser.close();
await server.close();
process.exit(0);
