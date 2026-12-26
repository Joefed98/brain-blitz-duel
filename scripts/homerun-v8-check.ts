/**
 * Home Run homerunRev 8 (22 Dec 2026, the agreed gameplay decisions; docs/gameplay/games/homerun.md,
 * docs/arcade-standard/homerun.md "homerunRev 8"):
 *
 *  1. The proved deal: homerunDealV8.server.ts is what homerun-v8-deal.ts builds, and every dealt seed at every level
 *     reaches exactly 200 through the server's replay with Power alone and with Contact alone, inside the 117 s clock
 *     (the choice made a second before the pitch, no swing sooner than 0.4 s after the release).
 *  2. The scoring: 15 a run to 150, 5 a hit or walk to 50, nothing else; a grand slam is worth up to 65; an untouched
 *     run is 0; an out, a strike, a foul and a fielder's choice earn nothing; the score never falls.
 *  3. Finishes: the innings ends at three outs, at the clock, or on the play that fills both parts, and keeps its credit.
 *  4. The levels as the page lists them, and timing windows that never widen as they get harder.
 *  5. Rooms deal homerunRev 8 at every level; the homerunPreV8 pin deals homerunRev 7 as before.
 */
import { readFileSync } from "node:fs";
import { inputAt, recordInput, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import { homerunGameFor, homerunStdParts, HOMERUN_INPUT_RANGES_V5, HOMERUN_STD_SPEC_V8, type HomerunState } from "../src/lib/arcade/homerun";
import {
  hr5Step,
  hrPlayLevel,
  homerunInningsPlan,
  HOMERUN_REV_7,
  HOMERUN_REV_8,
  HR_LEVELS,
  HR_LEVEL_SETTINGS,
  HR5_CHOICE,
  HR5_HOMER,
  HR5_INPUT_SWING,
  HR5_RUN_TICKS,
  HR5_SINGLE,
  type HrLevel,
} from "../src/lib/arcade/homerunInnings";
import { HOMERUN_DEAL_V7 } from "../src/lib/duel/homerunDealV7.server";
import { HOMERUN_DEAL_V8 } from "../src/lib/duel/homerunDealV8.server";
import { setDealPin } from "../src/lib/duel/dealEra";
import { withSeededRandom } from "../src/lib/duel/random";
import { generateHomerun } from "../src/lib/duel/sports.server";
import { dealFileV8, storedScoreV8 } from "./homerun-v8-deal";
import { HR_STYLES, HUMAN_REACT, oracleRunV8 } from "./homerun-v8-oracle";

let checks = 0;
const failures: string[] = [];
function check(ok: boolean, label: string) {
  checks++;
  if (!ok) {
    failures.push(label);
    if (failures.length <= 20) console.log(`  ✗ ${label}`);
  }
}

setDealPin("homerunPreSwipe", true);
// 1. The proved deal.
check(readFileSync("src/lib/duel/homerunDealV8.server.ts", "utf8") === dealFileV8().file, "the deal file is what homerun-v8-deal.ts builds");
for (const level of HR_LEVELS) {
  for (const style of HR_STYLES) {
    let at200 = 0;
    let latest = 0;
    for (const seed of HOMERUN_DEAL_V8[level]) {
      const { events, state } = oracleRunV8(seed, level, style);
      const score = storedScoreV8(seed, events, level);
      if (score === 200) at200++;
      else check(false, `${level} seed ${seed}, ${style}: ${score} through the server replay, not 200`);
      const inn = state.inn!;
      latest = Math.max(latest, inn.endAt);
      check(inn.endAt < HR5_RUN_TICKS && inn.outs < 3 && inn.runs >= 10 && (inn.onBase ?? 0) >= 10, `${level} seed ${seed}, ${style}: ten runs and ten hits or walks before the clock and three outs`);
      check(inn.hits.every((h) => h.st < 0 || h.st - h.rel >= HUMAN_REACT), `${level} seed ${seed}, ${style}: every swing at least ${HUMAN_REACT} ticks after its release`);
      check(style === "power" || inn.hits.every((h) => h.out !== HR5_HOMER), `${level} seed ${seed}: Contact alone needs no home run`);
    }
    check(at200 === HOMERUN_DEAL_V8[level].length && at200 >= 100, `${level}, ${style}: every dealt seed at 200`);
    console.log(`  - ${level}, ${style}: ${at200} of ${HOMERUN_DEAL_V8[level].length} dealt seeds at 200, the slowest done by ${(latest / 60).toFixed(0)} s of 117`);
  }
}

// 2. The scoring.
const game = homerunGameFor(HOMERUN_REV_8, "normal");
const built = (runs: number, onBase: number): HomerunState => {
  const s = game.init(1);
  return { ...s, acted: 1, inn: { ...s.inn!, runs, onBase } };
};
check(HOMERUN_STD_SPEC_V8.parts.map((p) => `${p.key}:${p.max}`).join() === "core:150,onbase:50", "two parts: runs 150, hits and walks 50");
for (let r = 0; r <= 14; r++) for (let h = 0; h <= 14; h++) check(game.score(built(r, h)) === Math.max(1, Math.min(150, 15 * r) + Math.min(50, 5 * h)), `${r} runs and ${h} hits or walks score 15 and 5 each to their caps (a played run at least 1, the standard's floor)`);
check(game.score(built(4, 1)) === 65, "a grand slam alone is 65");
for (const level of HR_LEVELS) check(storedScoreV8(HOMERUN_DEAL_V8[level][0]!, [], level) === 0, `${level}: an untouched run is 0`);
// Seeded play at every level: credit only for hits and walks, never falling, and a slam is worth what its caps leave.
function rng(seed: number): (n: number) => number {
  let a = seed >>> 0;
  return (n: number) => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) % n;
  };
}
let choices = 0;
let walks = 0;
let threeOut = 0;
let clockEnds = 0;
for (const level of HR_LEVELS) {
  const g = homerunGameFor(HOMERUN_REV_8, level);
  for (let k = 0; k < 24; k++) {
    const seed = HOMERUN_DEAL_V8[level][k]!;
    const r = rng(seed + k);
    const events: ArcadeInputEvent[] = [];
    let s = g.init(seed);
    let faced = -1;
    let at = -1;
    let foul = false;
    while (!g.isOver(s)) {
      const inn = s.inn!;
      const t = s.tick + 1;
      if (inn.i !== faced) {
        faced = inn.i;
        // Every third run leaves the balls alone and fouls off every strike (no outs: walks to the clock or a full innings);
        // the rest swing at most pitches, a little early or late.
        const p = homerunInningsPlan(seed, inn.level).pitches[inn.i]!;
        const patient = k % 3 === 0;
        foul = patient;
        at = patient ? (p.zone ? inn.release + p.flight - 6 : -1) : r(100) < 85 ? inn.release + p.flight - 6 + r(9) - 4 : -1;
      }
      if (t === at) recordInput(events, { t, k: HR5_INPUT_SWING, a: foul ? 700 : r(901) - 450, b: 0, c: 0, d: 0 }, HOMERUN_INPUT_RANGES_V5);
      const before = g.score(s);
      const was = inn;
      s = g.step(s, inputAt(events, t));
      const now = s.inn!;
      if (now.hits.length > was.hits.length) {
        const h = now.hits[now.hits.length - 1]!;
        const hitOrWalk = (h.out >= HR5_SINGLE && h.out <= HR5_HOMER) || (h.st < 0 && was.balls === 3 && now.balls === 0 && h.out === 1);
        if (h.out === HR5_CHOICE) choices++;
        if (hitOrWalk && h.st < 0) walks++;
        check((now.onBase ?? 0) - (was.onBase ?? 0) === (hitOrWalk ? 1 : 0), `${level} seed ${seed}: only a hit or a walk is credited (outcome ${h.out})`);
        check(now.runs - was.runs === h.runs, `${level} seed ${seed}: the runs credited are the play's own`);
      }
      check(g.score(s) >= before || s.acted === 0, `${level} seed ${seed}: the score never falls`);
    }
    const inn = s.inn!;
    if (inn.outs >= 3) threeOut++;
    else if (inn.runs < 10 || (inn.onBase ?? 0) < 10) clockEnds++;
    const credit = (homerunStdParts(s) ?? []).reduce((a, p) => a + p.points, 0);
    check(storedScoreV8(seed, events, level) === g.score(s) && g.score(s) === (events.length ? Math.max(1, credit) : 0), `${level} seed ${seed}: the server replay stores the innings' own credit (${g.score(s)})`);
  }
}
check(choices > 0 && walks > 0 && threeOut > 0 && clockEnds > 0, `the seeded play covers fielder's choices (${choices}), walks (${walks}), three outs (${threeOut}) and the clock (${clockEnds})`);

// 3. The full innings ends on the play that fills it, never before.
{
  const seed = HOMERUN_DEAL_V8.normal[0]!;
  const { state } = oracleRunV8(seed, "normal", "power");
  const inn = state.inn!;
  check(inn.hits[inn.hits.length - 1]!.at === inn.endAt, "the innings ends on the tick of the play that filled both parts");
  const base = game.init(seed).inn!;
  // Ten runs with nine credits plays on; the tenth credit (a walk: ball four on the first dealt ball) ends it.
  const ball = homerunInningsPlan(seed, base.level).pitches.findIndex((x) => !x.zone);
  const at = (over: object) => {
    let s = { ...base, i: ball, runs: 10, onBase: 9, balls: 3, release: 400, ...over };
    for (let t = 399; t < 520; t++) s = hr5Step(s, t, seed, null).inn;
    return s;
  };
  check(at({}).endAt > 0 && at({}).onBase === 10, "ten runs and the tenth hit or walk end the innings");
  check(at({ onBase: 7 }).endAt === 0 && at({ runs: 8 }).endAt === 0, "either part short plays on");
  const loaded = at({ runs: 3, onBase: 5, bases: 7 });
  check(loaded.runs === 4 && loaded.onBase === 6 && loaded.bases === 7, "a walk with the bases loaded pushes a run in and is credited itself (15 + 5)");
}

// 4. The levels.
const S = (l: HrLevel) => HR_LEVEL_SETTINGS[hrPlayLevel(l, HOMERUN_REV_8)];
const kinds = (l: HrLevel) => [...new Set(S(l).kinds)].sort().join();
check(kinds("easy") === "0,3", "Easy: fastballs and changeups");
check(kinds("normal") === "0,1,3,4,5" && !!S("normal").slot && S("normal").shift === 1 && !!S("normal").climb, "Normal: every pitch, the shifts, the low arm slot and the wall catch");
check(!S("easy").slot && !S("easy").climb && S("easy").shift === 0, "none of them on Easy");
for (const [a, b] of [["easy", "normal"], ["normal", "hard"], ["hard", "expert"]] as const) {
  check(S(b).winContact <= S(a).winContact && S(b).winPower <= S(a).winPower && S(b).perfect <= S(a).perfect, `${b}: no timing window wider than ${a}'s`);
  check(S(b).winContact < S(a).winContact || S(b).winPower < S(a).winPower, `${b}: tighter timing than ${a}`);
  check(S(b).flight[0]![0] < S(a).flight[0]![0], `${b}: a quicker fastball than ${a}`);
}
for (const l of HR_LEVELS) {
  check(S(l).winContact > S(l).winPower && S(l).outs === undefined, `${l}: Contact is the forgiving swing; three outs`);
  const seen = new Set(HOMERUN_DEAL_V8[l].flatMap((seed) => homerunInningsPlan(seed, hrPlayLevel(l, HOMERUN_REV_8)).pitches.map((x) => x.kind)));
  check([...seen].sort().join() === kinds(l), `${l}: the deals throw every kind the level lists`);
}

// 5. The deal's stamp and the pin.
for (const level of HR_LEVELS) {
  for (let n = 0; n < 6; n++) {
    const p = withSeededRandom(8000 + HR_LEVELS.indexOf(level) * 100 + n, () => generateHomerun(level));
    check(p.homerunRev === HOMERUN_REV_8 && HOMERUN_DEAL_V8[level].includes(p.seed) && (level === "normal" ? !("level" in p) : p.level === level), `${level} deal ${n}: homerunRev 8 from the proved deal`);
  }
}
setDealPin("homerunPreV8", true);
for (const level of HR_LEVELS) {
  const p = withSeededRandom(8900, () => generateHomerun(level));
  check(p.homerunRev === HOMERUN_REV_7 && HOMERUN_DEAL_V7[level].includes(p.seed), `pinned homerunPreV8, ${level}: homerunRev 7 from its own deal`);
}
setDealPin("homerunPreV8", false);

console.log(
  failures.length
    ? `FAIL homerun-v8-check: ${failures.length} of ${checks} checks failed`
    : `PASS homerun-v8-check: ${checks} checks — every dealt seed at 200 through the server replay with Power alone and Contact alone at every level, 15 a run and 5 a hit or walk and nothing else, the three ways an innings ends, the levels, rooms on rev 8 (the pin as before)`,
);
if (failures.length) process.exit(1);
