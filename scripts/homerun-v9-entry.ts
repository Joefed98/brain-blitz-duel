/**
 * homerunRev 9's arcade-standard entry, exactly as it stood while rooms dealt it (until 26 Dec 2026). arcade-standard-check
 * still runs all of it as an earlier stamp, through `earlier` in scripts/arcade-standard/homerun.ts.
 *
 * arcade-standard-check's entry for `homerun` (Home Run, homerunRev 9 since 23 Dec 2026, the swipe is the swing:
 * runs 150 and hits or walks 50; see ./entry.ts and docs/arcade-standard/homerun.md). Perfect runs are the flawless
 * batter's (scripts/homerun-v9-oracle.ts, full swipes alone and smooth swipes alone) on rev 8's proved Normal deal, replayed through
 * the server path; at quick depth 24 of the 120 (spread through the deal), at full depth all of them and every level's.
 *
 * Changed on 23 Dec 2026 (the swipe is the swing): the entry follows the dealt stamp, homerunRev 9: the same innings and
 * parts, the flawless batter playing full swipes alone and smooth swipes alone (scripts/homerun-v9-oracle.ts). Rev 8's
 * entry is in git history; homerun-v8-check still proves rev 8's deal and scoring.
 *
 * Changed on 22 Dec 2026 (the agreed gameplay decisions, listed for Joe in the PR): the entry follows the dealt stamp,
 * homerunRev 8. Rev 7's entry is in git history; homerun-v7-check still proves rev 7's deal and scoring.
 *
 * Changed on 18 Dec 2026 (comebacks build 2, listed for Joe in the PR): the entry follows the dealt stamp, homerunRev 7.
 * Rev 5's entry (the innings) is in git history; rev 1–6 rounds replay as before (comebacks2-legacy-check,
 * homerun-innings-check).
 */
import { recordInput, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import { homerunGameFor, homerunStdParts, HOMERUN_INPUT_RANGES_V9, HOMERUN_REV_9, HOMERUN_STD_SPEC_V9, type HomerunState } from "../src/lib/arcade/homerun";
import { hr5InitInn, HR_LEVELS, HR9_INPUT_START, HR9_INPUT_SWING, HR8_ON_BASE_FULL, HR8_RUNS_FULL } from "../src/lib/arcade/homerunInnings";
import { HOMERUN_DEAL_V8 } from "../src/lib/duel/homerunDealV8.server";
import { HR_STYLES, type HrStyle } from "./homerun-v8-oracle";
import { oracleRunV9, playLogV9, storedScoreV9 } from "./homerun-v9-oracle";
import type { StdEntry, StdRun } from "./arcade-standard/entry";

const FULL = process.env["CHECKS_FULL"] === "1";
const REV = HOMERUN_REV_9;
const game = homerunGameFor(REV, "normal");
const normal = HOMERUN_DEAL_V8.normal;
const seeds = FULL ? [...normal] : normal.filter((_, i) => i % Math.ceil(normal.length / 24) === 0);

function replayed(seed: number, events: ArcadeInputEvent[], label: string, level: (typeof HR_LEVELS)[number] = "normal"): StdRun {
  // The stored score through the server's replay (with the phone's checkpoints); the parts from the same play.
  const score = storedScoreV9(seed, events, level);
  const parts = homerunStdParts(playLogV9(seed, events, level)) ?? [];
  return { label, score, parts: Object.fromEntries(parts.map((p) => [p.key, p.points])), partMaxes: Object.fromEntries(parts.map((p) => [p.key, p.max])) };
}

const oracle = (seed: number, level: (typeof HR_LEVELS)[number], style: HrStyle) => oracleRunV9(seed, level, style).events;

/** A built innings state (acted) with the given totals. */
const base = (over: Partial<ReturnType<typeof hr5InitInn>>): HomerunState => {
  const s = game.init(4242);
  return { ...s, acted: 1, inn: { ...s.inn!, ...over } };
};

export const homerunV9Entry: StdEntry = {
  type: "homerun",
  field: "homerunRev",
  rev: REV,
  before: 8,
  parts: HOMERUN_STD_SPEC_V9.parts,
  spec: HOMERUN_STD_SPEC_V9,
  liveSpec: true,
  perfect: () =>
    HR_STYLES.flatMap((style) => [
      ...seeds.map((seed) => replayed(seed, oracle(seed, "normal", style), `the flawless ${style} batter on rev-9 Normal deal seed ${seed}`)),
      ...(FULL ? HR_LEVELS.filter((l) => l !== "normal").flatMap((l) => HOMERUN_DEAL_V8[l].map((seed) => replayed(seed, oracle(seed, l, style), `the flawless ${style} batter on rev-9 ${l} seed ${seed}`, l))) : []),
    ]),
  played: () => {
    const seed = normal[0]!;
    const unstarted: ArcadeInputEvent[] = [];
    // Only a swipe's reading, never its start (every pitch taken).
    recordInput(unstarted, { t: 5, k: HR9_INPUT_SWING, a: 0, b: 1500, c: 0, d: 0 }, HOMERUN_INPUT_RANGES_V9);
    const early: ArcadeInputEvent[] = [];
    // One swipe long before the first pitch (no swing), the rest taken.
    recordInput(early, { t: 5, k: HR9_INPUT_START, a: 0, b: 0, c: 0, d: 0 }, HOMERUN_INPUT_RANGES_V9);
    return [replayed(seed, unstarted, "a swipe's reading without its start"), replayed(seed, early, "one swipe before the first pitch")];
  },
  idle: () => [replayed(normal[1]!, [], "no input at all")],
  core: { fullAt: HR8_RUNS_FULL, at: (v) => base({ runs: v }), parts: homerunStdParts },
  extra(ok) {
    const p = (s: HomerunState, k: string) => homerunStdParts(s)!.find((x) => x.key === k)!.points;
    ok(HOMERUN_STD_SPEC_V9.parts.map((x) => `${x.key}:${x.max}`).join() === "core:150,onbase:50", "homerunRev 9's parts (150 + 50)");
    for (let n = 0; n <= 12; n++) ok(p(base({ onBase: n }), "onbase") === Math.min(50, 5 * n), `${n} hits or walks → ${Math.min(50, 5 * n)}`);
    for (let n = 0; n <= 12; n++) ok(p(base({ runs: n }), "core") === Math.min(150, 15 * n), `${n} runs → ${Math.min(150, 15 * n)}`);
    ok(game.score(base({ runs: 4, onBase: 1 })) === 65, "a grand slam alone is 65");
    ok(p(base({ runs: 6, onBase: 10 }), "core") === p(base({ runs: 6 }), "core"), "the hits and walks never cost runs");
    ok(game.score(base({ runs: 6, onBase: 6, gaps: 5, eye: 5, phits: 4 })) === game.score(base({ runs: 6, onBase: 6 })), "gap hits, balls taken and perfect hits add nothing of their own");
    ok(game.score(base({ runs: HR8_RUNS_FULL, onBase: HR8_ON_BASE_FULL })) === 200, `${HR8_RUNS_FULL} runs and ${HR8_ON_BASE_FULL} hits or walks → 200`);
    ok(game.score(base({ runs: HR8_RUNS_FULL - 1, onBase: HR8_ON_BASE_FULL })) < 200, "a run short of the full core is short of 200");
    ok(base({}).rev === REV && base({}).inn!.level === "normal9", "the dealt game's state carries homerunRev 9 on its own Normal");
  },
};
