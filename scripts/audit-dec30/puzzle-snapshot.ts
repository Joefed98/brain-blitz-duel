/**
 * Descriptive measurements for the Attention, Pattern and Logic audit. No pass/fail cutoffs.
 * bun scripts/audit-dec30/puzzle-snapshot.ts tightfit [other ids] [--desktop] [--level=hard] [--shots=/tmp/puzzle]
 * Optional --bundle=/tmp/harness from bun scripts/harness-bundle.ts --build=/tmp/harness.
 * The first live stage is a lower bound for games with a study or shuffle phase. See each game's note.
 */
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { chromium, type BrowserContext } from "playwright";
import { generatePuzzle } from "../../src/lib/duel/generate.server";
import { withSeededRandom } from "../../src/lib/duel/random";
import { splitPuzzle } from "../../src/lib/duel/secrets";
import type { PuzzleType } from "../../src/lib/duel/types";
import type { Level } from "../../src/lib/levels/levels";
import { FIXED_NOW } from "../fixed-clock";
import { serveHarness } from "../harness-bundle";
import { probeFrame } from "../puzzle-frame-lib";
import { startSafeAreaServer } from "../safe-area-server";
import { openThemeScreen, fixThemeClock } from "../theme-screens";

// This runs in the page. Count a clickable container only if its visible centre actually hits it
// or a descendant. Count text area as the union of clipped text rectangles, including numbers.
function snapshot() {
  const visible = (e: Element, b: DOMRect) => {
    let { left, right, top, bottom } = b;
    left = Math.max(left, 0);
    top = Math.max(0, top);
    right = Math.min(right, innerWidth);
    bottom = Math.min(bottom, innerHeight);
    for (let n: Element | null = e; n; n = n.parentElement) {
      const s = getComputedStyle(n);
      if (
        s.visibility === "hidden" ||
        s.display === "none" ||
        Number(s.opacity) < 0.05 ||
        n.hasAttribute("inert") ||
        n.matches(".sr-only")
      )
        return;
      if (s.overflowX !== "visible" || s.overflowY !== "visible") {
        const c = n.getBoundingClientRect();
        if (s.overflowX !== "visible") {
          left = Math.max(left, c.left);
          right = Math.min(right, c.right);
        }
        if (s.overflowY !== "visible") {
          top = Math.max(top, c.top);
          bottom = Math.min(bottom, c.bottom);
        }
      }
    }
    if (right - left > 1 && bottom - top > 1)
      return {
        x: (left + right) / 2,
        y: (top + bottom) / 2,
        w: right - left,
        h: bottom - top,
        left,
        right,
        top,
        bottom,
      };
    return undefined;
  };
  const hits = [],
    texts = [],
    cut = [],
    mask = new Uint8Array(innerWidth * innerHeight);
  for (const el of document.body.querySelectorAll<HTMLElement>("*")) {
    const react = Object.keys(el).find((k) => k.startsWith("__reactProps$"));
    const h = react ? (el as unknown as Record<string, Record<string, unknown>>)[react] : undefined;
    if (
      el.matches(":disabled,[aria-disabled=true]") ||
      (!el.matches(
        "button,a[href],input,select,textarea,summary,[role=button],[role=tab],[role=switch]",
      ) &&
        !h?.["onClick"] &&
        !h?.["onPointerDown"] &&
        !h?.["onTouchStart"])
    )
      continue;
    const v = visible(el, el.getBoundingClientRect());
    if (!v || !el.contains(document.elementFromPoint(v.x, v.y))) continue;
    const name = (
      el.getAttribute("aria-label") ||
      el.textContent ||
      el.getAttribute("class") ||
      el.tagName
    )
      .trim()
      .slice(0, 45);
    hits.push({
      tag: el.tagName,
      name,
      x: Math.round(v.x),
      y: Math.round(v.y),
      w: Math.round(v.w),
      h: Math.round(v.h),
    });
  }
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let n: Node | null;
  while ((n = walker.nextNode())) {
    const el = n.parentElement!;
    if (!el || !n.textContent?.trim() || el.matches("script,style,noscript")) continue;
    const r = document.createRange();
    r.selectNode(n);
    let added = false;
    for (const b of r.getClientRects()) {
      const v = visible(el, b);
      if (!v) continue;
      if (!added) texts.push(n.textContent.trim());
      added = true;
      for (let y = Math.round(v.top); y < Math.round(v.bottom); y++)
        mask.fill(1, y * innerWidth + Math.round(v.left), y * innerWidth + Math.round(v.right));
      if (
        b.width - v.w > 3 ||
        b.height - v.h > 4 ||
        getComputedStyle(el).textOverflow === "ellipsis"
      )
        cut.push([
          n.textContent.trim().slice(0, 40),
          Math.round(b.width - v.w),
          Math.round(b.height - v.h),
        ]);
    }
  }
  const text = texts.join(" ");
  const rect = (selector: string) => {
    const b = document.querySelector(selector)?.getBoundingClientRect();
    return b ? [b.x, b.y, b.width, b.height].map((x) => Math.round(x * 10) / 10) : null;
  };
  const words = text.match(/[A-Za-zÀ-ž]+(?:['’\-][A-Za-zÀ-ž]+)*/g)?.length ?? 0;
  const numbers = text.match(/\d+(?:[,.]\d+)*/g)?.length ?? 0;
  const area = +((100 * mask.reduce((a, b) => a + b, 0)) / mask.length).toFixed(2);
  return {
    text,
    words,
    numbers,
    area,
    cut,
    hits,
    arena: rect("[data-game-stage] [data-game-arena]"),
    stage: rect("[data-game-stage]"),
    board: rect("[data-game-stage] .puzzle-board"),
  };
}
const args = process.argv.slice(2);
const opt = (name: string) =>
  args
    .find((a) => a.startsWith("--" + name + "="))
    ?.split("=")
    .slice(1)
    .join("=");
const ids = args.filter((a) => !a.startsWith("--")) as PuzzleType[];
if (!ids.length) throw Error("Name at least one game");
const level = (opt("level") ?? "normal") as Level;
const seed = Number(opt("seed") ?? 41);
const desktop = args.includes("--desktop");
const shots = opt("shots");
if (shots) mkdirSync(shots, { recursive: true });
const bundled = opt("bundle");
const b = bundled ? serveHarness(bundled) : null;
const server = b
  ? { origin: b.originFor("puzzprobe"), close: () => b.stop() }
  : await startSafeAreaServer({ cacheDir: "node_modules/.vite-puzzprobe", buildId: "puzzprobe" });
fixThemeClock();
const browser = await chromium.launch({
  executablePath: process.env["PLAYWRIGHT_CHROMIUM"] ?? "/usr/bin/chromium",
});
const sizes = desktop
  ? ([
      [1440, 900],
      [1280, 800],
    ] as const)
  : ([
      [390, 844],
      [375, 667],
    ] as const);
const [w, h] = sizes[0];
try {
  for (const game of ids) {
    const { pub } = splitPuzzle(
      withSeededRandom(seed, () => generatePuzzle(game, { bankSeed: seed, level })),
    );
    const errors: string[] = [];
    let ctx: BrowserContext | undefined;
    try {
      const { page } = await openThemeScreen(
        browser,
        server.origin,
        { name: game, mode: "practice", search: { page: game }, plain: true, waitMs: 250 },
        { name: w + "x" + h, w, h, scale: 1, desktop },
        async (context) => {
          ctx = context;
          await context.clock.install({ time: FIXED_NOW });
          context.on("page", (p) => {
            p.on("pageerror", (e) => errors.push(e.message));
            p.on("response", (r) => {
              if (r.status() >= 400) errors.push(r.status() + " " + r.url());
            });
          });
          await context.addInitScript(
            ([g, deal, lv]) => {
              if (location.protocol === "http:")
                localStorage.setItem(
                  "duelz-levels:v1",
                  JSON.stringify({ catalogue: lv, games: { [g]: lv } }),
                );
              let current: unknown;
              Object.defineProperty(window, "__harness", {
                configurable: true,
                get: () => current,
                set: (v) => {
                  current = v;
                  if (v?.puzzles) v.puzzles[g] = deal;
                },
              });
            },
            [game, pub, level] as const,
          );
        },
      );
      const play = page.locator("[data-game-page-play]").first();
      await play.waitFor();
      await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 2000);
      await page.evaluate(() => {
        const win = window as Window & { __start?: number };
        document.addEventListener(
          "click",
          () => {
            const began = performance.now();
            const frame = () => {
              const stage = [...document.querySelectorAll("[data-game-stage]")].find(
                (e) =>
                  !e.closest("[data-start-hold],[data-countdown-preview],.round-intro,[inert]"),
              );
              if (
                stage &&
                !stage.querySelector("[data-game-loading]") &&
                !document.querySelector("[data-start-hold]") &&
                stage.getBoundingClientRect().height > 0 &&
                stage.childElementCount !== 0
              ) {
                win.__start = performance.now() - began;
              } else requestAnimationFrame(frame);
            };
            requestAnimationFrame(frame);
          },
          { capture: true, once: true },
        );
      });
      if (desktop) await play.click();
      else await play.tap();
      const elapsed = () => page.evaluate(() => (window as Window & { __start?: number }).__start);
      for (let i = 0; i < 160 && !(await elapsed()); i++)
        await page.clock.runFor(i < 7 ? 350 : 100);
      const start = await elapsed();
      if (start === undefined) throw Error(game + " did not reach a live stage");
      await page.clock.runFor(900);
      const layouts = [];
      for (const [i, [width, height]] of sizes.entries()) {
        if (i) {
          await page.setViewportSize({ width, height });
          await page.clock.runFor(200);
        }
        layouts.push({
          width,
          height,
          ...(await page.evaluate(snapshot)),
          frame: await page.evaluate(probeFrame),
        });
        if (shots)
          await page.screenshot({ path: join(shots, game + "-" + level + "-" + width + ".png") });
      }
      console.log(
        JSON.stringify({ game, level, seed, desktop, startMs: Math.round(start), layouts, errors }),
      );
    } finally {
      await ctx?.close();
    }
  }
} finally {
  await browser.close();
  await server.close();
}
