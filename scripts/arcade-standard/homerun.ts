/**
 * arcade-standard-check's entry for `homerun` (Home Run, homerunRev 10 since 26 Dec 2026, three innings of 25 s: runs 110,
 * hits and walks 45, outs left 45; see ./entry.ts and docs/arcade-standard/homerun.md). Perfect runs are the flawless
 * batter's (scripts/homerun-v10-oracle.ts, full swipes alone and smooth swipes alone) on its proved Normal deal, replayed
 * through the server path; at quick depth 24 of the deal (spread through it), at full depth all of them and every level's.
 *
 * Changed on 26 Dec 2026 (the outside review, listed for Joe in the PR): the entry follows the dealt stamp, homerunRev 10.
 * Everything asserted about rev 9 still runs, as `earlier` (scripts/homerun-v9-entry.ts); homerun-v9-check proves its deal too.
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
import { ARCADE_STANDARD } from "../../src/lib/arcade/standard";
import { recordInput, type ArcadeInputEvent } from "../../src/lib/arcade/engine";
import { homerunGameFor, homerunStdParts, HOMERUN_INPUT_RANGES_V9, HOMERUN_REV_10, HOMERUN_STD_SPEC_V10, type HomerunState } from "../../src/lib/arcade/homerun";
import { hr5InitInn, HR_LEVELS, HR9_INPUT_START, HR9_INPUT_SWING, HR10_ON_BASE_FULL, HR10_RUNS_FULL } from "../../src/lib/arcade/homerunInnings";
import { HOMERUN10_DEAL } from "../../src/lib/duel/homerunDealV10.server";
import { HR_STYLES, type HrStyle } from "../homerun-v8-oracle";
import { oracleRunV10, playLogV10, storedScoreV10 } from "../homerun-v10-oracle";
import { homerunV9Entry } from "../homerun-v9-entry";
import type { StdEntry, StdRun } from "./entry";

/** The stamp before, homerunRev 9: its own entry, still proved. */
export const earlier: StdEntry = homerunV9Entry;

const FULL = process.env["CHECKS_FULL"] === "1";
const REV = HOMERUN_REV_10;
const game = homerunGameFor(REV, "normal");
const normal = HOMERUN10_DEAL.normal;
const seeds = FULL ? [...normal] : normal.filter((_, i) => i % Math.ceil(normal.length / 24) === 0);

function replayed(seed: number, events: ArcadeInputEvent[], label: string, level: (typeof HR_LEVELS)[number] = "normal"): StdRun {
  // The stored score through the server's replay (with the phone's checkpoints); the parts from the same play.
  const score = storedScoreV10(seed, events, level);
  const parts = homerunStdParts(playLogV10(seed, events, level)) ?? [];
  return { label, score, parts: Object.fromEntries(parts.map((p) => [p.key, p.points])), partMaxes: Object.fromEntries(parts.map((p) => [p.key, p.max])) };
}

const oracle = (seed: number, level: (typeof HR_LEVELS)[number], style: HrStyle) => oracleRunV10(seed, level, style).events;

/** A built innings state (acted) with the given totals. */
const base = (over: Partial<ReturnType<typeof hr5InitInn>>): HomerunState => {
  const s = game.init(4242);
  return { ...s, acted: 1, inn: { ...s.inn!, ...over } };
};

export const entry: StdEntry = {
  type: "homerun",
  field: "homerunRev",
  rev: REV,
  before: 9,
  parts: HOMERUN_STD_SPEC_V10.parts,
  spec: ARCADE_STANDARD.homerun.spec!,
  liveSpec: true,
  perfect: () =>
    HR_STYLES.flatMap((style) => [
      ...seeds.map((seed) => replayed(seed, oracle(seed, "normal", style), `the flawless ${style} batter on rev-10 Normal deal seed ${seed}`)),
      ...(FULL ? HR_LEVELS.filter((l) => l !== "normal").flatMap((l) => HOMERUN10_DEAL[l].map((seed) => replayed(seed, oracle(seed, l, style), `the flawless ${style} batter on rev-10 ${l} seed ${seed}`, l))) : []),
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
  core: { fullAt: HR10_RUNS_FULL, at: (v) => base({ runs: v }), parts: homerunStdParts },
  extra(ok) {
    const p = (s: HomerunState, k: string) => homerunStdParts(s)!.find((x) => x.key === k)!.points;
    ok(HOMERUN_STD_SPEC_V10.parts.map((x) => `${x.key}:${x.max}`).join() === "core:110,onbase:45,outs:45", "homerunRev 10's parts (110 + 45 + 45)");
    for (let n = 0; n <= 18; n++) ok(p(base({ onBase: n }), "onbase") === Math.min(45, 3 * n), `${n} hits or walks → ${Math.min(45, 3 * n)}`);
    for (let n = 0; n <= 13; n++) ok(p(base({ runs: n }), "core") === Math.min(110, 10 * n), `${n} runs → ${Math.min(110, 10 * n)}`);
    for (let n = 0; n <= 9; n++) ok(p(base({ kept: [Math.min(3, n), Math.min(3, Math.max(0, n - 3)), Math.max(0, n - 6)] }), "outs") === 5 * n, `${n} outs left at the bells → ${5 * n}`);
    ok(p(base({ kept: [3], outs: 0 }), "outs") === 15, "outs are paid at each bell, not before it");
    ok(game.score(base({ runs: 4, onBase: 1 })) === 43, "a grand slam alone is 43");
    ok(p(base({ runs: 6, onBase: 15, kept: [0, 0, 0] }), "core") === p(base({ runs: 6 }), "core"), "the other parts never cost runs");
    ok(game.score(base({ runs: 6, onBase: 6, gaps: 5, eye: 5, phits: 4 })) === game.score(base({ runs: 6, onBase: 6 })), "gap hits, balls taken and perfect hits add nothing of their own");
    ok(game.score(base({ runs: HR10_RUNS_FULL, onBase: HR10_ON_BASE_FULL, kept: [3, 3, 3] })) === 200, `${HR10_RUNS_FULL} runs, ${HR10_ON_BASE_FULL} hits or walks and nine outs left → 200`);
    ok(game.score(base({ runs: HR10_RUNS_FULL - 1, onBase: HR10_ON_BASE_FULL, kept: [3, 3, 3] })) < 200, "a run short of the full core is short of 200");
    ok(game.score(base({ runs: HR10_RUNS_FULL, onBase: HR10_ON_BASE_FULL, kept: [3, 3, 2] })) === 195, "one out made is five short of 200");
    ok(base({}).rev === REV && base({}).inn!.level === "normal10", "the dealt game's state carries homerunRev 10 on its own Normal");
  },
};
