/**
 * flip-cave-check: Roofbound on flipRev 16, the cave of forty gates (22 Dec 2026; docs/gameplay/games/flip.md,
 * docs/arcade-standard/flip.md "flipRev 16"). The older stamps keep their own checks.
 *
 *  1. Rooms deal rev 16 from its proved deal; the deal pin deals rev 15 as before; the levels and the help.
 *  2. The proved deal: exactly 200 through the server's grade with every gate clean and every gold landing, each crossing
 *     with ticks to spare, and the rest of the course still open after a crash at any gate (a sample; every seed with
 *     CHECKS_FULL=1 or --full).
 *  3. The course: forty gates, twelve with a gold landing, the kinds by level, the last gate before the buzzer.
 *  4. The surfaces: how long each crossing takes, the touching ends, and crumbling rock.
 *  5. The controls: opposite, either side, the kept input.
 *  6. A crash: the gate lost, the streak broken, carried to an open face, never out; a gold landing needs a clean gate.
 *  7. Scoring: 160 + 40, ten gold landings pay, an untouched run is 0.
 *  8. The replay is deterministic and tamper-proof, and the state stays in whole numbers.
 *  9. The picture: every stretch drawn where it is touched, the crossing drawn over its real ticks, the reveal's figures.
 *  10. The signed look (24 Dec 2026): hazards drawn within 2 px of the ticks they are touched on, his boots on the face, no words, the finishes.
 */
import { readFileSync } from "node:fs";
import { flipCheckpoint, flipGameFor, FLIP_RUN_TICKS } from "../src/lib/arcade/flip";
import {
  caveCourse, caveInit, CAVE_LEVELS, CAVE_STEADY_LEVELS, caveScore, CAVE_STD_SPEC, caveStdParts, caveStep, caveSurface, caveTouches, CAVE_CRUMBLE, CAVE_CRYSTAL, CAVE_ROUGH, CAVE_STONE, CV, FLIP_REV_CAVE,
  GATE_BED, GATE_CHOICE, GATE_CHOICE_FAST, GATE_CRUMBLE, GATE_LAVA, GATE_ROW, GATE_STEP, GATE_TRIPLE, type CaveSpan, type CaveState,
  caveAir, caveCourseShare,
} from "../src/lib/arcade/flipCave";
import { CAVE_VIEW, caveCourseShown, caveEye, caveMoment, HALF, reach } from "../src/lib/arcade/flipCave.renderer";
import { FLIP_FINISH_MS, FLIP_WIN, flipOutcome } from "../src/lib/arcade/flipFinish.renderer";
import { revealStdParts } from "../src/lib/arcade/revealStdParts";
import { generateFlip, pinFlipPreCave, pinFlipPrePairs } from "../src/lib/duel/arcade.server";
import { FLIP_V16_DEAL } from "../src/lib/duel/flipDealV16.server";
import { decodeFlipRun, replayFlipRun } from "../src/lib/duel/flip";
import { flipRunTimeline } from "../src/lib/duel/flipTimeline";
import { PUZZLE_INSTRUCTIONS } from "../src/lib/duel/instructions";
import { pairsShown } from "./flip-pairs-deal";
import { gameLevelSettings } from "../src/lib/levels/gameLevels";
import { FLIP_NORMAL } from "../src/lib/levels/pictures/retro-action/flip";
import { ACTION_LEVELS } from "./action-gameplay-lib";
import { caveInput, caveSolve } from "./flip-cave-oracle";
import { caveForgives, caveProof, CAVE_BEAT, CAVE_ROOM } from "./flip-cave-deal";

const FULL = process.argv.includes("--full") || process.env["CHECKS_FULL"] === "1";
let checks = 0;
const failures: string[] = [];
function ok(cond: boolean, label: string): void {
  checks += 1;
  if (!cond) failures.push(label);
}
const press = (s: CaveState, a: number) => ({ t: s.tick + 1, k: 0, a, b: 0, c: 0, d: 0 });
/** A course with only what a proof puts in it: one gate, far off unless given. */
const bare = (cave: Partial<CaveState["cave"]> = {}, over: Partial<CaveState> = {}): CaveState => {
  const s = caveInit(1, "normal");
  const far = { at: 3000, until: 3010, kind: GATE_ROW, haz: [], entry: 0, gold: null };
  return { ...s, ...over, cave: { ...s.cave, gates: [far], patches: [], ...cave } };
};
const wait = (s: CaveState, n: number): CaveState => {
  for (let i = 0; i < n; i++) s = caveStep(s, null);
  return s;
};
const tap = (s: CaveState, a = 0): CaveState => caveStep(s, press(s, a));
const span = (w: number, a: number, b: number, k = 0): CaveSpan => ({ w, a, b, k });
const all = (k: number, a = 0, b = 3600) => [0, 1, 2, 3].map((w) => span(w, a, b, k));
const row = (at: number, until: number, open: number[], entry = open[0] ?? 0) => ({ at, until, kind: GATE_ROW, haz: [0, 1, 2, 3].filter((w) => !open.includes(w)).map((w) => span(w, at, until)), entry, gold: null });

/* 1. Rooms, levels, help. */
ok(FLIP_REV_CAVE === 16, "stamp: the cave is flipRev 16");
// Rooms deal flipRev 17 (the paired gates, flip-pairs-check) since 26 Dec 2026; this check reads the deal before it.
pinFlipPrePairs(true);
for (const level of ACTION_LEVELS) {
  const p = generateFlip(level === "normal" ? undefined : level);
  ok(p.flipRev === 16 && FLIP_V16_DEAL[level].includes(p.seed), `rooms: ${level} deals flipRev 16 from its proved deal`);
  ok(FLIP_V16_DEAL[level].length >= 100 && new Set(FLIP_V16_DEAL[level]).size === FLIP_V16_DEAL[level].length, `deal: ${level} keeps at least 100 different seeds (${FLIP_V16_DEAL[level].length})`);
  const shown = gameLevelSettings<Record<string, number>>("flip", level) ?? { ...FLIP_NORMAL };
  const cfg = CAVE_STEADY_LEVELS[level];
  ok(
    shown["row"] === cfg.row && shown["twoClear"] === cfg.wide && shown["changes"] === pairsShown(level).changes && shown["beds"] === pairsShown(level).beds && shown["crumbling"] === pairsShown(level).crumbling && shown["gold"] === cfg.gold,
    `levels: ${level}: gameLevels.ts mirrors CAVE_STEADY_LEVELS`,
  );
}
pinFlipPreCave(true);
ok(ACTION_LEVELS.every((l) => generateFlip(l === "normal" ? undefined : l).flipRev === 15), "rooms: with flipPreCave pinned, flipRev 15 is dealt");
pinFlipPreCave(false);
{
  const help = JSON.stringify(PUZZLE_INSTRUCTIONS.flip);
  ok(!/overcharge|double flip|perfect landing|flow/i.test(help), "help: no flow, double flips or perfect landings");
  for (const word of ["40 gates", "Crystal", "Rough", "Crumbling", "gold", "swipe", "clean gate"]) ok(help.toLowerCase().includes(word.toLowerCase()), `help: says "${word}"`);
}

/* 2. The proved deal. */
for (const level of ACTION_LEVELS) {
  const seeds = FLIP_V16_DEAL[level].filter((_, i) => FULL || i % 25 === 0);
  let good = 0;
  for (const seed of seeds) {
    const plan = caveSolve(seed, level)!;
    const r = caveProof(seed, level, plan.events);
    const beats = plan.events.every((e, i) => i === 0 || e.t - plan.events[i - 1]!.t >= CAVE_BEAT);
    if (r.score === 200 && !r.flagged && r.extra["clean"] === CV.gates && r.extra["golds"] === CV.choices && plan.least >= CAVE_ROOM[level] && beats && caveForgives(seed, level)) good++;
  }
  ok(good === seeds.length, `deal: ${level}: ${good} of ${seeds.length} dealt seeds reach 200 through the server's grade, ${CAVE_ROOM[level]} ticks or more to start each crossing on, ${CAVE_BEAT} between inputs, forgiving after any crash`);
}

/* 3. The course. */
for (const level of ACTION_LEVELS) {
  const cfg = CAVE_LEVELS[level];
  const courses = FLIP_V16_DEAL[level].map((seed) => caveCourse(seed, level));
  ok(courses.every((c) => c.gates.length === CV.gates && c.gates[0]!.at === CV.first && c.gates[39]!.until <= CV.last && CV.last < CV.runTicks), `course: ${level}: forty gates, the last one before the buzzer`);
  ok(courses.every((c) => c.gates.every((g, i) => g.until > g.at && (i === 0 || g.at - c.gates[i - 1]!.until >= 26))), `course: ${level}: gates in order, never closer than 26 ticks`);
  const count = (c: (typeof courses)[number], k: number) => c.gates.filter((g) => g.kind === k).length;
  ok(courses.every((c) => [GATE_ROW, GATE_LAVA, GATE_STEP, GATE_TRIPLE, GATE_BED, GATE_CRUMBLE].every((k) => count(c, k) === cfg.mix[k]) && count(c, GATE_CHOICE_FAST) === cfg.fast && count(c, GATE_CHOICE) === CV.choices - cfg.fast), `course: ${level}: every course has the same number of each kind`);
  ok(courses.every((c) => [0, 1, 2, 3].every((ten) => c.gates.slice(ten * 10, ten * 10 + 10).filter((g) => g.gold).length === 3)), `course: ${level}: three gold landings in every ten gates`);
  // A gate with a gold landing: a face open all the way, and a different, harder one with spikes before and after the gold.
  ok(
    courses.every((c) => c.gates.filter((g) => g.gold).every((g) => {
      const open = [0, 1, 2, 3].filter((w) => !g.haz.some((h) => h.w === w));
      const own = g.haz.filter((h) => h.w === g.gold!.w);
      return open.length === 1 && open[0] === g.entry && g.gold!.w !== g.entry && own.length === 2 && own[0]!.b === g.gold!.a && own[1]!.a === g.gold!.b;
    })),
    `course: ${level}: a gold gate leaves one safe face and one harder one`,
  );
  ok(courses.every((c) => c.gates.every((g) => g.haz.every((h) => h.k === 0 || h.w === 0))), `course: ${level}: lava only on the floor`);
  ok(courses.every((c) => c.gates.every((g) => g.kind === GATE_BED ? c.patches.some((p) => p.w === g.entry && p.k === CAVE_ROUGH && p.b === g.at) : !g.haz.some((h) => h.w === g.entry && h.a <= g.at))), `course: ${level}: the face a crash carries him to is open at the gate`);
  ok(new Set(courses.map((c) => JSON.stringify(c.gates))).size === courses.length, `course: ${level}: every dealt course is its own`);
}
ok(JSON.stringify(caveCourse(5, "normal")) === JSON.stringify(caveCourse(5, "normal")) && JSON.stringify(caveCourse(5, "normal")) !== JSON.stringify(caveCourse(5, "hard")), "course: drawn from the seed and the level alone");
{
  // Harder levels ask for more: longer rows, more changes of face inside a gate, tighter gold.
  const by = (f: (l: (typeof ACTION_LEVELS)[number]) => number) => ACTION_LEVELS.map(f);
  const rising = (v: number[]) => v.every((x, i) => i === 0 || x > v[i - 1]!);
  ok(rising(by((l) => CAVE_LEVELS[l].row)) && rising(by((l) => CAVE_LEVELS[l].mix[2] + 2 * CAVE_LEVELS[l].mix[3])) && rising(by((l) => -CAVE_LEVELS[l].gold)) && rising(by((l) => -CAVE_LEVELS[l].step)), "levels: longer rows, more changes inside a gate and smaller gold landings each level");
}

/* 4. The surfaces. */
{
  const cross = (k: number) => {
    let s = bare({ patches: k === CAVE_STONE ? [] : all(k) });
    s = tap(s, 0);
    let n = 1;
    while (s.flipT > 0) {
      s = caveStep(s, null);
      n++;
    }
    return { n, side: s.side };
  };
  for (const k of [CAVE_STONE, CAVE_CRYSTAL, CAVE_ROUGH, CAVE_CRUMBLE]) ok(cross(k).n === CV.flight[k] && cross(k).side === 2, `surfaces: a crossing from kind ${k} takes ${CV.flight[k]} ticks`);
  ok(CV.flight[CAVE_CRYSTAL] < CV.flight[CAVE_STONE] && CV.flight[CAVE_ROUGH] === 2 * CV.flight[CAVE_STONE], "surfaces: crystal quicker than stone, rough rock twice as long");
  const seen = Array.from({ length: 19 }, (_, i) => caveTouches(0, 2, 18 - i, 19, 4));
  ok(seen.join() === "0,0,0,0,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,2,2,2,2,2", `surfaces: he touches a face at each end of a crossing and nothing between (${seen.join()})`);
  // The take-off decides, not the landing.
  let s = tap(bare({ patches: [span(0, 0, 100, CAVE_ROUGH), span(2, 0, 100, CAVE_CRYSTAL)] }), 0);
  ok(s.cave.dur === CV.flight[CAVE_ROUGH], "surfaces: the surface at the take-off sets the crossing");
  ok(caveSurface([span(1, 10, 20, CAVE_ROUGH)], 1, 9) === CAVE_STONE && caveSurface([span(1, 10, 20, CAVE_ROUGH)], 1, 10) === CAVE_ROUGH && caveSurface([span(1, 10, 20, CAVE_ROUGH)], 1, 20) === CAVE_STONE, "surfaces: a stretch runs from its first tick to the tick before its end");
  // Crumbling rock.
  const crumbling = bare({ patches: all(CAVE_CRUMBLE, 10, 500) });
  s = wait(crumbling, 9 + CV.crumble);
  ok((s.saves ?? 0) === 0 && s.cave.crumb === CV.crumble && (caveStep(s, null).saves ?? 0) === 1, `crumbling: holds for ${CV.crumble} ticks and breaks on the next`);
  s = tap(wait(crumbling, 40), 0);
  s = wait(s, CV.flight[CAVE_CRUMBLE]);
  ok(s.side === 2 && (s.saves ?? 0) === 0 && s.cave.crumb < 10, "crumbling: a crossing starts the count again");
}

/* 5. The controls. */
{
  const land = (from: number, a: number) => wait(tap(bare({}, { side: from }), a), 25).side;
  ok([0, 1, 2, 3].every((w) => land(w, 0) === (w + 2) % 4 && land(w, 1) === (w + 1) % 4 && land(w, -1) === (w + 3) % 4), "controls: a tap goes to the opposite face, a swipe to the next one that way, from every face");
  ok([0, 1, 2, 3].every((w) => [0, 1, 2, 3].every((to) => to === w || land(w, caveInput(w, to)) === to)), "controls: every other face is one input away");
  // An input in the last ticks of a crossing waits for the landing; an earlier one does nothing.
  const inAir = (left: number) => {
    let s = tap(bare(), 0);
    while (s.flipT > left) s = caveStep(s, null);
    return wait(tap(s, 1), 40).side;
  };
  ok(inAir(CV.buffer) === 3 && inAir(1) === 3 && inAir(CV.buffer + 2) === 2, "controls: a press just before the landing is used on the landing, an early one is not");
}

/* 6. A crash. */
{
  const gates = [row(100, 112, [1]), row(160, 172, [3]), row(220, 232, [1])];
  let s = wait(bare({ gates }), 100);
  ok((s.saves ?? 0) === 1 && s.cave.lost === 1 && s.cave.rec === CV.recover && s.ended === 0, "crash: spikes underfoot at the gate's first tick");
  ok((wait(bare({ gates }), 99).saves ?? 0) === 0, "crash: not a tick before");
  const back = wait(s, CV.recover);
  ok(back.side === 3 && back.flipT === 0 && back.cave.lost === 0 && back.cursor === 1, `crash: ${CV.recover} ticks on he stands on a face that is open at the next gate`);
  ok(wait(tap(s, 0), CV.recover - 1).side === 3, "crash: no control while he is carried");
  ok(caveStep(wait(back, 60), null).cave.clean === 1 && (wait(back, 60).streak ?? 0) === 1, "crash: the next gate can be clean from there");
  s = wait(bare({ gates }, { streak: 7, bestStreak: 7 }), 113);
  ok(s.streak === 0 && s.bestStreak === 7 && s.cave.clean === 0, "crash: the streak breaks, the best is kept and the gate pays nothing");
  // Whatever he does, nobody is out: a run of crashes still runs to the last gate.
  const bad = [row(100, 112, []), row(160, 172, []), row(220, 232, [])];
  s = wait(bare({ gates: bad }), 240);
  ok(s.saves === 3 && s.ended === 1 && s.tick === 232 && caveScore({ ...s, acted: 1 }) === 1, "crash: never out, and the last gate ends the run");
  // In the air over the spikes.
  s = bare({ gates: [row(100, 108, []), row(400, 410, [0])] });
  s = tap(wait(s, 94), 0);
  ok(wait(s, 20).cave.clean === 1, "air: spikes pass under a crossing");
  // The gate settles on the tick it ends, whatever comes after.
  s = tap(wait(bare({ gates: [row(100, 112, [0], 0), row(130, 140, [0], 0)] }), 111), 0);
  ok(s.cave.clean === 1 && s.streak === 1, "gate: settled on its last tick, in the air or not");
  // The gold landing.
  const gold = { at: 100, until: 140, kind: GATE_CHOICE, haz: [span(2, 100, 108), span(2, 132, 140), span(1, 100, 140), span(3, 100, 140)], entry: 0, gold: span(2, 108, 132) };
  const golden = (off: number | null) => {
    let q = tap(wait(bare({ gates: [gold, row(400, 410, [0])] }), 95), 0);
    q = off === null ? wait(q, 60) : wait(tap(wait(q, off), 0), 60);
    return q;
  };
  const out = golden(20);
  ok(out.cave.golds === 1 && out.cave.clean === 1, "gold: landed between the spikes and out again in time");
  ok(golden(null).cave.golds === 0 && golden(null).cave.clean === 0 && golden(null).saves === 1, "gold: staying into the spikes after it loses the gate and the gold");
  const safe = wait(bare({ gates: [gold, row(400, 410, [0])] }), 145);
  ok(safe.cave.clean === 1 && safe.cave.golds === 0, "gold: the safe face keeps the gate clean without it");
  ok(wait(bare({}), 3600).ended === 1 && wait(bare({}), 3600).tick <= CV.runTicks, "time: the run is over inside the minute");
}

/* 7. Scoring. */
{
  ok(CAVE_STD_SPEC.parts.map((p) => `${p.key} ${p.max}`).join() === "core 160,gold 40" && CV.gates * CV.clean === 160 && CV.hardCap * CV.hard === 40, "score: 4 a clean gate and 4 a gold landing, 160 and 40");
  const at = (clean: number, golds: number) => caveScore({ ...bare({ clean, golds }), acted: 1, ended: 1 });
  ok([0, 1, 7, 23, 40].every((c) => at(c, 0) === Math.max(1, 4 * c)) && at(40, 10) === 200 && at(40, 12) === 200 && at(40, 9) === 196 && at(39, 12) === 196, "score: straight lines, ten gold landings pay");
  ok(caveScore(wait(caveInit(FLIP_V16_DEAL.normal[0]!, "normal"), 3600)) === 0, "score: an untouched run is 0");
  ok(caveScore({ ...bare({ clean: 20 }), acted: 1, bestStreak: 20, streak: 20 }) === caveScore({ ...bare({ clean: 20 }), acted: 1, saves: 20 }), "score: the streak pays nothing");
  const mashed = ACTION_LEVELS.map((level) => {
    const runs = FLIP_V16_DEAL[level].slice(0, 12).map((seed) => {
      let s = caveInit(seed, level);
      while (!s.ended) s = caveStep(s, s.tick % 12 ? null : press(s, 0));
      return caveScore(s);
    });
    return runs.reduce((a, b) => a + b, 0) / runs.length;
  });
  ok(mashed.every((m) => m < 90), `score: tapping at a steady beat stays under 90 (${mashed.map(Math.round).join(", ")})`);
}

/* 8. The replay. */
for (const level of ACTION_LEVELS) {
  const seed = FLIP_V16_DEAL[level][1]!;
  const plan = caveSolve(seed, level)!;
  const { raw, state } = caveProof(seed, level, plan.events);
  const a = replayFlipRun(seed, raw, 16, level);
  const b = replayFlipRun(seed, raw, 16, level);
  ok(JSON.stringify(a.state) === JSON.stringify(b.state) && flipCheckpoint(a.state).checksum === flipCheckpoint(state).checksum && !a.flagged, `replay: ${level}: the same log is the same run`);
  const lied = replayFlipRun(seed, raw.replace(/^([^|]+)\|[^|]+/, "$1|7"), 16, level);
  ok(decodeFlipRun(raw).claimedScore === 200 && lied.score === 200 && lied.flagged, `replay: ${level}: a false claim is flagged and the server's score stands`);
  const whole = (v: unknown): boolean => (typeof v === "number" ? Number.isInteger(v) : v && typeof v === "object" ? Object.values(v).every(whole) : true);
  ok(whole(a.state), `replay: ${level}: whole numbers only`);
  ok(a.cave === true && a.clean === 40 && a.golds === 12 && a.streak === 40, `replay: ${level}: the result carries the clean gates, gold landings and streak`);
  const t = flipRunTimeline(seed, raw, 16, level)!;
  ok(t.cave?.clean === 40 && t.perfects.length === 12 && t.crashes.length === 0 && t.best.count === 40, `reveal: ${level}: the run picture reads them off the stored run`);
  ok(revealStdParts("flip", a.state)!.map((p) => p.points).join() === "160,40" && caveStdParts(a.state as CaveState).map((p) => p.max).join() === "160,40", `reveal: ${level}: the parts add up to the stored 200`);
}

/* 9. The picture. */
{
  let s = tap(bare(), 0);
  const lift: number[] = [caveAir(s)];
  const face: number[] = [caveTouches(s.side, s.cave.target, s.flipT, s.cave.dur, s.cave.touch)];
  while (s.flipT > 0) {
    s = caveStep(s, null);
    lift.push(caveAir(s));
    face.push(s.flipT ? caveTouches(s.side, s.cave.target, s.flipT, s.cave.dur, s.cave.touch) : 2);
  }
  ok(lift.every((v, i) => i === 0 || v >= lift[i - 1]!) && face.every((f, i) => (f === 0 ? lift[i] === 0 : f === 2 ? lift[i] === 1 : lift[i]! > 0 && lift[i]! < 1)), "picture: drawn on a face on exactly the ticks he touches one");
  const src = readFileSync("src/lib/arcade/flipCave.renderer.ts", "utf8");
  ok(CAVE_VIEW > 0 && CAVE_VIEW < 1 && /const at = \(t: number\) => sc\.zw\(\(t \/ 60\) \* CAVE_VIEW\);/.test(src) && /a: \(h\.a \/ 60\) \* CAVE_VIEW, b: \(h\.b \/ 60\) \* CAVE_VIEW/.test(src), "picture: spikes, lava, surfaces and gold are drawn from their first tick to their last");
  ok(flipGameFor(16, "hard") === flipGameFor(16, "hard") && flipGameFor(16).runTicks === FLIP_RUN_TICKS, "stage: one game object a level, over the same minute");
}

/* 10. The signed look (24 Dec 2026): drawn where the run touches it, and read only. */
{
  const seed = FLIP_V16_DEAL.expert[0]!;
  const events = caveSolve(seed, "expert")!.events;
  const eye = (now: number, roll = 0) => caveEye({} as CanvasRenderingContext2D, 390, 792, now, roll);
  let s = caveInit(seed, "expert");
  let k = 0;
  let worst = 0;
  let ahead = 0;
  let feet = 0;
  let turned = 0;
  let rolls = 0;
  while (!s.ended) {
    s = caveStep(s, events[k]?.t === s.tick + 1 ? events[k++]! : null);
    const v = eye(s.tick);
    const at = caveMoment(s);
    // A stretch's near edge is under his boots on the tick it begins, and its far edge on the tick it ends.
    for (const h of caveCourseShown(s).haz) {
      const r = reach(v, h);
      const px = v.f * (HALF + v.over);
      if (h.a === s.tick) worst = Math.max(worst, Math.abs(px / r.a - px / v.back));
      if (h.b === s.tick) worst = Math.max(worst, Math.abs(px / r.b - px / v.back));
      if (!s.cave.lost && h.a > s.tick && r.a <= v.back) ahead++;
    }
    // On a face his boots are on it, and only then.
    const on = caveAir(s) <= 0 || caveAir(s) >= 1;
    const out = Math.max(Math.abs(at.me.x), Math.abs(at.me.y));
    if (on) feet = Math.max(feet, Math.abs(out - HALF));
    if (!s.flipT) turned = Math.max(turned, Math.abs(at.roll - s.side));
    rolls = Math.max(rolls, Math.abs(at.roll - at.me.q));
  }
  ok(worst < 2, `look: a hazard's two edges are drawn at his boots on its first and last ticks (${worst.toFixed(3)} px off at most)`);
  ok(ahead === 0, "look: nothing he has yet to reach is drawn behind him");
  ok(feet < 1e-9, "look: his boots are on the face whenever he touches one");
  ok(turned === 0 && rolls < 1, "look: the camera rolls with him, and the face he runs on is square and down");
  const before = JSON.stringify(s);
  caveCourseShown(s);
  caveMoment(s);
  ok(JSON.stringify(s) === before, "look: the picture reads the run and changes nothing in it");
  ok(s.cave.clean === CV.gates && flipOutcome(s).result === "win" && caveCourseShare(s) === 1 && caveCourseShare(caveInit(seed, "expert")) === 0, "finish: a clean run is a win, at the end of the header's strip");
  const poor = { ...s, cave: { ...s.cave, clean: 20, golds: 0 } };
  ok(caveScore(poor) < FLIP_WIN && flipOutcome(poor).result === "loss" && [FLIP_FINISH_MS.win, FLIP_FINISH_MS.loss].every((ms) => typeof ms === "number" && ms >= 2500 && ms <= 4000), "finish: under 150 is lost, and each finish lasts 2.5 to 4 seconds");
  const drawn = ["flipCave", "flipFinish"].map((n) => readFileSync(`src/lib/arcade/${n}.renderer.ts`, "utf8")).join("");
  ok(!/fillText|strokeText/.test(drawn), "look: no words on the play screen or its finishes");
}

if (failures.length) {
  for (const f of failures) console.log(`  FAIL ${f}`);
  console.log(`flip-cave-check: FAIL (${failures.length} of ${checks})`);
  process.exit(1);
}
console.log(`PASS flip-cave-check: ${checks} checks`);
