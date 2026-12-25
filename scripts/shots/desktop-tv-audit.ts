/**
 * The desktop and TV pass's pictures and measurements (24 Dec 2026, docs/audit-dec24/desktop-tv.md). A tool, not a check: real routes on
 * the safe-area harness with a mouse (network stubbed). Every active game in a room of 2 (or --players=16) as its intro, live round or reveal,
 * at each size; a picture each and one JSON line of measurements (the world's share of its space, small or cut text, controls off
 * screen, page errors).
 *
 *   bun scripts/shots/desktop-tv-audit.ts --what=live|intro|reveal [--sizes=1280x720,1440x900,1920x1080] [--players=2] [--part=k/n]
 *     [--out=<dir>] [--workers=2] [--url=<harness origin>] [game ids…]
 */
import { appendFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import type { Page } from "playwright";

import { puzzleInfo } from "../../src/lib/duel/catalogue";
import { ACTIVE_PUZZLE_TYPES } from "../../src/lib/duel/registry";
import type { PuzzleData } from "../../src/lib/duel/types";
import { startSafeAreaServer } from "../safe-area-server";
import { CHROMIUM_PATHS, fixThemeClock, openThemeScreen, partOf, room, type ThemeScreen, type ThemeViewport } from "../theme-screens";

const args = process.argv.slice(2);
const opt = (name: string) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const what = opt("what") ?? "live";
const out = opt("out") ?? ".shots/desktop-tv";
const players = Number(opt("players") ?? 2);
const workers = Number(opt("workers") ?? 2);
const sizes = (opt("sizes") ?? "1280x720,1440x900,1920x1080").split(",").map((s): ThemeViewport => {
  const [w, h] = s.split("x").map(Number) as [number, number];
  return { name: s, w, h, desktop: w >= 1024 };
});
const ids = args.filter((a) => !a.startsWith("--"));
const types = partOf(ids.length ? ids : [...ACTIVE_PUZZLE_TYPES], args);
mkdirSync(out, { recursive: true });
const isArcade = (type: string) => puzzleInfo(type as never).category === "arcade";

/** The last stored run of each game (its newest stamp), for a played arcade reveal. */
const RUNS = what === "reveal" ? (JSON.parse(readFileSync("scripts/fixtures/replay-runs.json", "utf8")) as { runs: { type: string; puzzle: PuzzleData; answer: string }[] }).runs : [];
function screenOf(type: string): ThemeScreen {
  const base = { name: `${what} ${type}`, mode: "room" as const, plain: true };
  if (what === "reveal") {
    const run = RUNS.filter((r) => r.type === type).at(-1);
    return isArcade(type)
      ? { ...base, room: room("in_progress", "reveal", { players, arcade: true, arcadeType: type, rounds: 3, revealParts: true, ...(run ? { arcadeRun: { puzzle: run.puzzle, answer: run.answer } } : {}) }), waitMs: 5000 }
      : { ...base, room: room("in_progress", "reveal", { players, puzzleType: type, rounds: 1, answer: run?.answer ?? "" }), waitMs: 5000 };
  }
  return { ...base, room: room("in_progress", what === "intro" ? "intro" : "puzzle", { players, arcade: true, arcadeType: type, rounds: 3 }), waitMs: what === "intro" ? 1800 : 4200 };
}

function measure() {
  const box = (el: Element | null) => {
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)];
  };
  const shown = (el: Element) => {
    const r = el.getBoundingClientRect();
    const s = getComputedStyle(el);
    return r.width > 1 && r.height > 1 && s.visibility !== "hidden" && Number(s.opacity) > 0.05;
  };
  const texts = [...document.querySelectorAll("body *")].filter((el) => [...el.childNodes].some((n) => n.nodeType === 3 && (n.textContent ?? "").trim()) && shown(el));
  const scaleOf = (el: Element) => (el instanceof HTMLElement && el.offsetHeight ? el.getBoundingClientRect().height / el.offsetHeight : 1);
  const small = texts.map((el) => ({ px: Math.round(parseFloat(getComputedStyle(el).fontSize) * scaleOf(el) * 10) / 10, text: (el.textContent ?? "").trim().slice(0, 30) })).filter((t) => t.px < 12);
  const cut = [...document.querySelectorAll("body *")]
    .filter((el) => {
      if (!shown(el) || el.closest("[data-scroll-x], .sr-only, svg") || !(el.textContent ?? "").trim()) return false;
      const s = getComputedStyle(el);
      if (s.overflowX === "visible" || el.scrollWidth <= el.clientWidth + 1) return false;
      return s.textOverflow === "ellipsis" || [...el.childNodes].some((n) => n.nodeType === 3 && (n.textContent ?? "").trim());
    })
    .map((el) => `${(el.className || el.tagName).toString().slice(0, 24)}: ${(el.textContent ?? "").trim().slice(0, 40)}`);
  const off = [...document.querySelectorAll("[data-game-stage] button")].filter((b) => {
    const r = b.getBoundingClientRect();
    return shown(b) && (r.left < 75 || r.right > innerWidth + 1 || r.top < -1 || r.bottom > innerHeight + 1);
  }).map((b) => (b.getAttribute("aria-label") ?? b.textContent ?? "").trim().slice(0, 24));
  const arena = document.querySelector("[data-game-arena]");
  const board = document.querySelector("[data-puzzle-board], .puzzle-board, [data-game-arena]");
  return {
    arena: box(arena),
    board: box(board),
    stage: box(document.querySelector("[data-game-stage]")),
    column: box(document.querySelector("[data-shell-column]")),
    panel: box(document.querySelector("[data-room-panel-body]")),
    mode: document.querySelector("[data-desktop-mode]")?.getAttribute("data-desktop-mode") ?? null,
    hint: (document.querySelector("[data-controls-hint]")?.textContent ?? "").trim(),
    keyBadges: [...document.querySelectorAll("[data-key-hint]")].map((e) => (e.textContent ?? "").trim()),
    small: small.slice(0, 8),
    cut: [...new Set(cut)].slice(0, 6),
    dots: texts.filter((el) => /…$/.test((el.textContent ?? "").trim())).map((el) => (el.textContent ?? "").trim().slice(0, 40)).slice(0, 4),
    off,
    scroll: [document.documentElement.scrollWidth - innerWidth, (document.scrollingElement?.scrollHeight ?? 0) - innerHeight],
  };
}

const own = opt("url") ? null : await startSafeAreaServer({ cacheDir: `node_modules/.vite-desktop-tv-${what}-${(opt("part") ?? "1").replace("/", "-")}`, buildId: "desktop-tv" });
const origin = opt("url") ?? own!.origin;
fixThemeClock();
const { chromium } = await import("playwright");
const browser = await chromium.launch({ executablePath: CHROMIUM_PATHS.find((p) => p && existsSync(p)) });
const jobs = types.flatMap((type) => sizes.map((viewport) => ({ type, viewport })));
async function work() {
  for (let job = jobs.shift(); job; job = jobs.shift()) {
    const errors: string[] = [];
    let opened: { context: { close: () => Promise<void> }; page: Page } | null = null;
    const file = `${out}/${what}-${job.type}-${job.viewport.name}${players === 2 ? "" : `-p${players}`}`;
    try {
      const o = await openThemeScreen(browser, origin, screenOf(job.type), job.viewport, async (context) => {
        context.on("weberror", (e) => errors.push(e.error().message.slice(0, 160)));
      });
      opened = o;
      await o.page.screenshot({ path: `${file}.png` });
      appendFileSync(`${out}/report.jsonl`, `${JSON.stringify({ what, type: job.type, size: job.viewport.name, players, errors, ...(await o.page.evaluate(measure)) })}\n`);
      console.log(`${job.type} ${job.viewport.name}${errors.length ? ` ERR ${errors[0]}` : ""}`);
    } catch (error) {
      console.log(`FAILED ${job.type} ${job.viewport.name}: ${(error as Error).message.slice(0, 200)}`);
    }
    await opened?.context.close();
  }
}
try {
  await Promise.all(Array.from({ length: workers }, work));
} finally {
  await browser.close();
  await own?.close();
}
process.exit(0);
