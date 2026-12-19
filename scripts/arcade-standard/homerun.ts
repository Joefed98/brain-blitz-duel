/**
 * arcade-standard-check's entry for `homerun` (Home Run, homerunRev 7 since 18 Dec 2026, comebacks build 2: the grown
 * ball, a shift per batter with lit gaps, five parts; rev 5 the innings of 15 Nov 2026; see ./entry.ts and
 * docs/arcade-standard/homerun.md). Perfect runs are the flawless batter's (scripts/homerun-v7-oracle.ts oracleRunV7:
 * every ball left alone, every pitch in the zone met on its arrival tick, aimed for home runs and lit gaps) on rev 7's
 * proved Normal deal, replayed through the server path; at quick depth 24 of the 120 (spread through the deal), at full
 * depth all of them and every level's.
 *
 * Changed on 18 Dec 2026 (comebacks build 2, listed for Joe in the PR): the entry follows the dealt stamp, homerunRev 7.
 * Rev 5's entry (the innings) is in git history; rev 1–6 rounds replay as before (comebacks2-legacy-check,
 * homerun-innings-check).
 */
import { ARCADE_STANDARD } from "../../src/lib/arcade/standard";
import { recordInput, type ArcadeInputEvent } from "../../src/lib/arcade/engine";
import { homerunGameFor, homerunStdParts, HOMERUN_INPUT_RANGES_V5, HOMERUN_REV_7, HOMERUN_STD_SPEC_V7, type HomerunState } from "../../src/lib/arcade/homerun";
import { hr5InitInn, HR_LEVELS, HR5_INPUT_MODE, HR5_INPUT_SWING, HR7_RUNS_FULL, type Hr5Hit } from "../../src/lib/arcade/homerunInnings";
import { HOMERUN_DEAL_V7 } from "../../src/lib/duel/homerunDealV7.server";
import { oracleRunV7, playLogV7 } from "../homerun-v7-oracle";
import { storedScoreV7 } from "../homerun-v7-deal";
import type { StdEntry, StdRun } from "./entry";

const FULL = process.env["CHECKS_FULL"] === "1";
const REV = HOMERUN_REV_7;
const game = homerunGameFor(REV, "normal");
const normal = HOMERUN_DEAL_V7.normal;
const seeds = FULL ? [...normal] : normal.filter((_, i) => i % Math.ceil(normal.length / 24) === 0);

function replayed(seed: number, events: ArcadeInputEvent[], label: string, level: (typeof HR_LEVELS)[number] = "normal"): StdRun {
  // The stored score through the server's replay (with the phone's checkpoints); the parts from the same play.
  const score = storedScoreV7(seed, events, level);
  const parts = homerunStdParts(playLogV7(seed, events, level)) ?? [];
  return { label, score, parts: Object.fromEntries(parts.map((p) => [p.key, p.points])), partMaxes: Object.fromEntries(parts.map((p) => [p.key, p.max])) };
}

const oracle = (seed: number, level: (typeof HR_LEVELS)[number]) => {
  const log = oracleRunV7(seed, level);
  if (!log) throw new Error(`the flawless batter found no 200 on rev-7 ${level} seed ${seed}`);
  return log;
};

/** A built innings state (acted) with the given totals. */
const base = (over: Partial<ReturnType<typeof hr5InitInn>>): HomerunState => {
  const s = game.init(4242);
  return { ...s, acted: 1, inn: { ...s.inn!, ...over } };
};
const homer = (n: number): Hr5Hit[] => Array.from({ length: n }, (_, i) => ({ i, out: 9, st: 1, aim: 0, m: 1, dt: 0, q: 1000, feet: 450, spray: 0, at: 1, rel: 1, c: -1, runs: 1, bases: 0, perfect: true, fb: i, gap: false }));

export const entry: StdEntry = {
  type: "homerun",
  field: "homerunRev",
  rev: REV,
  before: 6,
  parts: HOMERUN_STD_SPEC_V7.parts,
  spec: ARCADE_STANDARD.homerun.spec!,
  liveSpec: true,
  perfect: () => [
    ...seeds.map((seed) => replayed(seed, oracle(seed, "normal"), `the flawless batter on rev-7 Normal deal seed ${seed}`)),
    ...(FULL ? HR_LEVELS.filter((l) => l !== "normal").flatMap((l) => HOMERUN_DEAL_V7[l].map((seed) => replayed(seed, oracle(seed, l), `the flawless batter on rev-7 ${l} seed ${seed}`, l))) : []),
  ],
  played: () => {
    const seed = normal[0]!;
    const moded: ArcadeInputEvent[] = [];
    // Only the swing choice touched, never a swing (every pitch taken).
    recordInput(moded, { t: 5, k: HR5_INPUT_MODE, a: 1, b: 0, c: 0, d: 0 }, HOMERUN_INPUT_RANGES_V5);
    const early: ArcadeInputEvent[] = [];
    // One swipe long before the first pitch (no swing), the rest taken.
    recordInput(early, { t: 5, k: HR5_INPUT_SWING, a: 0, b: 0, c: 0, d: 0 }, HOMERUN_INPUT_RANGES_V5);
    return [replayed(seed, moded, "only the swing choice touched"), replayed(seed, early, "one swipe before the first pitch")];
  },
  idle: () => [replayed(normal[1]!, [], "no input at all")],
  core: { fullAt: HR7_RUNS_FULL, at: (v) => base({ runs: v }), parts: homerunStdParts },
  extra(ok) {
    const p = (s: HomerunState, k: string) => homerunStdParts(s)!.find((x) => x.key === k)!.points;
    ok(HOMERUN_STD_SPEC_V7.parts.map((x) => `${x.key}:${x.max}`).join() === "core:100,homers:30,gaps:30,eye:20,perfect:20", "homerunRev 7's parts (100 + 30 + 30 + 20 + 20)");
    for (let h = 0; h <= 5; h++) ok(p(base({ hits: homer(h) }), "homers") === Math.min(30, 10 * h), `${h} home runs → ${Math.min(30, 10 * h)}`);
    for (let n = 0; n <= 7; n++) ok(p(base({ gaps: n }), "gaps") === Math.min(30, 6 * n), `${n} gap hits → ${Math.min(30, 6 * n)}`);
    for (let n = 0; n <= 7; n++) ok(p(base({ eye: n }), "eye") === Math.min(20, 4 * n), `${n} balls taken → ${Math.min(20, 4 * n)}`);
    for (let n = 0; n <= 6; n++) ok(p(base({ phits: n }), "perfect") === Math.min(20, 5 * n), `${n} perfect hits → ${Math.min(20, 5 * n)}`);
    ok(p(base({ runs: 10 }), "core") === 100 && p(base({ runs: 9 }), "core") === 90, "the core is full at 10 runs");
    ok(p(base({ runs: 6, hits: homer(3), gaps: 5, eye: 5, phits: 4 }), "core") === p(base({ runs: 6 }), "core"), "the features never cost core");
    ok(game.score(base({ runs: HR7_RUNS_FULL, hits: homer(3), gaps: 5, eye: 5, phits: 4 })) === 200, `${HR7_RUNS_FULL} runs, 3 home runs, 5 gap hits, 5 balls taken and 4 perfect hits → 200`);
    ok(game.score(base({ runs: HR7_RUNS_FULL - 1, hits: homer(3), gaps: 5, eye: 5, phits: 4 })) < 200, "a run short of the full core is short of 200");
    ok(base({}).rev === REV && base({}).inn!.level === "normal7", "the dealt game's state carries homerunRev 7 on its own Normal");
  },
};
