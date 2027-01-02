/**
 * Records scripts/fixtures/action-feel-legacy.json.gz (30 Dec 2026): run once on the code of main at b6cdac5858, before the action-feel
 * stamps (in a checkout of that commit with this script and its lib copied in). Never re-record it on newer code: it is what
 * proves the older stamps replay as they did.
 *
 *   bun scripts/action-feel-legacy-record.ts <out.json.gz>
 */
import { writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { swingRaceInit } from "../src/lib/arcade/swingRace";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { withSeededRandom } from "../src/lib/duel/random";
import { replayGameFor } from "../src/lib/replay/steppers";
import type { ActionLevel } from "./action-gameplay-lib";
import { LEGACY_LEVELS, LEGACY_REVS, legacyPuzzle, legacyRun, type LegacyRun } from "./action-feel-legacy-lib";
import { PROOF_HANDS, valleyRun } from "./bastion-valley-oracle";
import { steadyRun } from "./chargebank2-lib";
import { caveSolve } from "./flip-cave-oracle";
import { anchorWitnessEvents } from "./ink-anchor-courses";
import { moonRacePlan } from "./moon-race-oracle";
import { proveRun } from "./onebolt-lib";
import { solveSwallow } from "./swallow-oracle";
import { swingRacePlan } from "./swing-race-oracle";

/** A strong run on the stamp main dealt. */
const PLANS: Record<string, (seed: number, level: ActionLevel, rev: number) => readonly ArcadeInputEvent[]> = {
  swallow: (seed, level) => solveSwallow(seed, level).log,
  onebolt: (seed, level) => proveRun(seed, level)?.events ?? [],
  chargebank: (seed, level) => steadyRun(seed, level).events,
  ricochet: (seed, level, rev) => moonRacePlan(seed, level, 24, 12, rev).events,
  bastion: (seed, level) => valleyRun(seed, level, PROOF_HANDS).events,
  swing: (seed, level, rev) => swingRacePlan(swingRaceInit(seed, level, rev)).events,
  flip: (seed, level, rev) => caveSolve(seed, level, () => true, rev)?.events ?? [],
  inkbridge: (seed, level) => anchorWitnessEvents(level, seed - 1),
};
const rand = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
/** Legal inputs at random: every kind the stamp takes, each value from its range. */
function fidget(type: string, rev: number, level: ActionLevel, seed: number): ArcadeInputEvent[] {
  const game = replayGameFor(legacyPuzzle(type, rev, seed, level))!;
  const r = rand(seed);
  const out: ArcadeInputEvent[] = [];
  const pick = (v: readonly [number, number] | undefined) => (v ? v[0] + Math.floor(r() * (v[1] - v[0] + 1)) : 0);
  for (let t = 8 + Math.floor(r() * 20); t < Math.min(game.runTicks, 2400); t += 3 + Math.floor(r() * 24)) {
    const g = game.inputRanges![Math.floor(r() * game.inputRanges!.length)]! as unknown as { k: number; a: [number, number]; b: [number, number]; c: [number, number]; d: [number, number] };
    out.push({ t, k: g.k, a: pick(g.a), b: pick(g.b), c: pick(g.c), d: pick(g.d) });
  }
  return out;
}

const only = process.argv[3];
const runs: LegacyRun[] = [];
for (const [type, { field, revs }] of Object.entries(LEGACY_REVS)) {
  if (only && only !== type) continue;
  for (const level of LEGACY_LEVELS)
    for (const rev of revs) {
      const live = rev === revs.at(-1);
      for (let n = 0; n < 2; n++) {
        const dealt = withSeededRandom(4100 + n, () => generatePuzzle(type as never, (level === "normal" ? undefined : { level }) as never)) as unknown as Record<string, number>;
        if (live && dealt[field] !== rev) throw new Error(`${type}: this code deals ${field} ${dealt[field]}, not ${rev}; record on b6cdac5858`);
        const seed = live ? dealt["seed"]! : 90_001 + n * 7;
        // (Moon Climb takes a hold only with its release, so random inputs are no legal run there: both its stamps play the plan.)
        if (type !== "ricochet") runs.push(legacyRun(type, rev, level, seed, "fidget", fidget(type, rev, level, seed)));
        if (!live && type !== "ricochet") continue;
        const plan = PLANS[type]!(seed, level, rev);
        runs.push(legacyRun(type, rev, level, seed, "plan", plan));
        // The same hand, a little off: every seventh input late.
        let last = 0;
        runs.push(legacyRun(type, rev, level, seed, "late", plan.map((e, i) => ({ ...e, t: (last = Math.max(last + 1, e.t + (i % 7 === 6 ? 5 : 0))) }))));
      }
      if (live) runs.push(legacyRun(type, rev, level, 77, "idle", []));
    }
  console.error(type, runs.filter((r) => r.type === type).map((r) => `${r.rev}${r.level[0]}${r.kind[0]}:${r.score}${r.flagged ? "!" : ""}`).join(" "));
}
writeFileSync(process.argv[2]!, gzipSync(JSON.stringify(runs), { level: 9 }));
