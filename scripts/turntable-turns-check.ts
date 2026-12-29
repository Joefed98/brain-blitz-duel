/**
 * turntable-turns-check (ringsRev 6, 22 Dec 2026, docs/gameplay/games/rings.md): every deal of every train, exhausted.
 *
 *  1. Every start each level can deal: the exact par from an independent search over every reachable state (its own turn
 *     rule: touching gears the other way, a pinion's quarter-turn step, wraparound, the locked ring), and the par line is
 *     200 as 150 + speed 30 + turns 20 through the room and practice.
 *  2. Undo restores every coupled ring and refunds the turn; Reset restores the deal; one turn over par costs its share.
 *  3. Unfinished after every prefix and random play: 130 x (par − turns still needed) ÷ par, never below 0; jewels on
 *     their marks for a moment earn nothing; an untouched round is 0.
 *  4. The locked ring moves through its neighbours and never by itself.
 *  5. Rooms deal ringsRev 6 from the proved starts; ringsRev 5 deals and grades as before.
 */
import { GEAR_LEVELS, GEAR_TRAINS, encodeGear, gearNeighbours, gearOnMarks, gearPar, gearSolution, gearSteps, replayGear, type GearAction, type GearLevel } from "../src/lib/duel/ringsGear";
import type { PuzzleData, RingsPuzzleData } from "../src/lib/duel/types";
import { seededRng } from "../src/lib/duel/seededRng";
import { pinPrePuzzlesB } from "../src/lib/duel/puzzlesB";
import { checker, is200, partsOf, practiceGrade, roomDeal, roomGrade } from "./pattern-dec22-lib";

// This check pins the stamp before Puzzles B (turntable-trains-check proves ringsRev 7).
pinPrePuzzlesB(true);

const c = checker("turntable-turns-check");
const STEP = 1_200;

/** Turns in plain angles: a big ring steps 45°, a pinion 90°, a gear it touches its own step the other way. */
function own(level: GearLevel) {
  const t = GEAR_TRAINS[level];
  const stepDeg = t.rings.map(([k]) => (k === "B" ? 45 : 90));
  const touch = t.rings.map((_, i) => t.rings.flatMap(([, parent], j) => (parent === i || t.rings[i]![1] === j ? [j] : [])));
  const turn = (deg: readonly number[], i: number, d: number) => deg.map((a, j) => (((a + (j === i ? d : touch[i]!.includes(j) ? -d : 0) * stepDeg[j]!) % 360) + 360) % 360);
  const dist = new Map<string, number>([[t.rings.map(() => 0).join(), 0]]);
  let edge = [t.rings.map(() => 0)];
  for (let far = 1; edge.length; far++) {
    const next: number[][] = [];
    for (const at of edge)
      for (let i = 0; i < t.rings.length; i++)
        if (i !== t.locked)
          for (const d of [1, -1]) {
            const to = turn(at, i, d);
            if (!dist.has(to.join())) {
              dist.set(to.join(), far);
              next.push(to);
            }
          }
    edge = next;
  }
  return { dist, stepDeg, touch };
}

const starts: Record<string, Set<string>> = {};
for (const level of GEAR_LEVELS) {
  const t = GEAR_TRAINS[level];
  const { dist, stepDeg, touch } = own(level);
  const steps = gearSteps(t);
  const total = steps.reduce((a, b) => a * b, 1);
  const base = roomDeal("rings", level, 11) as RingsPuzzleData;
  let states = 0, agree = 0, deals = 0, top = 0, undo = 0, over = 0, part = 0, partOf = 0, zero = 0;
  const seen = (starts[level] = new Set<string>());
  c.ok(JSON.stringify(touch) === JSON.stringify(gearNeighbours(t).map((x) => [...x].sort((a, b) => a - b))), `${level}: the gears that touch are the train's`);
  for (let k = 0; k < total; k++) {
    let rest = k;
    const pos = steps.map(() => 0);
    for (let i = steps.length - 1; i >= 0; i--) {
      pos[i] = rest % steps[i]!;
      rest = Math.floor(rest / steps[i]!);
    }
    states++;
    const far = dist.get(pos.map((p, i) => p * stepDeg[i]!).join()) ?? null;
    if (far === gearPar(t, pos)) agree++;
    if (far !== t.par || gearOnMarks(pos) > 1) continue;
    seen.add(pos.join());
    deals++;
    const p = { ...base, start: pos, par: t.par } as RingsPuzzleData;
    const send = (acts: GearAction[], at = acts[acts.length - 1]?.t ?? 0) => practiceGrade(p as PuzzleData, encodeGear(acts), at);
    const line: GearAction[] = gearSolution(t, pos)!.map((m, i) => ({ k: m.dir > 0 ? "r" : "l", i: m.ring, t: (i + 1) * STEP }));
    const end = line.length * STEP;
    if (is200(send(line)) && is200(roomGrade(p as PuzzleData, encodeGear(line), end))) top++;
    // Each coupled ring back after Undo; the deal back after Reset.
    const pick = t.locked === 0 ? 1 : 0;
    const one = replayGear({ level, start: pos, par: t.par }, encodeGear([{ k: "r", i: pick, t: 1 }, { k: "u", t: 2 }]));
    const all = replayGear({ level, start: pos, par: t.par }, encodeGear([{ k: "r", i: pick, t: 1 }, { k: "r", i: pick, t: 2 }, { k: "x", t: 3 }]));
    if (one.pos.join() === pos.join() && one.turns === 0 && all.pos.join() === pos.join() && all.turns === 0 && is200(send([{ k: "l", i: pick, t: 1 }, { k: "u", t: 2 }, { k: "r", i: pick, t: 3 }, { k: "x", t: 4 }, ...line]))) undo++;
    const waste = send([{ k: "l", i: pick, t: 1 }, { k: "r", i: pick, t: 2 }, ...line]);
    if (waste.isCorrect && partsOf(waste).efficiency === Math.round(20 * (1 - 2 / t.par))) over++;
    if (send([], 0).score === 0) zero++;
    if (deals % 4 === 1) {
      const rng = seededRng(k + 1);
      const plays = [line.slice(0, 1), line.slice(0, line.length - 1), Array.from({ length: 9 }, (_, i): GearAction => ({ k: rng.next() < 0.5 ? "l" : "r", i: rng.pick(steps.map((_s, j) => j).filter((j) => j !== t.locked)), t: i * 900 }))];
      for (const acts of plays) {
        const r = replayGear({ level, start: pos, par: t.par }, encodeGear(acts));
        if (r.solved) continue;
        partOf++;
        const need = dist.get(r.pos.map((q, i) => q * stepDeg[i]!).join())!;
        if (send(acts).score === Math.round((130 * Math.max(0, t.par - need)) / t.par)) part++;
      }
    }
  }
  c.ok(agree === states, `${level}: the fewest turns agree with an independent search on all ${states} states (${agree})`);
  c.ok(top === deals && deals > 20, `${level}: the par line is 200 through the room and practice on every one of its ${deals} deals (${top})`);
  c.ok(undo === deals && over === deals, `${level}: Undo and Reset put every ring back and refund the turn; two turns over par cost their share (${undo}, ${over} of ${deals})`);
  c.ok(part === partOf && zero === deals, `${level}: unfinished is 130 x the turns no longer needed ÷ par, and 0 untouched (${part} of ${partOf})`);
}
{
  const t = GEAR_TRAINS.expert;
  const start = [...starts["expert"]!][0]!.split(",").map(Number);
  const deal = { level: "expert" as const, start, par: t.par };
  const mover = gearNeighbours(t)[t.locked]![0]!;
  c.ok(replayGear(deal, encodeGear([{ k: "r", i: t.locked, t: 1 }])).turns === 0 && replayGear(deal, encodeGear([{ k: "r", i: mover, t: 1 }])).pos[t.locked] !== start[t.locked], "the locked ring cannot be picked, and its neighbour moves it");
}
for (const level of GEAR_LEVELS) {
  let ok = 0;
  for (let s = 0; s < 150; s++) {
    const p = roomDeal("rings", level, 400 + s * 31) as RingsPuzzleData;
    if (p.ringsRev === 6 && starts[level]!.has((p.start as number[]).join()) && p.par === GEAR_TRAINS[level].par) ok++;
  }
  c.ok(ok === 150, `${level}: rooms deal ringsRev 6 from the proved starts (${ok} of 150)`);
}
c.legacy("rings");
c.done();
