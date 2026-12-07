/**
 * Bonk and Pull! (stage 12, 4 Dec 2026): canvas runs with nothing to click by name, so the drivers play the fairness
 * kit's near-perfect player through the dev audit hook (src/lib/arcade/auditInput.ts, read by both stages since this
 * change). The log is worked out in Node from the intro example the tool deals, so the page plays an ordinary run that
 * the server grades as usual. The solve resolves when the stage sends its run to be graded (the end of the run, where
 * each game's finish plays); mid-play and the half-played time-out run play the first half of the same log.
 */
import { decodeClayRun } from "../../../src/lib/duel/clayShoot";
import { decodeWhackRun } from "../../../src/lib/duel/whack";
import { makeRng, SKILLS } from "../../puzzle-fairness/kit";
import { KITS_ENGINE } from "../../puzzle-fairness/kits-engine";
import { isPracticeGrade, type AuditInput, type Driver, type FullPuzzle } from "../driver";

type EngineGame = "whack" | "clayshoot";

const cache = new Map<string, { events: NonNullable<AuditInput["events"]>; endTick: number }>();

function played(game: EngineGame, puzzle: FullPuzzle) {
  const key = `${game}:${puzzle.seed}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const kit = KITS_ENGINE.find((k) => k.type === game);
  if (!kit) throw new Error(`no fairness kit for ${game}`);
  const play = kit.play(puzzle, makeRng(20261204), SKILLS.near);
  const raw = play.steps.at(-1)?.answer ?? "";
  const run = game === "whack" ? decodeWhackRun(raw) : decodeClayRun(raw, puzzle.clayRev);
  const events = run.events.map((e) => ({ t: e.t, k: e.k, a: e.a, b: e.b, c: e.c, d: e.d ?? 0 }));
  const endTick = run.endTick || Math.max(0, ...events.map((e) => e.t));
  const out = { events, endTick };
  cache.set(key, out);
  return out;
}

function engineDriver(game: EngineGame): Driver {
  return {
    solveFromStart: true,
    audit: (puzzle, part) => {
      const { events, endTick } = played(game, puzzle);
      return { events: part === "mid" ? events.filter((e) => e.t <= endTick / 2) : events };
    },
    // The whole run plays from the log; the solve is its end, when the stage sends the run to be graded.
    solve: async ({ page }) => {
      await page.waitForRequest((r) => isPracticeGrade(r.url()), { timeout: 180_000 });
    },
    solveShotsMs: [150, 500, 900],
  };
}

export const ENGINE_DRIVERS: Record<EngineGame, Driver> = {
  whack: engineDriver("whack"),
  clayshoot: engineDriver("clayshoot"),
};
