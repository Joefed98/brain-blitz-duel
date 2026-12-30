/**
 * Who Blows First at blowRev 2 (30 Dec 2026, docs/new-games-e-dec27.md "Rev 2"): the late grace.
 *
 *  1. Revision 1 is untouched: logs graded by the tree before the change (fixtures/blowfirst-rev1.json) grade the same.
 *  2. Rooms deal revision 2, on the same bombs and calls the seed dealt before; an unknown stamp is refused.
 *  3. The grace: a cut up to BLOW_GRACE_MS after the beat a bomb runs out on is its last beat's, at the full pay; from then on it has
 *     blown. A call is named as late. The other bombs lose nothing by it, and a log with no tap in a grace ends the same on both.
 *  4. The patient run is 200 on every one of 300 room seeds a level at revision 2, through the server; a thumb always
 *     a hair behind the beat still cuts every bomb on its last. A better player still scores more, and the lazy tricks still don't finish.
 *
 *   bun scripts/blowfirst-polish-check.ts
 */
import { readFileSync } from "node:fs";
import { BLOW_GRACE_MS, BLOW_REV, BLOW_REV_DEALT, blowAdvance, blowBeatAt, blowDealOf, blowGoing, blowStart, blowTap, encodeBlowTaps, replayBlow, type BlowFirstPuzzleData, type BlowTap } from "../src/lib/duel/blowFirst";
import { blowDealProblems, generateBlowFirst, patientRun } from "../src/lib/duel/blowFirst.server";
import { BLOW_LEVEL_NAMES, type BlowLevelName } from "../src/lib/duel/blowFirstLevels";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import type { PuzzleData } from "../src/lib/duel/types";
import { blowPlayer } from "./blowfirst-players";

let failures = 0;
const bad: string[] = [];
const ok = (cond: boolean, label: string): void => {
  if (cond) return;
  failures++;
  if (bad.push(label) <= 20) console.log(`FAIL ${label}`);
};
const pass = (label: string, before: number): void => void (failures === before && console.log(`PASS ${label}`));
const grade = (p: BlowFirstPuzzleData, taps: readonly BlowTap[] | string) => gradeAnswer(p as unknown as PuzzleData, typeof taps === "string" ? taps : encodeBlowTaps(taps), 0);
const seedAt = (i: number) => (i * 2654435761 + 17) >>> 0;
/** The beat struck last before `t`. */
const beatOf = (t: number) => Math.floor((t - blowBeatAt(0)) / (blowBeatAt(1) - blowBeatAt(0)));

/* 1. */
let from = failures;
const runs = JSON.parse(readFileSync(new URL("./fixtures/blowfirst-rev1.json", import.meta.url), "utf8")) as { level: BlowLevelName; seed: number; who: string; log: string; score: number; won: boolean; got: number[] }[];
for (const r of runs) {
  for (const stamp of [BLOW_REV, undefined]) {
    const { blowRev: _, ...deal } = generateBlowFirst(r.seed, r.level);
    const g = grade({ ...deal, ...(stamp ? { blowRev: stamp } : {}) }, r.log);
    const x = g.extra as Record<string, number>;
    ok(g.score === r.score && g.isCorrect === r.won && [x["safe"], x["last"], x["nerve"], x["wrong"], x["blasts"], x["called"], x["miscalled"]].join() === r.got.join(), `rev 1 ${r.level} seed ${r.seed} ${r.who}: ${g.score}, was ${r.score}`);
  }
}
ok(runs.length === 56 && runs.some((r) => r.who === "late" && r.score < 200), "the fixture holds 56 runs, late taps that cost a lamp among them");
pass(`rev 1: ${runs.length} logs grade as they did before the change, stamped 1 or not at all`, from);

/* 2. */
from = failures;
for (const level of BLOW_LEVEL_NAMES) {
  const p = generatePuzzle("blowfirst", { bankSeed: 5, ...(level === "normal" ? {} : { level }) } as never) as unknown as BlowFirstPuzzleData;
  ok(p.blowRev === BLOW_REV_DEALT && blowDealProblems(p, level).length === 0, `${level}: rooms deal blowRev ${BLOW_REV_DEALT} (${p.blowRev})`);
  ok(JSON.stringify({ ...generateBlowFirst(77, level, BLOW_REV_DEALT), blowRev: 1 }) === JSON.stringify(generateBlowFirst(77, level)), `${level}: the same bombs and calls as revision 1`);
}
ok(blowDealOf({ ...generateBlowFirst(1), blowRev: 3 }) === null && blowDealOf({ ...generateBlowFirst(1), blowRev: 2 }) !== null, "a stamp nobody dealt is refused");
pass("rooms deal rev 2 on rev 1's bombs", from);

/* 3. */
from = failures;
let cuts = 0;
let calls = 0;
for (const level of BLOW_LEVEL_NAMES) {
  const deal = generateBlowFirst(4242, level, BLOW_REV_DEALT);
  const old = generateBlowFirst(4242, level);
  const { taps, state } = patientRun(deal);
  taps.forEach((tap, i) => {
    const e = state.events.find((q) => q.t === tap.t)!;
    // A call may be left until its ring closes; a cut until the bomb runs out on the next beat.
    const s = replayBlow(deal, taps.slice(0, i), tap.t);
    const beat = e.kind === "call" ? (() => { const c = { ...s }; let b = beatOf(tap.t); while (c.call) blowAdvance(deal, c, blowBeatAt(++b) + BLOW_GRACE_MS); return b; })() : beatOf(tap.t) + 1;
    const at = (d: BlowFirstPuzzleData, late: number) => {
      const q = blowStart(d);
      for (const x of taps.slice(0, i)) blowTap(d, q, x.socket, x.t);
      return blowTap(d, q, tap.socket, blowBeatAt(beat) + late);
    };
    if (e.kind === "call") {
      calls++;
      const a = at(deal, 0);
      const b = at(deal, BLOW_GRACE_MS - 1);
      ok([a, b].every((x) => x?.kind === "call" && x.how === "right"), `${level} call ${i}: named up to ${BLOW_GRACE_MS - 1} ms after it would close`);
      ok(at(deal, BLOW_GRACE_MS)?.kind !== "call" && at(old, 0)?.kind !== "call", `${level} call ${i}: closed at ${BLOW_GRACE_MS} ms, and on the beat at revision 1`);
    } else if (e.kind === "safe") {
      cuts++;
      const a = at(deal, 0);
      const b = at(deal, BLOW_GRACE_MS - 1);
      ok([a, b].every((x) => x?.kind === "safe" && x.pay === 3 && x.left === 1 && x.id === e.id && x.shown === e.shown), `${level} cut ${i}: up to ${BLOW_GRACE_MS - 1} ms late is the last beat's`);
      ok(at(deal, BLOW_GRACE_MS) === null && at(old, 0) === null, `${level} cut ${i}: blown at ${BLOW_GRACE_MS} ms, and on the beat at revision 1`);
      const q = replayBlow(deal, taps.slice(0, i), blowBeatAt(beat) + BLOW_GRACE_MS - 1);
      const after = replayBlow(deal, taps.slice(0, i), blowBeatAt(beat) + BLOW_GRACE_MS);
      ok(blowGoing(deal, q.sockets[tap.socket]!) && after.blasts > q.blasts, `${level} cut ${i}: left alone it blows once the grace is over`);
    }
  });
}
// No tap in a grace: the same end on both.
for (const level of BLOW_LEVEL_NAMES)
  for (let i = 0; i < 12; i++)
    for (const who of ["random", "beginner", "good", "threshold"] as const) {
      const old = generateBlowFirst(seedAt(i), level);
      const taps = blowPlayer(old, who, i + 1).filter((t) => (t.t - blowBeatAt(0)) % 1_000 >= BLOW_GRACE_MS);
      const a = grade(old, taps);
      const b = grade({ ...old, blowRev: BLOW_REV_DEALT }, taps);
      ok(a.score === b.score && JSON.stringify({ ...a.extra, blowRev: 0 }) === JSON.stringify({ ...b.extra, blowRev: 0 }), `${level} seed ${i} ${who}: no tap in a grace, ${a.score} and ${b.score}`);
    }
pass(`the grace: ${cuts} cuts and ${calls} calls, each taken 0, ${BLOW_GRACE_MS - 1} and ${BLOW_GRACE_MS} ms late; a log with no tap in it ends the same`, from);

/* 4. */
const median = (a: number[]) => [...a].sort((x, y) => x - y)[a.length >> 1]!;
for (const level of BLOW_LEVEL_NAMES) {
  from = failures;
  let full = 0;
  for (let i = 0; i < 300; i++) {
    const deal = generateBlowFirst(seedAt(i), level, BLOW_REV_DEALT);
    const { taps } = patientRun(deal);
    const g = grade(deal, taps);
    // A thumb that is always behind: every bomb cut 20 to 95 ms after the beat it ran out on (four on a beat at the most).
    const s = blowStart(deal);
    const late: BlowTap[] = [];
    let most = 0;
    for (let beat = 1; !s.over && beat < 88; beat++) {
      let t = blowBeatAt(beat) + 20;
      blowAdvance(deal, s, t);
      const going = s.sockets.flatMap((q, k) => (blowGoing(deal, q) ? [k] : []));
      most = Math.max(most, going.length);
      for (const socket of going) {
        late.push({ socket, t });
        blowTap(deal, s, socket, t);
        t += 25;
      }
      if (s.call) {
        late.push({ socket: s.call.first, t: blowBeatAt(beat) + 400 });
        blowTap(deal, s, s.call.first, blowBeatAt(beat) + 400);
      }
    }
    const h = grade(deal, late).extra as { last: number; blasts: number; wrong: number };
    ok(most > 4 || (h.last === deal.bombs.length && h.blasts + h.wrong === 0), `${level} seed ${i}: a thumb always a hair late still cuts every bomb on its last beat (${h.last} of ${deal.bombs.length}, ${h.blasts} blew)`);
    if (g.score === 200 && g.isCorrect) full++;
  }
  ok(full === 300, `${level}: ${full} of 300 deals reach 200 through the server`);
  const med = (who: Parameters<typeof blowPlayer>[1]) => median(Array.from({ length: 16 }, (_, i) => { const d = generateBlowFirst(seedAt(i), level, BLOW_REV_DEALT); return grade(d, blowPlayer(d, who, i + 1)).score; }));
  const [beginner, good, great, trick, guess] = [med("beginner"), med("good"), med("great"), med("threshold"), med("guess")];
  ok(beginner < good && good < great && great >= 190 && trick <= 60 && guess < good, `${level}: a better player scores more, a trick doesn't pay (${beginner}, ${good}, ${great}; ${trick}, ${guess})`);
  pass(`${level}: ${full} of 300 deals 200 through the server at rev 2; beginner ${beginner}, good ${good}, great ${great}, the trick ${trick}, the trick and a coin ${guess}`, from);
}

console.log(failures ? `blowfirst-polish-check: ${failures} FAILED` : "blowfirst-polish-check: all passed");
process.exit(failures ? 1 : 0);
