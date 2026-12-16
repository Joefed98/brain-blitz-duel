/**
 * Review frames for the Speed redesign (14 Dec 2026, Joe's gallery #718): each Speed game at Easy and Expert, and its
 * moments and finishes, at 375×667 and 390×844, on the practice screen of the check harness. The same deals (seeded,
 * or scripted so a moment can be caught on cue) in any tree, so #729's head in a worktree draws TODAY and the branch AFTER:
 *
 *   bun scripts/shots/speed-redesign-shots.ts --out=<dir> --tag=today|after [games…]
 *   python3 -I scripts/shots/speed-redesign-sheet.py <today dir> <after dir> <out dir> [games…]
 *
 * Frames are <out>/<game>-<scene>-<w>x<h>-<tag>.png. A tool, not a check.
 */
import { existsSync, mkdirSync } from "node:fs";
import type { Browser, Page } from "playwright";

import { chainBoardIndex, chainRequiredAt, chainRules, chainTapVerdict, replayChain } from "../../src/lib/duel/chain";
import { generatePuzzle } from "../../src/lib/duel/generate.server";
import { driver as tendropDriver } from "./drivers/tendrop";
import { withSeededRandom } from "../../src/lib/duel/random";
import { splitPuzzle } from "../../src/lib/duel/secrets";
import { startSafeAreaServer } from "../safe-area-server";
import { CHROMIUM_PATHS, fixThemeClock, openThemeScreen } from "../theme-screens";

const args = process.argv.slice(2);
const opt = (name: string) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const OUT = opt("out") ?? ".shots/speed-redesign";
const TAG = opt("tag") ?? "after";
const AFTER = TAG !== "today";
const named = args.filter((a) => !a.startsWith("--"));
const SIZES: [number, number][] = [
  [375, 667],
  [390, 844],
];
mkdirSync(OUT, { recursive: true });
const CHROMIUM = CHROMIUM_PATHS.find((p): p is string => Boolean(p && existsSync(p)));
if (!CHROMIUM) throw new Error("no Chromium");

export interface Scene {
  name: string;
  /** The puzzle's public half: a seeded deal at a level, or a scripted one. */
  puzzle: () => unknown;
  /** Plays up to the frame; the screenshot follows. */
  act: (page: Page, full: Record<string, unknown>) => Promise<void>;
  /** Only in the after tree. */
  afterOnly?: boolean;
}

const dealt = (game: string, level: string) => () => withSeededRandom(41, () => generatePuzzle(game as never, level === "normal" ? {} : { level: level as never }));
const tapArena = async (page: Page, selector: string) => {
  const box = await page.locator(selector).first().boundingBox();
  if (box) await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
};

// ---------------------------------------------------------------- Flash
const FLASH = '[aria-label="Reaction area"]';
const flashRev = AFTER ? 9 : 8;
const flashGold = async (page: Page) => page.locator(`${FLASH}[data-flash-cue="gold"]`).waitFor({ timeout: 20_000 });
/** The board's own finish (the redesign), caught while it plays; today's run ends on its "Done" frame. */
const flashFinish = async (page: Page) => {
  const hit = await page.locator(`${FLASH}[data-flash-finish]`).waitFor({ timeout: 4_000 }).then(() => true, () => false);
  await page.waitForTimeout(hit ? 450 : 0);
};
const flashScenes: Scene[] = [
  ...(["easy", "expert"] as const).map((level) => ({
    name: level,
    puzzle: dealt("reaction", level),
    act: async (page: Page) => {
      await flashGold(page);
      await page.waitForTimeout(190);
      await tapArena(page, FLASH);
      await page.waitForTimeout(260);
    },
  })),
  {
    name: "trap-amber",
    afterOnly: true,
    puzzle: () => ({ type: "reaction", tapRev: flashRev, trapMs: 3_000, flashes: [12_000], decoys: [{ at: 900, color: "amber" }] }),
    act: async (page: Page) => {
      await page.locator(`${FLASH}[data-flash-decoy-kind="amber"]`).waitFor({ timeout: 20_000 });
      await page.waitForTimeout(300);
    },
  },
  {
    name: "trap-word",
    afterOnly: true,
    puzzle: () => ({ type: "reaction", tapRev: flashRev, trapMs: 3_000, flashes: [12_000], decoys: [{ at: 900, color: "word" }] }),
    act: async (page: Page) => {
      await page.locator(`${FLASH}[data-flash-decoy-kind="word"]`).waitFor({ timeout: 20_000 });
      await page.waitForTimeout(300);
    },
  },
  {
    name: "win",
    puzzle: () => ({ type: "reaction", tapRev: flashRev, flashes: [1_200, 2_700, 4_200], decoys: [{ at: 2_000, color: "teal" }] }),
    act: async (page: Page) => {
      for (const ms of [214, 187, 203]) {
        await flashGold(page);
        await page.waitForTimeout(ms - 40);
        await tapArena(page, FLASH);
        await page.waitForTimeout(400);
      }
      await flashFinish(page);
    },
  },
  {
    name: "loss",
    puzzle: () => ({ type: "reaction", tapRev: flashRev, flashes: [1_200, 3_200], decoys: [] }),
    act: async (page: Page) => {
      await flashGold(page);
      await page.waitForTimeout(200);
      await tapArena(page, FLASH);
      // About 1.75 s after the first gold showed: a false start some 250 ms before the second.
      await page.waitForTimeout(1_500);
      await tapArena(page, FLASH);
      await flashGold(page);
      await page.waitForTimeout(220);
      await tapArena(page, FLASH);
      await flashFinish(page);
    },
  },
];

// ---------------------------------------------------------------- Ascend
const ascendOrder = async (page: Page, count: number) => {
  const labels = await page.locator("[aria-label^='Circle ']").evaluateAll((els) => els.map((e) => Number(e.getAttribute("aria-label")!.slice(7))));
  const desc = await page.evaluate(() => Boolean(document.querySelector("[data-goal-line]")?.textContent?.match(/highest to lowest|largest first/i)));
  const order = [...labels].sort((a, b) => (desc ? b - a : a - b)).slice(0, count);
  for (const n of order) {
    // On the disc itself (stage 12's driver): a disc sliding mid-press never sends the press to its neighbour.
    await page.locator(`[data-game-stage] button[aria-label='Circle ${n}']`).first().dispatchEvent("click", undefined, { timeout: 5_000 });
    await page.waitForTimeout(90);
  }
};
/** The round's own clock has started (the 3-2-1 is over): the frame's figure or the board takes taps. */
const roundLive = async (page: Page) => {
  await page.locator("[data-round-intro], [data-countdown]").first().waitFor({ state: "detached", timeout: 8_000 }).catch(() => undefined);
  await page.waitForTimeout(3_300);
};
const ascendScenes: Scene[] = [
  ...(["easy", "expert"] as const).map((level) => ({
    name: level,
    puzzle: dealt("numhunt", level),
    act: async (page: Page) => {
      await roundLive(page);
      await ascendOrder(page, 5);
      await page.waitForTimeout(500);
    },
  })),
  {
    name: "win",
    puzzle: dealt("numhunt", "easy"),
    act: async (page: Page) => {
      await roundLive(page);
      await ascendOrder(page, 16);
      await page.waitForTimeout(900);
    },
  },
  {
    name: "loss",
    puzzle: () => ({ ...(dealt("numhunt", "easy")() as object), timeLimitMs: 9_000 }),
    act: async (page: Page) => {
      await roundLive(page);
      await ascendOrder(page, 6);
      // The buzzer: the board's loss (the redesign's, or the frame's default today) before the reveal.
      await page.locator("[data-round-layout][data-board-finish]").waitFor({ timeout: 12_000 });
      await page.waitForTimeout(500);
    },
  },
];

// ---------------------------------------------------------------- Don't Break the Chain
type Full = Record<string, unknown>;
/** Each link's right charm, from the game's own rules (stage 12's driver, drivers/speed.ts). */
function chainPath(p: Full): number[] {
  const P = p as never;
  const taps: { node: number; t: number }[] = [];
  for (let k = 0; k < chainRules(P).length; k++) {
    const replay = replayChain(P, { taps, reason: "timer" });
    const board = ((p.boards as unknown[][])[chainBoardIndex(replay.links, P)] ?? []) as unknown[];
    if (!chainRequiredAt(P, replay.links)) break;
    const node = board.findIndex((_, i) => chainTapVerdict(P, replay, { node: i, t: (k + 1) * 150 }) === "ok");
    if (node < 0) break;
    taps.push({ node, t: (k + 1) * 150 });
  }
  return taps.map((t) => t.node);
}
/** A charm that is wrong for link k+1 (after the first k right ones). */
function chainWrong(p: Full, path: number[], k: number): number {
  const P = p as never;
  const taps = path.slice(0, k).map((node, i) => ({ node, t: (i + 1) * 150 }));
  const replay = replayChain(P, { taps, reason: "timer" });
  const board = ((p.boards as unknown[][])[chainBoardIndex(replay.links, P)] ?? []) as unknown[];
  return board.findIndex((_, i) => chainTapVerdict(P, replay, { node: i, t: (k + 1) * 150 }) !== "ok");
}
const pressCharm = (page: Page, node: number) =>
  page.evaluate((node) => {
    const el = document.querySelector<HTMLElement>(`[data-game-stage] [data-pointer-index="${node}"]`);
    if (!el) return;
    const r = el.getBoundingClientRect();
    const at = { bubbles: true, cancelable: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, pointerId: 1, isPrimary: true, pointerType: "touch" };
    el.dispatchEvent(new PointerEvent("pointerdown", at));
    el.dispatchEvent(new PointerEvent("pointerup", at));
  }, node);
const playChain = async (page: Page, path: number[], to: number) => {
  for (let k = 0; k < Math.min(to, path.length); k++) {
    await pressCharm(page, path[k]!);
    await page.waitForTimeout(230);
  }
};
const chainScenes: Scene[] = [
  ...(["easy", "expert"] as const).map((level) => ({
    name: level,
    puzzle: dealt("chain", level),
    act: async (page: Page, full: Full) => {
      await roundLive(page);
      await playChain(page, chainPath(full), 9);
      await page.waitForTimeout(300);
    },
  })),
  {
    name: "reverse",
    puzzle: dealt("chain", "normal"),
    act: async (page: Page, full: Full) => {
      await roundLive(page);
      // Up to the reversal (after link 20 on Normal), caught mid-sweep.
      await playChain(page, chainPath(full), 20);
      await page.waitForTimeout(80);
    },
  },
  {
    name: "win",
    puzzle: dealt("chain", "easy"),
    act: async (page: Page, full: Full) => {
      await roundLive(page);
      await playChain(page, chainPath(full), 999);
      await page.waitForTimeout(700);
    },
  },
  {
    name: "loss",
    puzzle: dealt("chain", "easy"),
    act: async (page: Page, full: Full) => {
      await roundLive(page);
      const path = chainPath(full);
      await playChain(page, path, 8);
      // Easy forgives one wrong tap (its spare link): the second breaks the chain.
      await pressCharm(page, chainWrong(full, path, 8));
      await page.waitForTimeout(250);
      await pressCharm(page, chainWrong(full, path, 8));
      await page.waitForTimeout(450);
    },
  },
];

// ---------------------------------------------------------------- Tenfall
/** Taps the lowest tile on the board until the total goes past the target (a reset), through the arcade probe. */
async function tenfallOvershoot(page: Page) {
  await page.evaluate(() => {
    (window as unknown as { __arcadeProbe?: (s: object) => void; __tdState?: object }).__arcadeProbe = (s: object) => {
      (window as unknown as { __tdState?: object }).__tdState = s;
    };
  });
  const board = page.locator("[data-game-stage] [data-play-area]").first();
  for (let i = 0; i < 80; i++) {
    const s = await page.evaluate(() => (window as unknown as { __tdState?: { resets: number; tiles: { col: number; y: number }[] } }).__tdState);
    if (s && s.resets > 0) return;
    const t = s?.tiles.filter((x) => x.y > 20 * 256).sort((a, b) => b.y - a.y)[0];
    const box = await board.boundingBox();
    if (t && box) {
      const lane = await board.evaluate((el) => el.closest("[data-td-lane]") !== null);
      const tileH = 64 * (box.width / 360);
      const y = lane ? ((t.y / 256 + 64) / 584) * (box.height + tileH) - tileH / 2 : (Math.min(t.y / 256 + 24, 500) / 520) * box.height;
      await page.mouse.click(box.x + ((t.col + 0.5) / 4) * box.width, box.y + y);
    }
    await page.waitForTimeout(t ? 140 : 60);
  }
}
const tenfallScenes: Scene[] = [
  ...(["easy", "expert"] as const).map((level) => ({
    name: level,
    puzzle: dealt("tendrop", level),
    act: async (page: Page, full: Full) => {
      await roundLive(page);
      await tendropDriver.partial!({ page, puzzle: full } as never).catch(() => undefined);
      await page.waitForTimeout(300);
    },
  })),
  {
    name: "overshoot",
    puzzle: dealt("tendrop", "normal"),
    act: async (page: Page) => {
      await roundLive(page);
      await tenfallOvershoot(page);
      await page.waitForTimeout(90);
    },
  },
  {
    name: "win",
    puzzle: dealt("tendrop", "normal"),
    act: async (page: Page, full: Full) => {
      await roundLive(page);
      await tendropDriver.solve!({ page, puzzle: full } as never);
      await page.waitForTimeout(350);
    },
  },
  {
    name: "loss",
    puzzle: dealt("tendrop", "normal"),
    act: async (page: Page, full: Full) => {
      await roundLive(page);
      await tendropDriver.partial!({ page, puzzle: full } as never).catch(() => undefined);
      // The buzzer at 90 s: the targets' tally.
      await page.locator("[data-finish-targets]").waitFor({ timeout: 100_000 });
      await page.waitForTimeout(700);
    },
  },
];

// ---------------------------------------------------------------- Bonk
/**
 * Plays Bonk live through the arcade probe (window.__arcadeProbe, as the Tenfall driver): taps a risen target of the rule's
 * colour (and a diamond) once a person could have seen it; `wrongEvery` > 0 also taps a hedgehog now and then. The lawn's
 * burrows from whackLawn.renderer's own layout (whackRev 7), today's square grid otherwise.
 */
/** whackRev 7's layout (the after tree only; today's tree has no lawn). */
const lawnLayout: ((w: number, h: number, c: number, r: number) => { holes: { x: number; y: number; u: number }[] }) | null = await import(
  "../../src/lib/arcade/whackLawn.renderer" as string
).then((m) => m.lawnLayout, () => null);
async function bonkPlay(page: Page, ms: number, opts: { hedgehog?: boolean; until?: string } = {}) {
  await page.evaluate(() => {
    const w = window as unknown as { __arcadeProbe?: (s: object) => void; __bkState?: object };
    w.__arcadeProbe = (s: object) => { w.__bkState = s; };
  });
  const board = page.locator("[data-game-stage] [data-game-arena] .puzzle-board").first();
  const started = Date.now();
  const tapped = new Set<string>();
  while (Date.now() - started < ms) {
    if (opts.until && (await page.locator(opts.until).count())) return;
    const s = (await page.evaluate(() => (window as unknown as { __bkState?: unknown }).__bkState)) as
      | { tick: number; cols?: number; rows?: number; status: number[]; next: number; schedule: { at: number[]; hole: number[]; kind: number[]; flips: number[] }; dp?: { status: number[]; hole: number[]; at: number[] } }
      | undefined;
    if (s && s.tick >= 3_590) return; // the buzzer (60 s): the finish follows
    const box = await board.boundingBox({ timeout: 2_000 }).catch(() => null);
    if (!s || !box) { await page.waitForTimeout(40); continue; }
    let rule = 0;
    for (const f of s.schedule.flips) if (s.tick >= f) rule ^= 1;
    let pick = -1, key = "";
    for (let i = 0; i < s.next; i++) {
      if (s.status[i] !== 0 || s.tick - s.schedule.at[i]! < 14) continue;
      const k = s.schedule.kind[i]!;
      if (k === rule || (opts.hedgehog && k === 2)) { pick = s.schedule.hole[i]!; key = `t${i}`; if (k === 2) break; }
    }
    if (pick < 0 && s.dp) for (let d = 0; d < s.dp.at.length; d++) if (s.dp.status[d] === 0 && s.tick - s.dp.at[d]! >= 14) { pick = s.dp.hole[d]!; key = `d${d}`; }
    if (pick < 0 || tapped.has(key)) { await page.waitForTimeout(30); continue; }
    tapped.add(key);
    const cols = s.cols ?? 4, rows = s.rows ?? cols;
    let x: number, y: number;
    if (s.rows !== undefined && lawnLayout) {
      const hl = lawnLayout(box.width, box.height, cols, rows).holes[pick]!;
      x = hl.x; y = hl.y - hl.u * 0.3;
    } else {
      x = ((pick % cols) + 0.5) * (box.width / cols); y = (Math.floor(pick / cols) + 0.5) * (box.height / cols);
    }
    await page.mouse.click(box.x + x, box.y + y);
    await page.waitForTimeout(60);
  }
}
const bonkScenes: Scene[] = [
  ...(["easy", "expert"] as const).map((level) => ({
    name: level,
    puzzle: dealt("whack", level),
    act: async (page: Page) => {
      await roundLive(page);
      await bonkPlay(page, 5_000);
    },
  })),
  {
    name: "flip",
    puzzle: dealt("whack", "normal"),
    act: async (page: Page) => {
      await roundLive(page);
      await bonkPlay(page, 30_000, { until: "[data-bonk-banner][data-slam], [data-bonk-banner].ring-2" });
      await page.waitForTimeout(AFTER ? 160 : 120);
    },
  },
  {
    name: "hedgehog",
    puzzle: dealt("whack", "normal"),
    act: async (page: Page) => {
      await roundLive(page);
      await bonkPlay(page, 9_000, { hedgehog: true });
    },
  },
  {
    name: "win",
    puzzle: dealt("whack", "easy"),
    act: async (page: Page) => {
      await roundLive(page);
      await bonkPlay(page, 64_000);
      await page.waitForTimeout(AFTER ? 600 : 500);
    },
  },
  {
    name: "loss",
    puzzle: dealt("whack", "expert"),
    act: async (page: Page) => {
      await roundLive(page);
      await bonkPlay(page, 8_000, { hedgehog: true });
      // Then nothing to the buzzer: the run ends short of the win.
      await page.waitForFunction(() => ((window as unknown as { __bkState?: { tick: number } }).__bkState?.tick ?? 0) >= 3_599, undefined, { timeout: 70_000 });
      await page.waitForTimeout(450);
    },
  },
];

/* ---------------- Pull! ---------------- */
type ClayProbe = { tick: number; worldH?: number; x: number[]; y: number[]; vy: number[]; status: number[]; schedule: { vx: number[] }; sh?: number; rl?: number; shots: number };
async function pullPlay(page: Page, ms: number, opts: { shoot?: boolean; untilReload?: boolean; stopTick?: number } = {}): Promise<void> {
  // An autopilot inside the page (no round trips): each frame it reads the sim's state from the feedback probe and
  // dispatches the pointer events a player would, aimed at where a clay will be on the tick the tap is applied.
  await page.evaluate((shoot) => {
    const w = window as unknown as { __arcadeProbe?: (s: object) => void; __clState?: ClayProbeIn };
    type ClayProbeIn = { tick: number; worldH?: number; x: number[]; y: number[]; vy: number[]; status: number[]; schedule: { vx: number[] }; sh?: number; rl?: number };
    let last = -100;
    let reloadAt = -100;
    w.__arcadeProbe = (raw: object) => {
      const s = raw as ClayProbeIn;
      w.__clState = s;
      const board = document.querySelector('[data-game-stage] [data-game-arena="canvas"]') as HTMLElement | null;
      if (!board) return;
      const box = board.getBoundingClientRect();
      const H = s.worldH ?? 400;
      const fire = (type: string, x: number, y: number) =>
        board.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 7, pointerType: "touch", isPrimary: true }));
      if (s.sh !== undefined && s.sh <= 0 && (s.rl ?? -1) < 0 && s.tick - reloadAt > 20) {
        reloadAt = s.tick;
        const gx = box.left + box.width * 0.6, gy = box.top + box.height * 0.9;
        fire("pointerdown", gx, gy);
        fire("pointermove", gx, gy + 30);
        fire("pointerup", gx, gy + 30);
        return;
      }
      if (!shoot || (s.rl ?? -1) >= 0 || s.tick - last < 8) return;
      for (let i = 0; i < s.status.length; i++) {
        if (s.status[i] !== 1 || s.y[i]! / 256 > H * 0.78) continue;
        last = s.tick;
        // A tap is applied on the next tick: aim where the clay will be then.
        const wx = (s.x[i]! + s.schedule.vx[i]!) / 256;
        const wy = (s.y[i]! + s.vy[i]!) / 256;
        const x = box.left + (wx * box.width) / 360, y = box.top + (wy * box.height) / H;
        fire("pointerdown", x, y);
        fire("pointerup", x, y);
        return;
      }
    };
  }, opts.shoot !== false);
  const started = Date.now();
  while (Date.now() - started < ms) {
    const s = (await page.evaluate(() => (window as unknown as { __clState?: unknown }).__clState)) as ClayProbe | undefined;
    if (s && s.tick >= (opts.stopTick ?? 3_590)) return;
    if (s && opts.untilReload && (s.rl ?? -1) >= 0) return;
    await page.waitForTimeout(opts.untilReload ? 10 : 100);
  }
}
const waitTick = (page: Page, tick: number, timeout = 70_000) =>
  page.waitForFunction((t) => ((window as unknown as { __clState?: { tick: number } }).__clState?.tick ?? 0) >= t, tick, { timeout });
const pullScenes: Scene[] = [
  ...(["easy", "expert"] as const).map((level) => ({
    name: level,
    puzzle: dealt("clayshoot", level),
    act: async (page: Page) => {
      await roundLive(page);
      await pullPlay(page, 7_000);
    },
  })),
  {
    name: "reload",
    afterOnly: true,
    puzzle: dealt("clayshoot", "normal"),
    act: async (page: Page) => {
      await roundLive(page);
      // Mid-reload: the barrels broken open, the fresh shells going in. A reload missed by a frame is tried again.
      for (let tries = 0; tries < 3; tries++) {
        await pullPlay(page, 30_000, { untilReload: true });
        const caught = await page.waitForFunction(() => {
          const s = (window as unknown as { __clState?: { tick: number; rl?: number } }).__clState;
          return !!s && (s.rl ?? -1) >= 0 && (s.rl ?? 0) - s.tick <= 22 && (s.rl ?? 0) - s.tick >= 8;
        }, undefined, { timeout: 5_000, polling: "raf" }).then(() => true, () => false);
        if (caught) break;
      }
    },
  },
  {
    name: "win",
    puzzle: dealt("clayshoot", "easy"),
    act: async (page: Page) => {
      await roundLive(page);
      await pullPlay(page, 66_000);
      await page.waitForTimeout(AFTER ? 700 : 600);
    },
  },
  {
    // A strong run's end, held until every end-of-run moment has finished (the 150+ finale, or the tally's count).
    name: "finale",
    afterOnly: true,
    puzzle: dealt("clayshoot", "easy"),
    act: async (page: Page) => {
      await roundLive(page);
      await pullPlay(page, 66_000);
      await page.waitForTimeout(3_200);
    },
  },
  {
    name: "loss",
    puzzle: dealt("clayshoot", "expert"),
    act: async (page: Page) => {
      await roundLive(page);
      await pullPlay(page, 1_500, { shoot: false });
      await waitTick(page, 3_599);
      await page.waitForTimeout(450);
    },
  },
];

export const SCENES: Record<string, Scene[]> = { reaction: flashScenes, numhunt: ascendScenes, chain: chainScenes, tendrop: tenfallScenes, whack: bonkScenes, clayshoot: pullScenes };

const GAMES = named.length ? named : Object.keys(SCENES);
const server = await startSafeAreaServer({ cacheDir: `node_modules/.vite-speed-shots-${TAG}`, buildId: `speed-shots-${TAG}` });
fixThemeClock();
const { chromium } = await import("playwright");
const browser: Browser = await chromium.launch({ executablePath: CHROMIUM });

async function open(game: string, pub: unknown, w: number, h: number): Promise<{ page: Page; close: () => Promise<void> }> {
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
      },
    },
    { name: `${w}x${h}`, w, h, scale: 2 },
    async (ctx) => {
      // Pull!'s first-person 3D view (the engine's switch, for this run only; the full tier, as a phone's GPU draws it).
      if (AFTER && game === "clayshoot" && !args.includes("--2d")) await ctx.addInitScript("window.__DUELZ_3D__=['clayshoot']; window.__DUELZ_3D_FULL__=true;");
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
  return { page, close: () => context.close() };
}

for (const game of GAMES) {
  for (const scene of SCENES[game] ?? []) {
    if (scene.afterOnly && !AFTER) continue;
    const only = args.find((a) => a.startsWith("--scene="))?.slice(8);
    if (only && only !== scene.name) continue;
    const raw = scene.puzzle() as Record<string, unknown>;
    const pub = "seed" in raw || "decoys" in raw || "type" in raw ? (splitPuzzle(raw as never).pub ?? raw) : raw;
    for (const [w, h] of SIZES) {
      try {
        const { page, close } = await open(game, pub, w, h);
        await scene.act(page, raw);
        if (args.includes("--probe"))
          console.log(
            await page.evaluate(() => {
              const l = document.querySelector("[data-round-layout]");
              const b = document.querySelector("[data-figure-slot-box]");
              return JSON.stringify({ slot: l?.getAttribute("data-figure-slot"), hidden: (b as HTMLElement | null)?.hidden, html: b?.outerHTML.slice(0, 300), room: document.querySelector("[data-figure-room]") !== null, rect: b?.getBoundingClientRect(), region: document.querySelector("[data-figure-region], [data-play-region]")?.getBoundingClientRect(), arena: document.querySelector("[data-game-arena]")?.getBoundingClientRect(), kids: Array.from(document.querySelector("[data-game-stage] [data-stage-column]")?.children ?? []).map((k) => [k.tagName, k.className.toString().slice(0, 40), Math.round(k.getBoundingClientRect().top), Math.round(k.getBoundingClientRect().bottom)]), placed: (() => { const e = document.querySelector("[data-frame-placed], [data-frame-pending]"); return e ? [e.getAttribute("data-frame-placed"), Math.round(e.getBoundingClientRect().top), Math.round(e.getBoundingClientRect().bottom)] : null; })(), wrap: (() => { const e = document.querySelector("[data-flash-v9], [data-polish=numhunt]"); return e ? [Math.round(e.getBoundingClientRect().top), Math.round(e.getBoundingClientRect().bottom), getComputedStyle(e).paddingTop] : null; })(), layoutAttrs: Array.from(l?.attributes ?? []).map((a) => a.name + "=" + a.value) });
            }),
          );
        await page.screenshot({ path: `${OUT}/${game}-${scene.name}-${w}x${h}-${TAG}${args.includes("--2d") ? "-2d" : ""}.png` });
        await close();
        console.log(`${game} ${scene.name} ${w}x${h}`);
      } catch (e) {
        console.log(`${game} ${scene.name} ${w}x${h}: ${String((e as Error).message).split("\n")[0]}`);
      }
    }
  }
}
await browser.close();
await server.close();
process.exit(0);
