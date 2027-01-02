/**
 * flip-pairs-check: Roofbound on flipRev 17, the paired gates (26 Dec 2026; docs/arcade-standard/flip.md "flipRev 17").
 * flipRev 16 (the cave of forty gates) keeps flip-cave-check, and this one proves it plays exactly as it did.
 *
 *  1. Rooms deal flipRev 17 from its own proved deal at every level; the pin deals flipRev 16.
 *  2. The deal: a planned run clears every gate with every gold for exactly 200 through the server's grade, and the same
 *     course can be run clean leaving every gold alone, for 120.
 *  3. The pair: the gate after a gold landing is one long open wall until the gold is touched; then that wall shuts, one
 *     wall is open in each row and the last row opens on gold; a crash at the first gate turns it back.
 *  4. Scoring: 3 a clean gate and 4 a gold landing, 120 and 80; the safe way alone can't pass 120; mashing stays low.
 *  5. The replay, the reveal and the picture read the turned gate off the state.
 *
 *   bun scripts/flip-pairs-check.ts [--full]
 */
import { withDealOptions } from "../src/lib/duel/dealEra";
import { readFileSync } from "node:fs";
import { flipCheckpoint, flipGameFor } from "../src/lib/arcade/flip";
import {
  caveCourse, caveInit, CAVE_LEVELS, CAVE_LEVELS_LIST, caveScore, caveStdParts, caveStep, CV, CVP, FLIP_REV_CAVE, FLIP_REV_PAIRS, GATE_PAIR, GATE_TURNED, PAIRS_STD_SPEC, type CaveState,
} from "../src/lib/arcade/flipCave";
import { caveCourseShown } from "../src/lib/arcade/flipCave.renderer";
import { revealStdParts } from "../src/lib/arcade/revealStdParts";
import { generateFlip, pinFlipPrePairs } from "../src/lib/duel/arcade.server";
import { FLIP_V16_DEAL } from "../src/lib/duel/flipDealV16.server";
import { FLIP_V17_DEAL } from "../src/lib/duel/flipDealV17.server";
import { flipRunTimeline } from "../src/lib/duel/flipTimeline";
import { replayFlipRun } from "../src/lib/duel/flip";
import { FR_LEVELS } from "../src/lib/arcade/flipRaceLevels";
import { gameLevelSettings } from "../src/lib/levels/gameLevels";
import { FLIP_NORMAL } from "../src/lib/levels/pictures/retro-action/flip";
import { CAVE_BEAT, CAVE_ROOM } from "./flip-cave-deal";
import { caveSolve } from "./flip-cave-oracle";
import { pairsForgive, pairsProof } from "./flip-pairs-deal";

const FULL = process.argv.includes("--full") || process.env["CHECKS_FULL"] === "1";
let checks = 0;
const failures: string[] = [];
const ok = (cond: boolean, label: string) => {
  checks += 1;
  if (!cond) failures.push(label);
};
const LEVELS = CAVE_LEVELS_LIST;
const press = (s: CaveState, a: number) => ({ t: s.tick + 1, k: 0, a, b: 0, c: 0, d: 0 });
const init = (seed: number, level: (typeof LEVELS)[number]) => caveInit(seed, level, FLIP_REV_PAIRS);
/** Plays a log to the end, telling `see` each state before and after. */
const play = (s: CaveState, events: readonly { t: number }[], see: (now: CaveState, was: CaveState) => void = () => {}): CaveState => {
  const at = new Map(events.map((e) => [e.t, e]));
  while (!s.ended) {
    const was = s;
    s = caveStep(s, (at.get(s.tick + 1) ?? null) as never);
    see(s, was);
  }
  return s;
};

/* 1. Rooms. */
ok(FLIP_REV_PAIRS === 17 && FLIP_REV_CAVE === 16, "stamp: the paired gates are flipRev 17");
for (const level of LEVELS) {
  const asked = level === "normal" ? undefined : level;
  const p = withDealOptions({ pins: ["actionPreFeel"] }, () => generateFlip(asked));
  const deal = FLIP_V17_DEAL[level];
  ok(p.flipRev === 17 && deal.includes(p.seed), `rooms: ${level} with actionPreFeel pinned, deals flipRev 17 from its proved deal`);
  ok(deal.length >= 100 && new Set(deal).size === deal.length, `deal: ${level} keeps at least 100 different seeds (${deal.length})`);
  const was = pinFlipPrePairs(true);
  const q = generateFlip(asked);
  pinFlipPrePairs(was);
  ok(q.flipRev === 16 && FLIP_V16_DEAL[level].includes(q.seed), `rooms: ${level} with flipPrePairs pinned deals flipRev 16`);
  const shown = gameLevelSettings<Record<string, number>>("flip", level) ?? ({ ...FLIP_NORMAL } as Record<string, number>);
  ok(Object.entries(FR_LEVELS[level]).every(([k, v]) => shown[k] === v), `levels: ${level}: gameLevels.ts mirrors the dealt figures (flipRev 19)`);
}

/* 2. The proved deal. */
for (const level of LEVELS) {
  const seeds = FLIP_V17_DEAL[level].filter((_, i) => FULL || i % 25 === 0);
  let full = 0;
  let safe = 0;
  for (const seed of seeds) {
    const plan = caveSolve(seed, level, () => true, FLIP_REV_PAIRS)!;
    const r = pairsProof(seed, level, plan.events);
    const beats = plan.events.every((e, i) => i === 0 || e.t - plan.events[i - 1]!.t >= CAVE_BEAT);
    if (r.score === 200 && !r.flagged && r.extra["clean"] === CV.gates && r.extra["golds"] === CVP.golds && r.extra["runs"] === CV.choices && plan.least >= CAVE_ROOM[level] && beats && pairsForgive(seed, level)) full++;
    const plain = caveSolve(seed, level, () => false, FLIP_REV_PAIRS)!;
    const s = pairsProof(seed, level, plain.events);
    if (s.score === CV.gates * CVP.clean && !s.flagged && s.extra["clean"] === CV.gates && s.extra["golds"] === 0) safe++;
  }
  ok(full === seeds.length, `deal: ${level}: ${full} of ${seeds.length} dealt seeds reach 200 through the server's grade, ${CAVE_ROOM[level]} ticks or more to start each crossing on, forgiving after a crash`);
  ok(safe === seeds.length, `deal: ${level}: ${safe} of ${seeds.length} can be run clean by the safe way, for exactly 120`);
}

/* 3. The pair. */
for (const level of LEVELS) {
  const courses = FLIP_V17_DEAL[level].map((seed) => caveCourse(seed, level, FLIP_REV_PAIRS));
  const pairs = courses.flatMap((c) => c.gates.flatMap((g, i) => (g.turned ? [{ first: c.gates[i - 1]!, g }] : [])));
  ok(courses.every((c) => c.gates.length === CV.gates && c.gates[39]!.until <= CV.last && c.gates.every((g, i) => !!g.gold === !!c.gates[i + 1]?.turned)), `pairs: ${level}: forty gates, and every gold landing is followed by its own turned gate`);
  const open = (haz: { w: number; a: number; b: number }[], a: number, b: number) => [0, 1, 2, 3].filter((w) => !haz.some((h) => h.w === w && h.a < b && h.b > a));
  ok(pairs.length === courses.length * CV.choices && pairs.every(({ g }) => g.kind === GATE_PAIR && !g.gold && open(g.haz, g.at, g.until).includes(g.entry)), `pairs: ${level}: left alone the second gate is one wall open from end to end`);
  ok(
    pairs.every(({ g }) => {
      const t = g.turned!;
      const rows = [...new Set(t.haz.map((h) => h.a))].sort((a, b) => a - b);
      const ways = rows.map((a) => open(t.haz, a, a + CAVE_LEVELS[level].row));
      return t.kind === GATE_TURNED && t.at === g.at && t.until === g.until && rows.length === CAVE_LEVELS[level].turnRows && ways.every((w, k) => w.length === 1 && (k === 0 || w[0] !== ways[k - 1]![0])) && ways[0]![0] !== g.entry && !!t.gold && t.gold.w === ways[ways.length - 1]![0] && t.gold.b <= t.until;
    }),
    `pairs: ${level}: turned, the old way is shut, each row leaves one wall and the last one is gold`,
  );
}
{
  const seed = FLIP_V17_DEAL.normal[0]!;
  const plan = caveSolve(seed, "normal", () => true, FLIP_REV_PAIRS)!;
  let turns = 0;
  let wrong = 0;
  let kept: CaveState | null = null;
  play(init(seed, "normal"), plan.events, (now, was) => {
    if ((now.cave.turnAt ?? 0) > (was.cave.turnAt ?? 0)) {
      turns++;
      if (now.cave.gates[now.cursor + 1]?.kind !== GATE_TURNED || !(now.cave.golds > was.cave.golds || now.cave.gold)) wrong++;
      kept ??= now;
    }
  });
  ok(turns === CV.choices && wrong === 0, `turn: each of the ${CV.choices} first golds turns the very next gate (${turns}, ${wrong} wrong)`);
  // Stay on the gold into the spikes behind it: the gate is lost and the next one stands as dealt again.
  let s = kept as unknown as CaveState;
  const i = s.cursor;
  const dealt = caveCourse(seed, "normal", FLIP_REV_PAIRS).gates[i + 1]!;
  while (s.cursor === i && !s.cave.lost) s = caveStep(s, null);
  ok(s.cave.lost === 1 && JSON.stringify(s.cave.gates[i + 1]) === JSON.stringify(dealt), "turn: a crash at the first gate turns the next one back");
  // flipRev 16 has none of it.
  const old = caveInit(FLIP_V16_DEAL.normal[0]!, "normal");
  ok(old.cave.pairs === undefined && old.cave.stood === undefined && old.cave.gates.every((g) => !g.turned), "legacy: a flipRev 16 state carries no pairs");
  // The picture: a turned gate shows its gold and never a plain way over it.
  const shown = caveCourseShown(kept as unknown as CaveState);
  const golds = shown.ways.filter((w) => w.gold);
  ok(golds.length > 0 && golds.every((q) => !shown.ways.some((w) => !w.gold && w.w === q.w && w.a < q.b && w.b > q.a)), "picture: the turned gate shows its gold way, with no plain rail laid over it");
}

/* 4. Scoring. */
{
  ok(PAIRS_STD_SPEC.parts.map((p) => `${p.key} ${p.max}`).join() === "core 120,gold 80" && CV.gates * CVP.clean === 120 && CVP.hardCap * CVP.hard === 80, "score: 3 a clean gate and 4 a gold landing, 120 and 80");
  const at = (clean: number, golds: number) => {
    const s = init(1, "normal");
    return caveScore({ ...s, acted: 1, ended: 1, cave: { ...s.cave, clean, golds } });
  };
  ok([0, 1, 7, 23, 40].every((c) => at(c, 0) === Math.max(1, 3 * c)) && at(40, 20) === 200 && at(40, 24) === 200 && at(40, 19) === 196 && at(39, 24) === 197, "score: straight lines, twenty gold landings pay");
  ok(caveScore(play(init(FLIP_V17_DEAL.normal[0]!, "normal"), [])) === 0, "score: an untouched run is 0");
  const mashed = LEVELS.map((level) => {
    const runs = FLIP_V17_DEAL[level].slice(0, 12).map((seed) => {
      let s = init(seed, level);
      while (!s.ended) s = caveStep(s, s.tick % 12 ? null : press(s, 0));
      return caveScore(s);
    });
    return runs.reduce((a, b) => a + b, 0) / runs.length;
  });
  ok(mashed.every((m) => m < 60), `score: tapping at a steady beat stays under 60 (${mashed.map(Math.round).join(", ")})`);
}

/* 5. The replay and the reveal. */
for (const level of LEVELS) {
  const seed = FLIP_V17_DEAL[level][1]!;
  const plan = caveSolve(seed, level, () => true, FLIP_REV_PAIRS)!;
  const { raw, state } = pairsProof(seed, level, plan.events);
  const a = replayFlipRun(seed, raw, 17, level);
  ok(a.score === 200 && !a.flagged && flipCheckpoint(a.state).checksum === flipCheckpoint(state).checksum, `replay: ${level}: the server plays the same run`);
  const lied = replayFlipRun(seed, raw.replace(/^([^|]+)\|[^|]+/, "$1|7"), 17, level);
  ok(lied.score === 200 && lied.flagged, `replay: ${level}: a false claim is flagged and the server's score stands`);
  const whole = (v: unknown): boolean => (typeof v === "number" ? Number.isInteger(v) : v && typeof v === "object" ? Object.values(v).every(whole) : true);
  ok(whole(a.state), `replay: ${level}: whole numbers only`);
  ok(a.clean === 40 && a.golds === CVP.golds && a.runs === CV.choices, `replay: ${level}: the result carries the clean gates, gold landings and turned gates`);
  const t = flipRunTimeline(seed, raw, 17, level)!;
  ok(t.cave?.clean === 40 && t.perfects.length === CVP.golds && t.crashes.length === 0, `reveal: ${level}: the run picture reads them off the stored run`);
  ok(revealStdParts("flip", a.state)!.map((p) => p.points).join() === "120,80" && caveStdParts(a.state as CaveState).map((p) => p.max).join() === "120,80", `reveal: ${level}: the parts add up to the stored 200`);
  // The turned gate is in the checkpoint: a state that differs only by it never matches.
  const s = a.state as CaveState;
  ok(flipCheckpoint(s).checksum !== flipCheckpoint({ ...s, cave: { ...s.cave, runs: 0 } } as never).checksum, `replay: ${level}: the checksum folds in the turned gates`);
}
ok(flipGameFor(17, "hard") === flipGameFor(17, "hard") && flipGameFor(17) !== flipGameFor(16) && flipGameFor(17).runTicks === flipGameFor(16).runTicks, "stage: one game object a level, over the same minute");
ok(!/PAIRS|pairs/.test(readFileSync("src/lib/arcade/flipCave.renderer.ts", "utf8").replace(/\/\/.*/g, "")), "picture: the painter reads the course alone, never the stamp");

if (failures.length) {
  for (const f of failures) console.log(`  FAIL ${f}`);
  console.log(`flip-pairs-check: FAIL (${failures.length} of ${checks})`);
  process.exit(1);
}
console.log(`PASS flip-pairs-check: ${checks} checks`);
