/**
 * Speed drivers (stage 12, 4 Dec 2026): Flash, Ascend and Don't Break the Chain, played for real through the stage on
 * the intro example the tool deals. They are timed runs, so the inputs are sent from the page as the round runs:
 *
 *   Flash      an in-page watcher taps the reaction area 130 ms after each gold flash shows (the server counts a tap
 *              from 100 ms; decoys are never tapped); the run ends when the last flash settles ("Done", reaction.done),
 *              so the solve resolves on the grade request.
 *   Ascend     the discs by their labels ("Circle 11"), lowest first; the last tap finishes the board (the finish).
 *   Chain      the path worked out in Node with the game's own rules (chainTapVerdict), each charm pressed by its
 *              data-pointer-index; the 40th link is the finish (fireChainFinish, chain.finishShine).
 *
 * Presses are dispatched on the elements themselves (pointerdown / click, which the stages listen for), so a disc or
 * charm sliding to a new place mid-press can never send the press to its neighbour.
 */
import type { Page } from "playwright";

import { chainBoardIndex, chainRequiredAt, chainRules, chainTapVerdict, replayChain } from "../../../src/lib/duel/chain";
import { isPracticeGrade, STAGE, type Driver, type FullPuzzle } from "../driver";

/* ------------------------------------------------------------------ Flash */

/** Starts the in-page tapper: taps each gold flash up to `limit` flashes in all; resolves once that many are tapped. */
async function flashTapper(page: Page, limit: number) {
  await page.evaluate(
    ({ stage, limit }) => {
      const w = window as unknown as { __shotFlash?: { limit: number; taps: number; stop?: () => void } };
      if (w.__shotFlash) {
        w.__shotFlash.limit = limit;
        return;
      }
      const state = { limit, taps: 0, stop: undefined as undefined | (() => void) };
      w.__shotFlash = state;
      let armed = true;
      let frame = 0;
      const loop = () => {
        const arena = document.querySelector<HTMLElement>(`${stage} button[aria-label="Reaction area"]`);
        const gold = arena?.dataset["flashCue"] === "gold";
        if (!gold) armed = true;
        else if (arena && armed && state.taps < state.limit) {
          armed = false;
          // The server counts a tap from 100 ms after the flash; 130 ms is a quick, honest reaction.
          window.setTimeout(() => {
            if (arena.dataset["flashCue"] !== "gold") return;
            const r = arena.getBoundingClientRect();
            const at = { bubbles: true, cancelable: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, pointerId: 1, isPrimary: true, pointerType: "touch" };
            arena.dispatchEvent(new PointerEvent("pointerdown", at));
            arena.dispatchEvent(new PointerEvent("pointerup", at));
            state.taps += 1;
          }, 130);
        }
        frame = requestAnimationFrame(loop);
      };
      frame = requestAnimationFrame(loop);
      state.stop = () => cancelAnimationFrame(frame);
    },
    { stage: STAGE, limit },
  );
  if (Number.isFinite(limit))
    await page.waitForFunction(
      (n) => ((window as unknown as { __shotFlash?: { taps: number } }).__shotFlash?.taps ?? 0) >= n,
      limit,
      { timeout: 120_000, polling: 100 },
    );
}

const flashCount = (p: FullPuzzle) => (p.flashes as number[]).length;

const reaction: Driver = {
  board: "button[aria-label='Reaction area']",
  solveFromStart: true,
  // Three flashes taken (about 20 s into the run), then the round is left to run out.
  partial: async ({ page, puzzle }) => flashTapper(page, Math.min(3, Math.max(1, flashCount(puzzle) - 1))),
  solve: async ({ page }) => {
    const graded = page.waitForRequest((r) => isPracticeGrade(r.url()), { timeout: 150_000 });
    await flashTapper(page, Number.POSITIVE_INFINITY);
    await graded;
  },
  // The last time stays up for a second, then "Done" (the gold pulse plays from the start).
  solveShotsMs: [150, 600, 1300],
};

/* ------------------------------------------------------------------ Ascend */

const ascending = (p: FullPuzzle) =>
  [...new Set((p.spots as { n: number }[]).map((s) => s.n))].sort((a, b) => (p.descending ? b - a : a - b));

async function tapDisc(page: Page, n: number) {
  const disc = page.locator(`${STAGE} button[aria-label="Circle ${n}"]`).first();
  await disc.waitFor({ timeout: 10_000 });
  await disc.dispatchEvent("click");
  await page.waitForTimeout(90);
}

const numhunt: Driver = {
  board: "[data-ascend-art]",
  partial: async ({ page, puzzle }) => {
    const order = ascending(puzzle);
    for (const n of order.slice(0, Math.floor(order.length / 2))) await tapDisc(page, n);
  },
  solve: async ({ page, puzzle }) => {
    const order = ascending(puzzle);
    const rest = order.slice(Math.floor(order.length / 2));
    for (const n of rest.slice(0, -1)) await tapDisc(page, n);
    const last = page.locator(`${STAGE} button[aria-label="Circle ${rest.at(-1)}"]`).first();
    await last.dispatchEvent("click");
  },
  solveShotsMs: [120, 450, 850],
};

/* ------------------------------------------------------------------ Chain */

/** The node index to press for each link, from the game's own rules (any matching unused charm is right). */
function chainPath(p: FullPuzzle): number[] {
  const length = chainRules(p).length;
  const taps: { node: number; t: number }[] = [];
  for (let k = 0; k < length; k++) {
    // Up to the last tap: a recovering chain (chainDepthRev 5) breaks again if it is read on to the buzzer.
    const replay = replayChain(p, { taps, reason: "timer" }, taps.at(-1)?.t ?? 0);
    const board = (p.boards as unknown[][])[chainBoardIndex(replay.links, p)] ?? [];
    const need = chainRequiredAt(p, replay.links);
    const node = board.findIndex((_, i) => chainTapVerdict(p, replay, { node: i, t: (k + 1) * 150 }) === "ok");
    if (node < 0 || !need) throw new Error(`chain: no charm for link ${k + 1}`);
    taps.push({ node, t: (k + 1) * 150 });
  }
  return taps.map((t) => t.node);
}

async function pressCharm(page: Page, node: number) {
  await page.evaluate(
    ({ stage, node }) => {
      const el = document.querySelector<HTMLElement>(`${stage} [data-pointer-index="${node}"]`);
      if (!el) throw new Error(`no charm ${node}`);
      const r = el.getBoundingClientRect();
      const at = { bubbles: true, cancelable: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, pointerId: 1, isPrimary: true, pointerType: "touch" };
      el.dispatchEvent(new PointerEvent("pointerdown", at));
      el.dispatchEvent(new PointerEvent("pointerup", at));
    },
    { stage: STAGE, node },
  );
}

/** Presses the charms for links [from, to); waits for each link to land (the stage's link count) before the next. */
async function playChain(page: Page, path: number[], from: number, to: number, last = false) {
  const links = () => page.evaluate((stage) => Number(document.querySelector<HTMLElement>(`${stage} [data-chain-count]`)?.dataset.chainCount ?? -1), STAGE);
  for (let k = from; k < to; k++) {
    await pressCharm(page, path[k]!);
    if (last && k === to - 1) return;
    await page
      .waitForFunction(
        ({ stage, want }) => Number(document.querySelector<HTMLElement>(`${stage} [data-chain-count]`)?.dataset.chainCount ?? -1) >= want,
        { stage: STAGE, want: k + 1 },
        { timeout: 2_000, polling: 16 },
      )
      .catch(async () => {
        throw new Error(`chain: link ${k + 1} did not land (shows ${await links()})`);
      });
    await page.waitForTimeout(110);
  }
}

const chain: Driver = {
  board: "[data-play-area]",
  solveFromStart: true,
  // About half the chain, then the round is left alone (the chain breaks for want of momentum and the reveal shows).
  partial: async ({ page, puzzle }) => {
    const path = chainPath(puzzle);
    await playChain(page, path, 0, Math.floor(path.length / 2));
  },
  solve: async ({ page, puzzle }) => {
    const path = chainPath(puzzle);
    await playChain(page, path, 0, path.length, true);
  },
  solveShotsMs: [120, 450, 850],
};

export const SPEED_DRIVERS: Record<string, Driver> = { reaction, numhunt, chain };
