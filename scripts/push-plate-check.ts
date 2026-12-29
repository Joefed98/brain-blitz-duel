/**
 * push-plate-check: Heave on pushRev 5 (22 Dec 2026, docs/gameplay/games/push.md). Proves, for every board that can be
 * dealt: the level's shape (its sections shut off from each other but for the shutters), par by solving it again with the
 * real shutters, the gold crate home last, Hard's shutter needed twice, Expert's two mechanisms both needed, and 200
 * through the server's replay in a room and in practice at a person's pace. Then the rules (refused pushes, who holds
 * which plate), the count, the unfinished credit, what the phone is sent, and the stamp before unchanged.
 */
import { decodePushSolution, encodePushMoves, movePusher, pushShutters, replayPushLog, walkPushSolution, type PushGate, type PushLogStep } from "../src/lib/duel/push";
import { replayPushAnswer } from "../src/lib/duel/pushAnswer";
import { PUSH_PLATE_BANK } from "../src/lib/duel/pushPlateBank.server";
import { readPlateBoard } from "../src/lib/duel/pushPlates.server";
import { pinPrePuzzlesB } from "../src/lib/duel/puzzlesB";
import { splitPuzzle } from "../src/lib/duel/secrets";
import type { PushPuzzleData, SlideDir } from "../src/lib/duel/types";
import { PUSH_PLATE_FULL_BY_S, PUSH_PLATE_LEVELS } from "../src/lib/levels/pattern/push.levels";
import { checker, is200, practiceGrade, roomDeal, roomGrade, DEC22_LEVELS } from "./pattern-dec22-lib";
import { routeFacts, sectionOf } from "./push-plate-bank";
import { solvePlates, type PlateBoard } from "./push-plate-solve";

const c = checker("push-plate-check");
pinPrePuzzlesB(true); // 26 Dec 2026: rooms deal pushRev 6 (push-walk-check proves it); this check stays on pushRev 5.
const enc = (steps: readonly PushLogStep[]) => encodePushMoves(steps as SlideDir[]);
const plate = (p: PushPuzzleData): PlateBoard => ({ walls: p.walls, targets: p.targets, crates: p.crates, pusher: p.pusher, gold: p.goldCrate!, gates: p.gates! });
const walk = (p: PushPuzzleData) => walkPushSolution(p.walls, p.pusher, p.crates, decodePushSolution(p.solution!), pushShutters(p));

for (const level of DEC22_LEVELS) {
  const L = PUSH_PLATE_LEVELS[level], bank = PUSH_PLATE_BANK[level], base = roomDeal("push", level, 1) as PushPuzzleData;
  let shape = 0, exact = 0, goldLast = 0, twice = 0, room = 0, practice = 0, early = 0;
  const ms: number[] = [];
  for (const entry of bank) {
    const p: PushPuzzleData = { ...base, ...readPlateBoard(entry) }, b = plate(p);
    const inside = (x: Set<number>, cells: readonly number[]) => cells.filter((k) => x.has(k)).length;
    const A = sectionOf(b, b.pusher), beyond = (g: PushGate) => [-9, 9, -1, 1].map((d) => g.cell + d).find((k) => !b.walls.includes(k) && !A.has(k))!;
    const B = sectionOf(b, beyond(b.gates[0]!)), C = b.gates[1] ? sectionOf(b, beyond(b.gates[1])) : new Set<number>();
    const near = L.crates - L.far - L.bay;
    // Shut off from each other, each short of crates for its marks: every shutter has to be used.
    if (
      b.crates.length === L.crates && new Set(b.targets).size === L.crates && !b.crates.some((k) => b.targets.includes(k)) &&
      b.gates.length === (L.bay ? 2 : 1) && b.gates[0]!.gold === true && A.has(b.gates[0]!.plate) && A.has(b.crates[b.gold]!) &&
      inside(A, b.targets) === near && inside(B, b.targets) === L.far && inside(B, b.crates) === L.farCrates && inside(A, b.crates) === L.crates - L.farCrates &&
      (!L.bay || (!b.gates[1]!.gold && B.has(b.gates[1]!.plate) && inside(C, b.targets) === L.bay && [...C].every((k) => !A.has(k) && !B.has(k))))
    ) shape++;
    const s = solvePlates(b, 99, 2_000_000);
    if (typeof s !== "string" && s.pushes.length === p.par && p.par === p.minPushes && p.par! >= L.pushes[0] && p.par! <= L.pushes[1]) exact++;
    const steps = walk(p), facts = routeFacts(b, steps);
    if (facts.solved && facts.last === b.gold) goldLast++;
    if (facts.opens.length >= 2 && solvePlates(b, 99, 2_000_000, true) === "none") twice++;
    const at = facts.opens[0]?.push ?? 0;
    if (!L.openWithin || (at >= L.openWithin[0] && at <= L.openWithin[1] && facts.homeMs <= L.homeWithinMs!)) early++;
    ms.push(facts.ms);
    if (is200(roomGrade(p, enc(steps), facts.ms))) room++;
    if (is200(practiceGrade(p, enc(steps), facts.ms))) practice++;
  }
  const n = bank.length;
  ms.sort((x, y) => x - y);
  c.ok(n === L.bank && shape === n, `${level}: ${shape} of ${n} boards have the level's crates, marks and sections, joined by nothing but the shutters, and no crate starts on a mark`);
  c.ok(exact === n, `${level}: ${exact} of ${n} pars are the exact fewest pushes`);
  c.ok(goldLast === n, `${level}: on ${goldLast} of ${n} par's route ends with the gold crate`);
  if (L.twice) c.ok(twice === n, `${level}: ${twice} of ${n} can't be solved, however long the route, with the shutter opened once`);
  if (L.openWithin) c.ok(early === n, `${level}: on ${early} of ${n} par's route opens the shutter in ${L.openWithin.join(" to ")} pushes and parks a crate within ${L.homeWithinMs! / 1000} s`);
  c.ok(room === n && practice === n, `${level}: ${room} of ${n} rounds score 200 in a room and ${practice} in practice at a person's pace (median ${(ms[n >> 1]! / 1000).toFixed(1)} s, slowest ${(ms.at(-1)! / 1000).toFixed(1)} s, full by ${PUSH_PLATE_FULL_BY_S} s)`);
}

/* The rules, on a small room: a plate at (4,2), its shutter at (3,4), a wall down column 4. */
const at = (r: number, k: number) => r * 9 + k;
const walls = Array.from({ length: 81 }, (_, x) => x).filter((x) => { const r = Math.floor(x / 9), k = x % 9; return r === 0 || r === 8 || k === 0 || k === 8 || (k === 4 && r !== 3); });
const W = new Set(walls), gate: PushGate = { cell: at(3, 4), plate: at(4, 2), gold: true };
const go = (pusher: number, crates: number[], dir: SlideDir, gates = [gate]) => movePusher({ pusher, crates }, dir, W, { gates, gold: 0 });
c.ok(!go(at(3, 3), [at(5, 2)], "R").moved, "a shut shutter is a wall to the worker");
c.ok(go(at(3, 3), [at(4, 2)], "R").moved, "the gold crate on the plate makes it floor");
c.ok(!go(at(3, 3), [at(5, 2), at(4, 2)], "R").moved, "another crate on the gold plate doesn't");
c.ok(go(at(3, 3), [at(5, 2), at(4, 2)], "R", [{ cell: gate.cell, plate: gate.plate }]).moved, "any crate holds the standard plate");
c.ok(!go(at(3, 2), [at(5, 2), at(3, 3)], "R").moved, "a crate can't be pushed into a shut shutter");
const refused = go(at(4, 1), [at(4, 2), at(3, 4)], "R");
c.ok(!refused.moved && refused.heldBy === 1 && refused.state.crates.join() === [at(4, 2), at(3, 4)].join() && refused.state.pusher === at(4, 1), "a push that would shut a shutter on a crate is refused, the board unchanged, naming the crate");
c.ok(go(at(4, 1), [at(4, 2), at(3, 5)], "R").pushed, "with the doorway clear the same push goes");
{
  const both = [gate, { cell: gate.cell - 18, plate: at(6, 6) }];
  c.ok(!movePusher({ pusher: at(4, 1), crates: [at(4, 2), at(1, 4)] }, "U", W, { gates: both, gold: 0 }).pushed, "a walk never moves a crate");
}

/* The count: surviving pushes, successful Undos and the pushes a Reset banks. */
const sample = roomDeal("push", "normal", 11) as PushPuzzleData, route = walk(sample);
const log = (steps: PushLogStep[]) => replayPushLog(sample.walls, sample.targets, sample.pusher, sample.crates, steps, pushShutters(sample));
const firstPush = route.findIndex((_, i) => log(route.slice(0, i + 1)).pushes === 1) + 1, lead = route.slice(0, firstPush) as PushLogStep[];
c.ok(log(lead).counted === 1 && log(route.slice(0, firstPush - 1) as PushLogStep[]).counted === 0, "walking is free and a push is one");
c.ok(log([...lead, "Z"] as PushLogStep[]).counted === 1, "a push and its Undo count as one");
c.ok(log([...lead, "X"] as PushLogStep[]).counted === 1 && log(["Z", "X", ...lead] as PushLogStep[]).counted === 1, "a Reset banks its pushes and adds nothing; an Undo or Reset with nothing to take back is free");
c.ok(log([...lead, "X", ...route] as PushLogStep[]).counted === sample.par! + 1 && log([...lead, "X", ...route] as PushLogStep[]).solved, "after a Reset the round still solves, one over par");

/* Scoring. */
const FAST = 30_000;
{
  const over = roomGrade(sample, enc([...lead, "X", ...route] as PushLogStep[]), FAST), par = sample.par!;
  c.ok(over.score < 200 && over.score >= 200 - Math.ceil(20 / par) - 1, `one over par loses a twentieth part or so (${over.score})`);
  const waste: PushLogStep[] = [];
  for (let i = 0; i < par; i++) waste.push(...lead, "Z");
  // Each round of it walks to the crate, pushes and takes the push back; the walk stays on the board.
  const twicePar = roomGrade(sample, enc([...waste.flatMap((x) => x), "X", ...route] as PushLogStep[]), FAST);
  c.ok(twicePar.score === 180, `twice par earns no move points (${twicePar.score})`);
  c.ok(roomGrade(sample, "", null).score === 0, "an untouched round scores 0");
}
{
  // The first point on the route with a crate home, and the same crate pushed off and on again.
  let cut = 0;
  while (replayPushAnswer(sample, enc(route.slice(0, cut) as PushLogStep[])).cratesOnTargets === 0) cut++;
  const home1 = route.slice(0, cut) as PushLogStep[];
  const once = roomGrade(sample, enc(home1), null).score, again = roomGrade(sample, enc([...home1, "Z", home1.at(-1)!, "Z", home1.at(-1)!] as PushLogStep[]), null).score;
  c.ok(once >= 24 && once <= 26, `one crate parked earns 24 to 26 (${once})`);
  c.ok(again <= once, `taking it off and putting it back earns no more (${again})`);
  let best = 0;
  for (let i = 0; i < route.length; i++) best = Math.max(best, roomGrade(sample, enc(route.slice(0, i) as PushLogStep[]), null).score);
  c.ok(best > 90 && best <= 130, `the best unfinished point on par's route stays at or under 130 (${best})`);
  const expert = roomDeal("push", "expert", 3) as PushPuzzleData, er = walk(expert);
  c.ok(roomGrade(expert, enc(er.slice(0, -1) as PushLogStep[]), null).score <= 130, "so does Expert's, one push short");
}

/* The deal. */
for (const level of DEC22_LEVELS) {
  const a = roomDeal("push", level, 77) as PushPuzzleData, b = roomDeal("push", level, 77) as PushPuzzleData;
  const many = new Set(Array.from({ length: 30 }, (_, i) => (roomDeal("push", level, 500 + i) as PushPuzzleData).crates.join()));
  c.ok(a.pushRev === 5 && a.gold === undefined && JSON.stringify(a) === JSON.stringify(b) && many.size > 15, `${level}: the room's seed picks the board; the gold crate has no mark of its own`);
  const { pub } = splitPuzzle(a) as unknown as { pub: PushPuzzleData };
  c.ok(pub.par === a.par && !!pub.gates && pub.solution === undefined && pub.minPushes === undefined, `${level}: par and the shutters are sent, the route stays on the server`);
}
c.legacy("push");
c.done();
