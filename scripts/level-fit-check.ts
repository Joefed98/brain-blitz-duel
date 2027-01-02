/**
 * level-fit-check (2 Jan 2027, docs/design/difficulty/puzzle-levels-jan-2027.md): every live puzzle, at every level, as
 * Practice deals it, fits the phone at 375 × 667 and 390 × 844 with nothing cut off.
 *
 * Headless Chromium against the production build (or --url=<origin>). For each game and level it opens the round, presses
 * Ready and measures the live stage:
 *   1. the page never scrolls sideways;
 *   2. every button and drawing of the stage lies inside the screen and inside the stage (its own scrollers aside);
 *   3. no line of text is cut off (wider or taller than a box that hides what spills);
 *   4. the board (all that is drawn in the game's arena, as the puzzle frame finds it) sits in the middle, left to right.
 * The dealt round is a real deal at that level (`data-deal`'s stamp isn't read: the clock shown is the level's own).
 *
 *   bun scripts/level-fit-check.ts [games…] [--part=k/n] [--level=hard] [--url=<origin>] [--shots=<dir>]
 */
import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { existsSync, mkdirSync } from "node:fs";

import { chromium, type Page } from "playwright";

import { ACTIVE_PUZZLE_TYPES, puzzleInfo } from "../src/lib/duel/catalogue";
import { levelsOf } from "../src/lib/levels/gameLevels";
import type { Level } from "../src/lib/levels/levels";
import { gotoRetried, warmUp } from "./browser-load";
import { practiceGameUrl, warmRound } from "./practice-side-lib";

const arg = (k: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const PHONES = [
  [375, 667],
  [390, 844],
] as const;
/** A hair: sub-pixel layout and a stroke's half width. */
const SLACK = 1;
/** Pieces strewn over the whole play space: no board has an edge to measure. */
const STREWN: ReadonlySet<string> = new Set(["chain"]);
/** Most a board may sit off the middle. */
const OFF_CENTRE = 4;
const PORT = Number(arg("port") ?? 4397);
const SHOTS = arg("shots");

const named = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const all = ACTIVE_PUZZLE_TYPES.filter((t) => puzzleInfo(t).category !== "arcade" && (!named.length || named.includes(t)));
const [part, parts] = (arg("part") ?? "1/1").split("/").map(Number) as [number, number];
const games = all.filter((_, i) => i % parts === part - 1);

let passed = 0;
const fails: string[] = [];
function ok(cond: boolean, label: string) {
  if (cond) passed++;
  else {
    fails.push(label);
    console.log(`  FAIL ${label}`);
  }
}

/** The build's own output folder (gitignored); the Nitro node-server preset writes here (as standard-live-check does). */
const OUT = ".output";

async function startServer(): Promise<{ origin: string; proc: ChildProcess | null }> {
  const url = arg("url");
  if (url) return { origin: url, proc: null };
  const built = spawnSync("bunx", ["vite", "build"], { stdio: "ignore", env: { ...process.env, NITRO_PRESET: "node-server" }, timeout: 900_000 });
  if (built.status !== 0 || !existsSync(`${OUT}/server/index.mjs`)) throw new Error("the production build failed");
  const proc = spawn("node", [`${OUT}/server/index.mjs`], {
    stdio: "ignore",
    env: { ...process.env, PORT: String(PORT), HOST: "127.0.0.1", NITRO_PORT: String(PORT), NITRO_HOST: "127.0.0.1", PRACTICE_SEAL_KEY: "level-fit-check", SUPABASE_SERVICE_ROLE_KEY: "", SUPABASE_URL: "" },
  });
  const origin = `http://127.0.0.1:${PORT}`;
  for (let i = 0; i < 120; i++) {
    try {
      if ((await fetch(`${origin}/practice`)).ok) return { origin, proc };
    } catch {
      /* not up yet */
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  proc.kill("SIGKILL");
  throw new Error("the built server did not start");
}

interface Seen {
  sideways: number;
  out: string[];
  cut: string[];
  board: { w: number; h: number; off: number } | null;
}

function measure(slack: number): Seen {
  const W = window.innerWidth;
  const H = window.innerHeight;
  const stage = document.querySelector<HTMLElement>("[data-game-stage]")!;
  const shown = (el: Element) => {
    const s = getComputedStyle(el);
    if (s.visibility === "hidden" || s.display === "none" || Number(s.opacity) === 0) return false;
    const r = el.getBoundingClientRect();
    return r.width > 1 && r.height > 1;
  };
  const name = (el: Element) => `${el.tagName.toLowerCase()}${el.getAttribute("aria-label") ? ` "${el.getAttribute("aria-label")!.slice(0, 40)}"` : el.textContent?.trim() ? ` "${el.textContent.trim().slice(0, 24)}"` : ""}`;
  // One scene drawn edge to edge (Hundred Metres, True Colours) runs under the stage's bottom margin to the screen's end.
  const scene = (el: Element, r: DOMRect) => el.matches("canvas, svg") && r.left <= 0 && r.right >= W;
  const scrolled = (el: Element) => !!el.closest("[data-scrollable]");
  const home = stage.getBoundingClientRect();
  const out: string[] = [];
  for (const el of Array.from(stage.querySelectorAll("button, [role=button], input, canvas, svg, [role=grid]"))) {
    if (!shown(el) || scrolled(el) || el.closest("[aria-hidden=true]") || el.parentElement?.closest("svg")) continue;
    const r = el.getBoundingClientRect();
    if (r.left < -slack || r.right > W + slack || r.top < -slack || r.bottom > H + slack || (r.bottom > home.bottom + slack && !scene(el, r)))
      out.push(`${name(el)} at ${Math.round(r.left)},${Math.round(r.top)} to ${Math.round(r.right)},${Math.round(r.bottom)} (screen ${W} × ${H}, stage ends ${Math.round(home.bottom)})`);
  }
  const cut: string[] = [];
  for (const el of Array.from(stage.querySelectorAll<HTMLElement>("*"))) {
    if (!(el instanceof HTMLElement) || !shown(el) || scrolled(el)) continue;
    if (!Array.from(el.childNodes).some((n) => n.nodeType === 3 && n.textContent!.trim())) continue;
    const s = getComputedStyle(el);
    if (s.overflowX === "visible" && s.overflowY === "visible") continue;
    if (el.classList.contains("sr-only") || (el.clientWidth <= 1 && el.clientHeight <= 1)) continue;
    if (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 3) cut.push(`${name(el)} ${el.scrollWidth}×${el.scrollHeight} in ${el.clientWidth}×${el.clientHeight}`);
  }
  // The board as the puzzle frame finds it (PuzzleFrame.tsx `drawn`): everything drawn in the game's arena, in flow.
  const leaves: DOMRect[] = [];
  const walk = (el: Element) => {
    const s = getComputedStyle(el);
    if (s.display === "none" || el.matches("[data-game-controls], [data-hud-pills], [data-thumb-row]")) return;
    const r = el.getBoundingClientRect();
    const box = s.visibility !== "hidden" && r.width > 1 && r.height > 1;
    if (el.children.length === 0 || el.matches("canvas, button, img, svg, [role=button]")) {
      if (box) leaves.push(r);
      return;
    }
    // A frame round the pieces is the board's edge (Word Thief's rack, painted by its ::before), unless it's a layer set over them.
    const framed = (parseFloat(s.borderLeftWidth) > 0 && parseFloat(s.borderRightWidth) > 0) || ["::before", "::after"].some((p) => !["none", "normal"].includes(getComputedStyle(el, p).content));
    if (box && framed && s.position !== "absolute") leaves.push(r);
    const found = leaves.length;
    for (const c of Array.from(el.children)) walk(c);
    // A square with nothing in it yet (Roundabout's) is still a square.
    if (box && leaves.length === found && s.backgroundImage + s.backgroundColor !== "nonergba(0, 0, 0, 0)") leaves.push(r);
  };
  for (const arena of Array.from(stage.querySelectorAll("[data-game-arena]"))) walk(arena);
  // No arena, or a bare one (Roundabout's grid stands beside its wheel): all that the stage draws.
  if (!leaves.length) walk(stage);
  // (Gridlock's way out runs on past the screen's edge, by design: only what the screen shows counts.)
  const [l, r, t, b] = [Math.max(0, Math.min(...leaves.map((x) => x.left))), Math.min(W, Math.max(...leaves.map((x) => x.right))), Math.min(...leaves.map((x) => x.top)), Math.max(...leaves.map((x) => x.bottom))];
  const board: Seen["board"] = leaves.length ? { w: Math.round(r - l), h: Math.round(b - t), off: Math.round((l + r) / 2 - W / 2) } : null;
  return { sideways: document.documentElement.scrollWidth - W, out, cut, board };
}

async function openRound(page: Page, origin: string, game: string, level: Level, at: string): Promise<boolean> {
  await page.addInitScript((choice) => {
    try {
      localStorage.setItem("duelz-levels:v1", choice);
    } catch {
      /* ignore */
    }
  }, JSON.stringify({ catalogue: "normal", games: { [game]: level } }));
  await gotoRetried(page, practiceGameUrl(origin, game), at, { waitUntil: "domcontentloaded" });
  const ready = page.getByRole("button", { name: /^Ready/ }).first();
  await ready.waitFor({ timeout: 60_000 });
  await ready.click();
  await page.locator("[data-game-stage]").first().waitFor({ timeout: 30_000 });
  await page.waitForTimeout(1_600); // the board's entrance
  return true;
}

const browser = await chromium.launch({ executablePath: process.env["PLAYWRIGHT_CHROMIUM"] ?? "/opt/pw-browsers/chromium", args: ["--no-sandbox"] });
const { origin, proc } = await startServer();
try {
  await warmUp(browser, practiceGameUrl(origin, games[0]!), (page) => warmRound(page));
  if (SHOTS) mkdirSync(SHOTS, { recursive: true });
  for (const game of games) {
    const sizes: string[] = [];
    for (const level of levelsOf(game).filter((l) => !arg("level") || l === arg("level"))) {
      for (const [w, h] of PHONES) {
        const at = `${game} ${level} ${w}×${h}`;
        const context = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
        const page = await context.newPage();
        try {
          await openRound(page, origin, game, level, at);
          const seen = await page.evaluate(measure, SLACK);
          if (SHOTS) await page.screenshot({ path: `${SHOTS}/${game}-${level}-${w}x${h}.png` });
          ok(seen.sideways <= 0, `${at}: the page is ${seen.sideways} px wider than the screen`);
          ok(!seen.out.length, `${at}: outside the screen: ${seen.out.slice(0, 2).join("; ")}`);
          ok(!seen.cut.length, `${at}: text cut off: ${seen.cut.slice(0, 2).join("; ")}`);
          ok(!!seen.board && (STREWN.has(game) || Math.abs(seen.board.off) <= OFF_CENTRE), `${at}: the board is in the middle (${seen.board ? `${seen.board.off} px off` : "no board drawn"})`);
          if (w === 375) sizes.push(`${level} ${seen.board?.w}×${seen.board?.h}`);
        } catch (error) {
          ok(false, `${at}: opens (${String((error as Error).message).split("\n")[0]})`);
        } finally {
          await context.close();
        }
      }
    }
    console.log(`  ${game}: ${sizes.join(", ")}`);
  }
} finally {
  await browser.close();
  proc?.kill("SIGKILL");
}
console.log(`${fails.length ? "FAIL " : ""}level-fit-check${parts > 1 ? ` part ${part}/${parts}` : ""}: ${passed} passed, ${fails.length} failed`);
process.exit(fails.length ? 1 : 0);
