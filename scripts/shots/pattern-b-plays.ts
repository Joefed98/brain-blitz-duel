/** Where each of the Pattern part B games stands in its review pictures (scripts/shots/pattern-b-looks.ts). */
import type { Page } from "playwright";

import { encodePipesLog, quarterTurns, runPipes, type PipesEvent } from "../../src/lib/duel/pipesValve";
import { rotateMask, tileOpenings } from "../../src/lib/duel/logic";
import { encodeGear, gearDealOf, gearSolution, gearTrain, type GearAction } from "../../src/lib/duel/ringsGear";
import { decodeMoves, encodeMoves } from "../../src/lib/duel/unblock";
import { encodeUntangleLog, type UntangleEvent, type UntanglePuzzleData } from "../../src/lib/duel/untangle";
import { utToPx } from "../../src/puzzles/untangleScene";
import type { PipesPuzzleData, PushPuzzleData, RingsPuzzleData, SlideDir, UnblockPuzzleData } from "../../src/lib/duel/types";
import { decodePushSolution, encodePushMoves, pushShutters, walkPushSolution } from "../../src/lib/duel/push";

import { findTrios, trioClaim, trioDealOf, trioDims, trioStart } from "../../src/lib/duel/trio";

export interface LooksBox {
  score: number;
  shown: number;
  parts: { name: string; value: number; shown: number; max: number | null }[];
  line: string;
}
export interface LooksPlay {
  /** Stage-state values that stand the board where the picture is taken ("start", "mid", "win", "loss", "box", "lossbox"). */
  seed: (full: never, state: string) => Record<string, unknown>;
  /** The answer such a board sends ("yours": the win, "lossyours": the loss). */
  answer: (full: never, state: string) => string;
  /** Anything more to do on the page once the board is up. */
  after?: (page: Page, full: never, state: string) => Promise<void>;
  /** The whole answer played on the screen by real input, where scripts/shots/drivers has no driver for today's rules. */
  solve?: (page: Page, full: never) => Promise<void>;
  winMs: number;
  lossMs: number;
  winBox: LooksBox;
  lossBox: LooksBox;
}

/** Every turn to the solution by its shorter way, nearest the source first, one every `gap` ms from `from`. */
function pipesTurns(full: PipesPuzzleData, skip: ReadonlySet<number>): Omit<PipesEvent & { k: "turn" }, "t">[] {
  const out: Omit<PipesEvent & { k: "turn" }, "t">[] = [];
  full.tiles.forEach((tile, cell) => {
    if (cell === full.source || skip.has(cell)) return;
    const now = tileOpenings(tile), to = full.solution![cell]! & 15;
    const n = quarterTurns(now, to);
    const dir = rotateMask(now, n) === to ? 1 : -1;
    for (let i = 0; i < n; i++) out.push({ k: "turn", cell, dir });
  });
  return out;
}

/** The deal's stored pushes walked out: about half for "mid", all but the last two for a loss. */
function heaveMoves(full: PushPuzzleData, state: string): SlideDir[] {
  const pushes = decodePushSolution(full.solution ?? ""), n = pushes.length;
  const upTo = state === "mid" ? Math.round(n * 0.55) : state.startsWith("loss") ? Math.max(0, n - 2) : n;
  return walkPushSolution(full.walls, full.pusher, full.crates, pushes.slice(0, upTo), pushShutters(full));
}

/** Turntable's shortest solution, whole for a win, two turns short for a loss, half for "mid". */
function gearPlay(full: RingsPuzzleData, state: string): GearAction[] {
  const deal = gearDealOf(full)!, all = gearSolution(gearTrain(deal.level), deal.start) ?? [], n = all.length;
  const upTo = state === "mid" ? Math.floor(n / 2) : state.startsWith("loss") ? Math.max(0, n - 1) : n;
  return all.slice(0, upTo).map((m, i) => ({ k: m.dir > 0 ? "r" : "l", i: m.ring, t: 4_000 + i * 2_500 }));
}

/** The proved drags in their order: about half for "mid", all but the last for a loss. */
function untangleDrops(full: UntanglePuzzleData, state: string): UntangleEvent[] {
  const order = full.order ?? [], upTo = ["start", "carry", "drop", "refuse"].includes(state) ? 0 : state === "mid" ? Math.floor(order.length / 2) : state.startsWith("loss") ? order.length - 1 : order.length;
  return order.slice(0, upTo).map((d, i) => ({ k: "m", d, x: full.home![d]![0]!, y: full.home![d]![1]!, t: 2_000 + i * 2_500 }));
}
export const LOOKS_PLAYS: Record<string, LooksPlay> = {
  pipes: {
    winMs: 3700,
    lossMs: 3200,
    seed: (raw, state) => {
      const full = raw as PipesPuzzleData;
      if (state === "start" || state === "intro") return {};
      const layer = full.layerMs ?? 1000;
      // pipesRev 7: before the water opens by itself at 35 s.
      const late = full.autoOpenMs ? 28_000 : 60_000;
      const turns = pipesTurns(full, new Set());
      const events: PipesEvent[] = [];
      if (state === "mid") {
        // Six layers of water: the pipes it has met are right, the rest as dealt.
        const all = pipesTurns(full, new Set()).map((e, i) => ({ ...e, t: late + i }));
        const open = late + all.length;
        const opened: PipesEvent[] = [...all, { t: open, k: "open" }];
        const depth = full.tiles.length > 40 ? 6 : 2;
        const run = runPipes(full, opened, open + depth * layer + 10);
        const need = new Set([...run.wet.keys(), ...run.front]);
        const kept = all.filter((e) => need.has(e.cell));
        events.push(...kept, { t: open, k: "open" });
        // The seeded log's last event sets the moment: a spare pipe turned once.
        const spare = full.tiles.findIndex((_, c) => !need.has(c));
        events.push({ t: open + depth * layer + Math.round(layer * 0.5), k: "turn", cell: spare, dir: 1 });
        return { pipeEvents: events };
      }
      // A loss as signed: one pipe near the water's last layer is never turned.
      let left = turns;
      if (state.startsWith("loss") || state === "spill") {
        const reach = runPipes(full, [...turns.map((e, i) => ({ ...e, t: i })), { t: turns.length, k: "open" }], 119_000).wet;
        const last = Math.max(...turns.map((e) => reach.get(e.cell) ?? 0));
        const kept = turns.filter((e) => (reach.get(e.cell) ?? 0) < last).sort((a, b) => reach.get(b.cell)! - reach.get(a.cell)!)[0]!.cell;
        left = turns.filter((e) => e.cell !== kept);
      }
      // Late in the round, so the page's own clock never moves the seeded water on.
      events.push(...left.map((e, i) => ({ ...e, t: late + i })));
      const open = late + left.length;
      events.push({ t: open, k: "open" });
      const end = runPipes(full, events, 119_000);
      // The moment after the last layer, set by one more (ignored) event.
      const spill = (() => {
        for (let t = open; t < 119_000; t += layer) if (runPipes(full, events, t).water === "drain") return state === "spill" ? t + (full.drainMs ?? 3000) * 0.12 : t - layer * 0.5;
        return open;
      })();
      events.push({ t: Math.round(state.startsWith("loss") || state === "spill" ? spill : end.filledAt! + 20), k: "open" });
      return { pipeEvents: events };
    },
    answer: (raw, state) => {
      const full = raw as PipesPuzzleData, events = LOOKS_PLAYS.pipes!.seed(raw, state.startsWith("loss") ? "loss" : "win")["pipeEvents"] as PipesEvent[];
      return encodePipesLog(runPipes(full, events, 120_000).sides, events);
    },
    // Each turn a tap on the side of the pipe it goes, then the source for the valve.
    solve: async (page, raw) => {
      const full = raw as PipesPuzzleData;
      const tap = async (cell: number, at: number) => {
        const box = (await page.locator(`[data-game-stage] [data-pipe-index="${cell}"]`).first().boundingBox())!;
        await page.mouse.click(box.x + box.width * at, box.y + box.height / 2);
      };
      for (const e of pipesTurns(full, new Set())) await tap(e.cell, e.dir > 0 ? 0.75 : 0.25);
      await tap(full.source, 0.5);
      // The water runs one layer at a time: long enough for the longest way round.
      await page.waitForTimeout(Math.min(28_000, (full.layerMs ?? 1000) * 24));
    },
    winBox: { score: 194, shown: 194, parts: [{ name: "Finished", value: 150, shown: 150, max: 150 }, { name: "Speed", value: 24, shown: 24, max: 30 }, { name: "Turns", value: 20, shown: 20, max: 20 }], line: "Solved in 53.2 s" },
    lossBox: { score: 116, shown: 116, parts: [{ name: "Progress", value: 116, shown: 116, max: 149 }], line: "22 of 25 tiles joined" },
  },
  push: {
    winMs: 3800,
    lossMs: 3200,
    seed: (raw, state) => (state === "start" || state === "intro" ? {} : { pushMoves: heaveMoves(raw as PushPuzzleData, state) }),
    answer: (raw, state) => encodePushMoves(heaveMoves(raw as PushPuzzleData, state.startsWith("loss") ? "loss" : "win")),
    // Swipes on a phone, the arrow keys with a mouse (a touch screen takes no keys).
    solve: async (page, raw) => {
      const keys: Record<SlideDir, [string, number, number]> = { U: ["ArrowUp", 0, -1], D: ["ArrowDown", 0, 1], L: ["ArrowLeft", -1, 0], R: ["ArrowRight", 1, 0] };
      const mouse = await page.evaluate(() => matchMedia("(hover: hover) and (pointer: fine)").matches);
      const box = (await page.locator(".hv-play").first().boundingBox())!, x = box.x + box.width / 2, y = box.y + box.height / 2;
      for (const dir of heaveMoves(raw as PushPuzzleData, "win")) {
        const [key, dx, dy] = keys[dir];
        if (mouse) await page.keyboard.press(key);
        else {
          await page.mouse.move(x, y);
          await page.mouse.down();
          await page.mouse.move(x + dx * 60, y + dy * 60, { steps: 4 });
          await page.mouse.up();
        }
        await page.waitForTimeout(150);
      }
    },
    winBox: { score: 194, shown: 194, parts: [{ name: "Finished", value: 150, shown: 150, max: 150 }, { name: "Speed", value: 24, shown: 24, max: 30 }, { name: "Moves", value: 20, shown: 20, max: 20 }], line: "Solved in 71.4 s" },
    lossBox: { score: 118, shown: 118, parts: [{ name: "Progress", value: 118, shown: 118, max: 149 }], line: "4 of 5 crates home" },
  },
  rings: {
    winMs: 3600,
    lossMs: 3500,
    seed: (raw, state) => (state === "start" || state === "intro" ? {} : { gearActions: gearPlay(raw as RingsPuzzleData, state) }),
    answer: (raw, state) => encodeGear(gearPlay(raw as RingsPuzzleData, state.startsWith("loss") ? "loss" : "win")),
    after: async (page, raw, state) => {
      // Mid-play stands with a wheel picked: the small one where there is one, as signed.
      if (state !== "mid") return;
      const deal = gearDealOf(raw as RingsPuzzleData)!, small = gearTrain(deal.level).rings.findIndex(([k]) => k === "P");
      const box = await page.locator(`[data-game-stage] [data-rg-ring="${Math.max(0, small)}"]`).first().boundingBox();
      if (box) await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    },
    winBox: { score: 196, shown: 196, parts: [{ name: "Finished", value: 150, shown: 150, max: 150 }, { name: "Speed", value: 26, shown: 26, max: 30 }, { name: "Turns", value: 20, shown: 20, max: 20 }], line: "Solved in 31.8 s" },
    lossBox: { score: 98, shown: 98, parts: [{ name: "Progress", value: 98, shown: 98, max: 130 }], line: "2 of 4 jewels placed" },
  },
  trio: {
    winMs: 3900,
    lossMs: 3600,
    // The claims are kept under the round's own start time, so the tiles are picked on the page.
    seed: () => ({}),
    answer: () => "log1:",
    after: async (page, raw, state) => {
      if (state === "start" || state === "intro") return;
      const deal = trioDealOf(raw as never)!, dims = trioDims(deal), goal = deal.level === "easy" ? 6 : deal.level === "hard" ? 12 : 10;
      const wanted = state.startsWith("win") || state === "box" ? goal + 2 : state === "mid" ? Math.round(goal * 0.6) : state === "wrong" ? 1 : goal - 3;
      let at = trioStart(deal);
      const tap = (slot: number) => page.locator(`[data-game-stage] [data-trio-card="${slot}"]`).dispatchEvent("pointerdown");
      for (let n = 0; n < wanted; n++) {
        const trio = findTrios(at.table, dims)[0]!;
        for (const slot of trio) await tap(slot);
        at = trioClaim(at, trio, dims)!;
      }
      if (state === "mid") for (const slot of findTrios(at.table, dims)[0]!.slice(0, 2)) await tap(slot);
      if (state === "wrong") {
        const right = findTrios(at.table, dims)[0]!;
        for (const slot of [right[0]!, right[1]!, at.table.findIndex((_, i) => !right.includes(i))]) await tap(slot);
        await page.waitForTimeout(350);
      } else await page.waitForTimeout(800);
    },
    winBox: { score: 194, shown: 194, parts: [{ name: "Finished", value: 150, shown: 150, max: 150 }, { name: "Speed", value: 24, shown: 24, max: 30 }, { name: "Extra trios", value: 20, shown: 20, max: 20 }], line: "10 of 10 trios" },
    lossBox: { score: 91, shown: 91, parts: [{ name: "Progress", value: 91, shown: 91, max: 130 }], line: "7 of 10 trios" },
  },
  unblock: {
    winMs: 3500,
    lossMs: 3700,
    // The lot keeps its moves in the component, so the stored route is set through its development hook.
    seed: () => ({}),
    answer: (raw, state) => {
      const all = decodeMoves((raw as UnblockPuzzleData).solution ?? "");
      return encodeMoves(state.startsWith("loss") ? all.slice(0, -1) : all);
    },
    after: async (page, raw, state) => {
      if (state === "start" || state === "intro") return;
      const all = decodeMoves((raw as UnblockPuzzleData).solution ?? "");
      const upTo = state === "mid" ? Math.round(all.length * 0.55) : state.startsWith("loss") ? all.length - 1 : all.length;
      await page.evaluate((s) => (window as unknown as { __duelzFinishSetup?: (k: string, p: unknown) => void }).__duelzFinishSetup?.("win", { solution: s }), encodeMoves(all.slice(0, upTo)));
      await page.waitForTimeout(500);
    },
    winBox: { score: 191, shown: 191, parts: [{ name: "Finished", value: 150, shown: 150, max: 150 }, { name: "Speed", value: 21, shown: 21, max: 30 }, { name: "Moves", value: 20, shown: 20, max: 20 }], line: "Solved in 38.2 s" },
    lossBox: { score: 114, shown: 114, parts: [{ name: "Progress", value: 114, shown: 114, max: 130 }], line: "1 of 2 cars lined up" },
  },
  untangle: {
    winMs: 3900,
    lossMs: 3600,
    seed: (raw, state) => ({ utEvents: untangleDrops(raw as UntanglePuzzleData, state) }),
    answer: (raw, state) => encodeUntangleLog(untangleDrops(raw as UntanglePuzzleData, state)),
    // "carry" holds the first proved bead over its place; "drop" lets it go; "refuse" lets it go on another bead.
    after: async (page, raw, state) => {
      if (!["carry", "drop", "refuse"].includes(state)) return;
      const full = raw as UntanglePuzzleData, k = full.order![0]!, box = (await page.locator("[data-ut-board]").first().boundingBox())!;
      const X = { bw: box.width, bh: box.height, pad: 26 };
      const at = (q: readonly number[]) => utToPx(X, q).map((v, i) => v + (i ? box.y : box.x)) as [number, number];
      const other = full.dots.findIndex((_, i) => i !== k && !full.pins.includes(i));
      await page.mouse.move(...at(full.dots[k]!));
      await page.mouse.down();
      await page.mouse.move(...at(state === "refuse" ? full.dots[other]! : full.home![k]!), { steps: 8 });
      if (state !== "carry") await page.mouse.up();
      await page.waitForTimeout(250);
      console.log(state, await page.locator("[data-play-count]").first().innerText().catch(() => "no count"));
    },
    // Every proved bead dragged home.
    solve: async (page, raw) => {
      const full = raw as UntanglePuzzleData, box = (await page.locator("[data-ut-board]").first().boundingBox())!;
      const at = (q: readonly number[]) => utToPx({ bw: box.width, bh: box.height, pad: 26 }, q).map((v, i) => v + (i ? box.y : box.x)) as [number, number];
      for (const d of full.order!) {
        await page.mouse.move(...at(full.dots[d]!));
        await page.mouse.down();
        await page.mouse.move(...at(full.home![d]!), { steps: 6 });
        await page.mouse.up();
        await page.waitForTimeout(200);
      }
    },
    winBox: { score: 196, shown: 196, parts: [{ name: "Finished", value: 150, shown: 150, max: 150 }, { name: "Speed", value: 26, shown: 26, max: 30 }, { name: "Moves", value: 20, shown: 20, max: 20 }], line: "2 moves, on par" },
    lossBox: { score: 82, shown: 82, parts: [{ name: "Progress", value: 82, shown: 82, max: 130 }], line: "6 of 8 crossings gone" },
  },
};
