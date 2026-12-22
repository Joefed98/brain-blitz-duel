/**
 * Vertigo's tilt steering (22 Dec 2026; no browser; docs/arcade-standard/vertigo.md "Controls"): input only, no stamp.
 *
 *  1. The mapping (vertigoSteer.ts): straight and the dead zone steer nowhere, the full tilt steers fully and holds
 *     beyond, a line between, the same both ways; no reading is straight; turned with the screen, by the same helper
 *     Downhill reads its tilt with.
 *  2. The input: every tilt from −180° to 180° is a whole number inside the sim's own steering range.
 *  3. The replay: at every level on dealt courses, a run steered by a swaying phone (with hops and boosts) holds only the
 *     sim's one input kind, nothing in it is repaired, and the server's replay ends in the phone's own state and score;
 *     the reference racer, its steering held to what a tilt can send, still goes through the gate.
 *  4. The wiring: the sim and the server's replay never read the tilt; the stage puts it into the strip's own queue.
 *
 *   bun scripts/vertigo-tilt-check.ts
 */
import { readFileSync } from "node:fs";
import { screenTiltDeg as downhillTiltDeg } from "../src/lib/arcade/downhillTilt";
import { checkInputEvents, inputAt, recordInput, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import { screenTiltDeg } from "../src/lib/arcade/tiltSensor";
import { VG_CHECKPOINT_INTERVAL, VG_INPUT, VG_LAT, VG_LEVEL_ORDER, VG_STEER_MAX, vertigoGameFor, vgCheckpoint, type VgCheckpoint, type VgLevel, type VgState } from "../src/lib/arcade/vertigo";
import { vgRaceRun } from "../src/lib/arcade/vertigoRaceLine";
import { VG_TILT_DEAD_DEG, VG_TILT_FULL_DEG, VG_TILT_STEP, vgTiltSteer } from "../src/lib/arcade/vertigoSteer";
import { encodeVertigoRun, replayVertigoRun } from "../src/lib/duel/vertigo";
import { VERTIGO_V2_DEAL } from "../src/lib/duel/vertigoDealV2.server";

const failures: string[] = [];
let passes = 0;
function ok(cond: boolean, label: string): void {
  if (cond) passes++;
  else failures.push(label);
}

/* 1. The mapping. */
{
  ok(vgTiltSteer(0) === 0 && vgTiltSteer(VG_TILT_DEAD_DEG) === 0 && vgTiltSteer(-VG_TILT_DEAD_DEG) === 0, "tilt: straight and the dead zone steer nowhere");
  ok(vgTiltSteer(VG_TILT_FULL_DEG) === VG_TILT_STEP && vgTiltSteer(-60) === -VG_TILT_STEP, "tilt: the full steer at the full tilt, held beyond");
  const mid = (VG_TILT_DEAD_DEG + VG_TILT_FULL_DEG) / 2;
  ok(vgTiltSteer(mid) === Math.round(VG_TILT_STEP / 2) && vgTiltSteer(-mid) === -vgTiltSteer(mid), "tilt: half way between is half the steer, the same both ways");
  ok([Number.NaN, Infinity, -Infinity].every((v) => vgTiltSteer(v) === 0), "tilt: no reading steers nowhere");
  ok(screenTiltDeg === downhillTiltDeg, "tilt: Downhill's own reading of the screen's turn");
  ok(VG_TILT_STEP > 0 && VG_TILT_STEP <= VG_LAT, "tilt: the target never runs ahead of the Dart's own sideways step");
}

/* 2. The input. */
{
  let whole = true;
  let rising = true;
  let last = -Infinity;
  for (let d = -1800; d <= 1800; d++) {
    const a = vgTiltSteer(d / 10);
    whole &&= Number.isInteger(a) && !Object.is(a, -0) && Math.abs(a) <= VG_STEER_MAX;
    rising &&= a >= last;
    last = a;
  }
  ok(whole, "input: every tilt is a whole number inside the steering range");
  ok(rising, "input: a further tilt never steers less");
}

/** Plays a run as the stage does: `ask` for each tick's input, recorded in the ranges, stepped from the log. */
function play(seed: number, level: VgLevel, ask: (s: VgState) => { a: number; b: number; c: number }) {
  const game = vertigoGameFor(level, 2);
  const events: ArcadeInputEvent[] = [];
  const checkpoints: VgCheckpoint[] = [];
  let s = game.init(seed);
  while (!game.isOver(s)) {
    const p = ask(s);
    if (p.a || p.b || p.c) recordInput(events, { t: s.tick + 1, k: VG_INPUT, ...p, d: 0 }, game.inputRanges);
    s = game.step(s, inputAt(events, s.tick + 1));
    if (s.tick % VG_CHECKPOINT_INTERVAL === 0) checkpoints.push(vgCheckpoint(s));
  }
  const score = game.score(s);
  const raw = encodeVertigoRun({ seed, claimedScore: score, events, endTick: s.tick, checkpoints });
  return { game, events, state: s, score, server: replayVertigoRun(seed, raw, 2, level) };
}

/* 3. The replay. */
for (const level of VG_LEVEL_ORDER) {
  for (const seed of VERTIGO_V2_DEAL[level].slice(0, 6)) {
    const at = `${level} ${seed}`;
    const sway = play(seed, level, (s) => ({
      a: vgTiltSteer(Math.sin((s.tick + seed) / 37) * 14 + Math.sin(s.tick / 9) * 5),
      b: s.tick % 97 === 0 ? 1 : 0,
      c: s.tick % 211 === 0 ? 1 : 0,
    }));
    const seen = checkInputEvents(sway.events, sway.game.runTicks!, sway.game.inputRanges!);
    ok(sway.events.length > 300 && sway.events.every((e) => e.k === VG_INPUT) && JSON.stringify(seen.events) === JSON.stringify(sway.events), `replay: ${at}: a tilted log is the one input kind, nothing repaired`);
    ok(!sway.server.flagged && sway.server.score === sway.score && JSON.stringify(sway.server.state) === JSON.stringify(sway.state), `replay: ${at}: the server's replay of a tilted run is the phone's own`);

    // The reference racer's target, chased no faster than a full tilt moves it.
    const wish = new Map(vgRaceRun(seed, level).events.map((e) => [e.t, e]));
    let owed = 0;
    const lean = play(seed, level, (s) => {
      const e = wish.get(s.tick + 1);
      owed += e?.a ?? 0;
      const a = Math.max(-VG_TILT_STEP, Math.min(VG_TILT_STEP, owed));
      owed -= a;
      return { a, b: e?.b ?? 0, c: e?.c ?? 0 };
    });
    ok(!lean.server.flagged && lean.server.finished, `replay: ${at}: the reference racer at a tilt's pace goes through the gate`);
    if (process.argv.includes("--print")) console.log(`  ${at}: at a tilt's pace ${lean.server.score}, ${lean.server.falls} falls`);
  }
}

/* 4. The wiring. */
{
  const src = (f: string) => readFileSync(new URL(`../src/${f}`, import.meta.url), "utf8");
  ok(["lib/arcade/vertigo.ts", "lib/duel/vertigo.ts"].every((f) => !/vertigoSteer|tiltSensor|deviceorientation/i.test(src(f))), "wiring: the sim and the replay never read the tilt");
  ok(/pending\.current\.a \+= tilt\.steer\(\)/.test(src("puzzles/vertigo.tsx")), "wiring: the stage adds the tilt to the strip's own steering");
}

for (const f of failures) console.log(`FAIL ${f}`);
console.log(failures.length ? `FAIL vertigo-tilt-check: ${failures.length} of ${passes + failures.length} failed` : `PASS vertigo-tilt-check: ${passes} assertions (dead zone ${VG_TILT_DEAD_DEG}°, full steer at ${VG_TILT_FULL_DEG}°, ${VG_TILT_STEP} units a tick)`);
process.exit(failures.length ? 1 : 0);
