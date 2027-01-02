/**
 * Landing Lights on the arcade scoring standard (docs/arcade-standard/landing.md), born on it at landingRev 1 (Dec 2026);
 * landingRev 2 since 22 Dec 2026 (no landing scores 0, a touched run stays below 200); landingRev 3, then 4, since 2 Jan 2027 (the level pace: each level's own goal).
 * Landings 120 (a straight line on landing points, full at the level's goal; a low-fuel landing counts 2), Survive 50
 * (the share of the 75 s flown without a touch), Clean 30 (less 5 for each close call over 1 s and each diversion). Total 200.
 *
 * perfect(): every level's room deals (generatePuzzle from room seeds 0–9), each flown by its own planner's drag log
 * (lib/arcade/landingDeal.ts) as a phone sends it, replayed through the server's replayLandingRun and split into parts by
 * landingStdParts (what the reveal reads).
 */
import { landingLevelSpec, landingStdParts, LANDING_LEVELS, LL_RUN_TICKS, LL_STD_SPEC, landingInit, type LandingState } from "../../src/lib/arcade/landing";
import { dealLanding } from "../../src/lib/arcade/landingDeal";
import { LIVE_BANDS } from "../../src/lib/arcade/liveBands";
import { generatePuzzle } from "../../src/lib/duel/generate.server";
import { replayLandingRun, type LandingPuzzleData } from "../../src/lib/duel/landing";
import { PUZZLE_INSTRUCTIONS } from "../../src/lib/duel/instructions";
import { roomSeed } from "../arcade-skill-bands/games";
import { landingPhoneRun } from "../landing-run";
import type { StdEntry, StdRun } from "./entry";

const record = (s: LandingState) => Object.fromEntries((landingStdParts(s) ?? []).map((p) => [p.key, p.points]));
const maxes = (s: LandingState) => Object.fromEntries((landingStdParts(s) ?? []).map((p) => [p.key, p.max]));
const deal = (n: number, level: (typeof LANDING_LEVELS)[number]) =>
  generatePuzzle("landing", { bankSeed: roomSeed(n), ...(level !== "normal" ? { level } : {}) }) as LandingPuzzleData;
const NORMAL = deal(3, "normal");
/** A touch at tick 0 (Survive pays nothing) with six close calls (Clean pays nothing): only the core earns. */
const coreOnly = (pts: number): LandingState => ({
  ...landingInit("normal", NORMAL.arrivals, 4),
  landings: Array.from({ length: pts }, (_, i) => ({ id: i, c: 0, kind: 0, tick: 0, fuel: 0 })),
  acted: 1,
  tick: 1,
  pts,
  close: 6,
  crash: { tick: 0, a: 0, b: 1, x: 0, y: 0 },
});

export const entry: StdEntry = {
  type: "landing",
  field: "landingRev",
  rev: 4,
  parts: LL_STD_SPEC.parts,
  spec: LL_STD_SPEC,
  liveSpec: true,
  perfect(): StdRun[] {
    const out: StdRun[] = [];
    for (const level of LANDING_LEVELS)
      for (let n = 0; n < 10; n++) {
        const p = deal(n, level);
        const r = replayLandingRun(p, landingPhoneRun(p, dealLanding(p.seed, level, 4).events).answer);
        // The spec's own maxima are Normal's; every level's parts have the same maxima (only Landings' count differs).
        out.push({ label: `the planner on room seed ${n} at ${level}, replayed`, score: r.score, parts: record(r.state), partMaxes: maxes(r.state) });
      }
    return out;
  },
  played(): StdRun[] {
    // The planner's paths for the first 10 s and nothing after: a plane lands, and the rest fly on unattended.
    const some = replayLandingRun(NORMAL, landingPhoneRun(NORMAL, dealLanding(NORMAL.seed, "normal", 4).events, { stopAt: 600 }).answer);
    // landingRev 2 (docs/gameplay/games/landing.md): a run without a single landing scores 0, whatever was pressed.
    const press = replayLandingRun(NORMAL, landingPhoneRun(NORMAL, [{ t: 5, k: 7, a: 180, b: 320, c: 1 }, { t: 6, k: 7, a: 180, b: 320, c: 0 }]).answer);
    return [
      { label: "paths for the first 10 s, then nothing (room seed 3)", score: some.score },
      { label: "one press on empty sky, then nothing: no landing (room seed 3)", score: press.score, want: 0 },
    ];
  },
  idle(): StdRun[] {
    return [{ label: "no input for the whole 75 s (room seed 3)", score: replayLandingRun(NORMAL, landingPhoneRun(NORMAL, []).answer).score }];
  },
  core: {
    fullAt: landingLevelSpec("normal").goal,
    at: (v: number) => coreOnly(v),
    parts: landingStdParts,
  },
  extra(ok) {
    for (const level of LANDING_LEVELS) {
      const p = deal(0, level);
      ok((p.level ?? "normal") === level && p.landingRev === 4, `landing: ${level} deals landingRev 4 at its level`);
    }
    const s = { ...landingInit("normal", [], 4), acted: 1, tick: LL_RUN_TICKS, landings: [{ id: 0, c: 0, kind: 0, tick: 1, fuel: 0 }], pts: 1 };
    const clean = (close: number, diverts: number) => landingStdParts({ ...s, close, diverts: Array.from({ length: diverts }, (_, i) => ({ id: i, c: 0, kind: 0, tick: 1, x: 0, y: 0, vx: 0, vy: 0 })) }).find((q) => q.key === "clean")!.points;
    ok(clean(0, 0) === 30 && clean(1, 0) === 25 && clean(0, 1) === 25 && clean(3, 3) === 0, "landing: Clean is 30 less 5 a close call and 5 a diversion, never below 0");
    const help = PUZZLE_INSTRUCTIONS.landing.score;
    ok(help.includes("Total 200.") && LL_STD_SPEC.parts.every((q) => help.includes(q.label) && help.includes(String(q.max))), `landing: the help states every part and "Total 200.": ${help}`);
    ok((LIVE_BANDS.landing as { std?: unknown }).std === LL_STD_SPEC, "landing: LIVE_BANDS carries the spec");
  },
};
