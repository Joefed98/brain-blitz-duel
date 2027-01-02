/**
 * What flail-check and swallow-check both prove of their game (Dec 2026): an integer-only, pure, deterministic sim; one deal for
 * every player; the server path (tampered, garbage and short logs); every dealt seed's stored proof at exactly 200 through the
 * server replay; the generator; the standard entry; and the levels' plain data against the sim's own.
 */
import { readFileSync } from "node:fs";
import { ARCADE_INPUT_DRAG, type ArcadeGame, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import { stdSpecMax } from "../src/lib/arcade/arcadeStandard";
import { gradeAnswer } from "../src/lib/duel/generate.server";
import type { PuzzleData } from "../src/lib/duel/types";
import { LEVELS, type Level } from "../src/lib/levels/levels";
import type { StdEntry } from "./arcade-standard/entry";
import { DEAL_SIZE, readWitness, unpackLog } from "./proved-deal-lib";

console.error = () => {};
console.warn = () => {};
let checks = 0;
const failures: string[] = [];
export function ok(cond: boolean, label: string): void {
  checks++;
  if (!cond) {
    failures.push(label);
    console.log(`FAIL ${label}`);
  }
}
export const drag = (t: number, a: number, b: number): ArcadeInputEvent => ({ t, k: ARCADE_INPUT_DRAG, a, b, c: 0, d: 0 });
export function finish(name: string): never {
  if (failures.length) {
    console.log(`${name}: FAIL, ${failures.length} of ${checks}`);
    process.exit(1);
  }
  console.log(`${name}: PASS (${checks} checks)`);
  process.exit(0);
}

interface Sim {
  tick: number;
  ended: number;
  plan: unknown;
  acted: 0 | 1;
}
interface Replayed {
  score: number;
  flagged: boolean;
  state: Sim;
}
export interface Spec<S extends Sim> {
  type: "flail" | "swallow";
  field: string;
  source: string;
  gameFor: (level?: Level | null) => ArcadeGame<S, ArcadeInputEvent | null>;
  checksum: (s: S) => number;
  through: (seed: number, level: Level, log: readonly ArcadeInputEvent[]) => { raw: string; claimed: number; result: Replayed };
  replay: (seed: number, raw: string, level?: Level | null) => Replayed;
  encode: (run: never) => string;
  deals: Readonly<Record<Level, readonly number[]>>;
  witness: string;
  generate: (seed: number, level?: Level | null) => { seed: number; level?: Level };
  dealOf: (p: unknown) => unknown;
  entry: StdEntry;
  wander: (t: number) => ArcadeInputEvent;
  /** The stamp these rules carry (1 unless said), and how its witness's logs are packed (flailRev 3's keep the thumb). */
  rev?: number;
  unpack?: (packed: readonly number[]) => ArcadeInputEvent[];
}

export async function common<S extends Sim>(spec: Spec<S>): Promise<void> {
  const { type } = spec;
  const rev = spec.rev ?? 1;
  const unpack = spec.unpack ?? ((packed: readonly number[]) => unpackLog(packed, ARCADE_INPUT_DRAG));
  /* Integer-only, pure, deterministic. */
  const src = readFileSync(spec.source, "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
  for (const bad of ["Math.random", "Math.sin", "Math.cos", "Math.atan", "Math.sqrt", "Math.hypot", "Math.pow", "Date", "performance"]) ok(!src.includes(bad), `sim: no ${bad}`);
  ok(!/[^\d.]\d+\.\d/.test(src), "sim: no decimal number");
  const run = (seed: number, level: Level, inputs: (t: number) => ArcadeInputEvent | null, pure = false) => {
    const g = spec.gameFor(level);
    let s = g.init(seed);
    const sums: number[] = [];
    let whole = true;
    let kept = true;
    while (!g.isOver(s)) {
      const before = pure ? JSON.stringify(s) : "";
      const next = g.step(s, inputs(s.tick + 1));
      if (pure && JSON.stringify(s) !== before) kept = false;
      s = next;
      if (s.tick % 30 === 0) sums.push(spec.checksum(s));
      if (pure && /\d\.\d|null|NaN/.test(JSON.stringify({ ...s, plan: null }).replace('"plan":null', ""))) whole = false;
    }
    return { s, sums, whole, kept };
  };
  for (const level of LEVELS) {
    const seed = spec.deals[level][5]!;
    const every = (t: number) => (t % 20 === 0 ? spec.wander(t) : null);
    const a = run(seed, level, every, true);
    const b = run(seed, level, every);
    ok(a.whole, `sim ${level}: every number in every state is a whole number`);
    ok(a.kept, `sim ${level}: a step never changes the state it is given`);
    ok(a.sums.length > 3 && a.sums.join() === b.sums.join(), `sim ${level}: the same seed and log give the same states, twice`);
    ok(a.s.tick <= 75 * 60, `sim ${level}: over within 75 seconds`);
    /* One deal for everyone. */
    const still = run(seed, level, () => null);
    ok(JSON.stringify(still.s.plan) === JSON.stringify(a.s.plan), `deal ${level}: two players who play differently face the identical deal`);
    ok(spec.gameFor(level).score(still.s) === 0 && still.s.acted === 0, `score ${level}: a round never touched scores 0`);
    ok(spec.gameFor(level).score(a.s) >= 1, `score ${level}: a round played scores at least 1`);
    ok(JSON.stringify(spec.gameFor(level).init(seed).plan) !== JSON.stringify(spec.gameFor(level).init(spec.deals[level][6]!).plan), `deal ${level}: another seed, another deal`);
  }
  ok(stdSpecMax(spec.entry.spec!) === 200, "score: the parts total 200");

  /* Every dealt seed at exactly 200 through the server replay, on the log kept beside the deal. */
  const witness = readWitness(spec.witness);
  for (const level of LEVELS) {
    const list = spec.deals[level];
    ok(list.length === DEAL_SIZE && new Set(list).size === DEAL_SIZE, `deal ${level}: ${DEAL_SIZE} different seeds`);
    ok(witness[level].map((w) => w.seed).join() === list.join(), `deal ${level}: a proof for every seed`);
    let short = 0;
    let slowest = 0;
    for (const w of witness[level]) {
      const r = spec.through(w.seed, level, unpack(w.log)).result;
      if (r.score !== 200 || r.flagged) short++;
      slowest = Math.max(slowest, r.state.tick);
    }
    ok(short === 0, `deal ${level}: every dealt seed scores 200 through the server replay, unflagged (${short} do not)`);
    console.log(`  ${level}: ${list.length} deals proved at 200, the slowest in ${(slowest / 60).toFixed(1)} s`);
  }

  /* The server path. */
  const seed = witness.normal[0]!.seed;
  const log = unpack(witness.normal[0]!.log);
  const good = spec.through(seed, "normal", log);
  ok(good.claimed === good.result.score, "server: the phone's own score is the server's");
  const puzzle = { ...spec.generate(1), seed, [spec.field]: rev } as unknown as PuzzleData;
  ok(gradeAnswer(puzzle, good.raw, 0).score === 200, "server: graded as a room grades it, 200");
  ok(gradeAnswer(puzzle, "", 0).score === 0 && gradeAnswer(puzzle, "{nonsense", 0).score === 0, "server: no answer or a garbled one is 0, never a crash");
  ok(spec.replay(seed, good.raw, "expert").score < 200 || spec.replay(seed, good.raw, "expert").flagged, "server: a run is replayed at the stored level, not the one it was played on");
  const wild = spec.through(seed, "normal", log.map((e, i) => (i % 9 ? e : { ...e, a: 99999, b: -99999 })));
  ok(wild.result.score >= 0 && wild.result.score <= 200, "server: out-of-range input is held inside the game");
  const claims = spec.encode({ seed, claimedScore: 200, events: log.slice(0, 40), endTick: 600, checkpoints: [] } as never);
  ok(spec.replay(seed, claims, "normal").score < 200, "server: a claimed 200 on a short log earns only what the log plays");

  /* The generator and the stored puzzle. */
  for (const level of LEVELS) {
    let inside = true;
    for (let n = 0; n < 400; n++) {
      const p = spec.generate(n * 7919 + 13, level);
      if (!spec.deals[level].includes(p.seed) || p.level !== (level === "normal" ? undefined : level) || !spec.dealOf(p)) inside = false;
    }
    ok(inside, `generate ${level}: always a proved seed, the level stored only off Normal`);
  }
  ok(JSON.stringify(spec.generate(99, "hard")) === JSON.stringify(spec.generate(99, "hard")), "generate: the same room seed deals the same round");
  ok(!spec.dealOf(null) && !spec.dealOf({ type: "storm", seed: 1, [spec.field]: rev }) && !spec.dealOf({ type, seed: 1 }) && !spec.dealOf({ type, seed: 1, [spec.field]: rev, level: "odd" }), "generate: only this game's own stamped puzzle is read as one");

  /* The arcade standard's entry (arcade-standard-check runs it with every other game's). */
  const e = spec.entry;
  for (const r of await e.perfect()) ok(r.score === 200 && e.parts.every((p) => r.parts![p.key] === p.max && r.partMaxes![p.key] === p.max), `standard: ${r.label} is 200, every part full`);
  for (const r of await e.played!()) ok(r.want === undefined ? r.score >= 1 : r.score === r.want, `standard: ${r.label}`);
  for (const r of await e.idle!()) ok(r.score === 0, `standard: ${r.label} is 0`);
  for (let v = 0; v <= e.core!.fullAt; v++) {
    const parts = e.core!.parts(e.core!.at(v))!;
    ok(parts[0]!.points === Math.floor((parts[0]!.max * v) / e.core!.fullAt) && parts.slice(1).every((p) => p.points === 0), `standard: the first part at ${v} is on its straight line`);
  }
  ok(e.older!(), "standard: a state with no stamp has no parts");
  await e.extra?.(ok);
}
