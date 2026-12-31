/**
 * One local practice opening from Play. Timings are real elapsed milliseconds in the
 * bundled harness, with an in-memory deal and no network, from the click event to
 * practiceStartFn (the practice gate opening). A game can add an input delay of its
 * own. See the game note for that and for waits once play is under way.
 *
 * bun scripts/audit/perfect/opening.ts <game> --out=.shots/measure [--bundle=...] [--level=normal] [--desktop]
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";
import { ensureHarness, serveHarness } from "../../harness-bundle";
import { openThemeScreen } from "../../theme-screens";
import { generatePuzzle } from "../../../src/lib/duel/generate.server";
import { splitPuzzle } from "../../../src/lib/duel/secrets";
import { withSeededRandom } from "../../../src/lib/duel/random";
import { isPlayable, puzzleInfo } from "../../../src/lib/duel/catalogue";
import { levelsOf } from "../../../src/lib/levels/gameLevels";
import type { PuzzleData, PuzzleType } from "../../../src/lib/duel/types";
import type { Level } from "../../../src/lib/levels/levels";

/** A frame by sections 4 and 6 of docs/audit-dec30/measurements.md. Canvas and SVG-only
 * controls do not count as separate hits. Include visible SVG text, skip hidden verbiage. */
export function sampleFrame() {
  const { innerWidth: w, innerHeight: h } = window;
  const mask = new Uint8Array(w * h);
  const texts: string[] = [],
    hits: string[] = [],
    clipped: string[] = [],
    small: { text: string; px: number }[] = [],
    ellipsis: string[] = [];
  function visible(el: Element, r: DOMRect, interactive = false) {
    let x = Math.max(0, r.left),
      y = Math.max(0, r.top),
      endX = Math.min(w, r.right),
      endY = Math.min(h, r.bottom);
    let alpha = 1;
    for (let p: Element | null = el; p; p = p.parentElement) {
      const css = getComputedStyle(p);
      if (css.display === "none" || css.visibility === "hidden" || (interactive && p.hasAttribute("inert"))) return;
      alpha *= Number(css.opacity);
      if (alpha < 0.05) return;
      const box = p.getBoundingClientRect();
      if (css.overflowX !== "visible") {
        x = Math.max(x, box.left);
        endX = Math.min(endX, box.right);
      }
      if (css.overflowY !== "visible") {
        y = Math.max(y, box.top);
        endY = Math.min(endY, box.bottom);
      }
    }
    if (endX - x <= 1 || endY - y <= 1) return;
    return { x, y, endX, endY };
  }
  for (const el of document.body.querySelectorAll<HTMLElement>("*")) {
    if (!(el instanceof HTMLElement) || el.matches(":disabled,[aria-disabled=true]")) continue;
    const key = Object.keys(el).find((k) => k.startsWith("__reactProps$"));
    const props = key ? (el as any)[key] : null;
    if (
      !el.matches("button,a[href],input,textarea,select,summary,[role=button],[role=tab],[role=switch]") &&
      !props?.onClick &&
      !props?.onPointerDown &&
      !props?.onTouchStart
    )
      continue;
    const b = visible(el, el.getBoundingClientRect(), true);
    if (!b || !el.contains(document.elementFromPoint((b.x + b.endX) / 2, (b.y + b.endY) / 2))) continue;
    hits.push(el.getAttribute("aria-label") || el.innerText?.trim().slice(0, 50) || el.className || el.tagName);
  }
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    const s = n.textContent?.trim().replace(/\s+/g, " ");
    if (!s || !n.parentElement || n.parentElement.closest("script,style,noscript,defs,title,desc")) continue;
    const range = document.createRange();
    range.selectNodeContents(n);
    let seen = false;
    for (const r of range.getClientRects()) {
      const b = visible(n.parentElement, r);
      if (!b) continue;
      seen = true;
      const [l, t, right, bottom] = [b.x, b.y, b.endX, b.endY].map(Math.round);
      for (let row = t!; row < bottom!; row++) mask.fill(1, row * w + l!, row * w + right!);
      if ((r.width - (b.endX - b.x) > 2.1 || r.height - (b.endY - b.y) > 3) && r.width > 10) clipped.push(s);
    }
    if (!seen) continue;
    texts.push(s);
    const el = n.parentElement;
    const css = getComputedStyle(el);
    // A warning list for visual inspection. An SVG's font size is in its
    // own coordinates, so include its actual scale on screen.
    let size = parseFloat(css.fontSize);
    if (el instanceof SVGGraphicsElement) {
      const transform = el.getScreenCTM();
      if (transform) size *= Math.hypot(transform.c, transform.d);
    }
    if (size < 12) small.push({ text: s, px: Math.round(size * 10) / 10 });
    if (/…|\.\.\./.test(s) || (css.textOverflow === "ellipsis" && el.scrollWidth > el.clientWidth))
      ellipsis.push(s);
  }
  const text = texts.join(" ");
  const rect = (el: Element | null) => {
    if (!el) return null;
    const b = el.getBoundingClientRect();
    return [b.x, b.y, b.width, b.height].map((x) => Math.round(x * 10) / 10);
  };
  const stage = document.querySelector("[data-game-stage]");
  const board = stage?.querySelector("[data-game-arena]") ?? null;
  const arenas = [...(stage?.querySelectorAll("[data-game-arena],canvas,svg[role=img],[data-game-controls]") ?? [])].map((el) => [
    el.localName,
    el.getAttribute("class"),
    rect(el),
  ]);
  return {
    w,
    h,
    hits,
    text,
    words: text.match(/[A-Za-z]+(?:[’'-][A-Za-z]+)*/g)?.length ?? 0,
    numbers: text.match(/\d+(?:[.,]\d+)*/g)?.length ?? 0,
    area: +((100 * mask.reduce((a, b) => a + b, 0)) / (w * h)).toFixed(2),
    clipped,
    small,
    ellipsis,
    board: rect(board),
    arenas,
  };
}

export async function openPractice(
  browser: import("playwright").Browser,
  origin: string,
  game: PuzzleType,
  level: Level,
  width: number,
  height: number,
  seed = 41030,
  deal?: PuzzleData,
  stepped = false,
) {
  const full = deal ?? withSeededRandom(seed, () => generatePuzzle(game, { bankSeed: seed, level }));
  const { pub } = splitPuzzle(full);
  const errors: string[] = [];
  const { page, context } = await openThemeScreen(
    browser,
    origin,
    { name: game, mode: "practice", search: { page: game }, plain: true, waitMs: 0, records: false },
    { name: width + "x" + height, w: width, h: height, scale: 1, desktop: width >= 900 },
    async (c) => {
      if (stepped) await c.clock.install({ time: Date.now() });
      c.on("page", (p) => p.on("pageerror", (e) => errors.push(e.message)));
      await c.addInitScript(
        ({ level }) => {
          if (location.protocol === "http:")
            localStorage.setItem("duelz-levels:v1", JSON.stringify({ catalogue: level, games: {} }));
        },
        { level },
      );
    },
  );
  await page.evaluate(
    ({ game, pub }) => {
      const h = (window as any).__harness;
      h.puzzles[game] = pub;
      const call = h.call;
      h.call = (file: string, name: string, ...a: unknown[]) => {
        if (name === "practiceStartFn") h.opened = performance.now();
        return call(file, name, ...a);
      };
      document.addEventListener(
        "click",
        (e) => {
          if ((e.target as Element).closest("[data-game-page-play]")) h.pressed = performance.now();
        },
        true,
      );
    },
    { game, pub },
  );
  return { page, context, errors, full };
}

export async function play(page: import("playwright").Page) {
  await page.locator("[data-game-page-play]").first().click({ timeout: 12000 });
  await page.waitForFunction(
    () =>
      (window as any).__harness.opened &&
      !document.querySelector("[data-start-hold]") &&
      document.querySelector("[data-game-stage]"),
    null,
    { timeout: 15000 },
  );
  return page.evaluate(() => {
    const h = (window as any).__harness;
    return Math.round(h.opened - h.pressed);
  });
}

if (import.meta.main) {
  const args = process.argv.slice(2);
  const opt = (k: string) => args.find((a) => a.startsWith("--" + k + "="))?.split("=")[1];
  const out = opt("out") ?? ".shots/perfect";
  mkdirSync(out, { recursive: true });
  const server = serveHarness(opt("bundle") ?? ensureHarness());
  const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM ?? "/usr/bin/chromium" });
  const origin = server.originFor("opening");
  try {
    for (const game of args.filter((a) => !a.startsWith("--"))) {
      if (!isPlayable(game) || !["number", "word", "speed"].includes(puzzleInfo(game).category)) throw Error(game);
      const levels = levelsOf(game);
      for (const level of args.includes("--all-levels") ? levels : [(opt("level") ?? "normal") as Level]) {
        if (!levels.includes(level)) throw Error(game + " has no " + level);
        for (let i = 1; i <= Number(opt("runs") ?? 1); i++) {
          const desktop = args.includes("--desktop");
          const w = desktop ? 1280 : 390,
            h = desktop ? 800 : 844;
          const file = out + "/" + [game, level, w, i].join("-");
          const { page, context, errors } = await openPractice(browser, origin, game, level, w, h);
          try {
            const startMs = await play(page);
            await page.waitForTimeout(Number(opt("delay") ?? (game === "truecolours" ? 1790 : 650)));
            const frame = await page.evaluate(sampleFrame);
            await page.screenshot({ path: file + ".png" });
            let compact;
            if (!desktop && i === 1) {
              await page.setViewportSize({ width: 375, height: 667 });
              await page.waitForTimeout(420);
              compact = await page.evaluate(sampleFrame);
              await page.screenshot({ path: file + "-375.png" });
            }
            const issued = await page.evaluate(() => (window as any).__harness.generated);
            writeFileSync(
              file + ".json",
              JSON.stringify({ game, level, issued, startMs, frame, compact, errors }, null, 2) + "\n",
            );
            console.log(
              game,
              level,
              w,
              i,
              startMs,
              frame.hits.length,
              frame.words,
              frame.numbers,
              frame.area,
              frame.board,
              compact?.board,
              errors,
            );
          } catch (e) {
            console.error(
              game,
              level,
              errors,
              await page
                .locator("body")
                .innerText()
                .catch(() => "closed"),
              String(e),
            );
            process.exitCode = 1;
          } finally {
            await context.close();
          }
        }
      }
    }
  } finally {
    await browser.close();
    server.stop();
  }
}
