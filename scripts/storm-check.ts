/**
 * storm-check (The Storm, stormRev 1 and 2, Joulz, Dec 2026; docs/arcade-standard/storm.md):
 *
 *  1. the sim is integer-only and pure: no Math.random, Math.sin/cos/atan2/sqrt/hypot, Date or performance in
 *     src/lib/arcade/storm.ts; a step never changes the state it is given; the same seed and log give the same states
 *     and checksums, run twice;
 *  2. the same storm for every player: the deal comes from the seed and the level alone, and two players playing
 *     differently see the same threats in the same places at the same ticks and the same gold cells;
 *  3. the rules, on built states: the capped move and the clamped target; a bolt only hits during its strike; an orange
 *     spark, a ring and a wall hit on contact and not apart (a wall's gap is safe); cover after a hit; struck down at
 *     the level's hits; outlasted at 90 s; a gold cell taken once; a close call only for getting out of a threat's way
 *     at the last moment (it would have hit where the spark was 0.25 s before), once per threat, never with a touch,
 *     never for standing beside a threat or during its warning;
 *  4. the score: the parts sum to 200, the core a straight line of ticks survived full at 90 s, gold cells 2 each,
 *     close calls 4 each to 40, untouched 20 only for outlasting it with no hit; no input 0, any played run at least 1;
 *  5. the server path: bot and oracle logs, encoded as the phone encodes them, replay to the phone's own score with no
 *     flag; a tampered score is flagged; out-of-range and garbage logs are repaired, never a crash;
 *  6. the deal: four lists of STORM_DEAL_SIZE distinct seeds; a sample re-proved at exactly 200 through the server
 *     replay (CHECKS_FULL=1: every seed, and the file rebuilt byte for byte); generateStorm stores the level only off
 *     Normal; stormDealOf reads only a Storm puzzle;
 *  7. the levels: plain data, distinct, each a step harder than the one before;
 *  8. the arcade-standard entry (scripts/arcade-standard/storm.ts): arcade-standard-check's parts 1, 3, 4, 5 (on
 *     the stage's own help) and the core's straight line, and the entry's own assertions; stormRev 1's entry too, but
 *     for the help, which is the dealt rules' alone;
 *  9. stormRev 2 (22 Dec 2026): the runs recorded on stormRev 1 before the change replay to the same score, parts and
 *     state; the storm itself is the same on both; 140 / 40 / 20 and nothing for a close call; the reveal and summary;
 * 10. placing: the longest survival first, then the score, then a draw; older rounds and other games by score as before;
 * 11. the other sparks: a ghost reading for a spark still in, the struck-down mark after, and a still run's last tick.
 *
 *   bun scripts/storm-check.ts [--full]
 */
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { STD_MAX, stdSpecMax } from "../src/lib/arcade/arcadeStandard";
import {
  stormChecksum, stormClear, stormGameFor, stormInit, stormMove, stormPlan, stormStdParts, stormStep, stormThreatAt, STORM_BOLT, STORM_CELL_R, STORM_COVER_TICKS,
  STORM_LEVELS, STORM_REV, STORM_REV_SURVIVAL, STORM_GHOST_OUT, STORM_STD_SPEC_V2, STORM_STD_SPEC_V3, STORM_ORB, STORM_ORB_R, STORM_RING, STORM_RING_TH, STORM_RUN_TICKS, STORM_SPARK_R, STORM_STD_SPEC, STORM_STRIKE_TICKS, STORM_TOP, STORM_W, STORM_H,
  STORM_WALL, STORM_WALL_TH, STORM_INPUT_TARGET, STORM_DODGE_TICKS, STORM_LANES, STORM_LANE_COUNT, STORM_LANE_STRIKE, STORM_CLOSE, STORM_CLOSE_HOLD, STORM_SWEEP, stormLaneBand, type StormState, type StormThreat,
} from "../src/lib/arcade/storm";
import { decodeStormRun, encodeStormRun, replayStormRun, stormDealOf, stormRunSummary } from "../src/lib/duel/storm";
import { STORM_DEALS } from "../src/lib/duel/stormDeal.server";
import { generateStorm } from "../src/lib/duel/storm.server";
import { stormBotEvents } from "./storm-bots";
import { stormEncodeAndReplay, stormOracleRun, stormProveV2 } from "./storm-oracle";
import { rev1Failures } from "./joulz-rev1-lib";
import { survivalRank, roundTopSlots } from "../src/lib/duel/roundRank";
import { roundPlacingsOf } from "../src/lib/duel/scoring";
import { roundPlaces } from "../src/lib/duel/tieDisplay";
import { roundResultOrder } from "../src/lib/duel/resultPresentation";
import { COURSE_GHOSTS } from "../src/lib/live/courseGhosts";
import { drawStormRunPicture } from "../src/lib/arcade/storm.renderer";
import { gradeAnswer } from "../src/lib/duel/generate.server";
import { STORM_DEAL_LEVELS, STORM_DEAL_SIZE } from "./storm-deal";
import { earlier as rev2Entry, entry as dealtEntry, entryV1, STORM_ENTRY_SEEDS } from "./arcade-standard/storm";
import type { Level } from "../src/lib/levels/levels";
import { setDealPin } from "../src/lib/duel/dealEra";

// This check describes stormRev 1 and 2: rooms deal stormRev 3 since 26 Dec 2026 (storm-three-check), so its deals are pinned.
setDealPin("stormPreThree", true);

console.error = () => {};
console.warn = () => {};
const FULL = process.env["CHECKS_FULL"] === "1" || process.argv.includes("--full");
let checks = 0;
const failures: string[] = [];
function ok(cond: boolean, label: string): void {
  checks++;
  if (!cond) failures.push(label);
}
const ev = (t: number, a: number, b: number): ArcadeInputEvent => ({ t, k: STORM_INPUT_TARGET, a, b, c: 0, d: 0 });

/** Runs a log on the live sim, returning every checkpoint checksum and the final state. */
function play(seed: number, events: readonly ArcadeInputEvent[], level: Level = "normal"): { sums: number[]; state: StormState } {
  const game = stormGameFor(level);
  const at = new Map(events.map((e) => [e.t, e]));
  let s = game.init(seed);
  const sums: number[] = [];
  while (!game.isOver(s)) {
    s = game.step(s, at.get(s.tick + 1) ?? null);
    if (s.tick % 60 === 0) sums.push(stormChecksum(s));
  }
  return { sums, state: s };
}

/* 1. Integer-only, pure, deterministic. */
{
  const src = readFileSync(new URL("../src/lib/arcade/storm.ts", import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
  for (const bad of ["Math.random", "Math.sin", "Math.cos", "Math.atan2", "Math.sqrt", "Math.hypot", "Math.pow", "Date", "performance"]) ok(!src.includes(bad), `sim: no ${bad} in storm.ts`);
  ok(!/\d\.\d/.test(src), "sim: no decimal literal in storm.ts");
  const bot = stormBotEvents(77, "normal", "good").events;
  const a = play(77, bot);
  const b = play(77, bot);
  ok(a.sums.length > 10 && JSON.stringify(a.sums) === JSON.stringify(b.sums) && stormChecksum(a.state) === stormChecksum(b.state), "sim: the same seed and log give the same states, twice");
  // A step never changes its input.
  const game = stormGameFor("normal");
  let s = game.init(9);
  let pure = true;
  for (let t = 1; t <= 1200 && !game.isOver(s); t++) {
    const before = JSON.stringify(s);
    const next = game.step(s, t % 15 === 0 ? ev(t, (t * 37) % STORM_W, STORM_TOP + ((t * 53) % (STORM_H - STORM_TOP))) : null);
    if (JSON.stringify(s) !== before) pure = false;
    s = next;
  }
  ok(pure, "sim: a step never changes the state it is given");
}

/* 2. The same storm for everyone. */
{
  const p1 = JSON.stringify(stormPlan(4242, "hard"));
  const p2 = JSON.stringify(stormPlan(4242, "hard"));
  ok(p1 === p2, "deal: the plan is the seed's and the level's alone");
  ok(JSON.stringify(stormPlan(4242, "normal")) !== JSON.stringify(stormPlan(4243, "normal")), "deal: another seed, another storm");
  const idle = play(31, []).state;
  const busy = play(31, stormBotEvents(31, "normal", "near").events).state;
  ok(JSON.stringify(idle.plan) === JSON.stringify(busy.plan), "deal: two players who play differently face the identical plan");
  let same = true;
  for (const th of idle.plan.threats) for (const tick of [th.go, th.go + 10, th.end]) if (JSON.stringify(stormThreatAt(th, tick)) !== JSON.stringify(stormThreatAt(busy.plan.threats[idle.plan.threats.indexOf(th)]!, tick))) same = false;
  ok(same, "deal: every threat is in the same place at the same tick for both");
  const counts = [0, 0, 0, 0, 0, 0, 0];
  for (const th of stormPlan(555, "normal").threats) counts[th.k]!++;
  ok(counts.every((c) => c > 0), `deal: Normal's storm throws all seven threats (${counts.join(" / ")})`);
  // Big threats (lanes, closing rings, sweeps, walls) never overlap, and lanes and closing rings run with sparks only.
  for (const level of ["easy", "normal", "hard", "expert"] as const) {
    let overlap = 0;
    let crowded = 0;
    let bigCovers = 0;
    for (const seed of [555, 556, 557]) {
      const ths = stormPlan(seed, level).threats;
      const bigs = ths.filter((t) => t.k >= STORM_WALL);
      for (let i = 1; i < bigs.length; i++) if (bigs[i]!.t0 <= bigs[i - 1]!.end && !(bigs[i]!.k === STORM_LANES && bigs[i - 1]!.k === STORM_LANES && bigs[i]!.t0 === bigs[i - 1]!.go)) overlap++;
      for (const b of bigs) {
        if (b.k !== STORM_LANES && b.k !== STORM_CLOSE) continue;
        for (const t of ths) if ((t.k === STORM_BOLT || t.k === STORM_RING) && t.t0 <= b.end && t.end >= b.t0) crowded++;
      }
      let covered = 0;
      for (const b of bigs) covered += b.end - b.t0;
      bigCovers += covered;
    }
    ok(overlap === 0, `deal: ${level}: the big threats come one at a time (${overlap} overlaps)`);
    ok(crowded === 0, `deal: ${level}: no bolt or shock ring lands on a lane pattern or closing ring (${crowded})`);
    ok(bigCovers > STORM_RUN_TICKS * 3 * 0.45, `deal: ${level}: a big threat is on screen for most of the run (${Math.round((100 * bigCovers) / (3 * STORM_RUN_TICKS))} %)`);
  }
  // Lanes: one or two safe lanes, rows always two; a twin moves its safe lane.
  {
    let bad = 0;
    let twins = 0;
    let moved = 0;
    for (const seed of [600, 601, 602, 603]) {
      const ths = stormPlan(seed, "expert").threats.filter((t) => t.k === STORM_LANES);
      for (let i = 0; i < ths.length; i++) {
        const safe = STORM_LANE_COUNT - popcount(ths[i]!.w);
        if (safe < 1 || safe > 2 || (ths[i]!.x === 1 && safe !== 2)) bad++;
        if (i > 0 && ths[i]!.t0 === ths[i - 1]!.go) {
          twins++;
          const sa = ~ths[i - 1]!.w & 63;
          const sb = ~ths[i]!.w & 63;
          if (sa !== sb) moved++;
        }
      }
    }
    ok(bad === 0, `deal: every lane pattern leaves one or two safe lanes, rows two (${bad} wrong)`);
    ok(twins > 0 && moved === twins, `deal: a twin pattern moves its safe lanes (${moved} of ${twins})`);
  }
  ok(stormPlan(555, "normal").cells.length === 20, "deal: 20 gold cells");
}

function popcount(n: number): number {
  let c = 0;
  for (let v = n; v; v &= v - 1) c++;
  return c;
}

/* 3. The rules, on built states. */
{
  const base = stormInit(1);
  const lone = (th: StormThreat, x: number, y: number, extra: Partial<StormState> = {}): StormState => ({
    ...base, plan: { threats: [th], cells: [], span: th.end - th.t0 + 1 }, tf: [0], px: x * 256, py: y * 256, tx: x, ty: y, acted: 1, ...extra,
  });
  const run = (s: StormState, until: number, input: (t: number) => ArcadeInputEvent | null = () => null) => {
    let st = s;
    while (st.tick < until && !st.ended) st = stormStep(st, input(st.tick + 1));
    return st;
  };
  // The capped move and the clamped target.
  const m = stormMove(0, 0, 300 * 256, 0, 13);
  ok(m.x === 13 * 256 && m.y === 0, "move: at most the level's speed a tick");
  const far = stormStep({ ...base }, ev(1, 9999, -50));
  ok(far.tx === STORM_W - STORM_SPARK_R - 2 && far.ty === STORM_TOP + STORM_SPARK_R + 2, "move: the target is held inside the arena");
  // Close calls (round 2): a last-moment dodge. `dodge` starts at P and, on tick `leave`, sets the target to Q.
  const dodge = (th: StormThreat, p: [number, number], q: [number, number], leave: number, until: number) =>
    run(lone(th, p[0], p[1]), until, (t) => (t === leave ? ev(t, q[0], q[1]) : null));
  // A bolt: no hit in its warning, a hit in its strike.
  const bolt: StormThreat = { k: STORM_BOLT, t0: 1, go: 40, end: 40 + STORM_STRIKE_TICKS - 1, x: 200 * 256, y: 0, w: 40, vx: 0, vy: 0 };
  ok(run(lone(bolt, 200, 400), 39).hits === 0, "bolt: no hit while it warns");
  ok(run(lone(bolt, 200, 400), 41).hits === 1, "bolt: a hit when it strikes");
  const edge = 200 + 20 + STORM_SPARK_R;
  ok(stormClear(bolt, 40, edge * 256, 400 * 256) === 0 && stormClear(bolt, 40, (edge + 1) * 256, 400 * 256) === 256, "bolt: the strip's edge plus the spark's radius is contact");
  const beside = run(lone(bolt, edge + 4, 400), 80);
  ok(beside.hits === 0 && beside.closes === 0, "close call: standing just beside a bolt that never strikes you counts nothing");
  const slip = dodge(bolt, [200, 400], [edge + 4, 400], 36, 80);
  ok(slip.hits === 0 && slip.closes === 1, `close call: leaving a bolt's strip just before it strikes, to just beside it, is one close call (got ${slip.closes}, ${slip.hits} hits)`);
  ok(dodge(bolt, [200, 400], [edge + 4, 400], 10, 80).closes === 0, "close call: leaving during the warning, long before the strike, counts nothing (warnings never count)");
  const late = dodge(bolt, [200, 400], [edge + 4, 400], 41, 80);
  ok(late.hits === 1 && late.closes === 0, "close call: still inside when it strikes is a hit, never a close call");
  ok(dodge(bolt, [200, 400], [edge + 40, 400], 36, 80).closes === 0, "close call: getting well clear is no close call");
  ok(STORM_DODGE_TICKS === 15, "close call: it looks back a quarter of a second");
  // An orange spark: contact hits, it is spent, apart is safe; a close call only for stepping out of its line.
  const orb: StormThreat = { k: STORM_ORB, t0: 1, go: 10, end: 200, x: 0, y: 400 * 256, w: 0, vx: 1024, vy: 0 };
  const hitOrb = run(lone(orb, 100, 400), 200);
  ok(hitOrb.hits === 1 && (hitOrb.tf[0]! & 8) !== 0, "spark: contact is a hit, and the spark is spent");
  const nearOrb = run(lone(orb, 100, 400 + STORM_ORB_R + STORM_SPARK_R + 5), 200);
  ok(nearOrb.hits === 0 && nearOrb.closes === 0, "close call: a spark passing just by a spark that stood still counts nothing");
  // The orb reaches x 100 − 17 at tick 10 + 83/4 ≈ 31: step out of its line 3 ticks before.
  const orbDodge = dodge(orb, [100, 400], [100, 400 + STORM_ORB_R + STORM_SPARK_R + 5], 27, 200);
  ok(orbDodge.hits === 0 && orbDodge.closes === 1, `close call: stepping out of a spark's line just before it arrives is one (got ${orbDodge.closes}, ${orbDodge.hits} hits)`);
  ok(run(lone(orb, 100, 400 + STORM_ORB_R + STORM_SPARK_R + 60), 200).closes === 0, "spark: far apart is nothing");
  // A ring: its band hits, outside its reach is safe; a close call for getting out of its circle as its band comes.
  const ring: StormThreat = { k: STORM_RING, t0: 1, go: 30, end: 30 + 40, x: 200 * 256, y: 400 * 256, w: 120 * 256, vx: 0, vy: 768 };
  ok(run(lone(ring, 260, 400), 70).hits === 1, "ring: its band hits");
  const outside = 200 + 120 + STORM_RING_TH / 2 + STORM_SPARK_R + 3;
  const ringBeside = run(lone(ring, outside, 400), 75);
  ok(ringBeside.hits === 0 && ringBeside.closes === 0, "close call: waiting just past a ring's reach counts nothing");
  const ringDodge = dodge(ring, [310, 400], [outside, 400], 58, 75);
  ok(ringDodge.hits === 0 && ringDodge.closes === 1, `close call: leaving the ring's circle just ahead of its band is one (got ${ringDodge.closes}, ${ringDodge.hits} hits)`);
  // A wall: the bars hit, the gap is safe; a close call for sliding into the gap as the bar arrives.
  const wall: StormThreat = { k: STORM_WALL, t0: 1, go: 20, end: 400, x: 200 * 256, y: (STORM_TOP - 8) * 256, w: 100, vx: 0, vy: 768 };
  ok(run(lone(wall, 60, 300), 400).hits === 1, "wall: its bar hits");
  const gap = run(lone(wall, 200, 300), 400);
  ok(gap.hits === 0 && gap.closes === 0, "wall: the middle of its gap is safe and no close call");
  const gapX = 200 - 50 + STORM_SPARK_R + 3;
  const gapEdge = run(lone(wall, gapX, 300), 400);
  ok(gapEdge.hits === 0 && gapEdge.closes === 0, "close call: waiting at the gap's edge as the wall passes counts nothing");
  // The bar reaches y 300 − 14 at tick 20 + (286 − 52) / 3 = 98: slide in from under the bar just before.
  const wallDodge = dodge(wall, [gapX - 24, 300], [gapX, 300], 94, 400);
  ok(wallDodge.hits === 0 && wallDodge.closes === 1, `close call: sliding into the gap just as the bar arrives is one (got ${wallDodge.closes}, ${wallDodge.hits} hits)`);
  // A lane pattern: lit lanes hit when they strike, a safe lane is safe; a close call for leaving a lit lane late.
  const lanes: StormThreat = { k: STORM_LANES, t0: 1, go: 40, end: 40 + STORM_LANE_STRIKE - 1, x: 0, y: 0, w: 63 & ~(1 << 2), vx: 0, vy: 0 };
  const [la, lb] = stormLaneBand(false, 2);
  ok(run(lone(lanes, 30, 400), 39).hits === 0, "lanes: no hit while they warn");
  ok(run(lone(lanes, 30, 400), 41).hits === 1, "lanes: a lit lane hits when it strikes");
  const mid = ((la + lb) >> 9);
  const laneSafe = run(lone(lanes, mid, 400), 80);
  ok(laneSafe.hits === 0 && laneSafe.closes === 0, "lanes: the middle of the safe lane is safe and no close call");
  ok(stormClear(lanes, 40, la + STORM_SPARK_R * 256, 400 * 256) === 0, "lanes: the safe lane's edge less the spark's radius is contact");
  const hug = (la >> 8) + STORM_SPARK_R + 3;
  const laneBeside = run(lone(lanes, hug, 400), 80);
  ok(laneBeside.hits === 0 && laneBeside.closes === 0, "close call: standing at a safe lane's edge beside a lane that never strikes you counts nothing");
  const laneSlip = dodge(lanes, [(la >> 8) - 6, 400], [hug, 400], 37, 80);
  ok(laneSlip.hits === 0 && laneSlip.closes === 1, `close call: stepping from a lit lane into the safe lane just before the strike is one (got ${laneSlip.closes}, ${laneSlip.hits} hits)`);
  const rowLanes: StormThreat = { ...lanes, x: 1 };
  const [ra, rb] = stormLaneBand(true, 2);
  ok(run(lone(rowLanes, 200, (ra + rb) >> 9), 80).hits === 0 && run(lone(rowLanes, 200, STORM_TOP + 20), 80).hits === 1, "lanes: rows work the same way down the arena");
  // A closing ring: it closes on its pocket and stops; inside the pocket is safe, its band hits, outside is safe.
  const closing: StormThreat = { k: STORM_CLOSE, t0: 1, go: 30, end: 30 + Math.ceil((260 - 60) * 256 / 768) + STORM_CLOSE_HOLD, x: 200 * 256, y: 400 * 256, w: 260 * 256, vx: 60 * 256, vy: 768 };
  ok(stormThreatAt(closing, 30).rad === 260 * 256 && stormThreatAt(closing, 30 + 50).rad === (260 - 150) * 256 && stormThreatAt(closing, closing.end).rad === 60 * 256, "closing ring: closes at its speed and stops at the pocket");
  ok(run(lone(closing, 200, 400), closing.end).hits === 0, "closing ring: the pocket is safe");
  ok(run(lone(closing, 200 + 150, 400), closing.end).hits === 1, "closing ring: caught between the circle and the pocket is a hit");
  ok(run(lone(closing, 200 + 260 + STORM_RING_TH / 2 + STORM_SPARK_R + 30, 400), closing.end).hits === 0, "closing ring: outside its start circle is safe");
  const pocketX = 200 + 60 - STORM_RING_TH / 2 - STORM_SPARK_R - 4;
  const pocketEdge = run(lone(closing, pocketX, 400), closing.end);
  ok(pocketEdge.hits === 0 && pocketEdge.closes === 0, "close call: waiting at the pocket's edge as the ring closes counts nothing");
  const pocketDive = dodge(closing, [275, 400], [pocketX, 400], 87, closing.end);
  ok(pocketDive.hits === 0 && pocketDive.closes === 1, `close call: diving into the pocket just ahead of the ring is one (got ${pocketDive.closes}, ${pocketDive.hits} hits)`);
  // A sweep: its bars hit, the gap is safe, from either side.
  for (const dir of [1, -1]) {
    const sweep: StormThreat = { k: STORM_SWEEP, t0: 1, go: 20, end: 20 + Math.ceil((STORM_W + 16) * 256 / 768), x: (dir > 0 ? -8 : STORM_W + 8) * 256, y: 400 * 256, w: 100, vx: 768 * dir, vy: 0 };
    ok(run(lone(sweep, 200, 200), sweep.end).hits === 1, `sweep (${dir > 0 ? "from the left" : "from the right"}): its bar hits`);
    const sg = run(lone(sweep, 200, 400), sweep.end);
    ok(sg.hits === 0 && sg.closes === 0, `sweep (${dir > 0 ? "from the left" : "from the right"}): the gap is safe`);
    const se = run(lone(sweep, 200, 400 + 50 - STORM_SPARK_R - 3), sweep.end);
    ok(se.hits === 0 && se.closes === 0, `close call (sweep ${dir > 0 ? "from the left" : "from the right"}): waiting at the gap's edge counts nothing`);
  }
  // Cover: a second contact inside 1.3 s does not count.
  const two: StormThreat[] = [bolt, { ...bolt, t0: 2, go: 40 + STORM_COVER_TICKS - 10, end: 40 + STORM_COVER_TICKS - 1 }];
  const covered = run({ ...lone(bolt, 200, 400), plan: { threats: two, cells: [], span: 200 }, tf: [0, 0] }, 40 + STORM_COVER_TICKS + 6);
  ok(covered.hits === 1, "cover: no second hit while covered");
  const uncovered = run({ ...lone(bolt, 200, 400), plan: { threats: [bolt, { ...bolt, t0: 2, go: 40 + STORM_COVER_TICKS + 2, end: 40 + STORM_COVER_TICKS + 10 }], cells: [], span: 200 }, tf: [0, 0] }, 40 + STORM_COVER_TICKS + 12);
  ok(uncovered.hits === 2, "cover: a hit after the cover counts");
  // Struck down at the level's hits; outlasted at the buzzer.
  const down = stormStep({ ...lone(bolt, 200, 400), tick: 39, hits: 2 }, null);
  ok(down.ended === 2 && down.endTick === 40 && down.hits === 3, "struck down: the third hit on Normal ends the run");
  const easyDown = stormStep({ ...lone(bolt, 200, 400), lv: STORM_LEVELS.easy, tick: 39, hits: 2 }, null);
  ok(easyDown.ended === 0, "struck down: Easy takes four hits");
  const last = stormStep({ ...base, tick: STORM_RUN_TICKS - 1, plan: { threats: [], cells: [], span: 0 }, tf: [] }, null);
  ok(last.ended === 1 && last.endTick === STORM_RUN_TICKS, "outlasted: the buzzer at 90 s ends the run as outlasted");
  // A gold cell: taken once, only while it is there.
  const cell = { t0: 5, end: 100, x: 150 * 256, y: 300 * 256 };
  const withCell = { ...base, plan: { threats: [], cells: [cell], span: 0 }, tf: [], px: 150 * 256, py: 300 * 256, tx: 150, ty: 300 };
  ok(run(withCell, 4).cells === 0, "cell: not before it appears");
  const took = run(withCell, 50);
  ok(took.cells === 1 && took.got === 1, "cell: taken on contact, once");
  ok(run({ ...withCell, px: (150 + STORM_CELL_R + STORM_SPARK_R + 1) * 256, tx: 150 + STORM_CELL_R + STORM_SPARK_R + 1 }, 50).cells === 0, "cell: not from just outside its reach");
}

/* 4. The score. */
{
  ok(stdSpecMax(STORM_STD_SPEC) === STD_MAX && STORM_STD_SPEC.parts[0]!.key === "core", "score: the parts sum to 200, the core first");
  const s = stormInit(3);
  ok(stormGameFor("normal").score(s) === 0, "score: no input scores 0");
  ok(stormGameFor("normal").score({ ...s, acted: 1, tick: 2, ended: 2, endTick: 0, hits: 3 }) === 1, "score: a played run scores at least 1");
  const full = { ...s, acted: 1, tick: STORM_RUN_TICKS, ended: 1, endTick: STORM_RUN_TICKS, cells: 20, closes: 10 };
  ok(stormGameFor("normal").score(full) === 200, "score: outlasted untouched with every cell and 10 close calls is 200");
  ok(stormGameFor("normal").score({ ...full, hits: 1 }) === 180, "score: one hit costs the untouched 20");
  const parts = stormStdParts({ ...s, acted: 1, tick: 2700, ended: 2, endTick: 2700, hits: 3 })!;
  ok(parts[0]!.points === 50, "score: half the run survived is half the core");
}

/* 5. The server path. */
{
  for (const [seed, skill] of [[101, "weak"], [102, "average"], [103, "great"], [104, "elite"]] as const) {
    const { events, state } = stormBotEvents(seed, "normal", skill);
    const { result } = stormEncodeAndReplay(seed, events, "normal");
    ok(!result.flagged && result.score === stormGameFor("normal").score(state), `replay: ${skill} bot on seed ${seed} replays to its own score (${result.score}) unflagged`);
  }
  const hardBot = stormBotEvents(105, "hard", "good");
  const hr = stormEncodeAndReplay(105, hardBot.events, "hard").result;
  ok(!hr.flagged && hr.score === stormGameFor("hard").score(hardBot.state), "replay: a Hard run replays at its level");
  ok(replayStormRun(105, stormEncodeAndReplay(105, hardBot.events, "hard").raw, "normal").flagged, "replay: replayed at the wrong level it is flagged");
  const events = stormBotEvents(106, "normal", "good").events;
  const { raw } = stormEncodeAndReplay(106, events, "normal");
  const decoded = decodeStormRun(raw);
  ok(decoded.seed === 106 && JSON.stringify(decoded.events) === JSON.stringify(events), "replay: encode → decode keeps the log");
  const tampered = encodeStormRun({ ...decoded, claimedScore: decoded.claimedScore + 7 });
  ok(replayStormRun(106, tampered).flagged, "replay: a tampered score is flagged");
  const wild = encodeStormRun({ ...decoded, events: [ev(5, 99999, -400), ev(5, 1, 1), ev(-3, 2, 2), { t: 9, k: 3, a: 0, b: 0, c: 0, d: 0 }] });
  const wr = replayStormRun(106, wild);
  ok(wr.flagged && wr.inputDiag.clamped + wr.inputDiag.dropped > 0, "replay: out-of-range, out-of-order and unknown inputs are repaired and flagged");
  let crashed = false;
  for (const junk of ["", "|||", "abc", "1|2|x:y|0|", "106|0|1:7:5:5:0:0,1:7:5:5:0:0|5400|"]) {
    try {
      replayStormRun(106, junk);
    } catch {
      crashed = true;
    }
  }
  ok(!crashed, "replay: garbage never crashes the replay");
  ok(replayStormRun(106, "").score === 0, "replay: an empty answer scores 0");
  // The reveal's run picture: the replay's own run, marks matching its counts.
  for (const [seed, skill] of [[107, "average"], [108, "elite"]] as const) {
    const { raw, result } = stormEncodeAndReplay(seed, stormBotEvents(seed, "normal", skill).events, "normal");
    const sum = stormRunSummary(seed, raw, "normal");
    ok(sum.score === result.score && sum.hitMarks.length === result.hits && sum.closeMarks.length === result.closes && sum.cellMarks.filter((c) => c.taken).length === result.cells, `reveal: the ${skill} run's picture marks every hit, close call and gold cell the replay counted`);
    const endAt = sum.path[sum.path.length - 1]!;
    ok(endAt.x === sum.state.px >> 8 && endAt.y === sum.state.py >> 8 && sum.path.length > 10, "reveal: the path runs from the start to where the run ended");
    ok(sum.cellMarks.every((c) => c.taken || c.tick <= sum.survived), "reveal: only gold cells that appeared before the end are shown missed");
  }
  let garbageOk = true;
  try {
    stormRunSummary(106, "|||");
  } catch {
    garbageOk = false;
  }
  ok(garbageOk, "reveal: a garbage answer draws an empty run, never a crash");
}

/* 6. The deal. */
{
  const all = new Set<number>();
  for (const level of STORM_DEAL_LEVELS) {
    const list = STORM_DEALS[level];
    ok(list.length === STORM_DEAL_SIZE && new Set(list).size === list.length, `deal: ${level} holds ${STORM_DEAL_SIZE} distinct seeds`);
    for (const s of list) all.add(s);
    const sample = FULL ? list.map((_, i) => i) : level === "normal" ? [] : [Math.floor(list.length / 2)];
    for (const i of sample) {
      const r = stormOracleRun(list[i]!, level).result;
      ok(r.score === 200 && !r.flagged, `deal: ${level} seed ${list[i]} scores 200 through the server replay (got ${r.score})`);
      const r2 = stormProveV2(list[i]!, level);
      ok(r2.score === 200 && !r2.flagged, `deal: ${level} seed ${list[i]} scores 200 on stormRev 2 through the server replay (got ${r2.score})`);
    }
  }
  ok(all.size === STORM_DEAL_LEVELS.length * STORM_DEAL_SIZE, "deal: no seed in two levels' lists");
  const n = generateStorm(12345);
  const h = generateStorm(12345, "hard");
  ok(n.stormRev === 2 && !("level" in n) && STORM_DEALS.normal.includes(n.seed), "deal: Normal stores no level and a seed from its list");
  ok(h.level === "hard" && STORM_DEALS.hard.includes(h.seed), "deal: Hard stores its level and a seed from its list");
  ok(stormDealOf(n) === n && stormDealOf(h) === h && stormDealOf({ ...n, type: "blockfall" }) === null && stormDealOf({ ...n, stormRev: 1 }) !== null && stormDealOf({ ...n, stormRev: 4 }) === null && stormDealOf({ ...n, level: "silly" }) === null && stormDealOf(null) === null, "deal: stormDealOf reads only a Storm puzzle");
  if (FULL) {
    let same = true;
    try {
      execFileSync("bun", [new URL("./storm-deal.ts", import.meta.url).pathname, "--check"], { stdio: "pipe" });
    } catch {
      same = false;
    }
    ok(same, "deal: the file is what storm-deal.ts builds");
  }
}

/* 7. The levels. */
{
  const order = ["easy", "normal", "hard", "expert"] as const;
  const L = order.map((l) => STORM_LEVELS[l]);
  ok(new Set(L.map((l) => JSON.stringify(l))).size === 4, "levels: four distinct levels");
  const down = (f: (l: (typeof L)[number]) => number) => L.every((l, i) => i === 0 || f(l) <= f(L[i - 1]!));
  const up = (f: (l: (typeof L)[number]) => number) => L.every((l, i) => i === 0 || f(l) >= f(L[i - 1]!));
  ok(down((l) => l.hits) && down((l) => l.gap[0]) && down((l) => l.gap[1]) && down((l) => l.boltWarn[0]) && down((l) => l.ringWarn[0]) && down((l) => l.wallsFrom) && down((l) => l.wallGap[1]) && down((l) => l.margin) && down((l) => l.cellLife) && down((l) => l.orbWarn), "levels: fewer hits, shorter gaps and warnings, earlier walls, narrower gaps, a finer close call, shorter cells, step by step");
  ok(up((l) => l.orbSpeed[1]) && up((l) => l.ringSpeed[1]) && up((l) => l.wallSpeed[1]) && up((l) => l.boltW[1]), "levels: faster sparks, rings and walls and wider bolts, step by step");
  const count = (l: Level) => stormPlan(2024, l).threats.length;
  ok(count("easy") < count("normal") && count("normal") < count("hard") && count("hard") < count("expert"), "levels: each a denser storm than the one before");
}

/* 8. The arcade-standard entry (arcade-standard-check's parts 1, 3, 4, 5 and 6), the dealt revision's and stormRev 1's. */
for (const [entry, spec] of [[entryV1, STORM_STD_SPEC], [rev2Entry, STORM_STD_SPEC_V2], [dealtEntry, STORM_STD_SPEC_V3]] as const) {
  const t = `${entry.type} rev ${entry.rev}`;
  ok(stdSpecMax(entry.parts) === STD_MAX && entry.parts[0]?.key === "core" && entry.parts.every((p) => Number.isInteger(p.max) && p.max > 0) && new Set(entry.parts.map((p) => p.key)).size === entry.parts.length, `${t}: parts sum to 200, the core first, whole and unique`);
  ok(entry.parts.every((p) => p.of !== undefined && p.of > 0), `${t}: every part has a positive item count`);
  ok(entry.spec === spec && entry.spec.field === entry.field && entry.spec.rev === entry.rev, `${t}: the sim's spec is the entry's`);
  ok(STORM_ENTRY_SEEDS.length > 0, `${t}: at least one perfect run`);
  for (const r of await entry.perfect()) {
    ok(r.score === STD_MAX, `${t}: perfect run (${r.label}) scores 200 (got ${r.score})`);
    ok(JSON.stringify(Object.keys(r.parts ?? {})) === JSON.stringify(entry.parts.map((p) => p.key)), `${t}: perfect run's parts are the spec's, in order`);
    for (const p of entry.parts) ok(r.parts?.[p.key] === p.max && r.partMaxes?.[p.key] === p.max, `${t}: perfect run (${r.label})'s ${p.key} is its maximum ${p.max} (got ${r.parts?.[p.key]})`);
  }
  for (const r of (await entry.played?.()) ?? []) ok(r.want !== undefined ? r.score === r.want : r.score >= 1, `${t}: ${r.label} scores ${r.want ?? "at least 1"} (got ${r.score})`);
  for (const r of (await entry.idle?.()) ?? []) ok(r.score === 0, `${t}: ${r.label} scores 0 (got ${r.score})`);
  // The help lives in instructions.ts since the game was registered (the second half).
  const { PUZZLE_INSTRUCTIONS } = await import("../src/lib/duel/instructions");
  const help = PUZZLE_INSTRUCTIONS.storm.score;
  if (entry === dealtEntry) {
  ok(help.endsWith("Total 200."), `${t}: the help ends "Total 200."`);
  for (const p of entry.parts) ok(help.includes(String(p.max)), `${t}: the help states ${p.label}'s maximum ${p.max}`);
  for (const p of entry.parts.slice(1)) ok(help.includes(p.label), `${t}: the help names ${p.label}`);
  for (const term of entry.help?.terms ?? []) ok(help.includes(term), `${t}: the help says "${term}"`);
  }
  if (entry.core) {
    const coreMax = entry.parts[0]!.max;
    const { fullAt, at, parts: partsOf } = entry.core;
    let lineOk = true;
    for (let v = 0; v <= fullAt + 3; v++) {
      const parts = partsOf(at(v));
      const core = parts?.find((p) => p.key === "core");
      const want = Math.floor((coreMax * Math.min(v, fullAt)) / fullAt);
      const features = (parts ?? []).filter((p) => p.key !== "core").reduce((a, p) => a + p.points, 0);
      if (!core || core.points !== want || features !== 0) {
        lineOk = false;
        failures.push(`${t}: core at ${v} is ${core?.points}, want ${want}, features ${features}`);
        break;
      }
    }
    ok(lineOk, `${t}: the core is a straight line to ${coreMax} at ${fullAt}`);
  }
  if (entry.older) ok(entry.older(), `${t}: a state on no stormRev has no standard parts`);
  await entry.extra?.(ok);
}

/* 9. stormRev 2. */
{
  const old = rev1Failures("storm", (run) => replayStormRun(run.seed, run.raw, run.level));
  ok(old.runs === 12, `rev 1: 12 recorded runs (${old.runs})`);
  ok(old.failures.length === 0, `rev 1: every recorded run replays to its own score, parts and state (${old.failures.join("; ")})`);
  const graded = rev1Failures("storm", (run) => {
    const r = replayStormRun(run.seed, run.raw, run.level);
    const g = gradeAnswer({ type: "storm", seed: run.seed, stormRev: 1, level: run.level } as unknown as Parameters<typeof gradeAnswer>[0], run.raw, 0);
    return { ...r, score: g.score };
  });
  ok(graded.failures.length === 0, `rev 1: a stored stormRev 1 round still grades to its own score (${graded.failures.join("; ")})`);
  for (const level of ["easy", "expert"] as const) {
    const a = stormInit(77, level, STORM_REV);
    const b = stormInit(77, level, STORM_REV_SURVIVAL);
    ok(JSON.stringify({ ...a, rev: 0 }) === JSON.stringify({ ...b, rev: 0 }), `rev 2: ${level}'s storm is the same storm as before, threat for threat and cell for cell`);
  }
  ok(STORM_LEVELS.easy.hits === 4 && STORM_LEVELS.normal.hits === 3 && STORM_LEVELS.hard.hits === 3 && STORM_LEVELS.expert.hits === 2, "rev 2: struck down on the fourth hit on Easy, the third on Normal and Hard, the second on Expert");
  const game = stormGameFor("normal", STORM_REV_SURVIVAL);
  const s = { ...game.init(5), acted: 1, tick: STORM_RUN_TICKS, ended: 1, endTick: STORM_RUN_TICKS };
  ok(game.score({ ...s, cells: 20 }) === 200 && game.score({ ...s, cells: 20, closes: 40 }) === 200 && game.score({ ...s, cells: 20, hits: 1 }) === 180, "rev 2: outlasted untouched with every gold cell is 200, one hit costs 20");
  ok(game.score(s) === 160 && game.score({ ...s, closes: 10 }) === 160 && game.score({ ...s, hits: 2 }) === 140, "rev 2: survival alone is 140, close calls add nothing");
  ok(game.score({ ...s, tick: 2700, ended: 2, endTick: 2700, hits: 3 }) === 70, "rev 2: half the run survived is half of 140");
  // The dodge is still counted once a threat, for its label and its sound.
  const bot = stormBotEvents(104, "normal", "elite").events;
  const one = stormEncodeAndReplay(104, bot, "normal", STORM_REV).result;
  const two = stormEncodeAndReplay(104, bot, "normal", STORM_REV_SURVIVAL);
  ok(one.closes > 0 && two.result.closes === one.closes && two.result.survived === one.survived && !two.result.flagged, "rev 2: the same log is the same run, dodges still seen");
  ok(replayStormRun(104, two.raw, "normal").flagged, "rev 2: its log replayed on rev 1 is flagged");
  const puzzle = { ...generateStorm(9), seed: 104 } as unknown as Parameters<typeof gradeAnswer>[0];
  const g = gradeAnswer(puzzle, two.raw, 0);
  ok(g.score === two.result.score && (g.extra as Record<string, unknown>)["stormRev"] === 2 && (g.extra as Record<string, unknown>)["survived"] === two.result.survived, "rev 2: the server grades it and stores the revision and the ticks survived");
  ok(stormRunSummary(104, two.raw, "normal", 2).score === two.result.score, "rev 2: the reveal reads the stored revision");
}

/* 10. Placing: survival, then the score, then a draw. */
{
  type Row = Parameters<typeof roundPlacingsOf>[0][number];
  const row = (slot: number, score: number, survived: number | null, rev = 2) =>
    ({ player_slot: slot, round_number: 1, score, is_correct: true, elapsed_ms: 1000 * slot, answer: "", extra: survived === null ? null : { stormRev: rev, survived } }) as unknown as Row;
  const players = [1, 2, 3, 4].map((slot) => ({ slot, name: `P${slot}` })) as unknown as Parameters<typeof roundPlacingsOf>[1];
  // The page's example: 90 s with 140 beats 89 s with 170.
  const rows = [row(1, 170, 5340), row(2, 140, 5400), row(3, 60, 1200), row(4, 60, 1200)];
  const placed = roundPlacingsOf(rows, players, 1);
  ok([1, 2, 3, 4].map((s) => placed.get(s)?.place).join() === "2,1,3,3", `placing: 90 s with 140 beats 89 s with 170; level on both is a draw (${JSON.stringify([...placed])})`);
  const shown = rows.map((r) => ({ slot: r.player_slot, roundScore: r.score, roundSurvived: survivalRank(r) }));
  ok(roundTopSlots(shown).join() === "2", "placing: the round's winner is the last one standing");
  const both = [row(1, 172, 5400), row(2, 160, 5400), row(3, 172, 5400)].map((r) => ({ slot: r.player_slot, roundScore: r.score, roundSurvived: survivalRank(r) }));
  ok(roundTopSlots(both).join() === "1,3", "placing: full survivors compare scores, and level scores draw");
  const times = new Map([[1, 100], [2, 200], [3, 300], [4, 400]]);
  ok(roundPlaces(shown, times).map((p) => p.position).join() === "2,1,3,3", "placing: the results screen shows the same places, times or no times");
  ok(roundResultOrder(shown as never, times).map((r) => (r as { slot: number }).slot).join() === "2,1,3,4", "placing: and lists them in that order");
  const noAnswer = [row(1, 0, null), row(2, 1, 30)].map((r) => ({ slot: r.player_slot, roundScore: r.score, roundSurvived: survivalRank(r) }));
  ok(roundTopSlots(noAnswer).join() === "2", "placing: a player with no answer survived nothing");
  const older = [row(1, 170, 5340, 1), row(2, 140, 5400, 1), row(3, 60, null)];
  ok(older.every((r) => survivalRank(r) === undefined) && roundPlacingsOf(older, players.slice(0, 3), 1).get(1)?.place === 1, "placing: a stormRev 1 round places on its score as before");
}

/* 11. The other players' sparks. */
{
  const read = COURSE_GHOSTS["storm"]!.read;
  const s = stormInit(5, "normal", STORM_REV_SURVIVAL);
  ok(JSON.stringify(read(s, {} as never)) === JSON.stringify({ gx: s.px, gy: s.py }), "rivals: a spark still in sends its centre");
  const out = read({ ...s, ended: 2 }, {} as never)!;
  ok(out.gx === STORM_GHOST_OUT && out.gy === STORM_GHOST_OUT && Math.abs(STORM_GHOST_OUT) > COURSE_GHOSTS["storm"]!.snap, "rivals: a struck-down spark sends the mark that bursts it, too far to glide to");
  ok(JSON.stringify(read({ ...s, ended: 1 }, {} as never)) === JSON.stringify({ gx: s.px, gy: s.py }), "rivals: outlasting the storm is not being struck down");
  ok(read({}, {} as never) === null, "rivals: another shape is no spark");
}

/* 12. The reveal's picture ends whatever the hits: three by the right edge once looked for a free spot for ever. */
{
  const at: [number, number][] = [];
  const grad = { addColorStop: () => {} };
  const ctx = new Proxy({} as Record<string, unknown>, {
    get: (t, k) => k in t ? t[k as string] : k === "fillText" ? (text: string, x: number, y: number) => void (/^\d+$/.test(text) && at.push([x, y])) : k === "measureText" ? () => ({ width: 10 }) : () => grad,
    set: (t, k, v) => ((t[k as string] = v), true),
  }) as unknown as CanvasRenderingContext2D;
  const summary = stormRunSummary(5, "", "normal", STORM_REV_SURVIVAL);
  for (const x of [0, 20, STORM_W / 2, STORM_W - 45, STORM_W - 20, STORM_W]) {
    at.length = 0;
    drawStormRunPicture(ctx, { ...summary, hitMarks: Array.from({ length: 5 }, (_, tick) => ({ tick, x, y: 400 })) }, { width: 180, height: 332 });
    ok(at.length === 5, `picture: five hits on one spot (x ${x}) are all numbered`);
    ok(at.every(([px]) => px >= 20 && px <= STORM_W - 20) && at.every(([px, py], i) => at.every(([qx, qy], j) => i === j || Math.abs(px - qx) >= 36 || Math.abs(py - qy) >= 36)), `picture: the five numbers (x ${x}) stand clear of each other inside the arena`);
  }
}

if (failures.length) {
  for (const f of failures) console.log(`  - ${f}`);
  console.log(`FAIL storm-check: ${failures.length} of ${checks} checks failed`);
  process.exit(1);
}
console.log(`PASS storm-check: ${checks} checks (${FULL ? "full" : "quick"} depth)`);
