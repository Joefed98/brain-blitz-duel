/**
 * orbit-chase-check: Orbit's orbitRev 19 (the Action redesign build, 18 Dec 2026; the signed Action gallery #712, "no
 * SET CHECKPOINT"; docs/arcade-standard/orbit.md "orbitRev 19").
 *
 *  1. Legacy: every orbitRev 18 run recorded on main before this stamp (scripts/fixtures/orbit-chase-legacy.json.gz,
 *     scripts/orbit-chase-legacy-record.ts; bots, random taps, SET CHECKPOINT early and late, every level) regrades
 *     exactly through the server: score, flag, correct count, stored extra and final checkpoint.
 *  2. The deal: rooms deal orbitRev 19 at every level on exactly the course orbitRev 18 dealt for the seed (the pin
 *     orbitPreChase deals orbitRev 18 byte for byte as before, the stamp the only difference).
 *  3. The rule: on orbitRev 19 SET CHECKPOINT is never offered and its input changes nothing (the legacy checkpoint runs
 *     replay on 19 exactly as the same runs with the checkpoint input taken out); Easy keeps its automatic checkpoints.
 *  4. 200 on every deal: every course of every level's bank (a deal takes entry `seed mod` its length) is played by its
 *     proved witness through the server's grade on the orbitRev 19 puzzle as dealt: exactly 200, unflagged.
 *  5. The stamp's plumbing: the state marker, the spec (orbitRev 18's parts under 19), LIVE_BANDS, practice stamps.
 */
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { ORBIT_INPUT_CHECKPOINT, ORBIT_INPUT_TAP, ORBIT_REV_CHASE, ORBIT_REV_RACE, ORBIT_REV_CRAFT, ORBIT_REV_OC, ORBIT_REV_PACED, orbitXpRev } from "../src/lib/arcade/orbit";
import { orbitRev3CanSetCheckpoint, orbitStartForPuzzle, ORBIT_STD_V18, ORBIT_STD_V19, orbitStdSpecOf, type OrbitRev3State } from "../src/lib/arcade/orbitRev3";
import { LIVE_BANDS } from "../src/lib/arcade/liveBands";
import { decodeOrbitRun } from "../src/lib/duel/orbit";
import { ORBIT_LADDER_BANKS } from "../src/lib/duel/orbitRev3Course.server";
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import { DEAL_PINS, setDealPin } from "../src/lib/duel/dealEra";
import { PRACTICE_STAMPS } from "../src/lib/duel/practiceStamps.data";
import type { PuzzleData } from "../src/lib/duel/types";
import type { Level } from "../src/lib/levels/levels";
import { dealAt } from "./level-tune";
import { encodeEvents, orbitFinalCheckpoint, stableExtra, type OrbitEv, type OrbitLegacyFixture } from "./orbit-lost-legacy-record";
import { ORBIT_CHASE_LEGACY } from "./orbit-chase-legacy-record";

let failed = 0;
function ok(cond: boolean, msg: string): void {
  console.log(`${cond ? "PASS" : "FAIL"} ${msg}`);
  if (!cond) failed++;
}
const json = JSON.stringify;
const LEVELS: Level[] = ["normal", "easy", "hard", "expert"];
const FULL = process.env.CHECKS_FULL === "1" || process.argv.includes("--full");

/* 1. Legacy. */
const fx = JSON.parse(gunzipSync(readFileSync(ORBIT_CHASE_LEGACY)).toString()) as OrbitLegacyFixture;
{
  const bad: string[] = [];
  for (const r of fx.runs) {
    const puzzle = JSON.parse(fx.puzzles[r.p]!) as PuzzleData;
    const g = gradeAnswer(puzzle, r.raw, 0);
    if (g.score !== r.score || g.isCorrect !== r.isCorrect || (g.correctCount ?? null) !== r.correctCount || stableExtra(g.extra) !== r.extra || json(orbitFinalCheckpoint(puzzle, r.raw)) !== json(r.checkpoint)) bad.push(`${r.level} ${r.n} ${r.kind}: ${g.score} (was ${r.score})`);
  }
  const cps = fx.runs.filter((r) => r.kind.startsWith("checkpoint"));
  ok(fx.runs.length === 120 && fx.runs.every((r) => (JSON.parse(fx.puzzles[r.p]!) as { orbitRev: number }).orbitRev === ORBIT_REV_OC), `1a: the fixture holds 120 orbitRev 18 runs on 20 deals (${fx.runs.length})`);
  ok(bad.length === 0, `1b: every orbitRev 18 run regrades exactly: score, flag, count, extra, final checkpoint (${fx.runs.length - bad.length}/${fx.runs.length}${bad.length ? `: ${bad.slice(0, 5).join("; ")}` : ""})`);
  // The checkpoint runs really set one on orbitRev 18 (Normal and Hard offer it), so 3's comparison means something.
  const armed = cps.filter((r) => r.level === "normal" || r.level === "hard").filter((r) => {
    const st = (r.checkpoint as { checkpoint?: number; respawns?: number });
    return st && (st.checkpoint ?? -1) >= 0 || (st.respawns ?? 1) === 0;
  });
  ok(armed.length > 0, `1c: SET CHECKPOINT armed in ${armed.length} of the ${cps.filter((r) => r.level === "normal" || r.level === "hard").length} Normal and Hard checkpoint runs on orbitRev 18`);
}

/* 2. The deal. */
// orbitRev 20 (22 Dec 2026, the race to the sun) is dealt now: orbitRev 19's deal is proved behind its pin.
setDealPin("orbitPreRace", true);
{
  const bad: string[] = [];
  for (const l of LEVELS) {
    for (let n = 0; n < 6; n++) {
      const now = dealAt("orbit", l, n) as unknown as Record<string, unknown>;
      setDealPin("orbitPreChase", true);
      const was = dealAt("orbit", l, n) as unknown as Record<string, unknown>;
      setDealPin("orbitPreChase", false);
      if (now["orbitRev"] !== ORBIT_REV_CHASE || was["orbitRev"] !== ORBIT_REV_OC || json({ ...now, orbitRev: 0 }) !== json({ ...was, orbitRev: 0 })) bad.push(`${l} ${n}`);
    }
  }
  ok(bad.length === 0, `2a: every level deals orbitRev 19 on exactly orbitRev 18's course, seed and level; orbitPreChase deals orbitRev 18 (24 deals${bad.length ? `: ${bad.join(", ")}` : ""})`);
  ok("orbitPreChase" in DEAL_PINS, "2b: the era pin orbitPreChase is in DEAL_PINS");
}

/* 3. The rule. */
{
  const bad: string[] = [];
  let checked = 0;
  for (const r of fx.runs.filter((x) => x.kind.startsWith("checkpoint"))) {
    const p18 = JSON.parse(fx.puzzles[r.p]!) as PuzzleData;
    const p19 = { ...p18, orbitRev: ORBIT_REV_CHASE } as PuzzleData;
    // In time order (the late-checkpoint log was recorded with its checkpoint ahead of an earlier tap).
    const events = [...(decodeOrbitRun(r.raw)!.events as unknown as OrbitEv[])].sort((x, y) => x.t - y.t);
    // The input the sim sees on each tick (encodeEvents keeps the last event of a tick), less the checkpoint ones.
    const effective = [...new Map(events.map((e) => [e.t, e])).values()];
    const without = effective.filter((e) => e.k !== ORBIT_INPUT_CHECKPOINT);
    if (without.length === effective.length && r.kind === "checkpoint") bad.push(`${r.level} ${r.n} ${r.kind}: no checkpoint input`);
    const a = encodeEvents(p19, events), b = encodeEvents(p19, without);
    const ga = gradeAnswer(p19, a.raw, 0), gb = gradeAnswer(p19, b.raw, 0);
    if (json(a.state) !== json(b.state) || ga.score !== gb.score || a.state.checkpoint !== -1 && !a.state.cpAuto) bad.push(`${r.level} ${r.n} ${r.kind}: ${ga.score} / ${gb.score}`);
    checked++;
  }
  ok(checked === 40 && bad.length === 0, `3a: on orbitRev 19 the SET CHECKPOINT input changes nothing, at every level (${checked} runs${bad.length ? `: ${bad.slice(0, 4).join("; ")}` : ""})`);
  const p = dealAt("orbit", "normal", 0) as unknown as Parameters<typeof orbitStartForPuzzle>[0];
  const s = orbitStartForPuzzle(p)!(p.seed) as OrbitRev3State;
  ok(s.noCp === 1 && !orbitRev3CanSetCheckpoint(s), "3b: an orbitRev 19 start carries noCp and never offers SET CHECKPOINT (the button hides)");
  const e = dealAt("orbit", "easy", 0) as unknown as Parameters<typeof orbitStartForPuzzle>[0];
  const se = orbitStartForPuzzle(e)!(e.seed) as OrbitRev3State;
  ok(se.noCp === 1 && se.cpAuto === 1, "3c: Easy keeps its automatic checkpoints on orbitRev 19");
  setDealPin("orbitPreChase", true);
  const p8 = dealAt("orbit", "normal", 0) as unknown as Parameters<typeof orbitStartForPuzzle>[0];
  setDealPin("orbitPreChase", false);
  const s8 = orbitStartForPuzzle(p8)!(p8.seed) as OrbitRev3State;
  ok(s8.noCp === undefined && orbitRev3CanSetCheckpoint(s8), "3d: an orbitRev 18 start is untouched (no noCp, SET CHECKPOINT offered)");
}

/* 4. 200 on every deal. */
{
  for (const l of LEVELS) {
    const bank = ORBIT_LADDER_BANKS[l];
    const dealt = dealAt("orbit", l, 0) as unknown as Record<string, unknown>;
    const bad: string[] = [];
    const sample = FULL ? bank : bank;
    for (const e of sample) {
      const puzzle = { ...dealt, seed: e.seed, planets: e.planets, holes: e.holes, extras: e.extras } as unknown as PuzzleData;
      const events: OrbitEv[] = e.taps.map((t) => ({ t, k: ORBIT_INPUT_TAP, a: 0, b: 0, c: 0, d: 0 }));
      const { raw } = encodeEvents(puzzle, events);
      const g = gradeAnswer(puzzle, raw, 0);
      const flagged = (g.extra as { flagged?: boolean } | undefined)?.flagged;
      if (g.score !== 200 || flagged) bad.push(`${e.seed}: ${g.score}`);
    }
    ok(dealt["orbitRev"] === ORBIT_REV_CHASE && bad.length === 0, `4 ${l}: every one of the bank's ${bank.length} courses (every deal) reaches exactly 200 on orbitRev 19 through the server's grade${bad.length ? `: ${bad.join("; ")}` : ""}`);
  }
}

/* 5. Plumbing. */
{
  ok(json(ORBIT_STD_V19.parts) === json(ORBIT_STD_V18.parts) && ORBIT_STD_V19.rev === ORBIT_REV_CHASE && orbitStdSpecOf({ lost: 1, oc: { from: 0, to: 1 } as never, noCp: 1 }).rev === ORBIT_REV_CHASE, "5a: orbitRev 19 scores on orbitRev 18's parts under its own stamp");
  ok((LIVE_BANDS as Record<string, { rev: number }>).orbit!.rev === ORBIT_REV_PACED, "5b: LIVE_BANDS lists orbitRev 22");
  ok(String((PRACTICE_STAMPS as Record<string, string>).orbit).split(" ").includes(`orbitRev=${ORBIT_REV_PACED}`), "5c: PRACTICE_STAMPS carry orbitRev 22");
  ok(orbitXpRev(ORBIT_REV_CHASE) && orbitXpRev(ORBIT_REV_RACE) && orbitXpRev(ORBIT_REV_CRAFT) && orbitXpRev(ORBIT_REV_PACED) && !orbitXpRev(ORBIT_REV_PACED + 1), "5d: orbitRev 19 (and 20, 21 and 22) keeps the expansion's view and features");
}

console.log(failed ? `FAIL ${failed} failed` : "PASS orbit-chase-check");
process.exit(failed ? 1 : 0);
