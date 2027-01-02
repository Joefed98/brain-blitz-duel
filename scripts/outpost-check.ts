/**
 * Outpost (outpostRev 1, Dec 2026; docs/arcade-standard/outpost.md). Proves:
 *
 *  1. the levels: GAME_LEVELS' plain data mirrors the sim's OP_LEVEL_RULES and map; each level has more waves than the
 *     one before it; Hard has a second gate, Expert a fork (a third ground path) and shielded orbs, Hard flyers;
 *  2. every dealt deal reaches 200: the oracle's proved run through the server's own replay scores exactly 200 at every
 *     level on the tuning seeds (0–23) and fresh seeds (10000–10023; CHECKS_FULL=1: 0–99 and 10000–10099), every wave
 *     held with all four hearts;
 *  3. the upgrade paths: across each level's deals, the 200 runs use each of the six paths (Arc, Lance, Glacier, Shatter,
 *     Cluster, Skyburst) at least once;
 *  4. the page's plan for taps: a build that never fires a special still reaches 200 on every Easy deal sampled, and on
 *     no Hard or Expert deal sampled;
 *  5. the run and the replay: deterministic, tamper-proof (a changed claim or checkpoint is flagged), refusals (a build
 *     with too few coins, on a built socket; an upgrade before wave 2 or twice; a special before its ring is full; Send
 *     early before wave 1), no input scores 0 and a played run at least 1, the run's limit at 120 s, the parts sum to 200;
 *  6. the sim keeps the engine's rules: no Math.random, clock or float maths in the sim, no floats in its state;
 *  7. rooms deal outpostRev 1 on any seed, the deal stamping the level; the name, the help, the intro line, the level notes.
 *
 *   bun scripts/outpost-check.ts   (CHECKS_FULL=1 for full depth)
 */
import { readFileSync } from "node:fs";
import {
  OP_BUILD, OP_COSTS, OP_COOLDOWN, OP_FLYER, OP_INPUT, OP_LEVELS, OP_LEVEL_RULES, OP_PATH_KEYS, OP_RUN_TICKS, OP_SEND, OP_SHIELDED,
  OP_SPECIAL, OP_UPGRADE, OUTPOST_REV, opDeal, opInit, opMap, opPlanFor, opPlayPlan, opPerfect, opStep, outpostGameFor,
  outpostScore, outpostStdParts, OP_PLAN_MIXES, type OpLevel, type OpState,
} from "../src/lib/arcade/outpost";
import { decodeOutpostRun, encodeOutpostRun, replayOutpostRun } from "../src/lib/duel/outpost";
import { generateOutpost } from "../src/lib/duel/arcade.server";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { GAME_LEVELS } from "../src/lib/levels/gameLevels";
import { LEVEL_NOTES } from "../src/lib/levels/levelNotes";
import { PUZZLE_INSTRUCTIONS } from "../src/lib/duel/instructions";
import { gameDisplayName } from "../src/lib/duel/gameNames";
import { INTRO_SCORE } from "../src/lib/duel/introScore";
import { withDealOptions } from "../src/lib/duel/dealEra";
import { vyLevelSettings } from "../src/lib/arcade/outpostValleys";
import { outpostOracleRun } from "./outpost-oracle";

const FULL = process.env["CHECKS_FULL"] === "1" || process.argv.includes("--full");
const failures: string[] = [];
let passes = 0;
/**
 * --part=k/n (25 Dec 2026: the whole check runs past 5 minutes on a busy machine): the slow jobs, each level's 200 runs
 * and each level's builds without a special, are dealt round the parts; part 1 also runs everything quick. Together the
 * parts check exactly what one whole run does.
 */
const partArg = process.argv.find((a) => a.startsWith("--part="))?.slice(7);
const [PART, PARTS] = partArg ? (partArg.split("/").map(Number) as [number, number]) : [1, 1];
if (!(Number.isInteger(PART) && Number.isInteger(PARTS) && PART >= 1 && PART <= PARTS)) {
  console.log(`FAIL outpost-check: bad --part=${partArg}`);
  process.exit(1);
}
const JOBS = ["taps:expert", "taps:hard", "runs:expert", "runs:hard", "runs:normal", "runs:easy", "taps:easy"];
const mine = (job: string) => JOBS.indexOf(job) % PARTS === PART - 1;
const quick = PART === 1;
function ok(cond: boolean, label: string): void {
  if (cond) passes++;
  else failures.push(label);
}

/* 1. The levels. */
for (const level of quick ? (["easy", "hard", "expert"] as const) : []) {
  const plain = GAME_LEVELS.outpost?.levels[level]?.settings as Record<string, unknown> | undefined;
  const r = OP_LEVEL_RULES[level];
  const mp = opMap(level);
  ok(
    // Changed 22 Dec 2026 (routine consequence of outpostRev 2): the registry mirrors The Crossing; outpostRev 1's own
    // settings are pinned to what it dealt (docs/arcade-standard/outpost.md "Levels").
    // Changed 2 Jan 2027 (routine consequence of outpostRev 3): the registry mirrors the forked valleys; outpostRev 2's own
    // settings are pinned in outpost-crossing-check.
    !!plain && JSON.stringify(plain) === JSON.stringify(vyLevelSettings(level)) &&
      JSON.stringify([r.waves, mp.gates.length, mp.pads.length, r.ramp, r.pace, r.coins]) === JSON.stringify({ easy: [6, 1, 8, 30, 100, 150], hard: [10, 2, 10, 15, 180, 170], expert: [12, 2, 10, 20, 160, 190] }[level]),
    `levels: GAME_LEVELS.outpost.${level} mirrors outpostRev 3's settings, and outpostRev 1 keeps its own`,
  );
}
for (let i = 1; quick && i < OP_LEVELS.length; i++) {
  ok(OP_LEVEL_RULES[OP_LEVELS[i]!].waves > OP_LEVEL_RULES[OP_LEVELS[i - 1]!].waves, `levels: ${OP_LEVELS[i]} has more waves than ${OP_LEVELS[i - 1]}`);
}
if (quick) {
  const ground = (l: OpLevel) => opMap(l).paths.filter((p) => !p.flown).length;
  const has = (l: OpLevel, ty: number) => OP_LEVEL_RULES[l].mix.some((w) => w.some(([t]) => t === ty));
  ok(opMap("easy").gates.length === 1 && opMap("normal").gates.length === 1 && opMap("hard").gates.length === 2 && opMap("expert").gates.length === 2, "levels: Easy and Normal one gate, Hard and Expert two");
  ok(ground("hard") === 2 && ground("expert") === 3, "levels: Hard's two roads join; Expert adds the fork (a third ground path)");
  ok(opMap("easy").pads.length === 8 && opMap("normal").pads.length === 8 && opMap("hard").pads.length === 10 && opMap("expert").pads.length === 10, "levels: 8, 8, 10 and 10 sockets (the page's table)");
  ok(!has("easy", OP_FLYER) && !has("normal", OP_FLYER) && has("hard", OP_FLYER) && has("expert", OP_SHIELDED) && !has("hard", OP_SHIELDED), "levels: flyers from Hard, shielded orbs at Expert");
}

/* 2. Every dealt deal reaches 200 through the server's replay; 3. every path in some 200 run at every level. */
const seeds = [...Array.from({ length: FULL ? 100 : 24 }, (_, i) => i), ...Array.from({ length: FULL ? 100 : 24 }, (_, i) => 10000 + i)];
const ALL_PATHS = OP_PATH_KEYS.flat() as string[];
for (const level of OP_LEVELS) {
  if (!mine(`runs:${level}`)) continue;
  let all = true;
  let worst = "";
  const used = new Map<string, number>();
  for (const seed of seeds) {
    const { result } = outpostOracleRun(seed, level);
    if (result.score !== 200 || result.flagged || !result.finished || result.hearts !== 4 || result.held !== result.waves) {
      all = false;
      worst ||= `seed ${seed}: ${result.score}`;
    }
    for (const p of opDeal(seed, level).paths) used.set(p, (used.get(p) ?? 0) + 1);
  }
  ok(all, `200: every ${level} deal (${seeds.length} seeds) scores exactly 200 through the server replay, every wave held with four hearts${worst ? ` (${worst})` : ""}`);
  const missing = ALL_PATHS.filter((p) => !used.get(p));
  ok(missing.length === 0, `paths: at ${level} the 200 runs use every upgrade path (${ALL_PATHS.map((p) => `${p} ${used.get(p) ?? 0}`).join(", ")})${missing.length ? `; never: ${missing.join(", ")}` : ""}`);
}

/* 4. A build that never taps a special: 200 on Easy, never on Hard or Expert. */
{
  const tapless = (level: OpLevel, seed: number): boolean => {
    const deal = opDeal(seed, level);
    for (const mix of OP_PLAN_MIXES) {
      for (let combo = 0; combo < 8; combo++) {
        for (const first of [false, true]) {
          const plan = opPlanFor(level, mix, [combo & 1, (combo >> 1) & 1, (combo >> 2) & 1], 99, true, true, first);
          if (opPerfect(deal, opPlayPlan(deal, seed, plan).state)) return true;
        }
      }
    }
    return false;
  };
  const sample = seeds.slice(0, FULL ? 24 : 6);
  if (mine("taps:easy")) ok(sample.every((seed) => tapless("easy", seed)), `taps: on every Easy deal sampled (${sample.length}) a build that never fires a special still reaches 200`);
  for (const level of ["hard", "expert"] as const) {
    if (!mine(`taps:${level}`)) continue;
    const wins = sample.filter((seed) => tapless(level, seed));
    ok(wins.length === 0, `taps: at ${level} no build that never fires a special reaches 200 on any deal sampled (${sample.length})${wins.length ? `; it did on ${wins.join(", ")}` : ""}`);
  }
}

/* 5. The run and the replay. */
if (quick) {
  const level: OpLevel = "normal";
  const { raw, result } = outpostOracleRun(77, level);
  const again = outpostOracleRun(77, level);
  ok(raw === again.raw && result.score === again.result.score, "replay: the same log, the same run and score");
  const decoded = decodeOutpostRun(raw);
  ok(replayOutpostRun(77, encodeOutpostRun({ ...decoded, claimedScore: 150 }), 1).flagged, "replay: a changed claimed score is flagged");
  const cps = decoded.checkpoints.map((c, i) => (i === 0 ? { ...c, checksum: (c.checksum ^ 1) >>> 0 } : c));
  ok(cps.length > 0 && replayOutpostRun(77, encodeOutpostRun({ ...decoded, checkpoints: cps }), 1).flagged, "replay: a changed checkpoint is flagged");
  const parts = result.parts.reduce((n, p) => n + p.points, 0);
  ok(result.parts.length === 4 && parts === 200 && result.parts.map((p) => p.max).reduce((a, b) => a + b, 0) === 200, "score: four parts, maxima 110 + 40 + 25 + 25 = 200, the oracle's run takes them all");
  const g = outpostGameFor(level);
  const ev = (s: OpState, a: number, b: number, c: number) => opStep(s, { t: s.tick + 1, k: OP_INPUT, a, b, c });
  let s = g.init(5);
  s = ev(s, OP_SEND, 0, 0);
  ok(s.rejects === 1 && s.wv === 0, "input: Send early before the first wave is refused");
  s = ev(s, OP_BUILD, 0, 2);
  s = ev(s, OP_BUILD, 0, 0);
  ok(s.tw[0] === 2 && s.rejects === 2, "input: a second build on a built socket is refused");
  s = ev(s, OP_BUILD, 1, 2);
  ok(s.tw[1] === -1 && s.rejects === 3 && s.coins < OP_COSTS.tower[2], "input: a build with too few coins is refused");
  s = ev(s, OP_UPGRADE, 0, 0);
  ok(s.br[0] === -1 && s.rejects === 4, "input: an upgrade before wave 2 is refused");
  s = ev(s, OP_SPECIAL, 0, 0);
  ok(s.specials === 0 && s.rejects === 5, "input: a special before its ring is full is refused");
  for (let k = 0; k < OP_COOLDOWN[2]; k++) s = opStep(s, null);
  s = ev(s, OP_SPECIAL, 0, 0);
  ok(s.specials === 1 && s.cd[0] >= OP_COOLDOWN[2] - 1, "input: a full ring fires the special and starts the cooldown again");
  const idle = (() => {
    let x = g.init(9);
    while (!g.isOver(x)) x = opStep(x, null);
    return x;
  })();
  ok(outpostScore(idle) === 0 && idle.ended === 2, "run: no input scores 0 (the outpost falls)");
  ok(outpostScore({ ...idle, acted: 1 }) >= 1, "run: a played run scores at least 1");
  ok(g.runTicks === OP_RUN_TICKS && OP_RUN_TICKS === 7200, "run: the run's limit is 120 s");
  const range = g.inputRanges?.[0];
  ok(!!range && range.k === OP_INPUT, "input: one input kind with declared ranges");
  ok((outpostStdParts(idle) ?? []).length === 4, "score: an unplayed run still has its four parts");
}

/* 6. The engine's rules in the sim's source. */
if (quick) {
  const src = readFileSync(new URL("../src/lib/arcade/outpost.ts", import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, "");
  ok(!/Math\.random|Date\.|performance\.|Math\.(sin|cos|sqrt|atan|hypot|pow)\b/.test(src), "engine: no Math.random, clock or float trig in the sim");
  let s = opInit(4, "expert");
  const ints = (o: OpState) => Object.values(o).every((v) => (Array.isArray(v) ? v.every(Number.isInteger) : typeof v !== "number" || Number.isInteger(v)));
  let all = ints(s);
  const proof = opDeal(4, "expert").proof;
  let i = 0;
  while (!s.ended) {
    const e = proof[i] && proof[i]!.t === s.tick + 1 ? proof[i++]! : null;
    s = opStep(s, e);
    all &&= ints(s);
  }
  ok(all, "engine: every number in the state is an integer, every tick of a run");
}

/* 7. Rooms, names and words. */
if (quick) {
  // Changed 22 Dec 2026 (routine consequence of outpostRev 2): outpostRev 1 deals under its pin.
  const old = { pins: ["outpostPreCrossing"] as const };
  const dealt = withDealOptions(old, () => generateOutpost());
  ok(dealt.type === "outpost" && dealt.outpostRev === OUTPOST_REV && Number.isInteger(dealt.seed), "deal: under outpostPreCrossing rooms deal outpostRev 1 on a seed");
  const hard = withDealOptions(old, () => generatePuzzle("outpost", { level: "hard" })) as { level?: string; outpostRev?: number };
  const normal = withDealOptions(old, () => generatePuzzle("outpost", {})) as { level?: string };
  ok(hard.level === "hard" && hard.outpostRev === 1 && normal.level === undefined, "deal: the deal stamps a level other than Normal, and none at Normal");
  ok(gameDisplayName("outpost") === "Outpost", "name: Outpost");
  const help = JSON.stringify(PUZZLE_INSTRUCTIONS.outpost ?? {});
  // Changed 2 Jan 2027 (routine consequence of outpostRev 3): the help tells the forked valleys' rules.
  ok(/Tap a spot/.test(help) && /upgrade/.test(help) && /Bridge up/.test(help) && /Going early pays coins/.test(help) && /the way it will take/.test(help), "help: says how to build, upgrade, raise the bridge, go early and read the ways");
  ok(/Up to 200\./.test(INTRO_SCORE.outpost ?? ""), "intro: the score line, up to 200");
  ok(["easy", "hard", "expert"].every((l) => !!LEVEL_NOTES.outpost?.[l as "easy"]), "levels: a note for every level beyond Normal");
}

if (failures.length) {
  console.log(failures.map((f) => `  - ${f}`).join("\n"));
  console.log(`FAIL outpost-check: ${failures.length} of ${passes + failures.length} checks failed`);
  process.exit(1);
}
console.log(`PASS outpost-check: ${passes} checks — every deal at every level reaches 200 through the server replay (${seeds.length} seeds a level${FULL ? ", full depth" : ""}), every upgrade path wins at every level, the replay is tamper-proof`);
