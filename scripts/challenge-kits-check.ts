/**
 * challenge-kits-check (24 Dec 2026, the fix list sweep): the four games Joe held out of the practice-challenge pool on
 * 21 Dec 2026 (Ball Tracker, Three Cups, Free Kick and Rings) are back on real runs.
 *
 *  1. No game is held out of the pool, and each of the four has a stored run on the stamp dealt today.
 *  2. Every one of their challenges is completed by a real run: played on a deal practice deals, by a kit or proof player,
 *     as the log the phone sends, graded by gradeAnswer. A real run that misses the goal does not complete it.
 *  3. Their speed goals sit where the grader's do: a win at the goal's own second completes it, two seconds later not.
 *     (Ball Tracker's and Turntable's logs carry the winning press's own time, so the log is played later, not the clock.)
 *
 *   bun scripts/challenge-kits-check.ts
 */
import { FK8_KICKS, FREEKICK_REV_10 } from "../src/lib/arcade/freekickV8";
import { btlBoard, btlDealOf, btlGroups, btlSolve, btlTap, encodeBtl, type BtlAction } from "../src/lib/duel/ballTrackLogic";
import { encodeCupsLog, type CupsPuzzleData } from "../src/lib/duel/cups";
import { generatePuzzle, gradeAnswer } from "../src/lib/duel/generate.server";
import { CHALLENGE_POOL_HELD, PRACTICE_CHALLENGES, challengeLive, evaluateChallenge } from "../src/lib/duel/practiceChallenges";
import { withSeededRandom } from "../src/lib/duel/random";
import { encodeGear, gearDealOf, gearSolution, gearTrain, type GearAction } from "../src/lib/duel/ringsGear";
import type { PuzzleData, PuzzleType } from "../src/lib/duel/types";
import { cupsPerfectPicks } from "./cups-kits";
import { readRecordedRuns } from "./practice-challenges-record";
import { proof as fk } from "./sports-controls/freekick";
import { fk10Plan, fk10Play, type Fk10Flick } from "./sports-controls/freekick-oracle";
import { phoneAnswer } from "./sports-gameplay/proof";

let passes = 0;
const failures: string[] = [];
function ok(cond: boolean, label: string): void {
  if (cond) passes++;
  else {
    failures.push(label);
    console.log(`  FAIL ${label}`);
  }
}

const FOUR = ["balltrack", "cups", "freekick", "rings"] as const;
const STAMP: Record<(typeof FOUR)[number], string> = { balltrack: "btRev", cups: "cupsRev", freekick: "freekickRev", rings: "ringsRev" };
const SEEDS = [6100, 6107, 6114, 6121, 6128, 6135];
const deal = <T extends PuzzleData>(type: PuzzleType, seed: number) => withSeededRandom(seed, () => generatePuzzle(type, { bankSeed: seed } as never)) as T;
const played = (p: PuzzleData, raw: string, left = 0) => gradeAnswer(p, raw, left);
type Graded = ReturnType<typeof played>;
const challenge = (id: string) => PRACTICE_CHALLENGES.find((c) => c.id === id);
const done = (id: string, g: Graded): boolean => {
  const c = challenge(id);
  return Boolean(c) && evaluateChallenge(c!, { score: g.score, isCorrect: g.isCorrect, reactionAvgMs: g.reactionAvgMs, extra: g.extra as never, level: null }).met;
};
const proved = new Set<string>();
function goal(id: string, meets: Graded, short: Graded, at: string): void {
  proved.add(id);
  ok(done(id, meets), `${id}: a real run that does it completes it (${at}, ${meets.score})`);
  ok(!done(id, short), `${id}: a real run that misses it doesn't (${at}, ${short.score})`);
}

/* ------------------------------------------------------------------ 1. the pool and the stored runs */
ok(CHALLENGE_POOL_HELD.length === 0, `no game is held out of the pool (${CHALLENGE_POOL_HELD.join(", ") || "none"})`);
const stored = readRecordedRuns();
/** What a run on today's stamp stores that an older one doesn't. */
const TODAY: Record<(typeof FOUR)[number], (e: Record<string, unknown>) => boolean> = {
  balltrack: (e) => e["btl"] === 1 && typeof e["solvedAt"] === "number",
  cups: (e) => e["cupsRev"] === deal("cups", 1)["cupsRev" as never],
  freekick: (e) => e["freekickRev"] === deal("freekick", 1)["freekickRev" as never],
  rings: (e) => e["gears"] === 1 && typeof e["parPoints"] === "number",
};
for (const type of FOUR) {
  const list = PRACTICE_CHALLENGES.filter((c) => c.type === type);
  ok(list.length > 0 && list.filter((c) => c.level === "C").every(challengeLive), `${type}: its ${list.length} challenges are in the pool and live`);
  ok(stored.some((r) => r.type === type && TODAY[type](r.extra ?? {})), `${type}: a stored run on today's ${STAMP[type]} ${String(deal(type, 1)[STAMP[type] as never])}`);
}

/* ------------------------------------------------------------------ 2 and 3. Ball Tracker */
for (const seed of SEEDS) {
  const p = deal("balltrack", seed);
  const d = btlDealOf(p as never)!;
  const b = btlBoard(d.level);
  const win = btlSolve(b, d.start, d.colours)!;
  const taps = (from: readonly number[], t: number): BtlAction[] => btlGroups(b).filter((g) => from[g] !== win.solution[g]).map((i) => ({ k: "t", i, t }));
  const first = (goMs: number) => played(p, encodeBtl([...taps(d.start, 1000), { k: "g", t: goMs }]));
  // A Go on the deal's own start misses, then the win: the second Go, still in par.
  const second = played(p, encodeBtl([{ k: "g", t: 1000 }, ...taps(d.start, 6000), { k: "g", t: 9000 }]));
  // One paddle changed and run, then put right: over par.
  const other = btlGroups(b).find((g) => d.start[g] === win.solution[g]);
  goal("balltrack.first-go", first(10_000), second, `deal ${seed}`);
  if (other !== undefined) {
    const cfg = d.start.slice();
    btlTap(b, cfg, other);
    const over = played(p, encodeBtl([{ k: "t", i: other, t: 500 }, { k: "g", t: 1000 }, ...taps(cfg, 6000), { k: "g", t: 9000 }]));
    if (over.isCorrect) goal("balltrack.fewest-switches", first(10_000), over, `deal ${seed}`);
  }
  goal("balltrack.marble-rush", first(30_000), first(32_000), `deal ${seed}, a Go at 30 s and at 32 s`);
}

/* ------------------------------------------------------------------ Three Cups */
for (const seed of SEEDS) {
  const p = deal<CupsPuzzleData & PuzzleData>("cups", seed);
  const picks = cupsPerfectPicks(p, 900);
  const last = picks[picks.length - 1]!;
  const oneWrong = [...picks.slice(0, -1), { ...last, slot: (last.slot + 1) % p.rounds[p.rounds.length - 1]!.cups }];
  goal("cups.never-fooled", played(p, encodeCupsLog(picks)), played(p, encodeCupsLog(oneWrong)), `run ${seed}`);
  goal("cups.shell-game", played(p, encodeCupsLog(oneWrong)), played(p, encodeCupsLog(picks.slice(0, 4))), `run ${seed}`);
}

/* ------------------------------------------------------------------ Rings (Turntable) */
for (const seed of SEEDS) {
  const p = deal("rings", seed);
  const d = gearDealOf(p as never)!;
  const line = gearSolution(gearTrain(d.level), d.start)!;
  const turns = (endMs: number, extra: GearAction[] = []) => [...extra, ...line.map((m, i): GearAction => ({ k: m.dir > 0 ? "r" : "l", i: m.ring, t: endMs - (line.length - 1 - i) * 500 }))];
  // A ring turned and turned back by hand (not Undo): two turns over par.
  const wasted: GearAction[] = [{ k: "r", i: 0, t: 500 }, { k: "l", i: 0, t: 1000 }];
  const at = (a: GearAction[], ms: number) => played(p, encodeGear(a), 60_000 - ms);
  goal("rings.full-circle", at(turns(20_000), 20_000), played(p, encodeGear(turns(20_000).slice(0, -1))), `plate ${seed}`);
  goal("rings.spin-doctor", at(turns(20_000), 20_000), at(turns(20_000, wasted), 20_000), `plate ${seed}`);
  goal("rings.quick-hands", at(turns(25_000), 25_000), at(turns(27_000), 27_000), `plate ${seed}, 25 s and 27 s`);
}

/* ------------------------------------------------------------------ Free Kick (Top Bins) */
/** A flick off the short pass that scores on each kick, found by playing it (a short list of aims, paces and bends). */
function passPlan(seed: number): (Fk10Flick | null)[] {
  const plan: (Fk10Flick | null)[] = [];
  let goals = 0;
  for (let k = 0; k < FK8_KICKS && goals < 5; k++) {
    let hit: Fk10Flick | null = null;
    search: for (const low of [60, 100, 20])
      for (const d of [0, -80, 80])
        for (const b of [4000, 5500, 3400])
          for (let a = -3600; a <= 3600; a += 400) {
            const f: Fk10Flick = { mode: 1, a, b, low, side: 0, d };
            if (fk10Play(seed, "normal", [...plan, f]).state.passGoals > goals) {
              hit = f;
              break search;
            }
          }
    if (hit) goals++;
    plan.push(hit);
  }
  return plan;
}
for (const roomSeed of SEEDS.slice(0, 2)) {
  const p = deal<PuzzleData & { seed: number }>("freekick", roomSeed);
  ok((p as { freekickRev?: number }).freekickRev === FREEKICK_REV_10, `freekick: practice deals freekickRev ${FREEKICK_REV_10}`);
  const run = (flicks: readonly (Fk10Flick | null)[]) => played(p, phoneAnswer(fk, "normal", p, fk10Play(p.seed, "normal", flicks, 15).events).raw);
  const best = fk10Plan(p.seed, "normal")!;
  const four = best.map((f, i) => (i < 4 ? f : null));
  const passes5 = passPlan(p.seed);
  let kept = 0;
  const passes4 = passes5.map((f) => (f && kept < 4 ? (kept++, f) : null));
  goal("freekick.five-alive", run(best), run(four), `match ${roomSeed}`);
  goal("freekick.pass-master", run(passes5), run(passes4), `match ${roomSeed}`);
  // The plan's first three corners, and none after.
  goal("freekick.top-bins", run(best), run(best.map((f, i) => (i < 3 ? f : null))), `match ${roomSeed}`);
}

for (const c of PRACTICE_CHALLENGES.filter((x) => (FOUR as readonly string[]).includes(x.type) && challengeLive(x))) ok(proved.has(c.id), `${c.id}: proved with a real run`);
console.log(`challenge-kits-check: ${passes} passed, ${failures.length} failed`);
console.log(failures.length ? "FAIL" : `PASS: the four returned games' ${proved.size} challenges are completed by real graded runs on today's deals`);
process.exit(failures.length ? 1 : 0);
