/**
 * Crazy Golf's round ends by real play: the proved routes (scripts/minigolf-v7-play.ts) as the input log. The win holes all
 * five; the clock loss leaves the last hole unplayed; the stroke loss taps the last hole's ball about until its limit.
 */
import { recordInput, type ArcadeInputEvent } from "../../../src/lib/arcade/engine";
import { MG_AIM, MG_INPUT_PUTT, minigolfGameFor, type MgLevel } from "../../../src/lib/arcade/minigolf";
import type { MinigolfPuzzleData } from "../../../src/lib/duel/types";
import { playCourseV7, witnessV7 } from "../../minigolf-v7-play";
import type { AuditInput, DriverCtx, FullPuzzle } from "../driver";
import type { Recipes } from "./recipe";

function log(puzzle: FullPuzzle, end: "win" | "clock" | "strokes"): AuditInput {
  const p = puzzle as MinigolfPuzzleData;
  const level = (p.level ?? "normal") as MgLevel;
  const { events } = playCourseV7(p.holes!, p.pars, level, witnessV7());
  if (end === "win") return { events };
  const game = minigolfGameFor(p.pars, p.golfRev!, { holes: p.holes!, level });
  const by = new Map(events.map((e) => [e.t, e]));
  const played: ArcadeInputEvent[] = [];
  let s = game.init(1);
  let side = 1;
  while (!game.isOver(s)) {
    const t = s.tick + 1;
    let e = by.get(t) ?? null;
    if (s.hole === 4) {
      e = null;
      if (end === "clock") break;
      if (s.phase === MG_AIM && s.tick % 40 === 0) {
        recordInput(played, { t, k: MG_INPUT_PUTT, a: 4096 * side, b: 0, c: 60, d: 0 }, game.inputRanges);
        side = -side;
        e = played[played.length - 1]!;
      }
    } else if (e) played.push(e);
    s = game.step(s, e);
  }
  return { events: played };
}

/** Mid-play: the first shot drawn back (as the signed frames), let go never. */
async function aim({ page, wait }: DriverCtx): Promise<void> {
  await wait(4500);
  const { width, height } = page.viewportSize()!;
  await page.mouse.move(width / 2, height * 0.55);
  await page.mouse.down();
  for (let i = 1; i <= 6; i++) await page.mouse.move(width / 2, height * 0.55 + i * 15);
}

export default {
  easy: { level: "easy", play: aim },
  expert: { level: "expert", play: aim },
  win: { audit: (p) => log(p, "win") },
  "loss-clock": { audit: (p) => log(p, "clock") },
  "loss-strokes": { audit: (p) => log(p, "strokes") },
} satisfies Recipes;
