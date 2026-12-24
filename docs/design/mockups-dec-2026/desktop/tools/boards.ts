/**
 * Photographs each mockup game's real board mid-play (a mockup tool, not a check): the game's own Stage, played by a small
 * player, at the height the mockup gives it. bun docs/design/mockups-dec-2026/desktop/tools/boards.ts <type> <out> <WxH> [scale]
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { chromium, type Page } from "playwright";
import { CHROMIUM_PATHS } from "../../../../../scripts/theme-screens";
import { startHarnessServer } from "../../../../../scripts/shots/downhill-harness-server";
import { exampleFor } from "../../../../../scripts/shots/examples";
import { generatePuzzle } from "../../../../../src/lib/duel/generate.server";
import { withSeededRandom } from "../../../../../src/lib/duel/random";
import { splitPuzzle } from "../../../../../src/lib/duel/secrets";
import { snakeCol, snakeColsOf, snakeRow, snakeRowsOf } from "../../../../../src/lib/arcade/snake";

const [type, out, size, scale = "2"] = process.argv.slice(2) as [string, string, string, string?];
const [w, h] = size.split("x").map(Number) as [number, number];
const SEED = Number(process.env.SEED ?? 41);
const SECS = Number(process.env.SECS ?? 20);
mkdirSync(out, { recursive: true });
const PUZZLE = type === "wordsmith" || type === "tubes";
const full: any = process.env.EXAMPLE
  ? exampleFor(type as never)
  : withSeededRandom(SEED, () => generatePuzzle(type as never, { bankSeed: SEED }));
const { server, origin } = await startHarnessServer({
  name: `mock-${type}`,
  entry: "docs/design/mockups-dec-2026/desktop/tools/board-harness.tsx",
});
const browser = await chromium.launch({
  executablePath: CHROMIUM_PATHS.find((p) => p && existsSync(p))!,
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
const ctx = await browser.newContext({
  viewport: { width: w, height: h },
  deviceScaleFactor: Number(scale),
});
const page: Page = await ctx.newPage();
page.on("pageerror", (e) => console.log("page error:", e.message.slice(0, 300)));
if (!PUZZLE) await page.clock.install({ time: 1_700_000_000_000 });
const three = type === "minigolf" || type === "pool";
await page.addInitScript(
  ({ type, puzzle, three, words, sceneOnly }) => {
    (window as any).__play = { type, puzzle, words };
    if (sceneOnly) (window as any).__sceneOnly = true;
    if (three) {
      (window as any).__DUELZ_3D__ = [type];
      (window as any).__DUELZ_3D_FULL__ = true;
    }
  },
  {
    type,
    puzzle: splitPuzzle(full).pub ?? full,
    three,
    sceneOnly: !!process.env.SCENE_ONLY,
    words: (full.words ?? []).map((x: any) => x.word.toLowerCase()),
  },
);
await page.goto(`${origin}/mock-${type}.html`);
if (PUZZLE)
  await page.addStyleTag({
    content:
      "html,body,#root,#root>*,[data-game-region]{background:transparent!important}" +
      (process.env.CSS ?? ""),
  });
const READ = () => {
  const c = document.querySelector("canvas.puzzle-board") as any;
  const key = c && Object.keys(c).find((k) => k.startsWith("__reactFiber$"));
  for (let f = key ? c[key] : null; f; f = f.return)
    for (let m = f.memoizedState; m && typeof m === "object" && "next" in m; m = m.next) {
      const v = m.memoizedState?.current;
      if (
        v &&
        typeof v === "object" &&
        typeof v.tick === "number" &&
        ("rng" in v || "seed" in v || "plan" in v || "ended" in v)
      )
        return JSON.parse(JSON.stringify(v));
    }
  return null;
};
const state = () => page.evaluate(READ) as Promise<any>;
const tick = async (n = 1) => {
  for (let i = 0; i < n; i++) await page.clock.runFor(17);
};
const shot = async (name: string) => {
  await page.screenshot({ path: `${out}/${name}.png`, omitBackground: PUZZLE });
  const box = await page.evaluate(() => {
    const r = document
      .querySelector("canvas.puzzle-board,[data-game-stage] svg,[data-game-stage] > *")
      ?.getBoundingClientRect();
    return r && { x: r.x, y: r.y, w: r.width, h: r.height };
  });
  writeFileSync(
    `${out}/${name}.json`,
    JSON.stringify({
      box,
      hud: await page.evaluate(() => (window as any).__hud()),
      w,
      h,
      state: await page.evaluate(READ),
    }),
  );
  console.log(
    name,
    JSON.stringify(box),
    JSON.stringify(await page.evaluate(() => (window as any).__hud())),
  );
};
const deadline = Date.now() + Number(process.env.MAX ?? 45) * 1000;
if (PUZZLE) {
  await page.waitForTimeout(3500);
  if (type === "wordsmith") {
    const tap = async (word: string, enter: boolean) => {
      const used: number[] = [];
      for (const ch of word) {
        const i = (full.letters as string[]).findIndex(
          (l, k) => l.toLowerCase() === ch.toLowerCase() && !used.includes(k),
        );
        used.push(i);
        await page.click(`[data-wordsmith-tile="${i}"]`, { force: true });
        await page.waitForTimeout(150);
      }
      if (enter) {
        await page.getByRole("button", { name: "Enter" }).click();
        await page.waitForTimeout(1400);
      }
    };
    console.log(full.letters, full.words?.slice(0, 12));
    const ws = (full.words as { word: string }[]).filter((x) => x.word.length >= 5);
    await tap(ws[0]!.word, true).catch((e) => console.log(String(e).slice(0, 200)));
    await tap(ws[1]!.word, false).catch(() => undefined);
    await page.waitForTimeout(700);
  } else {
    const moves = String(full.solution)
      .split(",")
      .slice(0, Number(process.env.MOVES ?? 9));
    for (const m of moves) {
      const [a, b] = m.split(">");
      await page.click(`[data-flask="${a}"]`, { force: true });
      await page.waitForTimeout(250);
      await page.click(`[data-flask="${b}"]`, { force: true });
      await page.waitForTimeout(1100);
    }
  }
  await shot(type);
} else {
  await page.waitForSelector("canvas.puzzle-board", { timeout: 60_000 });
  for (let ahead = 200; ; ahead *= 4)
    try {
      await page.clock.pauseAt((await page.evaluate(() => Date.now())) + ahead);
      break;
    } catch (e) {
      if (ahead > 10_000) throw e;
    }
  if (three) {
    for (
      let i = 0;
      i < 80 && !(await page.evaluate(() => document.querySelector("[data-three-shown]") !== null));
      i++
    ) {
      if (i % 6 === 5) await page.clock.runFor(17);
      await page.waitForTimeout(300);
    }
    console.log(
      "3D",
      await page.evaluate(() => document.querySelector("[data-three-shown]") !== null),
    );
  }
  await tick(3);
  await shot(`${type}-start`);
  const box = await page.evaluate(() => {
    const r = document.querySelector("canvas.puzzle-board")!.getBoundingClientRect();
    return { x: r.x, y: r.y, w: r.width, h: r.height };
  });
  const best = -1;
  const at = (process.env.AT ?? "").split(",").filter(Boolean).map(Number);
  for (let n = 1; n < SECS * 60 && Date.now() < deadline; n++) {
    const s = await state();
    if (type === "snake" && s && n % 2 === 0) {
      const cols = snakeColsOf(s),
        rows = snakeRowsOf(s);
      const D = [
        [0, -1],
        [1, 0],
        [0, 1],
        [-1, 0],
      ] as const;
      const blocked = new Set<number>([
        ...s.body.slice(0, -1),
        ...(s.rocks ?? []),
        ...(s.showerWarn ?? []),
        s.rockWarn ?? -1,
        ...(s.warps ?? []),
      ]);
      const head = s.body[0],
        goal = s.gold >= 0 && s.gold !== undefined ? s.gold : s.pellet;
      const prev = new Map<number, [number, number]>();
      const q = [head];
      const seen = new Set([head]);
      while (q.length) {
        const c = q.shift()!;
        if (c === goal) break;
        for (let d = 0; d < 4; d++) {
          if (c === head && d === (s.dir + 2) % 4) continue;
          const x = snakeCol(c, cols) + D[d]![0],
            y = snakeRow(c, cols) + D[d]![1];
          if (x < 0 || y < 0 || x >= cols || y >= rows) continue;
          const k = y * cols + x;
          if (seen.has(k) || blocked.has(k)) continue;
          seen.add(k);
          prev.set(k, [c, d]);
          q.push(k);
        }
      }
      let k = goal,
        d = -1;
      while (prev.has(k)) {
        const p = prev.get(k)!;
        d = p[1];
        k = p[0];
      }
      if (d < 0)
        for (let e = 0; e < 4; e++) {
          const x = snakeCol(head, cols) + D[e]![0],
            y = snakeRow(head, cols) + D[e]![1];
          if (
            e !== (s.dir + 2) % 4 &&
            x >= 0 &&
            y >= 0 &&
            x < cols &&
            y < rows &&
            !blocked.has(y * cols + x)
          ) {
            d = e;
            break;
          }
        }
      if (d >= 0 && d !== s.nextDir)
        await page.keyboard.press(["ArrowUp", "ArrowRight", "ArrowDown", "ArrowLeft"][d]!);
    }
    if (type === "ricochet" && n % 28 === 0)
      await page.mouse.click(box.x + box.w / 2, box.y + box.h / 2);
    if (type === "minigolf" && s && n % 40 === 0) {
      if (n % 80) for (let i = 0; i < 6; i++) await page.keyboard.press("ArrowUp");
      else await page.keyboard.press("Space");
    }
    if (type === "pool" && s && n % 40 === 0) {
      if (n % 80) for (let i = 0; i < 8; i++) await page.keyboard.press("ArrowUp");
      else await page.keyboard.press("Space");
    }
    await tick();
    if (at.includes(n)) await shot(`${type}-${n}`);
    void best;
  }
  const s = await state();
  console.log(JSON.stringify(s)?.slice(0, 500));
  await shot(`${type}-end`);
}
await browser.close();
await server.close();
process.exit(0);
