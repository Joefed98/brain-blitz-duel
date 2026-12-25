/**
 * Touchdown touchdownRev 2 (22 Dec 2026, the gameplay record; docs/arcade-standard/touchdown.md "touchdownRev 2"):
 *
 *  1. the deal: every seed of every level's list (touchdownDealV2.server.ts) scores exactly 200 through the server replay
 *     (the oracle's run: five perfect landings inside the fuel and time pars, at least TD2_PILOT_HOLD ticks between two
 *     inputs), and lands every pad after a crash on the first approach; rooms deal their level's list on touchdownRev 2;
 *  2. the courses: five pads a run, each flat and as wide as its level says, the spawn clear, Normal's hills and dips,
 *     Hard's stacks either side, Expert's towers; the wind and gusts in the level's range;
 *  3. the rules: nothing steadies the craft, one tank for the run, the refill (once a pad, capped, never the last), the
 *     grades and their limits, a crash's wait and return, a safe landing off the pad and lifting off again, the empty
 *     tank (a landing still counts and refills; a crash or a landing off the pad ends the run), the clock;
 *  4. replay: a phone's random log replays to the same state, the claimed score is ignored, a changed checkpoint is
 *     caught, the revision is part of the replay;
 *  5. the plain tables; the drawn pad inside 2 px of the pad's span.
 *
 *   bun scripts/touchdown2-check.ts
 */
import { readFileSync } from "node:fs";
import { inputAt, recordInput, rngStep, rngValue, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import {
  TD2_CRASH_TICKS, TD2_FALL, TD2_LEAN, TD2_SIDE, TD2_TANK, TD_CHECKPOINT_INTERVAL, TD_COL_PX, TD_COLS, TD_FP, TD_HOLD_TICKS, TD_INPUT, TD_INPUT_RANGES, TD_MAX_Q,
  TD_RUN_TICKS, TD_SLIDER_LEVEL, TD_SPAWN_Y, TD_TURN, TD_WORLD_H, TD_WORLD_W, TOUCHDOWN2_LEVELS, touchdownCellBox, touchdownCheckpoint, touchdownChecksum,
  touchdownCentreBands, touchdownCraftGrid, touchdownGameFor, touchdownGrade, touchdownGroundTop, touchdownInit, touchdownPad, touchdownPadSpan, touchdownScore, touchdownStep, type TouchdownState,
} from "../src/lib/arcade/touchdown";
import { touchdownPadArt } from "../src/lib/arcade/touchdown.renderer";
import { AMBER, DIAL_ZONES, GREEN, padZone, PX, RED, type DialKind } from "../src/lib/arcade/touchdownArt.renderer";
import { touchdownDials, touchdownGroundCut, touchdownMoonView } from "../src/lib/arcade/touchdownMoon.renderer";
import { decodeTouchdownRun, encodeTouchdownRun, replayTouchdownRun, touchdownDealOf } from "../src/lib/duel/touchdown";
import { generateTouchdown } from "../src/lib/duel/touchdown.server";
import { TOUCHDOWN2_DEALS, touchdown2DealSeed } from "../src/lib/duel/touchdownDealV2.server";
import { TOUCHDOWN2_LEVELS_PLAIN, TOUCHDOWN2_NORMAL_PLAIN } from "../src/lib/levels/touchdownLevels.data";
import { LEVELS, type Level } from "../src/lib/levels/levels";
import { TD2_PILOT_HOLD, touchdown2OracleRun, touchdown2RecoveryRun } from "./touchdown2-oracle";

const DEAL_SIZE = 120;
const PILOTS_FILE = "scripts/fixtures/touchdown2-pilots.json";
let checks = 0;
const failures: string[] = [];
function ok(cond: boolean, label: string): void {
  checks++;
  if (!cond) failures.push(label);
}
const ev = (t: number, a: number, b: number): ArcadeInputEvent => ({ t, k: TD_INPUT, a, b, c: 0, d: 0 });
/** Steps `s` with (turn, thrust) on its next tick, then `n - 1` ticks with none. */
function run(s: TouchdownState, a: number | null, b = 0, n = 1): TouchdownState {
  let out = touchdownStep(s, a === null ? null : ev(s.tick + 1, a, b));
  for (let i = 1; i < n && !out.ended; i++) out = touchdownStep(out, null);
  return out;
}
const L = TD_SLIDER_LEVEL;
/** A speed (1/4096 px a tick) of `tenths` on the readout. */
const speed = (tenths: number) => Math.floor((tenths * 4096) / 30);
/** A calm pad with the craft `dx` px off its middle, its feet just over the ground there, at these speeds and lean. */
function poised(level: Level, o: { fall?: number; side?: number; lean?: number; dx?: number; padY?: number } = {}): TouchdownState {
  const s0 = touchdownInit(11, level, 2);
  const deal = { ...s0.deal, wind: 0, gusts: [] };
  const span = touchdownPadSpan(deal, 0);
  const lean = o.lean ?? 0;
  const x = Math.round(((span.l + span.r) / 2 + (o.dx ?? 0)) * TD_FP);
  let low = -Infinity;
  for (const c of touchdownCraftGrid(lean)) low = Math.max(low, touchdownCellBox(x, 0, c).b);
  return { ...s0, deal, wind: 0, x, y: (o.padY ?? deal.padY) * TD_FP - low - 20, vx: speed(o.side ?? 0), vy: speed(o.fall ?? 5) - 2 * s0.lv.grav, ang: lean, acted: 1 };
}
const land = (level: Level, o: Parameters<typeof poised>[1]) => run(poised(level, o), null, 0, 3);

/* 1. The deal. */
const pilots = JSON.parse(readFileSync(PILOTS_FILE, "utf8")) as Record<Level, number[][]>;
for (const level of LEVELS) {
  const list = TOUCHDOWN2_DEALS[level];
  ok(list.length === DEAL_SIZE && new Set(list).size === list.length, `${level}: ${DEAL_SIZE} distinct deal seeds (${list.length})`);
  let [last, burnt] = [0, 0];
  list.forEach((seed, i) => {
    const o = touchdown2OracleRun(seed, level, pilots[level][i]);
    last = Math.max(last, o.result.state.tick);
    burnt = Math.max(burnt, o.result.state.used);
    ok(o.result.score === 200 && !o.result.flagged && o.result.landedAll, `${level} deal seed ${seed}: the oracle's run scores ${o.result.score} through the server replay${o.result.flagged ? " (flagged)" : ""}`);
    ok(o.events.every((e, j) => j === 0 || e.t - o.events[j - 1]!.t >= TD2_PILOT_HOLD), `${level} deal seed ${seed}: at least ${TD2_PILOT_HOLD} ticks between two inputs`);
    const again = touchdown2RecoveryRun(seed, level, o);
    ok(again.landedAll && again.crashes === 1 && !again.flagged, `${level} deal seed ${seed}: every pad landed after a crash on the first approach (${again.landed}, ${again.crashes})`);
  });
  console.log(`  ${level}: ${list.length} deal seeds, every one 200 through the server replay; the slowest ${(last / 60).toFixed(1)} s, the most fuel ${Math.round((burnt * 100) / TD2_TANK)}% of a tank`);
  for (const room of [0, 1, 7, 12345, 0x7fffffff, -5]) {
    const d = generateTouchdown(room, level);
    ok(d.touchdownRev === 2 && d.seed === touchdown2DealSeed(room, level) && list.includes(d.seed), `${level}: room seed ${room} deals one of the level's proved seeds on touchdownRev 2`);
    ok(level === "normal" ? d.level === undefined : d.level === level, `${level}: the level is stored only off Normal`);
    ok(touchdownDealOf(d) !== null && touchdownDealOf({ ...d, touchdownRev: 3 }) === null, `${level}: a stored rev 2 puzzle is read, an unknown revision is not`);
  }
}

/* 2. The courses. */
for (const level of LEVELS) {
  const lv = TOUCHDOWN2_LEVELS[level];
  ok(lv.pads === 5 && lv.grav === TOUCHDOWN2_LEVELS.normal.grav && lv.thrust === TOUCHDOWN2_LEVELS.normal.thrust && lv.tank === TD2_TANK, `${level}: five pads, the same gravity, thrust and tank`);
  const heights = new Set<number>();
  for (const seed of TOUCHDOWN2_DEALS[level].slice(0, 40)) {
    for (let k = 0; k < lv.pads; k++) {
      const p = touchdownPad(seed, level, k, 2);
      const tag = `${level} seed ${seed} pad ${k + 1}`;
      const c0 = p.padL / TD_COL_PX;
      heights.add(p.padY);
      ok(p.padR - p.padL === lv.padCols * TD_COL_PX && p.padL >= 0 && p.padR <= TD_WORLD_W && !p.deck && !p.slide, `${tag}: the pad is the level's width, inside the world, and stands still`);
      ok(p.ground.length === TD_COLS && p.ground.every((g) => g > TD_SPAWN_Y + 60 && g < TD_WORLD_H), `${tag}: the ground is well below the spawn`);
      ok(p.ground.slice(c0, c0 + lv.padCols).every((g) => g === p.padY), `${tag}: the pad is flat ground at its top`);
      if (level === "hard") {
        const over = p.ground.map((g, c) => (g < p.padY - 40 ? c : -1)).filter((c) => c >= 0);
        ok(over.some((c) => c < c0) && over.some((c) => c >= c0 + lv.padCols) && over.every((c) => c < c0 - 1 || c > c0 + lv.padCols), `${tag}: a rock stack either side, clear of the pad`);
      }
      if (level === "expert") {
        ok(p.ground[c0 - 1]! - p.padY >= 60 && p.ground[c0 + lv.padCols]! - p.padY >= 60, `${tag}: the pad stands on a tower`);
      }
      const mag = Math.abs(p.wind);
      ok(lv.windMax === 0 ? p.wind === 0 : mag >= lv.windMin && mag <= lv.windMax, `${tag}: the wind is in the level's range (${p.wind})`);
      ok(p.gusts.length >= lv.gustMin && p.gusts.length <= lv.gustMax && p.gusts.every((g) => g.start >= 60), `${tag}: ${lv.gustMin} … ${lv.gustMax} gusts, none in the first second`);
    }
  }
  ok(level === "easy" ? heights.size === 1 : heights.size > 5, `${level}: ${level === "easy" ? "every pad at one height" : "pads at different heights"} (${heights.size})`);
}

/* 3. The rules. */
{
  const s0 = { ...touchdownInit(11, "normal", 2), wind: 0, vx: 0 };
  s0.deal = { ...s0.deal, wind: 0, gusts: [] };
  const lv = s0.lv;
  // Nothing steadies the craft.
  const turned = run(s0, 8, 0, 20);
  ok(turned.ang === 20 * TD_TURN, `held right, the craft turns right at a fixed rate (${turned.ang})`);
  const kept = run(turned, L, 0, 40);
  ok(kept.ang === turned.ang, `let go, it keeps its lean (${kept.ang})`);
  ok(run(kept, 0, 0, 30).ang === turned.ang - 30 * TD_TURN, "held left, it turns back the other way");
  ok(run(s0, 5, 0, 200).ang === TD_MAX_Q && run(s0, 0, 0, 200).ang === -TD_MAX_Q, "any place right of the middle turns right, to the most lean and no further");
  const fell = run(s0, null, 0, 60);
  ok(fell.vy === s0.vy + 60 * lv.grav, "with no thrust nothing slows the fall");
  // One tank for the run.
  const burnt = run(s0, L, 1, 50);
  ok(burnt.fuel === lv.tank - 50 && burnt.used === 50, "thrust burns the tank, and the run counts it");
  const soft = land("normal", { fall: 5 });
  ok(soft.landings.length === 1 && soft.phase === 1 && touchdownGrade(soft.landings[0]!) === 2, `slow, level and central is perfect (${soft.landings[0]?.grades})`);
  const low = run({ ...poised("normal"), fuel: 300 }, null, 0, 3);
  ok(low.fuel === 300 + (lv.tank * lv.refillPct!) / 100 && low.refill === (lv.tank * lv.refillPct!) / 100, `a landed pad puts ${lv.refillPct}% of the tank back (${low.fuel})`);
  ok(soft.fuel === lv.tank && soft.refill === 0, "never past a full tank");
  const next = run(low, null, 0, TD_HOLD_TICKS + 1);
  ok(next.pad === 1 && next.phase === 0 && next.fuel === low.fuel && next.landings.length === 1, "the next approach starts with the fuel that is left: the pad pays once");
  const last = run({ ...poised("normal"), fuel: 300, landings: Array.from({ length: 4 }, () => soft.landings[0]!) }, null, 0, 3);
  ok(last.ended === 1 && last.fuel === 300 && last.refill === 0, "the last pad ends the run and puts nothing back");
  // The grades and the limits.
  const at = (o: Parameters<typeof poised>[1]) => land("easy", o).landings[0]?.grades?.join("") ?? "none";
  ok(at({ fall: TD2_FALL[0] - 0.2 }) === "2222" && at({ fall: TD2_FALL[0] + 0.5 }) === "2221" && at({ fall: TD2_FALL[1] + 0.5 }) === "2220" && at({ fall: TD2_FALL[2] + 1 }) === "none", "the fall speed: perfect, good, rough, crash");
  ok(at({ side: TD2_SIDE[0] - 0.2 }) === "2222" && at({ side: -TD2_SIDE[0] - 0.5 }) === "2212" && at({ side: TD2_SIDE[1] + 0.5 }) === "2202" && at({ side: TD2_SIDE[2] + 1 }) === "none", "the sideways speed: perfect, good, rough, crash, either way");
  ok(at({ lean: TD2_LEAN[0] }) === "2222" && at({ lean: -TD2_LEAN[0] - 1 }) === "2122" && at({ lean: TD2_LEAN[1] + 1 }) === "2022" && at({ lean: TD2_LEAN[2] + 1 }) === "none", "the lean: perfect, good, rough, crash, either way");
  ok(at({ dx: 15 }) === "2222" && at({ dx: 30 }) === "1222" && at({ dx: 56 }) === "0222", `the centring: the gold, green and amber bands (${at({ dx: 15 })} ${at({ dx: 30 })} ${at({ dx: 56 })})`);
  ok(touchdownGrade(land("easy", { fall: 13, dx: 30 }).landings[0]!) === 0, "a landing is as good as its worst part");
  // A crash: the wait, then the same approach with the fuel left and no refill.
  const hard = land("normal", { fall: 25 });
  ok(hard.phase === 3 && hard.ended === 0 && hard.crashes === 1 && hard.landings.length === 0, "too fast is a crash, and the run goes on");
  const wait = run(hard, L, 1, TD2_CRASH_TICKS - 5);
  ok(wait.phase === 3 && wait.fuel === hard.fuel && wait.used === hard.used, "nothing flies or burns during the wait");
  const again = run({ ...hard, fuel: 500 }, null, 0, TD2_CRASH_TICKS + 1);
  ok(again.phase === 0 && again.pad === 0 && again.fuel === 500 && again.y < 130 * TD_FP && again.ang === 0, `the approach starts again with the fuel left (${again.fuel})`);
  ok(JSON.stringify(again.deal) === JSON.stringify(touchdownPad(11, "normal", 0, 2)), "on the same pad, wind and gusts");
  // Off the pad: safe, worth nothing, and it lifts off again.
  const flat = poised("easy", { fall: 5 });
  flat.deal = { ...flat.deal, padL: 24, padR: 24 + 14 * TD_COL_PX, ground: flat.deal.ground.map(() => flat.deal.padY) };
  const offPad: TouchdownState = { ...flat, x: 320 * TD_FP };
  const rest = run(offPad, null, 0, 4);
  ok(rest.phase === 2 && rest.landings.length === 0 && rest.ended === 0 && touchdownScore(rest) === 1, `slow and level on open ground is safe and earns nothing (phase ${rest.phase})`);
  ok(run(rest, null, 0, 120).y === rest.y, "it stays down with no thrust");
  const up = run(rest, L, 1, 60);
  ok(up.phase === 0 && up.y < rest.y - 5 * TD_FP, "thrust lifts it off again");
  const straddle = run({ ...flat, x: (flat.deal.padR - 6) * TD_FP }, null, 0, 4);
  ok(straddle.phase === 2 && straddle.landings.length === 0, "one foot off the pad's edge is not a landing");
  const cliff = { ...flat, x: (flat.deal.padR - 6) * TD_FP, deal: { ...flat.deal, ground: flat.deal.ground.map((g, c) => (c * TD_COL_PX >= flat.deal.padR ? g + 60 : g)) } };
  ok(run(cliff, null, 0, 4).phase === 3, "one foot over a drop is a crash");
  // The empty tank.
  const glide = run({ ...poised("normal"), fuel: 0, dry: 1 }, null, 0, 3);
  ok(glide.landings.length === 1 && glide.ended === 0 && glide.fuel === (lv.tank * lv.refillPct!) / 100 && glide.dry === 0, "a landing on an empty tank counts and refills");
  const stranded = run({ ...offPad, fuel: 0, dry: 1 }, null, 0, 4);
  ok(stranded.ended === 2 && stranded.why === 2, "down off the pad with an empty tank ends the run");
  const wrecked = run({ ...poised("normal", { fall: 25 }), fuel: 0, dry: 1 }, null, 0, 3);
  ok(wrecked.ended === 2 && wrecked.why === 2, "a crash with an empty tank ends the run");
  const dry = run({ ...s0, fuel: 3 }, L, 1, 5);
  ok(dry.fuel === 0 && dry.dry === 1 && dry.burning === 0 && dry.ended === 0, "running dry stops the burn, not the run");
  // The clock, from every phase.
  for (const [name, s] of [["flying", s0], ["crashed", hard], ["down", rest], ["landed", soft]] as const) {
    const late = run({ ...s, tick: TD_RUN_TICKS - 2, holdEnd: TD_RUN_TICKS + 50 }, null, 0, 4);
    ok(late.ended === 2 && late.why === 3 && late.tick === TD_RUN_TICKS, `the clock ends the run at 75 s while ${name} (${late.ended}/${late.why})`);
  }
  ok(touchdownGroundTop(s0.deal, 0) > 0, "the ground is read by column");
}

/* 4. Replay. */
for (const level of ["hard", "expert"] as const) {
  const game = touchdownGameFor(level, 2);
  for (const seed of [3, 99, 2024]) {
    let s = game.init(seed);
    const events: ArcadeInputEvent[] = [];
    const checkpoints = [];
    let rng = seed | 1;
    for (let t = 1; t <= 4500 && !game.isOver(s); t++) {
      rng = rngStep(rng);
      const v = rngValue(rng);
      if (v % 9 === 0) recordInput(events, ev(t, [0, 4, 8][(v >> 8) % 3]!, s.vy > 700 ? 1 : 0), TD_INPUT_RANGES);
      s = game.step(s, inputAt(events, t));
      if (s.tick % TD_CHECKPOINT_INTERVAL === 0) checkpoints.push(touchdownCheckpoint(s));
    }
    const raw = encodeTouchdownRun({ seed, claimedScore: game.score(s), events, endTick: s.tick, checkpoints });
    const r1 = replayTouchdownRun(seed, raw, level, undefined, 2);
    ok(touchdownChecksum(r1.state) === touchdownChecksum(s) && r1.score === game.score(s) && !r1.flagged, `${level} seed ${seed}: the server's replay ends in the phone's state, score ${r1.score}, ${r1.crashes} crashes`);
    const lie = encodeTouchdownRun({ seed, claimedScore: 200, events, endTick: s.tick, checkpoints });
    ok(decodeTouchdownRun(lie).claimedScore === 200 && replayTouchdownRun(seed, lie, level, undefined, 2).score === r1.score, `${level} seed ${seed}: the claimed score is ignored`);
    ok(touchdownChecksum(replayTouchdownRun(seed, raw, level).state) !== touchdownChecksum(s), `${level} seed ${seed}: the revision is part of the replay`);
    const bad = checkpoints.map((c, i) => (i === 0 ? { ...c, checksum: c.checksum ^ 1 } : c));
    ok(replayTouchdownRun(seed, encodeTouchdownRun({ seed, claimedScore: 0, events, endTick: s.tick, checkpoints: bad }), level, undefined, 2).flagged, `${level} seed ${seed}: a changed checkpoint is flagged`);
  }
}

/* 5. The tables and the art. */
{
  const plain = { ...TOUCHDOWN2_LEVELS_PLAIN, normal: TOUCHDOWN2_NORMAL_PLAIN } as Record<Level, object>;
  const sorted = (o: object) => JSON.stringify(Object.entries(o).sort(([a], [b]) => (a < b ? -1 : 1)));
  for (const level of LEVELS) {
    ok(sorted(plain[level]) === sorted(TOUCHDOWN2_LEVELS[level]), `${level}: the Games page's table is the sim's`);
    for (let k = 0; k < 5; k++) {
      const p = touchdownPad(4242, level, k, 2);
      const d = touchdownPadArt(p, 0);
      ok(Math.abs(d.l - p.padL) <= 2 && Math.abs(d.r - p.padR) <= 2 && Math.abs(d.top - p.padY) <= 2, `${level} pad ${k + 1}: the drawn pad sits within 2 px of the pad`);
    }
  }
}

/* 6. The signed December 2026 look (touchdownMoon.renderer.ts): what it draws against what the sim collides. */
for (const size of [{ width: 390, height: 776, foot: 16 }, { width: 375, height: 599, foot: 16 }, { width: 1024, height: 700, foot: 16 }]) {
  const v = touchdownMoonView(size, false);
  let off = 0;
  let deck = 0;
  let zones = 0;
  for (const level of LEVELS) {
    for (const seed of TOUCHDOWN2_DEALS[level].slice(0, 6)) {
      for (let k = 0; k < 5; k++) {
        const p = touchdownPad(seed, level, k, 2);
        const cut = touchdownGroundCut(p, v);
        cut.top.forEach((row, i) => {
          // Both edges of the art's column: at a step it may stand over either of the two ground columns it touches.
          const [a, b] = [i * PX, (i + 1) * PX].map((x) => touchdownGroundTop(p, Math.floor((x - v.x0) / TD_COL_PX)));
          off = Math.max(off, Math.min(Math.abs(row * PX - v.off - a!), Math.abs(row * PX - v.off - b!)));
        });
        deck = Math.max(deck, Math.abs(cut.padL * PX - v.x0 - p.padL), Math.abs(cut.padR * PX - v.x0 - p.padR), Math.abs(cut.padTop * PX - v.off - p.padY));
        const w = p.padR - p.padL;
        const b = touchdownCentreBands(w);
        for (let x = 0.5; x < w / 2; x += 1) if (padZone(w, x / w) !== (x < b.gold ? 2 : x < b.green ? 1 : 0)) zones += 1;
      }
    }
  }
  ok(off <= 2 && deck <= 2 && zones === 0, `${size.width}×${size.height}: the signed look's ground (${off.toFixed(2)} px), deck (${deck.toFixed(2)} px) and landing zones (${zones} off) are the sim's`);
}
{
  // A needle is in the green exactly while a landing that fast would still be good, and in the red once it would crash.
  const colour = (kind: DialKind, at: number) => DIAL_ZONES[kind].find(([a, b]) => at >= a && at <= b)![2];
  let wrong = 0;
  for (let t = 0; t <= 24; t += 0.5) {
    const want = (lim: readonly [number, number, number]) => (t < lim[1] ? GREEN : t > lim[1] && t < lim[2] ? AMBER : t > lim[2] ? RED : null);
    const dials = touchdownDials({ vx: Math.round((t * 4096) / 30), vy: Math.round((t * 4096) / 30), ang: 0 });
    const back = touchdownDials({ vx: -Math.round((t * 4096) / 30), vy: 0, ang: 0 });
    for (const [got, w] of [[colour("down", dials.down), want(TD2_FALL)], [colour("side", dials.side), want(TD2_SIDE)], [colour("side", back.side), want(TD2_SIDE)]] as const) if (w && got !== w) wrong += 1;
  }
  for (let q = -120; q <= 120; q++) {
    const a = Math.abs(q);
    const w = a < TD2_LEAN[1] ? GREEN : a > TD2_LEAN[1] && a < TD2_LEAN[2] ? AMBER : a > TD2_LEAN[2] ? RED : null;
    if (w && colour("tilt", touchdownDials({ vx: 0, vy: 0, ang: q }).tilt) !== w) wrong += 1;
  }
  ok(wrong === 0, `the three dials turn colour at the landing's own limits (${wrong} readings off)`);
}

if (failures.length) {
  for (const f of failures.slice(0, 40)) console.log(`  - ${f}`);
  console.log(`FAIL touchdown2-check: ${failures.length} of ${checks} checks failed`);
  process.exit(1);
}
console.log(`PASS touchdown2-check: ${checks} checks`);
