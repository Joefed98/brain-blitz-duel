/**
 * Review frames for the puzzle frame (the game redesign's foundation, 14 Dec 2026): one game per category, each at
 * Easy and Expert at 375×667 and 390×844, and (where the tree has the frame) the default win on the board at both
 * sizes and the loss at 390×844. The same deal (seed 41 at the level) in any tree, so main in a worktree draws TODAY and the branch AFTER:
 *
 *   bun scripts/shots/puzzle-frame-shots.ts --out=<dir> --tag=today|after [--finishes] [games…]
 *   python3 -I scripts/shots/puzzle-frame-sheet.py <today dir> <after dir> <out dir>
 *
 * Frames are <out>/<game>-<level>-<w>x<h>-<tag>.png and <game>-win-<w>x<h>-<tag>.png, <game>-loss-390x844-<tag>.png. A game in
 * NEAR_SOLVERS is played to one move short of its solution before its win is fired, with a mid-way frame
 * <game>-win-mid-<w>x<h>-<tag>.png. A tool, not a check.
 *
 * Options (the Pattern redesign, 14 Dec 2026; off by default, so the frames are as before without them):
 *   --3d             turns on the 3D view of the named games (the engine's `window.__DUELZ_3D__`, full tier), for Topsy-Turvy's board;
 *   --play-route     before a finish, plays the deal's first stored board route (`boardSolutions[0]`) on the arrow pad:
 *                    all of it before the win, all but its last tilt before the loss, so the finish has its own board;
 *   --finishes-only  draws only the win and loss frames;
 *   --levels=a,b     the levels drawn (default easy,expert), e.g. --levels=easy,normal,expert;
 *   --near-loss      a game in NEAR_SOLVERS plays half its solution before its loss, so the loss shows a network.
 *   --loss-both      also draws the loss at 375×667.
 *   --normal         also draws a Normal mid-play frame at both sizes (<game>-normal-<w>x<h>-<tag>.png; Chroma Lines with
 *                    every other solution line drawn), and --normal-only draws only those (14 Dec 2026, round 3).
 *   --finish-at=<ms> takes the win and loss frames this long after the finish starts (instead of 520 and 900 ms);
 *   --mid            also draws a Normal frame mid-play where the game has a MID_PLAY entry (Lightbender: the first two
 *                    pieces of the stored solution placed and one shot fired), at both sizes.
 *   --mid-tilt       each level frame is taken mid-tilt, 160 ms into the deal's first stored route tilt (Topsy-Turvy).
 */
import { existsSync, mkdirSync } from "node:fs";
import type { Browser, Page } from "playwright";

import { generatePuzzle } from "../../src/lib/duel/generate.server";
import { withSeededRandom } from "../../src/lib/duel/random";
import { splitPuzzle } from "../../src/lib/duel/secrets";
import { startSafeAreaServer } from "../safe-area-server";
import { CHROMIUM_PATHS, fixThemeClock, openThemeScreen } from "../theme-screens";

const args = process.argv.slice(2);
const opt = (name: string) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const OUT = opt("out") ?? ".shots/puzzle-frame";
const TAG = opt("tag") ?? "after";
const named = args.filter((a) => !a.startsWith("--"));
const THREE_D = args.includes("--3d");
const PLAY_ROUTE = args.includes("--play-route");
const NEAR_LOSS = args.includes("--near-loss");
const FINISHES_ONLY = args.includes("--finishes-only") || args.includes("--finishes");
const FINISH_AT = opt("finish-at") ? Number(opt("finish-at")) : null;
const MID = args.includes("--mid");
const NORMAL_ONLY = args.includes("--normal-only");
const LOSS_BOTH = args.includes("--loss-both");
const NORMAL_MID = NORMAL_ONLY || MID || args.includes("--normal");
/** Word, Number, Speed, Attention, Pattern, Logic. */
const GAMES = named.length ? named : ["wordsearch", "numpyramid", "numhunt", "maze", "flow", "sudoku"];
/** `--finishes`: only the win and loss frames (a busy machine's retry). */
const LEVELS: readonly string[] = args.includes("--finishes") ? [] : (opt("levels")?.split(",") ?? ["easy", "expert"]);
/** `--mid-tilt`: each level frame is taken mid-tilt, 160 ms after the deal's first stored route tilt is pressed (Topsy-Turvy). */
const MID_TILT = args.includes("--mid-tilt");
const SIZES: [number, number][] = [
  [375, 667],
  [390, 844],
];
mkdirSync(OUT, { recursive: true });
const CHROMIUM = CHROMIUM_PATHS.find((p): p is string => Boolean(p && existsSync(p)));
if (!CHROMIUM) throw new Error("no Chromium");

const server = await startSafeAreaServer({ cacheDir: `node_modules/.vite-frame-shots-${TAG}`, buildId: `frame-shots-${TAG}` });
fixThemeClock();
const { chromium } = await import("playwright");
const browser: Browser = await chromium.launch({ executablePath: CHROMIUM });

/**
 * The deal drawn: seed 41 at the level. Chroma Lines' Normal is drawn by the bank seed too (its live deal, flowRev 4,
 * comes from the bank; without one a check-only fallback board is generated), added 14 Dec 2026 for the redesign. So
 * is Tessellate's.
 */
function dealFor(game: string, level: string) {
  // Tessellate's live Normal is a bank board too (blockRev 4 on the 7×7 board; without a bank seed the pre-depth 6×6
  // board is drawn), added 14 Dec 2026 for the redesign's round 3.
  const bank = (game === "flow" || game === "blockparty") && level === "normal" ? { bankSeed: 41 } : {};
  return withSeededRandom(41, () => generatePuzzle(game as never, { level: level as never, ...bank } as never));
}

/**
 * Chroma Lines (14 Dec 2026): its finishes need lines on the board, so the win frame draws every solution line with the
 * pointer first (the last one a square short) and the loss frame every other line (its own win and loss then play on them).
 */
async function drawFlowLines(page: Page, level: string, every: number): Promise<void> {
  const full = dealFor("flow", level) as { solution?: number[][] };
  const lines = (full.solution ?? []).filter((_, i) => i % every === 0);
  // The last line stops one square short, so the board isn't really solved (the round stays on screen for the frame).
  if (lines.length) lines[lines.length - 1] = lines[lines.length - 1]!.slice(0, -1);
  for (const path of lines) {
    const at = async (cell: number) => {
      const box = await page.locator(`[data-flow-cell="${cell}"]`).first().boundingBox();
      return box ? { x: box.x + box.width / 2, y: box.y + box.height / 2 } : null;
    };
    const first = await at(path[0]!);
    if (!first) return;
    await page.mouse.move(first.x, first.y);
    await page.mouse.down();
    for (const cell of path.slice(1)) {
      const p = await at(cell);
      if (p) await page.mouse.move(p.x, p.y, { steps: 3 });
    }
    await page.mouse.up();
  }
  await page.waitForTimeout(300);
}

/**
 * Before a finish is drawn, a game may play the round on screen so its own finish has something to show (the Pattern
 * redesign, 14 Dec 2026). Skid: the win slides the stored route into the exit; the loss makes three slides first.
 * Games without an entry are drawn on the untouched board, as before.
 */
const PLAY_BEFORE_FINISH: Record<string, (page: Page, kind: "win" | "loss", deal: Record<string, unknown>) => Promise<void>> = {
  iceslide: async (page, kind, deal) => {
    const route = String(deal["solution"] ?? "").split("");
    const name: Record<string, string> = { U: "Up", D: "Down", L: "Left", R: "Right" };
    // The win's grade is held (the harness's stand-in answers after a day), so the round stays on the board for the
    // finish the tool plays.
    if (kind === "win") await page.evaluate(() => {
      const h = (window as unknown as { __harness?: { latencyMs?: number } }).__harness;
      if (h) h.latencyMs = 86_400_000;
    });
    for (const dir of kind === "win" ? route : route.slice(0, 3)) {
      await page.locator(`[data-game-stage] button[aria-label="${name[dir]}"]`).first().click({ timeout: 10_000 });
      await page.waitForTimeout(1500);
    }
  },
};

async function open(game: string, level: string, w: number, h: number): Promise<{ page: Page; close: () => Promise<void>; full: Record<string, unknown>; priv: unknown; puzzle: Record<string, unknown>; route: string }> {
  const full = dealFor(game, level) as unknown as Record<string, unknown>;
  const split = splitPuzzle(full as never);
  const pub = split.pub;
  const route = ((full as unknown as { boardSolutions?: string[] }).boardSolutions ?? [])[0] ?? "";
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
        await p.locator("[data-game-stage]").waitFor({ timeout: THREE_D ? 90_000 : 30_000 });
        await p.locator("[data-game-tray][data-placed]").waitFor({ state: "attached", timeout: 30_000 }).catch(() => undefined);
        // --3d: the 3D view loads three.js with the game; wait for it to draw (60 s at most).
        if (THREE_D) await p.locator("[data-topsy-3d], [data-three-view][style*='visible']").first().waitFor({ state: "attached", timeout: 60_000 }).catch(() => undefined);
        await p.waitForTimeout(1800);
      },
    },
    { name: `${w}x${h}`, w, h, scale: 2 },
    async (ctx) => {
      // The full tier (what a phone's GPU draws), as capture.ts --3d asks for it on software GL (dev builds only).
      if (THREE_D) await ctx.addInitScript((ids) => Object.assign(window, { __DUELZ_3D__: ids, __DUELZ_3D_FULL__: true }), named);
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
  return { page, close: () => context.close(), full, priv: split.priv, puzzle: full, route };
}

/**
 * A game's own board set up for its finish (added for the Pattern redesign, 14 Dec 2026; games without an entry are
 * shot as before): Lightbender places its stored solution for the win, and the same with its last mirror turned the
 * wrong way for the loss, so the finish draws a real beam.
 */
async function setUpFinish(game: string, kind: "win" | "loss", page: Page, full: Record<string, unknown>): Promise<void> {
  if (game !== "laser") return;
  const solution = ((full.solution as { cell: number; kind: string }[] | undefined) ?? []).map((p) => ({ ...p }));
  if (kind === "loss") {
    const last = [...solution].reverse().find((p) => p.kind === "/" || p.kind === "\\");
    if (last) last.kind = last.kind === "/" ? "\\" : "/";
  }
  const tap = async (cell: number) => {
    const box = await page.locator(`[data-laser-cell="${cell}"]`).first().boundingBox();
    if (!box) throw new Error(`laser: no square ${cell}`);
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await page.waitForTimeout(60);
  };
  for (const piece of solution) {
    const splitter = piece.kind === "S-" || piece.kind === "S|";
    await page.getByRole("button", { name: splitter ? "Select splitter" : "Select mirror" }).click();
    await tap(piece.cell);
    if (piece.kind === "\\" || piece.kind === "S|") await tap(piece.cell);
  }
  await page.waitForTimeout(400);
}


/**
 * Games whose own win runs through the board they show (the water through Pipeline's network): the tool plays the deal
 * to one move short of its solution on the page (a real solve would hand over to the reveal at once), so the win fired
 * on the board shows across nearly all of it. Every other game's win is fired on the deal as dealt, as before.
 */
const NEAR_SOLVERS: Record<string, (page: Page, puzzle: Record<string, unknown>, share?: number) => Promise<void>> = {
  // Pipeline (the Pattern redesign): each tile tapped clockwise into the stored solution's side-set, but the last.
  pipes: async (page, puzzle, share = 1) => {
    const tiles = (puzzle["tiles"] as { sides: number }[]) ?? [];
    const solution = (puzzle["solution"] as number[]) ?? [];
    const turn = (m: number) => ((m << 1) | (m >> 3)) & 15;
    const taps: number[] = [];
    // Cells in order of their distance from the source along the solved network (bits N1 E2 S4 W8), so a part-played
    // board's water reaches as far as it was played.
    const cols = (puzzle["cols"] as number | undefined) ?? 7;
    const order: number[] = [];
    const seen = new Set<number>([(puzzle["source"] as number | undefined) ?? 0]);
    for (const q = [...seen]; q.length; ) {
      const c = q.shift()!;
      order.push(c);
      const m = solution[c] ?? 0;
      for (const [bit, dx, dy, back] of [[1, 0, -1, 4], [2, 1, 0, 8], [4, 0, 1, 1], [8, -1, 0, 2]] as const) {
        const x = (c % cols) + dx, y = Math.floor(c / cols) + dy, n = y * cols + x;
        if (!(m & bit) || x < 0 || x >= cols || y < 0 || n >= tiles.length || seen.has(n) || !((solution[n] ?? 0) & back)) continue;
        seen.add(n);
        q.push(n);
      }
    }
    for (let cell = 0; cell < tiles.length; cell++) if (!seen.has(cell)) order.push(cell);
    for (const cell of order) {
      let now = tiles[cell]!.sides & 15;
      const want = (solution[cell] ?? now) & 15;
      for (let t = 0; t < 3 && now !== want; t++) {
        taps.push(cell);
        now = turn(now);
      }
    }
    for (const cell of share < 1 ? taps.slice(0, Math.round(taps.length * share)) : taps.slice(0, -1)) {
      // force: a tile mid-turn never reads as "stable"; the stage takes the tap all the same.
      await page.locator(`[data-pipe-cell="${cell}"]`).click({ timeout: 15_000, force: true });
      await page.waitForTimeout(40);
    }
    await page.waitForTimeout(1200);
  },
};

/** `--mid`: a game's own Normal board mid-play (added for the Pattern redesign's round 3 comparison, 14 Dec 2026). */
const MID_PLAY: Record<string, (page: Page, full: Record<string, unknown>) => Promise<void>> = {
  laser: async (page, full) => {
    const solution = ((full.solution as { cell: number; kind: string }[] | undefined) ?? []).filter((p) => p.kind === "/" || p.kind === "\\").slice(0, 2);
    for (const piece of solution) {
      await page.getByRole("button", { name: "Select mirror" }).click();
      const box = await page.locator(`[data-laser-cell="${piece.cell}"]`).first().boundingBox();
      if (!box) throw new Error(`laser: no square ${piece.cell}`);
      await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
      await page.waitForTimeout(60);
      if (piece.kind === "\\") {
        await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
        await page.waitForTimeout(60);
      }
    }
    await page.getByRole("button", { name: "Fire", exact: true }).click();
    await page.waitForTimeout(2200);
  },
};

for (const game of GAMES) {
  for (const [w, h] of NORMAL_MID ? SIZES : []) {
    try {
      const { page, close, full } = await open(game, "normal", w, h);
      if (MID_PLAY[game]) await MID_PLAY[game]!(page, full);
      else if (game === "flow" && (await page.locator("[data-flow-cell]").count()) > 0) await drawFlowLines(page, "normal", 2);
      await page.screenshot({ path: `${OUT}/${game}-normal-${w}x${h}-${TAG}.png` });
      await close();
      console.log(`${game} normal ${w}x${h}`);
    } catch (e) {
      console.log(`${game} normal ${w}x${h}: ${String((e as Error).message).split("\n")[0]}`);
    }
  }
  if (NORMAL_ONLY) continue;
  for (const level of FINISHES_ONLY ? [] : LEVELS) {
    for (const [w, h] of SIZES) {
      try {
        const { page, close, route } = await open(game, level, w, h);
        await page.screenshot({ path: `${OUT}/${game}-${level}-${w}x${h}-${TAG}.png` });
        if (MID_TILT && route) {
          const name: Record<string, string> = { U: "Up", D: "Down", L: "Left", R: "Right" };
          await page.locator(`[data-game-stage] button[aria-label="${name[route[0]!]}"]`).first().click({ timeout: 10_000 });
          await page.waitForTimeout(160);
          await page.screenshot({ path: `${OUT}/${game}-${level}-mid-${w}x${h}-${TAG}.png` });
        }
        await close();
        console.log(`${game} ${level} ${w}x${h}`);
      } catch (e) {
        console.log(`${game} ${level} ${w}x${h}: ${String((e as Error).message).split("\n")[0]}`);
      }
    }
  }
  // The finishes, on a Normal deal: the win at 375×667 and 390×844 just after its pulse (the light crossing the board),
  // the loss at 390×844 once it has pulsed.
  for (const [kind, at, w, h] of [
    ["win", 520, 375, 667],
    ["win", 520, 390, 844],
    ["loss", 900, 390, 844],
    // `--loss-both`: the loss at 375×667 too (the mockup sheets, 14 Dec 2026).
    ...(LOSS_BOTH ? ([["loss", 900, 375, 667]] as const) : []),
  ] as const) {
    try {
      const { page, close, full, priv, puzzle, route } = await open(game, "normal", w, h);
      if (PLAY_ROUTE && route) {
        const dirs = (kind === "win" ? route : route.slice(0, -1)).split("");
        const names: Record<string, string> = { U: "Up", D: "Down", L: "Left", R: "Right" };
        for (const d of dirs) {
          await page.getByRole("button", { name: names[d] ?? d, exact: true }).first().click({ timeout: 10_000 });
          await page.waitForTimeout(650);
        }
      }
      const near = kind === "win" || NEAR_LOSS ? NEAR_SOLVERS[game] : undefined;
      if (near) {
        await near(page, puzzle, kind === "win" ? 1 : 0.5);
        await page.evaluate(([k, t]) => (window as unknown as { __duelzBoardFinish?: (kind: string, type: string) => number }).__duelzBoardFinish?.(k as string, t as string), [kind, game] as const);
        // Mid-way (the water running) and once it has reached every pipe.
        await page.waitForTimeout(550);
        await page.screenshot({ path: `${OUT}/${game}-${kind}-mid-${w}x${h}-${TAG}.png` });
        await page.waitForTimeout(1000);
        await page.screenshot({ path: `${OUT}/${game}-${kind}-${w}x${h}-${TAG}.png` });
        console.log(`${game} ${kind} ${w}x${h} (played to one move short)`);
        await close();
        continue;
      }
      if (game === "flow" && (await page.locator("[data-flow-cell]").count()) > 0) await drawFlowLines(page, "normal", kind === "win" ? 1 : 2);
      await setUpFinish(game, kind, page, full);
      await PLAY_BEFORE_FINISH[game]?.(page, kind, full);
      // A stage that sets its own board up for a finish (development only, `__duelzFinishSetup`: Tessellate fills its
      // board from the deal's solution for the win, all but its last pieces for the loss) gets the deal's private half.
      const setUp = await page.evaluate(([k, p]) => {
        const setup = (window as unknown as { __duelzFinishSetup?: (kind: string, priv: unknown) => void }).__duelzFinishSetup;
        setup?.(k as string, p);
        return Boolean(setup);
      }, [kind, priv] as const);
      if (setUp) await page.waitForTimeout(400);
      const ms = await page.evaluate(([k, t]) => {
        const play = (window as unknown as { __duelzBoardFinish?: (kind: string, type: string) => number }).__duelzBoardFinish;
        return play ? play(k as string, t as string) : -1;
      }, [kind, game] as const);
      if (ms >= 0) {
        await page.waitForTimeout(FINISH_AT ?? at);
        await page.screenshot({ path: `${OUT}/${game}-${kind}-${w}x${h}-${TAG}.png` });
        console.log(`${game} ${kind} ${w}x${h}`);
      }
      await close();
    } catch (e) {
      console.log(`${game} ${kind}: ${String((e as Error).message).split("\n")[0]}`);
    }
  }
}
await browser.close();
await server.close();
process.exit(0);
