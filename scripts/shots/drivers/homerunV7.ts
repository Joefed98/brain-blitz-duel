/**
 * Screenshot driver for Home Run homerunRev 7 (comebacks build 2, 18 Dec 2026): the gallery's frames, played for real.
 * The innings comes from the dev audit hook (auditInput.ts: an input log the stage applies tick by tick, here the
 * flawless batter's, scripts/homerun-v7-oracle.ts), cut where the frame wants it; the driver then waits on the sim's own
 * tick (the stage's dev-only state hook). HR7_SHOT picks the frame (a design tool, not a check):
 *
 *   start  before the first pitch (the coach);   play  a pitch in flight, the lens on it (the default);
 *   gap    a hit into a lit gap, in flight;       loss  every pitch taken: strike three looking, three out;
 *   win    (the solve) the flawless innings to its end.
 */
import type { Driver, DriverCtx } from "../driver";
import type { ArcadeInputEvent } from "../../../src/lib/arcade/engine";
import { homerunCheckpoint, homerunGameFor, HOMERUN_CHECKPOINT_INTERVAL, HOMERUN_REV_7, type HomerunState } from "../../../src/lib/arcade/homerun";
import { homerunInningsPlan, hrLevelOf, HR5_INPUT_MODE, type HrLevel } from "../../../src/lib/arcade/homerunInnings";
import { encodeHomerunRun } from "../../../src/lib/duel/homerun";
import { oracleRunV7, playLogV7 } from "../../homerun-v7-oracle";
import { homerunDriver } from "./sportsOverhaul";

const SHOT = process.env["HR7_SHOT"] ?? "play";
const isV7 = (p: { homerunRev?: number }) => (p.homerunRev ?? 0) >= HOMERUN_REV_7;
const levelOf = (p: { level?: unknown }): HrLevel => hrLevelOf(typeof p.level === "string" ? p.level : null);

/** The frame's log and the tick to hold it at. */
function frame(seed: number, level: HrLevel): { events: ArcadeInputEvent[]; tick: number } {
  const full = oracleRunV7(seed, level) ?? [];
  const end = playLogV7(seed, full, level).inn!;
  const plan = homerunInningsPlan(seed, end.level);
  if (SHOT === "start") return { events: [], tick: 100 };
  if (SHOT === "loss") {
    // Only the swing choice touched (so the run counts as played), every pitch taken: the innings ends on strike three.
    const events: ArcadeInputEvent[] = [{ t: 5, k: HR5_INPUT_MODE, a: 1, b: 0, c: 0, d: 0 }];
    const s = playLogV7(seed, events, level);
    return { events, tick: s.inn!.endAt + 40 };
  }
  if (SHOT === "gap") {
    const h = end.hits.find((x) => x.gap) ?? end.hits.find((x) => x.st >= 0)!;
    return { events: full.filter((e) => e.t <= h.st), tick: h.at + 24 };
  }
  if (SHOT === "win") return { events: full, tick: end.endAt + 40 };
  // play: a pitch in flight past the first few, a curveball or a breaking ball where there is one, the count started.
  const hits = end.hits;
  const k = hits.findIndex((h, i) => i >= 3 && plan.pitches[h.i]!.kind !== 0) >= 0 ? hits.findIndex((h, i) => i >= 3 && plan.pitches[h.i]!.kind !== 0) : 3;
  const h = hits[k]!;
  const p = plan.pitches[h.i]!;
  return { events: full.filter((e) => e.t < h.rel - 1), tick: h.rel + Math.round(p.flight * 0.6) };
}

async function untilTick(ctx: DriverCtx, t: number) {
  await ctx.page.waitForFunction((at) => ((window as unknown as { __DUELZ_HR_STATE__?: HomerunState }).__DUELZ_HR_STATE__?.tick ?? -1) >= at, t, { timeout: 170_000, polling: 16 });
}

export const homerunV7Driver: Driver = {
  board: "[data-game-arena='canvas'] canvas",
  audit: (puzzle, part) => {
    if (!isV7(puzzle)) return null;
    if (part === "solve") return { events: oracleRunV7(puzzle.seed, levelOf(puzzle)) ?? [] };
    return { events: frame(puzzle.seed, levelOf(puzzle)).events };
  },
  partial: async (ctx) => {
    if (!isV7(ctx.puzzle)) return;
    const f = frame(ctx.puzzle.seed, levelOf(ctx.puzzle));
    // The capture shoots a moment after this returns: stop a little short of the frame's tick.
    await untilTick(ctx, f.tick - 30);
  },
  solveFromStart: true,
  solve: async (ctx) => {
    const level = levelOf(ctx.puzzle);
    const s = playLogV7(ctx.puzzle.seed, oracleRunV7(ctx.puzzle.seed, level) ?? [], level);
    await untilTick(ctx, s.inn!.endAt);
  },
  solveShotsMs: [400, 1400, 2600],
  answer: (puzzle) => {
    if (!isV7(puzzle)) return homerunDriver.answer!(puzzle);
    const level = levelOf(puzzle);
    const events = oracleRunV7(puzzle.seed, level) ?? [];
    const game = homerunGameFor(HOMERUN_REV_7, level);
    const at = new Map(events.map((e) => [e.t, e]));
    const checkpoints = [];
    let s = game.init(puzzle.seed);
    while (!game.isOver(s)) {
      s = game.step(s, at.get(s.tick + 1) ?? null);
      if (s.tick % HOMERUN_CHECKPOINT_INTERVAL === 0) checkpoints.push(homerunCheckpoint(s));
    }
    return encodeHomerunRun({ seed: puzzle.seed, claimedScore: game.score(s), events, endTick: s.tick, checkpoints });
  },
};
