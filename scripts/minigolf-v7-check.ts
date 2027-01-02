/**
 * minigolf-v7-check (23 Dec 2026, Joe: a club strikes the ball on every shot; docs/arcade-standard/minigolf.md
 * "golfRev 7"): Crazy Golf golfRev 7.
 *
 *  1. The strike: a stroke let go on a tick is counted at once and struck MG7_STRIKE_TICKS later; from there it runs tick
 *     for tick as golfRev 6's struck on that tick. Nothing played while the club comes down counts. The log is unchanged.
 *  2. Every hole of the bank at every level: its proved route, let go that much sooner and with a person's 0.75 s pause
 *     before every stroke, holes at par or better through the server's replay, every course at exactly 200. The slowest
 *     hole of every slot together fit the 90 s.
 *  3. The deal: golfRev 7 at every level, golfRev 6's holes, golfRev 7's pars; 60 deals a level at exactly 200 through the
 *     server's replay. The minigolfPreClub pin deals golfRev 6 as before.
 *  4. The changed pars: windmill holes only, never below the proved route, each moved on the runs stored behind it.
 *  5. The buzzer: a stroke let go in time is struck, rolls out and counts once, even with the club still on its way down;
 *     nothing new is played.
 *  6. The club shown (golfClub.ts): it draws back with the pull, is on the ball's edge exactly on the strike tick and never
 *     past it before, then follows through and is gone; never on golfRev 6.
 */
import { readFileSync } from "node:fs";
import { golfClubPose, GOLF_CLUB } from "../src/lib/arcade/golfClub";
import {
  MG7_STRIKE_TICKS,
  MG_AIM,
  MG_INPUT_CHIP,
  MG_INPUT_PUTT,
  MG_LEVEL_NAMES,
  MG_POWER_MAX,
  MG_ROLL,
  MG_SWING,
  MINIGOLF_REV_AGREED,
  MINIGOLF_REV_CLUB,
  MINIGOLF_RUN_TICKS_V3,
  MINIGOLF_STD_SPEC_V7,
  minigolfGameFor,
  mgStrokeLimit,
  type MgLevel,
  type MinigolfState,
} from "../src/lib/arcade/minigolf";
import { setDealPin } from "../src/lib/duel/dealEra";
import { replayMinigolfPuzzle } from "../src/lib/duel/minigolf";
import { MG_V6_ALL_FEATURES, MINIGOLF_HOLES_BANK_V6 } from "../src/lib/duel/minigolfHolesBankV6.server";
import { MINIGOLF_PARS_V7 } from "../src/lib/duel/minigolfParsV7.server";
import { withSeededRandom } from "../src/lib/duel/random";
import { generateMinigolf } from "../src/lib/duel/sports.server";
import type { MinigolfPuzzleData } from "../src/lib/duel/types";
import { HUMAN_PAUSE } from "./minigolf-holes-bank-v6";
import { hasMill, millKeys, PARS_FIXTURE_V7, parOfRuns, WIDE_RUNS } from "./minigolf-pars-v7";
import { rawV7, witnessTicksV7, witnessV7 } from "./minigolf-v7-play";

let checks = 0;
const failures: string[] = [];
function ok(cond: boolean, label: string) {
  checks++;
  if (!cond) {
    failures.push(label);
    if (failures.length <= 20) console.log(`  ✗ ${label}`);
  }
}
const w = witnessV7();
const bank = MINIGOLF_HOLES_BANK_V6;
const T = MG7_STRIKE_TICKS;
const parOf = (id: number, level: MgLevel): number => MINIGOLF_PARS_V7[`${id}:${level}`] ?? bank.flat().find((e) => e.id === id)!.pars[MG_LEVEL_NAMES.indexOf(level)]!;
const puzzleOf = (holes: number[], level: MgLevel): MinigolfPuzzleData => ({ type: "minigolf", seed: 11, golfRev: MINIGOLF_REV_CLUB, holes, pars: holes.map((id) => parOf(id, level)), ...(level === "normal" ? {} : { level }) });

// 1. The strike. The same stroke on the same tick of the same course, one tick at a time beside golfRev 6's.
{
  let strokes = 0;
  for (const level of MG_LEVEL_NAMES)
    for (let k = 0; k < 24; k++) {
      const holes = bank.map((s) => s[(k * 5) % s.length]!.id);
      const pars = holes.map((id) => parOf(id, level));
      const now = minigolfGameFor(pars, MINIGOLF_REV_CLUB, { holes, level });
      const old = minigolfGameFor(pars, MINIGOLF_REV_AGREED, { holes, level });
      const [kind, a, b, c] = w[`${holes[0]}:${level}`]!.shots[0]!;
      const at = 50 + k * 13;
      let s = now.init(1);
      let o = old.init(1);
      while (s.tick < at - 1) s = now.step(s, null);
      while (o.tick < at + T - 1) o = old.step(o, null);
      s = now.step(s, { t: at, k: kind, a, b, c, d: 0 });
      ok(s.phase === MG_SWING && s.strokes === 1 && s.acted === 1 && s.vx === 0 && s.vy === 0, `${level} ${holes[0]}: let go, the stroke is counted and the ball waits for the club`);
      for (let t = at + 1; t <= at + T; t++) {
        ok(s.phase === MG_SWING && s.x === o.x && s.y === o.y, `${level} ${holes[0]}: the ball has not moved before the strike`);
        // A second stroke while the club comes down does nothing.
        s = now.step(s, t === at + 2 ? { t, k: MG_INPUT_PUTT, a: 0, b: 4000, c: 900, d: 0 } : null);
      }
      o = old.step(o, { t: at + T, k: kind, a, b, c, d: 0 });
      const same = () => [s.tick, s.x, s.y, s.vx, s.vy, s.air, s.phase, s.strokes, s.taken[0], s.holed[0]].join() === [o.tick, o.x, o.y, o.vx, o.vy, o.air, o.phase, o.strokes, o.taken[0], o.holed[0]].join();
      ok(s.phase === MG_ROLL && same(), `${level} ${holes[0]}: struck ${T} ticks after it was let go, as golfRev 6's on that tick`);
      let equal = true;
      while (s.phase === MG_ROLL && equal) {
        s = now.step(s, null);
        o = old.step(o, null);
        equal = same();
      }
      ok(equal, `${level} ${holes[0]}: the ball runs tick for tick as golfRev 6's`);
      strokes++;
    }
  console.log(`  - ${strokes} strokes struck ${T} ticks after they were let go, then tick for tick as golfRev 6's`);
}

// 2. Every hole at every level.
for (const level of MG_LEVEL_NAMES) {
  const i = MG_LEVEL_NAMES.indexOf(level);
  const n = Math.max(...bank.map((s) => s.length));
  for (let k = 0; k < n; k++) {
    const row = bank.map((s) => s[k % s.length]!);
    const p = puzzleOf(row.map((e) => e.id), level);
    const { raw, played } = rawV7(p, level, w);
    const run = replayMinigolfPuzzle(p, raw);
    const s = run.state;
    row.forEach((e, h) => {
      ok(s.holed[h] === 1 && s.taken[h]! <= p.pars![h]! && s.taken[h] === e.best[i], `${level} hole ${e.id}: holed in its proved ${e.best[i]} strokes, par ${p.pars![h]} (took ${s.taken[h]})`);
      ok((played.holeTicks[h] ?? 0) <= witnessTicksV7(w, e.id, level), `${level} hole ${e.id}: ${played.holeTicks[h]} ticks, inside its worst time ${witnessTicksV7(w, e.id, level)}`);
    });
    ok(!run.flagged && run.score === 200, `${level} course ${k}: exactly 200 through the server replay (got ${run.score})`);
    const pauses = played.events.map((e, q) => (q ? e.t - played.events[q - 1]!.t : e.t));
    ok(pauses.every((d) => d >= HUMAN_PAUSE), `${level} course ${k}: a person's pause before every stroke`);
  }
  const slowest = bank.reduce((a, s) => a + Math.max(...s.map((e) => witnessTicksV7(w, e.id, level))), 0);
  ok(slowest <= MINIGOLF_RUN_TICKS_V3, `${level}: the slowest hole of every slot together fit the 90 s (${(slowest / 60).toFixed(1)} s)`);
  console.log(`  - ${level}: ${n} courses cover all ${bank.flat().length} holes, every one at 200; the slowest possible course takes ${(slowest / 60).toFixed(1)} s of 90`);
}

// 3. The deal (rooms deal golfRev 8 since 2 Jan 2027: the same holes and pars on its own points).
setDealPin("arcadePreDifficulty", true);
ok(MINIGOLF_STD_SPEC_V7.rev === MINIGOLF_REV_CLUB && MINIGOLF_STD_SPEC_V7.parts.map((p) => `${p.key}:${p.max}`).join() === "core:120,par:80", "two parts: Holes 120 and Par 80");
for (const [i, level] of MG_LEVEL_NAMES.entries()) {
  let at200 = 0;
  for (let n = 0; n < 60; n++) {
    const p = withSeededRandom(9100 + i * 1000 + n, () => generateMinigolf(level));
    const rows = p.holes!.map((id, h) => bank[h]!.find((e) => e.id === id));
    ok(p.golfRev === MINIGOLF_REV_CLUB && rows.every((e, h) => !!e && parOf(e.id, level) === p.pars![h]) && (level === "normal" ? !("level" in p) : p.level === level), `${level} deal ${n}: golfRev 7, one bank hole a slot and its par`);
    if (level === "normal") ok(rows.reduce((m, e) => m | (e?.f ?? 0), 0) === MG_V6_ALL_FEATURES, `normal deal ${n}: every surface, obstacle and shortcut`);
    const run = replayMinigolfPuzzle(p, rawV7(p, level, w).raw);
    ok(!run.flagged && run.score === 200, `${level} deal ${n}: exactly 200 through the server replay (got ${run.score})`);
    if (run.score === 200) at200++;
    setDealPin("minigolfPreClub", true);
    const was = withSeededRandom(9100 + i * 1000 + n, () => generateMinigolf(level));
    setDealPin("minigolfPreClub", false);
    ok(was.golfRev === MINIGOLF_REV_AGREED && was.holes!.join() === p.holes!.join() && was.pars!.every((par, h) => par === rows[h]!.pars[i]), `${level} deal ${n}: pinned minigolfPreClub, golfRev 6's same five holes on its own pars`);
  }
  console.log(`  - ${level}: ${at200} of 60 deals at 200`);
}

// 4. The changed pars.
{
  const runs = JSON.parse(readFileSync(PARS_FIXTURE_V7, "utf8")) as { first: Record<string, number[]>; wide: Record<string, { before: number[]; after: number[] }> };
  ok(Object.keys(runs.first).join() === millKeys().join(), "every windmill hole and level was played again");
  for (const [key, par] of Object.entries(MINIGOLF_PARS_V7)) {
    const [id, level] = key.split(":") as [string, MgLevel];
    const i = MG_LEVEL_NAMES.indexOf(level);
    const e = bank.flat().find((x) => x.id === Number(id))!;
    const wide = runs.wide[key];
    ok(hasMill(e.id, level) && par !== e.pars[i] && par >= e.best[i]! && par <= 6, `${key}: a windmill hole, its new par ${par} never below the proved ${e.best[i]}`);
    ok(!!wide && parOfRuns(wide.after, WIDE_RUNS, e.best[i]!) === par && parOfRuns(wide.before, WIDE_RUNS, e.best[i]!) !== par, `${key}: the runs behind it give golfRev 7 par ${par} and golfRev 6 another`);
    console.log(`  - par changed: hole ${id} at ${level}, ${e.pars[i]} → ${par}`);
  }
}

// 5. The buzzer.
{
  let resolved = 0;
  let onTheWay = 0;
  for (const level of MG_LEVEL_NAMES)
    for (let k = 0; k < 18; k++) {
      const holes = bank.map((s) => s[(k * 7) % s.length]!.id);
      const g = minigolfGameFor(holes.map((id) => parOf(id, level)), MINIGOLF_REV_CLUB, { holes, level });
      const [kind, a, b, c] = w[`${holes[0]}:${level}`]!.shots.at(-1)!;
      const play = (at: number) => {
        let s: MinigolfState = { ...g.init(1), tick: at - 1 };
        s = g.step(s, { t: at, k: kind, a, b, c, d: 0 });
        while (!g.isOver(s) && (s.phase === MG_ROLL || s.phase === MG_SWING)) s = g.step(s, null);
        return s;
      };
      for (const before of [40, 3]) {
        const late = play(MINIGOLF_RUN_TICKS_V3 - before);
        const early = play(MINIGOLF_RUN_TICKS_V3 - before - 3072);
        if (late.tick !== MINIGOLF_RUN_TICKS_V3) continue;
        resolved++;
        if (before < T) onTheWay++;
        ok(late.over === 1 && late.x === early.x && late.y === early.y && late.holed[0] === early.holed[0] && late.strokes === early.strokes && late.strokes === 1 + late.waters, `${level} hole ${holes[0]}, let go ${before} ticks before the buzzer: it ends where it would have, once`);
        ok(g.step(late, { t: late.tick + 1, k: MG_INPUT_PUTT, a: 0, b: -4000, c: 500, d: 0 }) === late, "nothing is played after the buzzer");
      }
    }
  ok(resolved >= 60 && onTheWay >= 60, `the buzzer fell on ${resolved} strokes, ${onTheWay} with the club still on its way down`);
}

// 6. The club shown.
{
  const holes = bank.map((s) => s[0]!.id);
  const g = minigolfGameFor(holes.map((id) => parOf(id, "normal")), MINIGOLF_REV_CLUB, { holes });
  for (const k of [MG_INPUT_PUTT, MG_INPUT_CHIP])
    for (const c of [200, 600, MG_POWER_MAX]) {
      let s = g.init(1);
      while (s.tick < 200) s = g.step(s, null);
      const chip = k === MG_INPUT_CHIP;
      const pull = { dx: 0, dy: -1, power: c / MG_POWER_MAX, chip };
      const rest = golfClubPose(s, null, chip)!;
      const drawn = golfClubPose(s, pull, chip)!;
      ok(rest.back === GOLF_CLUB.rest && drawn.back > rest.back && drawn.chip === chip && drawn.dy === -1, `${chip ? "wedge" : "putter"} ${c}: it draws back with the pull`);
      s = g.step(s, { t: s.tick + 1, k, a: 0, b: -4000, c, d: 0 });
      let last = drawn.back + 0.001;
      let falls = true;
      while (s.phase === MG_SWING) {
        const p = golfClubPose(s, null, chip)!;
        falls &&= p.back > 0 && p.back < last && p.chip === chip;
        last = p.back;
        s = g.step(s, null);
      }
      const hit = golfClubPose(s, null, chip)!;
      ok(falls, `${chip ? "wedge" : "putter"} ${c}: it comes down every tick and is never past the ball before the strike`);
      ok(s.phase === MG_ROLL && Math.abs(hit.back) < 0.001 && hit.lift < 0.001, `${chip ? "wedge" : "putter"} ${c}: its face is on the ball's edge exactly on the strike tick`);
      let through = 0;
      let shown = 0;
      for (let q = 0; q < 60; q++) {
        s = g.step(s, null);
        const p = golfClubPose(s, null, chip);
        if (!p || s.phase === MG_AIM) break;
        through = Math.min(through, p.back);
        shown++;
      }
      ok(through < -2 && shown > 0 && shown < GOLF_CLUB.followTicks + GOLF_CLUB.awayTicks, `${chip ? "wedge" : "putter"} ${c}: it follows through (${(-through).toFixed(1)} px) and is gone`);
    }
  const old = minigolfGameFor(holes.map((id) => parOf(id, "normal")), MINIGOLF_REV_AGREED, { holes });
  ok(golfClubPose(old.init(1), null, false) === null && mgStrokeLimit(MINIGOLF_REV_CLUB, 3, "easy") === 7, "golfRev 6 shows no such club; the stroke limits are golfRev 6's");
}

console.log(
  failures.length
    ? `FAIL minigolf-v7-check: ${failures.length} of ${checks} checks failed`
    : `PASS minigolf-v7-check: ${checks} checks — the club strikes ${T} ticks after the stroke is let go, then golfRev 6 tick for tick; every bank hole and every deal at 200 through the server replay; the changed pars, the buzzer, the club shown, the pin`,
);
if (failures.length) process.exit(1);
