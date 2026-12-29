/**
 * minigolf-v6-check (22 Dec 2026, the agreed gameplay decisions; docs/gameplay/games/minigolf.md, docs/arcade-standard/
 * minigolf.md "golfRev 6"): Crazy Golf golfRev 6.
 *
 *  1. Every hole of golfRev 6's bank at every level: its proved route, played inside a course on the real game with a
 *     person's 0.75 s pause before every stroke and replayed by the server, holes at par or better inside its bank time.
 *     The slowest hole of every slot together fit the 90 s, so any course the deal can make reaches 200.
 *  2. The deal: golfRev 6 at every level from that bank with the bank's targets; a Normal course holds every surface,
 *     obstacle and shortcut between its five holes; 60 deals a level score exactly 200 through the server replay. The
 *     minigolfPreAgreed pin deals golfRev 5 as before.
 *  3. The scoring: 24 a hole, 16 for its target less 4 a stroke over, an unfinished hole up to 20 by closeness instead;
 *     nothing for time, shortcuts or hazards; the closeness is rounded once; an untouched run is 0.
 *  4. The stroke limits against the target: Easy's last allowed stroke is the one that has used up all 16.
 *  5. At the buzzer a stroke already played is finished and counted once; nothing new is played.
 *  6. The levels: the same ground at every level; the pads shrink, the aim line shortens, the sails never slow.
 */
import { readFileSync } from "node:fs";
import {
  MG_INPUT_PUTT,
  MG_LEVELS,
  MG_LEVEL_NAMES,
  MG_ROLL,
  MG_V6_TRIAL,
  MINIGOLF_REV_AGREED,
  MINIGOLF_REV_SIG,
  MINIGOLF_RUN_TICKS_V3,
  MINIGOLF_STD_SPEC_V6,
  mgHoleV5,
  mgHoleV6,
  mgStrokeLimit,
  mgTargetPoints,
  minigolfGameFor,
  minigolfStdParts,
  type MgLevel,
  type MinigolfState,
} from "../src/lib/arcade/minigolf";
import { MG_V6_ALL_FEATURES, MINIGOLF_HOLES_BANK_V6 } from "../src/lib/duel/minigolfHolesBankV6.server";
import { MINIGOLF_HOLES_BANK_V5 } from "../src/lib/duel/minigolfHolesBankV5.server";
import { encodeSportsRun } from "../src/lib/arcade/sportsKit";
import { setDealPin } from "../src/lib/duel/dealEra";
import { replayMinigolfPuzzle } from "../src/lib/duel/minigolf";
import { withSeededRandom } from "../src/lib/duel/random";
import { generateMinigolf } from "../src/lib/duel/sports.server";
import type { MinigolfPuzzleData } from "../src/lib/duel/types";
import type { WitnessFile } from "./minigolf-holes-bank";
import { FEATURES, featuresOf, HUMAN_PAUSE, playCourseV6, WITNESS_FILE_V6 } from "./minigolf-holes-bank-v6";

setDealPin("minigolfPreClub", true);
let checks = 0;
const failures: string[] = [];
function ok(cond: boolean, label: string) {
  checks++;
  if (!cond) {
    failures.push(label);
    if (failures.length <= 20) console.log(`  ✗ ${label}`);
  }
}
const w = JSON.parse(readFileSync(WITNESS_FILE_V6, "utf8")) as WitnessFile;
const bank = MINIGOLF_HOLES_BANK_V6;
const puzzleOf = (holes: number[], pars: number[], level: MgLevel): MinigolfPuzzleData => ({ type: "minigolf", seed: 11, golfRev: MINIGOLF_REV_AGREED, holes, pars, ...(level === "normal" ? {} : { level }) });
/** A course's proved run through the server's replay. */
function served(p: MinigolfPuzzleData, level: MgLevel) {
  const played = playCourseV6(p.holes!, p.pars!, level, w);
  const g = minigolfGameFor(p.pars, MINIGOLF_REV_AGREED, { holes: p.holes!, level });
  const raw = encodeSportsRun({ seed: p.seed, claimedScore: g.score(played.state), events: played.events, endTick: played.state.tick, checkpoints: played.checkpoints });
  return { played, run: replayMinigolfPuzzle(p, raw) };
}

// 1. Every hole at every level.
for (const [i, level] of MG_LEVEL_NAMES.entries()) {
  const n = Math.max(...bank.map((s) => s.length));
  for (let k = 0; k < n; k++) {
    const row = bank.map((s) => s[k % s.length]!);
    const { played, run } = served(puzzleOf(row.map((e) => e.id), row.map((e) => e.pars[i]!), level), level);
    const s = run.state;
    row.forEach((e, h) => {
      ok(s.holed[h] === 1 && s.taken[h]! <= e.pars[i]! && s.taken[h] === e.best[i], `${level} hole ${e.id}: holed in its proved ${e.best[i]} strokes, par ${e.pars[i]} (took ${s.taken[h]})`);
      ok((played.holeTicks[h] ?? 0) <= e.t[i]!, `${level} hole ${e.id}: ${played.holeTicks[h]} ticks, inside its bank time ${e.t[i]}`);
      ok(e.pars[i]! >= e.best[i]! && e.pars[i]! <= 6, `${level} hole ${e.id}: the target is never below the proved route`);
    });
    ok(!run.flagged && run.score === 200, `${level} course ${k}: exactly 200 through the server replay (got ${run.score})`);
    const pauses = played.events.map((e, q) => (q ? e.t - played.events[q - 1]!.t : e.t));
    ok(pauses.every((d) => d >= HUMAN_PAUSE), `${level} course ${k}: a person's pause before every stroke`);
  }
  const slowest = bank.reduce((a, s) => a + Math.max(...s.map((e) => e.t[i]!)), 0);
  ok(slowest <= MINIGOLF_RUN_TICKS_V3, `${level}: the slowest hole of every slot together fit the 90 s (${(slowest / 60).toFixed(1)} s)`);
  console.log(`  - ${level}: ${n} courses cover every hole of the bank, all at 200; the slowest possible course takes ${(slowest / 60).toFixed(1)} s of 90`);
}

// 2. The deal.
for (const slot of bank) for (const e of slot) ok(e.f === featuresOf(e.id), `hole ${e.id}: the bank's features are the built hole's`);
for (const [i, level] of MG_LEVEL_NAMES.entries()) {
  for (let n = 0; n < 60; n++) {
    const p = withSeededRandom(9100 + i * 1000 + n, () => generateMinigolf(level));
    const rows = p.holes!.map((id, h) => bank[h]!.find((e) => e.id === id));
    ok(p.golfRev === MINIGOLF_REV_AGREED && rows.every((e, h) => !!e && e.pars[i] === p.pars![h]) && (level === "normal" ? !("level" in p) : p.level === level), `${level} deal ${n}: golfRev 6, one bank hole a slot and its target`);
    if (level === "normal") {
      const f = rows.reduce((m, e) => m | (e?.f ?? 0), 0);
      ok(f === MG_V6_ALL_FEATURES, `normal deal ${n}: every surface, obstacle and shortcut (missing ${FEATURES.filter((_, b) => !(f & (1 << b))).join(", ")})`);
    }
    const { run } = served(p, level);
    ok(!run.flagged && run.score === 200, `${level} deal ${n}: exactly 200 through the server replay (got ${run.score})`);
  }
}
setDealPin("minigolfPreAgreed", true);
for (const [i, level] of MG_LEVEL_NAMES.entries()) {
  const p = withSeededRandom(9900 + i, () => generateMinigolf(level));
  ok(p.golfRev === MINIGOLF_REV_SIG && p.holes!.every((id, h) => MINIGOLF_HOLES_BANK_V5[h]!.some((e) => e.id === id && e.pars[i] === p.pars![h])), `pinned minigolfPreAgreed, ${level}: golfRev 5 from its own bank`);
}
setDealPin("minigolfPreAgreed", false);

// 3 and 4. The scoring and the stroke limits.
const holes = bank.map((s) => s[0]!.id);
const pars = bank.map((s) => s[0]!.pars[1]!);
const g = minigolfGameFor(pars, MINIGOLF_REV_AGREED, { holes });
const built = (over: Partial<MinigolfState>): MinigolfState => ({ ...g.init(1), acted: 1, over: 1, ...over });
ok(MINIGOLF_STD_SPEC_V6.parts.map((p) => `${p.key}:${p.max}`).join() === "core:120,par:80", "two parts: Holes 120 and Par 80");
for (let par = 1; par <= 6; par++) for (let k = 1; k <= par + 4; k++) ok(mgTargetPoints(k, par) === (k <= par ? 16 : Math.max(0, 16 - 4 * (k - par))), `${k} strokes on par ${par}`);
for (const level of MG_LEVEL_NAMES) {
  const over = MG_V6_TRIAL[level].over;
  ok(mgStrokeLimit(MINIGOLF_REV_AGREED, 3, level) === 3 + over && 24 + mgTargetPoints(3 + over, 3) >= 24, `${level}: par + ${over} strokes`);
}
ok(MG_V6_TRIAL.easy.over === 4 && mgTargetPoints(7, 3) === 0 && mgTargetPoints(6, 3) === 4, "Easy's last allowed stroke is the floor of 24; the stroke before still pays 28");
for (let n = 0; n <= 5; n++) {
  const s = built({ holed: [0, 1, 2, 3, 4].map((i) => (i < n ? 1 : 0)), taken: pars.map((p, i) => (i < n ? p : 0)) });
  ok(g.score(s) === Math.max(1, 40 * n), `${n} holes at par → ${40 * n}`);
}
ok(g.score(built({ holed: [1, 1, 1, 1, 1], taken: pars.map(() => 1), finishTick: 600, chips: 9, tunnels: 9, loops: 9, pads: 9 })) === 200 && g.score(built({ holed: [1, 1, 1, 1, 1], taken: pars.map(() => 1), finishTick: 5400 })) === 200, "no points for time, shortcuts or hazards");
ok(minigolfStdParts(built({ close: [500, 500, 0, 0, 0] }))![0]!.points === 1 && minigolfStdParts(built({ close: [20000, 20000, 20000, 20000, 20000] }))![0]!.points === 100, "closeness is summed first and rounded once, up to 20 an unfinished hole");
{
  let s = g.init(1);
  while (!g.isOver(s)) s = g.step(s, null);
  ok(g.score(s) === 0 && s.tick === MINIGOLF_RUN_TICKS_V3, "an untouched run is 0 at 90 s");
}

// 5. The buzzer: the stroke in play finishes on the ticks it would have had, and counts once.
{
  let resolved = 0;
  let holedLate = 0;
  for (const [i, level] of MG_LEVEL_NAMES.entries())
    for (let k = 0; k < 18; k++) {
      const row = bank.map((s) => s[(k * 7) % s.length]!);
      const gl = minigolfGameFor(row.map((e) => e.pars[i]!), MINIGOLF_REV_AGREED, { holes: row.map((e) => e.id), level });
      const [kind, a, b, c] = w[`${row[0]!.id}:${level}`]!.shots.at(-1)!;
      // The same last stroke from the same spot, played 40 ticks before the buzzer and (a whole number of sail turns
      // earlier) well inside the clock.
      const play = (at: number) => {
        let s: MinigolfState = { ...gl.init(1), tick: at - 1 };
        s = gl.step(s, { t: at, k: kind, a, b, c, d: 0 });
        while (!gl.isOver(s) && s.phase === MG_ROLL) s = gl.step(s, null);
        return s;
      };
      const late = play(MINIGOLF_RUN_TICKS_V3 - 40);
      const early = play(MINIGOLF_RUN_TICKS_V3 - 40 - 3072);
      if (late.tick !== MINIGOLF_RUN_TICKS_V3) continue;
      resolved++;
      holedLate += late.holed[0]!;
      ok(late.over === 1 && late.x === early.x && late.y === early.y && late.holed[0] === early.holed[0] && late.strokes === early.strokes, `${level} hole ${row[0]!.id}: the stroke in play at the buzzer ends where it would have, once`);
      const after = gl.step(late, { t: late.tick + 1, k: MG_INPUT_PUTT, a: 0, b: -4000, c: 500, d: 0 });
      ok(after === late, "nothing is played after the buzzer");
    }
  ok(resolved >= 20, `the buzzer fell on ${resolved} strokes in play (${holedLate} of them dropped)`);
}

// 6. The levels.
for (const slot of bank)
  for (const e of slot.filter((_, k) => k % 9 === 0)) {
    const h = MG_LEVEL_NAMES.map((l) => mgHoleV6(e.id, 0, l));
    ok(JSON.stringify(h[0]) === JSON.stringify(mgHoleV5(e.id, 0, "easy")) && JSON.stringify(h[1]) === JSON.stringify(mgHoleV5(e.id, 0, "normal")), `hole ${e.id}: Easy and Normal are golfRev 5's holes`);
    ok(h.every((x) => JSON.stringify([x.slopes, x.swells, x.hills]) === JSON.stringify([h[1]!.slopes, h[1]!.swells, h[1]!.hills])), `hole ${e.id}: the same ground at every level`);
  }
for (let i = 1; i < 4; i++) {
  const [a, b] = [MG_LEVEL_NAMES[i - 1]!, MG_LEVEL_NAMES[i]!];
  ok(MG_V6_TRIAL[b].padR <= MG_V6_TRIAL[a].padR && MG_V6_TRIAL[b].over <= MG_V6_TRIAL[a].over && MG_LEVELS[b].preview <= MG_LEVELS[a].preview, `${b} is never easier than ${a}`);
}

console.log(
  failures.length
    ? `FAIL minigolf-v6-check: ${failures.length} of ${checks} checks failed`
    : `PASS minigolf-v6-check: ${checks} checks — every bank hole's proved route at par or better with a person's pauses, any course inside 90 s, every deal at 200 through the server replay, Normal holding everything, 24 + 16 a hole and closeness alone, the buzzer, the levels, the pin`,
);
if (failures.length) process.exit(1);
