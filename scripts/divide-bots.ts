/**
 * The Divide's bots (divideRev 1; docs/arcade-standard/divide.md): skill bands from weak to flawless, and the probes the
 * design page asks for (games/divide.md, round 3: "the bots must confirm that a 5 % floor is enough on Hard"; and its stop
 * rule: "stop if a safe edge-hugging line reaches the target on Hard"). Every run is scored through the server's own
 * encode + replay path on seeds from the dealt lists. Figures only: nothing here tunes the game. The figures are the dealt
 * stamp's (divideRev 2, whose chain counts only deep captures) unless --rev=1.
 *
 *   bun scripts/divide-bots.ts [seeds=12]           # the skill bands at every level, then the Hard probes
 *   bun scripts/divide-bots.ts --probes [seeds=30]  # the Hard probes alone
 *   … --level=hard, --bands, --probe=darter  # one level, the bands alone, the probes whose name has the word
 */
import { divideGridAt, DIVIDE_DEEP, DIVIDE_FIELD, DIVIDE_REV_DEALT, DIVIDE_REV_DEEP } from "../src/lib/arcade/divide";
import type { Level } from "../src/lib/levels/levels";
import { DIVIDE_DEALS } from "../src/lib/duel/divideDeal.server";
import { replayDivideRun } from "../src/lib/duel/divide";
import { divideAnswerFor, dividePlay, type DividePolicy } from "./divide-oracle";

export const DIVIDE_BOTS: readonly { name: string; policy: DividePolicy }[] = [
  { name: "Weak", policy: { foresight: 12, jitter: 30, top: 2, maxWait: 36, maxDepth: 4, maxGain: 40, chainAware: false } },
  { name: "Average", policy: { foresight: 30, jitter: 18, top: 3, maxWait: 60, maxDepth: 6, maxGain: 60, chainAware: false } },
  { name: "Good", policy: { foresight: 60, jitter: 10, top: 4, maxWait: 96, maxDepth: 8, chainAware: false } },
  { name: "Great", policy: { foresight: 120, jitter: 6, top: 6, maxWait: 144, maxDepth: 10, chainAware: true } },
  { name: "Near-perfect", policy: { foresight: 200, jitter: 3, top: 8, maxWait: 192, maxDepth: 12, chainAware: true } },
  { name: "Elite", policy: { foresight: Infinity, jitter: 2, top: 10, maxWait: 240, chainAware: true } },
  { name: "Flawless", policy: { top: 10, maxWait: 240, chainAware: true } },
];

/** The Hard probes. */
export const DIVIDE_PROBES: readonly { name: string; what: string; policy: DividePolicy }[] = [
  { name: "Tiny loops", what: "only loops under the 5 % floor (at most 20 cells), as fast as it can", policy: { foresight: 120, jitter: 4, top: 8, maxGain: 20, chainAware: false } },
  { name: "Floor farmer", what: "only loops just over the floor (24–32 cells), back to back", policy: { foresight: 120, jitter: 4, top: 8, minGain: 24, maxGain: 32, chainAware: true } },
  { name: "Edge farmer", what: "floor loops (24–40 cells) off the starting border only, at most 4 deep", policy: { foresight: 120, jitter: 4, top: 8, minGain: 24, maxGain: 40, maxDepth: 4, edgeOnly: true, chainAware: true } },
  { name: "Edge hugger", what: "never more than 2 cells off its land (shallow bites), off the starting border only", policy: { foresight: 120, jitter: 4, top: 8, maxDepth: 2, edgeOnly: true, chainAware: false } },
  { name: "Hugger, any land", what: "never more than 2 cells off its land, from any of its land", policy: { foresight: 120, jitter: 4, top: 8, maxDepth: 2, chainAware: false } },
  // 22 Dec 2026 (divideRev 2's page): a bot that darts three cells out and comes straight back.
  { name: "Darter", what: "loops of 24–40 cells, exactly 3 deep, off the starting border only", policy: { foresight: 120, jitter: 4, top: 8, minGain: 24, maxGain: 40, minDepth: 3, maxDepth: 3, edgeOnly: true, chainAware: true } },
  { name: "Darter, any land", what: "loops of 24–40 cells, exactly 3 deep, from any of its land", policy: { foresight: 120, jitter: 4, top: 8, minGain: 24, maxGain: 40, minDepth: 3, maxDepth: 3, chainAware: true } },
];

/** A bot's loop sizes are cells of divideRev 1's 480; on another field they keep the same share of it. */
function sized(p: DividePolicy, rev: number): DividePolicy {
  const k = divideGridAt(rev).field / DIVIDE_FIELD;
  return { ...p, ...(p.minGain ? { minGain: Math.ceil(p.minGain * k) } : {}), ...(p.maxGain ? { maxGain: Math.floor(p.maxGain * k) } : {}) };
}

export interface BotRun {
  score: number;
  pct: number;
  cuts: number;
  chainPts: number;
  beacons: number;
  won: boolean;
  loops: number;
  floorLoops: number;
  deepLoops: number;
  targetSecs: number | null;
  flagged: boolean;
}

export function botRun(seed: number, level: Level, policy: DividePolicy, i: number, rev = 1): BotRun {
  const play = dividePlay(seed, level, { ...sized(policy, rev), rng: seed ^ (i * 0x9e3779b1), rev });
  const answer = divideAnswerFor(seed, level, play.events, rev);
  const r = replayDivideRun(seed, answer, level, undefined, rev);
  const floor = rev >= DIVIDE_REV_DEEP ? DIVIDE_DEEP.cells : 24;
  return {
    score: r.score,
    pct: r.pct,
    cuts: r.cuts,
    chainPts: r.chainPts,
    beacons: r.beacons,
    won: r.won,
    loops: r.loops.length,
    floorLoops: r.loops.filter((l) => l.n >= floor).length,
    deepLoops: r.loops.filter((l) => l.n >= floor && (l.depth ?? 0) >= 3).length,
    targetSecs: r.state.targetTick ? Math.round(r.state.targetTick / 6) / 10 : null,
    flagged: r.flagged,
  };
}

const median = (xs: number[]) => {
  const a = [...xs].sort((x, y) => x - y);
  return a.length ? a[Math.floor((a.length - 1) / 2)]! : 0;
};
const mean = (xs: number[]) => (xs.length ? Math.round((10 * xs.reduce((a, b) => a + b, 0)) / xs.length) / 10 : 0);

const LEVELS: Level[] = ["easy", "normal", "hard", "expert"];

if (import.meta.main) {
  const arg = (k: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
  const rev = Number(arg("rev") ?? DIVIDE_REV_DEALT);
  const only = arg("level");
  const word = arg("probe")?.toLowerCase();
  const probesOnly = process.argv.includes("--probes");
  const n = Number(process.argv.find((a) => /^\d+$/.test(a)) ?? (probesOnly ? 30 : 12));
  if (!probesOnly) {
    console.log(`## Skill bands: medians over the first ${n} dealt seeds a level, through the server replay\n`);
    console.log(`| Level | ${DIVIDE_BOTS.map((b) => b.name).join(" | ")} |`);
    console.log(`| --- | ${DIVIDE_BOTS.map(() => "---").join(" | ")} |`);
    for (const level of LEVELS.filter((l) => !only || l === only)) {
      const seeds = DIVIDE_DEALS[level].slice(0, n);
      const cells = DIVIDE_BOTS.map((b) => median(seeds.map((s, i) => botRun(s, level, b.policy, i, rev).score)));
      console.log(`| ${level} | ${cells.join(" | ")} |`);
    }
  }
  if (process.argv.includes("--bands")) process.exit(0);
  console.log(`\n## Hard probes: the first ${n} dealt Hard seeds, through the server replay\n`);
  console.log("| Probe | What it does | Median score | Chain pts (median / max) | Runs with chain 20 | Cuts (mean) | Land % (median) | Target reached | Floor loops (mean) | Deep (mean) |");
  console.log("| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |");
  const seeds = DIVIDE_DEALS.hard.slice(0, n);
  for (const p of DIVIDE_PROBES.filter((x) => !word || x.name.toLowerCase().includes(word))) {
    const runs = seeds.map((s, i) => botRun(s, "hard", p.policy, i, rev));
    const chains = runs.map((r) => r.chainPts);
    console.log(
      `| ${p.name} | ${p.what} | ${median(runs.map((r) => r.score))} | ${median(chains)} / ${Math.max(...chains)} | ${runs.filter((r) => r.chainPts >= 20).length}/${n} | ${mean(runs.map((r) => r.cuts))} | ${median(runs.map((r) => r.pct))} | ${runs.filter((r) => r.targetSecs !== null).length}/${n} | ${mean(runs.map((r) => r.floorLoops))} | ${mean(runs.map((r) => r.deepLoops))} |`,
    );
    if (runs.some((r) => r.flagged)) console.log(`  (FLAGGED replays: ${runs.filter((r) => r.flagged).length})`);
  }
}
