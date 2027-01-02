/**
 * Outpost: the deal's own proved run (outpostRev 1: opOracleEvents; 2: outpost-crossing-deal.ts; 3: outpost-valleys-deal.ts) played through the dev audit hook
 * (ArcadeCanvasStage reads it). The mid-play frame: the proved run up to OUTPOST_SHOT_CUT (default tick 1500, wave 2 with
 * the first towers up), shot OUTPOST_SHOT_WAIT ms in (default 25 s); the solve: the whole run, so every wave is held, the
 * finish plays and the run is sent to be graded. The "full" reveal swaps in the same run.
 *
 * OUTPOST_SHOT_START=1: the mid-play frame is the untouched start (the mockup's first frame), nothing played.
 * OUTPOST_SHOT_LOSS=1: the solve plays only the first two builds, so the waves overrun the outpost (the red loss).
 * OUTPOST_SHOT_HOLD=1: after the wait, a 0.45 s press on the first Bolt (the mockup's play 1: its paths in the tray).
 */
import { STAGE, isPracticeGrade, type Driver } from "../driver";
import { OP_BUILD, opLevelOf, opOracleEvents, opStep, outpostGameFor } from "../../../src/lib/arcade/outpost";
import { opTapCentres } from "../../../src/lib/arcade/outpost.renderer";
import { decodeInputEvents, encodeInputEvents } from "../../../src/lib/arcade/engine";
import { crossingRunString, OUTPOST_CROSSING_BANK } from "../../outpost-crossing-deal";
import { outpostOracleRun } from "../../outpost-oracle";
import { vyLevelOf } from "../../../src/lib/duel/outpostValleys";
import { OUTPOST_VALLEYS_BANK, valleysRunString } from "../../outpost-valleys-deal";

/* eslint-disable @typescript-eslint/no-explicit-any */
/** outpostRev 2: the player that proved the deal plays it again. */
const crossing = (puzzle: any) => decodeInputEvents(OUTPOST_CROSSING_BANK.solve(Number(puzzle.seed), opLevelOf(puzzle.level)) ?? encodeInputEvents([]));
/** outpostRev 3: the same, its deal's proving player. */
const valleys = (puzzle: any) => decodeInputEvents(OUTPOST_VALLEYS_BANK.solve(Number(puzzle.seed), vyLevelOf(puzzle.level)) ?? encodeInputEvents([]));
const eventsOf = (puzzle: any) => (puzzle.outpostRev === 3 ? valleys(puzzle) : puzzle.outpostRev === 2 ? crossing(puzzle) : opOracleEvents(Number(puzzle.seed), opLevelOf(puzzle.level))).map((e) => ({ ...e, d: e.d ?? 0 }));

export const outpostDriver: Driver = {
  board: `${STAGE} canvas`,
  solveFromStart: true,
  audit: (puzzle, part) => {
    if (part === "mid" && process.env.OUTPOST_SHOT_START) return null;
    const all = eventsOf(puzzle);
    if (part !== "mid" && process.env.OUTPOST_SHOT_LOSS) return { events: all.filter((e) => e.a === OP_BUILD).slice(0, 2) };
    const cut = part === "mid" ? Number(process.env.OUTPOST_SHOT_CUT ?? 1500) : Infinity;
    return { events: all.filter((e) => e.t <= cut) };
  },
  partial: async ({ page, puzzle, wait }) => {
    if (!process.env.OUTPOST_SHOT_START) await wait(Number(process.env.OUTPOST_SHOT_WAIT ?? 25_000));
    if (!process.env.OUTPOST_SHOT_HOLD) return;
    // The towers as the cut left them, and where the first Bolt's tap circle is on the field.
    const level = opLevelOf((puzzle as any).level);
    const cut = Number(process.env.OUTPOST_SHOT_CUT ?? 1500);
    const events = eventsOf(puzzle).filter((e) => e.t <= cut);
    let s = outpostGameFor(level, (puzzle as any).outpostRev).init(Number((puzzle as any).seed));
    for (const e of events) {
      while (s.tick + 1 < e.t) s = opStep(s, null);
      s = opStep(s, e);
    }
    const pad = s.tw.indexOf(0);
    const box = await page.locator(`${STAGE} canvas`).first().boundingBox();
    if (pad < 0 || !box) return;
    const [x, y] = opTapCentres(s, { width: box.width, height: box.height })[pad]!;
    await page.mouse.move(box.x + x, box.y + y);
    await page.mouse.down();
    await wait(450);
    await page.mouse.up();
  },
  solve: async ({ page }) => {
    await page.waitForRequest((r) => isPracticeGrade(r.url()), { timeout: 320_000 });
  },
  solveShotsMs: [150, 1200, 2400],
  answer: (puzzle: any) => puzzle.outpostRev === 3 ? valleysRunString(Number(puzzle.seed), vyLevelOf(puzzle.level), valleys(puzzle)) : puzzle.outpostRev === 2 ? crossingRunString(Number(puzzle.seed), opLevelOf(puzzle.level), crossing(puzzle)) : outpostOracleRun(Number(puzzle.seed), opLevelOf(puzzle.level)).raw,
};
