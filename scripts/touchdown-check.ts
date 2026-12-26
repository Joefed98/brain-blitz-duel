/**
 * Touchdown (touchdownRev 1, Retro, Dec 2026; docs/arcade-standard/touchdown.md):
 *
 *  1. the deal: every seed of every level's list (touchdownDeal.server.ts) scores exactly 200 through the server replay
 *     (the oracle's run: every pad landed soft and central with the par fuel left, inside 75 s), each list is
 *     TD_DEAL_SIZE distinct seeds, a room deals from its level's list, Normal stores no level;
 *  2. the pads: each level's pad width, ledge (Hard) and raised sliding deck between two spires (Expert), the spawn
 *     clear above the ground, the wind in the level's range and its gusts' count;
 *  3. the rules: gravity, thrust along the nose, the fixed-rate lean towards the slider and back to level, the wind's
 *     drag, a tank a pad, the landing limits (fall speed, tilt, both feet on the pad) with softness and centre graded,
 *     a crash or a dry tank ends the run, the next pad after the hold, the clock;
 *  4. replay: deterministic, a phone's log replays to the same state, the claimed score is ignored, a changed
 *     checkpoint is caught; the input format is kind 10, the slider 0 … 8 and the thrust bit;
 *  5. scoring: the parts sum to exactly 200 at most, no input 0, a played run at least 1;
 *  6. the levels and the art: the Games page's plain table (touchdownLevels.data.ts) is the sim's own; the drawn craft
 *     and pad sit within 2 px of the collision cells and the pad's span (the bounds rule).
 *
 *   bun scripts/touchdown-check.ts
 */
import { inputAt, recordInput, rngStep, rngValue, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import {
  TD_CHECKPOINT_INTERVAL, TD_COL_PX, TD_COLS, TD_FP, TD_HOLD_TICKS, TD_INPUT, TD_INPUT_RANGES, TD_LEAN_STEP, TD_RUN_TICKS, TD_SLIDER_LEVEL,
  TD_SPAWN_Y, TD_TURN, TD_WORLD_H, TD_WORLD_W, TOUCHDOWN_LEVELS, TOUCHDOWN_STD_SPEC, tdCos, tdSin, touchdownCellBox, touchdownChecksum,
  touchdownCheckpoint, touchdownCraftGrid, touchdownGameFor, touchdownGroundTop, touchdownInit, touchdownPad, touchdownPadSpan, touchdownScore,
  touchdownStdParts, touchdownStep, touchdownWindAt, touchdownCentreBands, TD_FOOT_HALF, type TouchdownLanding, type TouchdownState,
} from "../src/lib/arcade/touchdown";
import { touchdownCraftArt, touchdownPadArt } from "../src/lib/arcade/touchdown.renderer";
import { decodeTouchdownRun, encodeTouchdownRun, replayTouchdownRun } from "../src/lib/duel/touchdown";
import { generateTouchdown } from "../src/lib/duel/touchdown.server";
import { TOUCHDOWN_DEALS, touchdownDealSeed } from "../src/lib/duel/touchdownDeal.server";
import { TOUCHDOWN_LEVELS_PLAIN, TOUCHDOWN_NORMAL_PLAIN } from "../src/lib/levels/touchdownLevels.data";
import { LEVELS, type Level } from "../src/lib/levels/levels";
import { withDealOptions } from "../src/lib/duel/dealEra";
import { touchdownOracleRun } from "./touchdown-oracle";

/** Seeds a level's deal list holds (scripts/touchdown-deal.ts). */
const TD_DEAL_SIZE = 120;
let checks = 0;
const failures: string[] = [];
function ok(cond: boolean, label: string): void {
  checks++;
  if (!cond) failures.push(label);
}
const ev = (t: number, a: number, b: number): ArcadeInputEvent => ({ t, k: TD_INPUT, a, b, c: 0, d: 0 });
/** Steps `s` with (slider, thrust) on its next tick, then `n - 1` idle ticks. */
function run(s: TouchdownState, a: number | null, b = 0, n = 1): TouchdownState {
  let out = touchdownStep(s, a === null ? null : ev(s.tick + 1, a, b));
  for (let i = 1; i < n && !out.ended; i++) out = touchdownStep(out, null);
  return out;
}
/** A calm Normal pad with the craft centred `dx` px off the pad's middle, its feet `gap` px over the pad, falling vy. */
function poised(level: Level, vy: number, ang: number, dx = 0, gap = 0.5): TouchdownState {
  const s0 = touchdownInit(11, level);
  const deal = { ...s0.deal, wind: 0, gusts: [] };
  const span = touchdownPadSpan(deal, 0);
  const x = Math.round(((span.l + span.r) / 2 + dx) * TD_FP);
  let low = -Infinity;
  for (const c of touchdownCraftGrid(ang)) low = Math.max(low, touchdownCellBox(x, 0, c).b);
  const y = deal.padY * TD_FP - low - Math.round(gap * TD_FP);
  const slider = TD_SLIDER_LEVEL + Math.round(ang / TD_LEAN_STEP);
  return { ...s0, deal, wind: 0, x, y, vx: 0, vy, ang, slider, acted: 1 };
}
/** A fall speed (1/4096 px a tick) of `tenths` on the readout. */
const fall = (tenths: number) => Math.floor((tenths * 4096) / 30);

/* 1. The deal. */
{
  const started = Date.now();
  let runs = 0;
  for (const level of LEVELS) {
    const list = TOUCHDOWN_DEALS[level];
    ok(list.length === TD_DEAL_SIZE && new Set(list).size === list.length, `${level}: ${TD_DEAL_SIZE} distinct deal seeds (${list.length})`);
    let worst = 200;
    for (const seed of list) {
      const o = touchdownOracleRun(seed, level);
      runs++;
      if (o.result.score !== 200 || o.result.flagged || !o.result.landedAll) {
        worst = Math.min(worst, o.result.score);
        failures.push(`${level} deal seed ${seed}: the oracle's run scores ${o.result.score} through the server replay${o.result.flagged ? " (flagged)" : ""}`);
      }
      checks++;
    }
    console.log(`  ${level}: ${list.length} deal seeds, every one 200 through the server replay${worst < 200 ? ` (worst ${worst})` : ""}`);
    for (const room of [0, 1, 7, 12345, 0x7fffffff, -5]) {
      const d = withDealOptions({ pins: ["touchdownPreOneTank"] }, () => generateTouchdown(room, level));
      ok(list.includes(d.seed) && d.seed === touchdownDealSeed(room, level) && d.touchdownRev === 1, `${level}: room seed ${room} deals one of the level's proved seeds`);
      ok(level === "normal" ? d.level === undefined : d.level === level, `${level}: the level is stored only off Normal`);
    }
  }
  console.log(`  ${runs} deal runs in ${((Date.now() - started) / 1000).toFixed(1)} s`);
}

/* 2. The pads. */
for (const level of LEVELS) {
  const lv = TOUCHDOWN_LEVELS[level];
  for (let seed = 1; seed <= 30; seed++) {
    for (let k = 0; k < lv.pads; k++) {
      const p = touchdownPad(seed * 7919, level, k);
      const tag = `${level} seed ${seed * 7919} pad ${k + 1}`;
      const span = touchdownPadSpan(p, 0);
      ok(span.r - span.l === (lv.deckPx || lv.padCols * TD_COL_PX), `${tag}: the pad is the level's width`);
      ok(span.l >= 0 && span.r <= TD_WORLD_W, `${tag}: the pad is inside the world`);
      ok(p.ground.length === TD_COLS && p.ground.every((g) => g > TD_SPAWN_Y + 60 && g < TD_WORLD_H), `${tag}: the ground is well below the spawn`);
      if (lv.terrain !== 2) {
        const c0 = span.l / TD_COL_PX;
        ok(p.ground.slice(c0, c0 + lv.padCols).every((g) => g === p.padY), `${tag}: the pad is flat ground at its top`);
      }
      if (lv.terrain === 1) ok(p.ground.some((g) => g - p.padY >= 40), `${tag}: Hard's ledge has a drop beside it`);
      if (lv.terrain === 2) {
        ok(p.deck > 0 && p.slide.amp > 0 && p.slide.period >= 420, `${tag}: Expert's deck is raised and slides on its rail`);
        const spires = p.ground.filter((g) => g < p.padY);
        ok(spires.length === 2, `${tag}: Expert's two spires rise above the deck`);
        let l = Infinity, r = -Infinity;
        for (let t = 0; t < p.slide.period; t += 7) {
          const sp = touchdownPadSpan(p, t);
          l = Math.min(l, sp.l);
          r = Math.max(r, sp.r);
        }
        const between = p.ground.map((g, c) => (g < p.padY ? c : -1)).filter((c) => c >= 0);
        ok(l >= (between[0]! + 1) * TD_COL_PX && r <= between[1]! * TD_COL_PX, `${tag}: the deck slides only between the spires`);
      }
      const mag = Math.abs(p.wind);
      ok(lv.windMax === 0 ? p.wind === 0 : mag >= lv.windMin && mag <= lv.windMax, `${tag}: the wind is in the level's range (${p.wind})`);
      ok(p.gusts.length >= lv.gustMin && p.gusts.length <= lv.gustMax, `${tag}: ${lv.gustMin} … ${lv.gustMax} gusts (${p.gusts.length})`);
      ok(touchdownGroundTop(p, Math.floor(p.spawnX / TD_COL_PX)) > TD_SPAWN_Y + 40, `${tag}: the craft drops in clear of the ground`);
    }
  }
}

/* 3. The rules. */
{
  const lv = TOUCHDOWN_LEVELS.normal;
  // Gravity, and the drop-in: no input, the craft falls.
  const s0 = { ...touchdownInit(11, "normal"), deal: { ...touchdownInit(11, "normal").deal, wind: 0, gusts: [] }, wind: 0, vx: 0 };
  const fell = run(s0, null, 0, 30);
  ok(fell.y > s0.y && fell.vy === s0.vy + 30 * lv.grav && fell.fuel === lv.tank, `gravity pulls ${lv.grav} a tick (${fell.vy - s0.vy})`);
  // Thrust along the nose: level it slows the fall and burns a tick of fuel each tick.
  const up = run(s0, TD_SLIDER_LEVEL, 1, 10);
  ok(up.vy === s0.vy + 10 * (lv.grav - lv.thrust) && up.fuel === lv.tank - 10 && up.burning === 1, `thrust level pushes straight up (${up.vy - s0.vy})`);
  // The lean: towards the slider at TD_TURN a tick, held there, back to level when the slider springs back.
  const lean = run(s0, 8, 0, 20);
  ok(lean.ang === Math.min(4 * TD_LEAN_STEP, 20 * TD_TURN), `the craft turns towards the slider at a fixed rate (${lean.ang})`);
  const held = run(lean, null, 0, 200);
  ok(held.ang === 4 * TD_LEAN_STEP, "it stops at the slider's lean");
  const back = run(held, TD_SLIDER_LEVEL, 0, 200);
  ok(back.ang === 0, "let go, it turns back to level");
  ok(run(s0, 0, 0, 200).ang === -4 * TD_LEAN_STEP, "the slider's far left leans it left as far");
  // Thrust along a leaning nose pushes sideways.
  const side = run({ ...held, vx: 0 }, null, 0, 1);
  const sideBurn = run({ ...held, vx: 0, thrust: 1 }, null, 0, 1);
  ok(sideBurn.vx - side.vx === Math.trunc((lv.thrust * tdSin(held.ang)) / 65536) && tdCos(held.ang) < 65536, `burning leant right pushes right (${sideBurn.vx - side.vx})`);
  // The wind's drag pulls the sideways speed towards the wind's.
  const windy = { ...s0, deal: { ...s0.deal, wind: 800 }, vx: 0 };
  const drift = run(windy, null, 0, 60);
  ok(drift.vx > 0 && drift.vx < 800 && drift.x > windy.x, `the wind drifts the craft its way (${drift.vx})`);
  // A gust's body carries its own wind.
  const gp = { ...s0.deal, gusts: [{ start: 0, dir: 1, v: 2400 }] };
  ok(touchdownWindAt(gp, 60, 100).v === 2400 && touchdownWindAt(gp, 60, 100).gust === 1, "inside a gust's body the wind is the gust's");
  // A tank a pad; running it dry sets the warning and ends the run where the craft comes down.
  const dry = run({ ...s0, fuel: 3 }, TD_SLIDER_LEVEL, 1, 5);
  ok(dry.fuel === 0 && dry.dry === 1 && dry.burning === 0 && dry.pops.some((p) => p.k === 3), "the tank runs dry: the burn stops and TANK DRY shows");
  // The landing limits.
  const limit = lv.safeTenths;
  const soft = run(poised("normal", fall(limit / 2) - 2 * lv.grav, 0, 0, 0.25), null, 0, 3);
  ok(soft.landings.length === 1 && soft.landings[0]!.soft === 1000 && soft.landings[0]!.centre === 1000 && soft.ended === 0 && soft.phase === 1, "a slow, level, central landing scores full soft and centre");
  const firm = run(poised("normal", fall(limit) - fall(1) - lv.grav, 0), null, 0, 3);
  ok(firm.landings.length === 1 && firm.landings[0]!.soft > 0 && firm.landings[0]!.soft < 1000, `under the limit but over half of it is a landing with part of the softness (${firm.landings[0]?.soft})`);
  const fast = run(poised("normal", fall(limit) + fall(1), 0), null, 0, 3);
  ok(fast.ended === 2 && fast.why === 1 && fast.landings.length === 0, "faster than the limit is a crash");
  const tilt = lv.tiltQ + TD_LEAN_STEP;
  const tilted = run(poised("normal", fall(limit / 2), tilt), null, 0, 3);
  ok(tilted.ended === 2 && tilted.why === 1, `leant past the tilt limit is a crash (${tilted.ended}/${tilted.why})`);
  const span = touchdownPadSpan(soft.deal, 0);
  const edge = run(poised("normal", fall(limit / 2), 0, (span.r - span.l) / 2 + 4), null, 0, 3);
  ok(edge.ended === 2 && edge.why === 1, "a foot off the pad is a crash");
  const bands = touchdownCentreBands(span.r - span.l);
  const footHalf = Math.max(...touchdownCraftGrid(0).filter((c) => c.leg === 2).map((c) => touchdownCellBox(0, 0, c).r));
  ok(footHalf === TD_FOOT_HALF, `the feet span ${2 * TD_FOOT_HALF / TD_FP} px level (${(2 * footHalf) / TD_FP})`);
  ok(bands.gold < bands.green && bands.green < (span.r - span.l) / 2 - TD_FOOT_HALF / TD_FP, `all three bands can be landed on (${bands.gold} / ${bands.green})`);
  const offCentre = run(poised("normal", fall(limit / 2), 0, (bands.gold + bands.green) / 2), null, 0, 3);
  ok(offCentre.landings[0]?.centre === 500, `in the green band, half the centre (${offCentre.landings[0]?.centre})`);
  const onEdge = run(poised("normal", fall(limit / 2), 0, (bands.green + (span.r - span.l) / 2 - TD_FOOT_HALF / TD_FP) / 2), null, 0, 3);
  ok(onEdge.landings[0]?.centre === 0, `on the amber edge, no centre (${onEdge.landings[0]?.centre})`);
  // A landing with the tank dry still counts, then ends the run.
  const dryLand = run({ ...poised("normal", fall(limit / 2), 0), fuel: 0, dry: 1 }, null, 0, 3);
  ok(dryLand.landings.length === 1 && dryLand.ended === 2 && dryLand.why === 2, "landed on a dry tank: the pad counts, the run ends");
  // The hold, then the next pad with a full tank.
  const next = run(soft, null, 0, TD_HOLD_TICKS + 1);
  ok(next.pad === 1 && next.phase === 0 && next.fuel === lv.tank && next.ang === 0, "after the hold the next pad starts, a full tank");
  // The last pad landed ends the run won.
  const last = run({ ...poised("normal", fall(limit / 2), 0), landings: Array.from({ length: lv.pads - 1 }, () => soft.landings[0]!) }, null, 0, 3);
  ok(last.ended === 1 && last.why === 0 && last.landings.length === lv.pads, "the last pad landed wins the run");
  // The clock.
  const late = run({ ...s0, tick: TD_RUN_TICKS - 2, y: 150 * TD_FP }, null, 0, 4);
  ok(late.ended === 2 && late.why === 3, `the clock ends the run at 75 s (${late.ended}/${late.why})`);
}

/* 4. Replay. */
{
  const game = touchdownGameFor("hard");
  for (const seed of [3, 99, 2024]) {
    let s = game.init(seed);
    const events: ArcadeInputEvent[] = [];
    const checkpoints = [];
    let rng = seed | 1;
    for (let t = 1; t <= 2400 && !game.isOver(s); t++) {
      rng = rngStep(rng);
      if (rngValue(rng) % 7 === 0) recordInput(events, ev(t, rngValue(rngStep(rng)) % 9, (rngValue(rng) >> 4) & 1), TD_INPUT_RANGES);
      s = game.step(s, inputAt(events, t));
      if (s.tick % TD_CHECKPOINT_INTERVAL === 0) checkpoints.push(touchdownCheckpoint(s));
    }
    const raw = encodeTouchdownRun({ seed, claimedScore: 200, events, endTick: s.tick, checkpoints });
    const r1 = replayTouchdownRun(seed, raw, "hard");
    const r2 = replayTouchdownRun(seed, raw, "hard");
    ok(touchdownChecksum(r1.state) === touchdownChecksum(s) && r1.score === game.score(s), `hard seed ${seed}: the server's replay ends in the phone's state, score ${r1.score}`);
    ok(touchdownChecksum(r2.state) === touchdownChecksum(r1.state), `hard seed ${seed}: the replay is deterministic`);
    ok(decodeTouchdownRun(raw).claimedScore === 200 && r1.score !== 200, `hard seed ${seed}: the claimed score is ignored`);
    ok(replayTouchdownRun(seed, raw, "normal").score !== r1.score || touchdownChecksum(replayTouchdownRun(seed, raw, "normal").state) !== touchdownChecksum(r1.state), `hard seed ${seed}: the level is part of the replay`);
    if (checkpoints.length) {
      const bad = checkpoints.map((c, i) => (i === 0 ? { ...c, checksum: c.checksum ^ 1 } : c));
      ok(replayTouchdownRun(seed, encodeTouchdownRun({ seed, claimedScore: 0, events, endTick: s.tick, checkpoints: bad }), "hard").flagged, `hard seed ${seed}: a changed checkpoint is flagged`);
    }
  }
  ok(TD_INPUT_RANGES.length === 1 && TD_INPUT_RANGES[0]!.k === TD_INPUT, "one input kind (10)");
  const recorded = (a: number, b: number, k: number = TD_INPUT) => {
    const events: ArcadeInputEvent[] = [];
    recordInput(events, { ...ev(1, a, b), k }, TD_INPUT_RANGES);
    return events.length ? `${events[0]!.a},${events[0]!.b}` : null;
  };
  ok([0, 1, 2, 3, 4, 5, 6, 7, 8].every((a) => recorded(a, 1) === `${a},1` && recorded(a, 0) === `${a},0`), "the slider's 0 … 8 and the thrust bit are recorded as sent");
  ok(recorded(9, 2) === "8,1" && recorded(-1, -1) === "0,0" && recorded(4, 1, 3) === null, "values out of range are clamped, other kinds dropped");
}

/* 5. Scoring. */
{
  ok(TOUCHDOWN_STD_SPEC.parts.reduce((a, p) => a + p.max, 0) === 200 && TOUCHDOWN_STD_SPEC.field === "touchdownRev", "the parts' maxes sum to exactly 200");
  for (const level of LEVELS) {
    const game = touchdownGameFor(level);
    const s = touchdownInit(5, level);
    ok(game.score(s) === 0 && game.score({ ...s, ended: 2, why: 3, tick: TD_RUN_TICKS }) === 0, `${level}: no input scores 0`);
    ok(game.score({ ...s, acted: 1, ended: 2, why: 1 }) >= 1, `${level}: a played run scores at least 1`);
    const parts = touchdownStdParts({ ...s, acted: 1, ended: 2, why: 1 })!;
    ok(parts.reduce((a, p) => a + p.points, 0) === touchdownScore({ ...s, acted: 1, ended: 2, why: 1 }) || touchdownScore({ ...s, acted: 1, ended: 2, why: 1 }) === 1, `${level}: the score is the parts' sum (or the played floor)`);
  }
}

/* 5b. The revision 1 standard entry's own assertions, moved here on 22 Dec 2026 when STANDARD_ROSTER went to touchdownRev 2. */
{
  const s = touchdownInit(3, "normal");
  const lv = s.lv;
  const landing = (o: Partial<TouchdownLanding> = {}): TouchdownLanding => ({ vy: 0, off: 0, soft: 0, centre: 0, fuel: 0, tilt: 0, ...o });
  const part = (st: TouchdownState, key: string) => touchdownStdParts(st)!.find((p) => p.key === key)!.points;
  const all = (o: Partial<TouchdownLanding>) => ({ ...s, acted: 1, landings: Array.from({ length: lv.pads }, () => landing(o)) });
  ok(TOUCHDOWN_STD_SPEC.parts.map((p) => p.max).join(" ") === "120 30 30 20", "120 + 30 + 30 + 20 = 200");
  let line = true;
  for (let n = 0; n <= lv.pads + 3; n++) {
    const st = { ...s, acted: 1, ended: 2, why: 1, landings: Array.from({ length: n }, () => landing()) };
    if (part(st, "core") !== Math.floor((120 * Math.min(n, lv.pads)) / lv.pads) || part(st, "soft") + part(st, "centre") + part(st, "fuel") !== 0) line = false;
  }
  ok(line, "the core is a straight line to 120 at every pad, with nothing else earned");
  ok(part(all({ soft: 1000 }), "soft") === 30 && part(all({ soft: 500 }), "soft") === 15, "softness is each pad's share of 30");
  ok(part(all({ centre: 1000 }), "centre") === 30 && part(all({ centre: 500 }), "centre") === 15, "centre full in the gold band, half in the green");
  ok(part(all({ fuel: lv.parFuel }), "fuel") === 20 && part(all({ fuel: lv.tank }), "fuel") === 20, "fuel is full at the par left at every landing, held there");
  ok(part(all({ fuel: lv.parFuel / 2 }), "fuel") === 10 && part(all({ fuel: 0 }), "fuel") === 0, "fuel falls on a straight line to 0");
  ok(part({ ...s, acted: 1, landings: [landing({ soft: 1000, centre: 1000, fuel: lv.tank })] }, "soft") === Math.floor(30 / lv.pads), "one pad earns one pad's share");
  ok(touchdownScore({ ...s, acted: 1, ended: 2, why: 1 }) === 1, "a lean, then a crash on the first pad, scores 1");
  ok(touchdownScore({ ...s, acted: 1, ended: 2, why: 2, landings: [landing(), landing()] }) >= 1, "two pads landed hard on the edge, then dry, scores");
  ok(touchdownStdParts({ ...s, rev: 0, acted: 1 }) === null, "a state before the standard has no standard parts");
}

/* 6. The levels and the art's bounds. */
{
  const plain = { ...TOUCHDOWN_LEVELS_PLAIN, normal: TOUCHDOWN_NORMAL_PLAIN } as Record<Level, unknown>;
  for (const level of LEVELS) ok(JSON.stringify(plain[level]) === JSON.stringify(TOUCHDOWN_LEVELS[level]), `${level}: the Games page's table is the sim's`);
  // The craft: at every lean and sub-pixel place, every drawn art pixel within 2 px of a collision cell and every
  // collision cell drawn.
  let worst = 0;
  for (let q = -4 * TD_LEAN_STEP; q <= 4 * TD_LEAN_STEP; q += 1) {
    for (const [x, y] of [[100 * TD_FP, 200 * TD_FP], [100 * TD_FP + 77, 200 * TD_FP + 191], [233 * TD_FP + 255, 91 * TD_FP + 128]]) {
      const cells = touchdownCraftGrid(q).map((c) => touchdownCellBox(x!, y!, c));
      const drawn = touchdownCraftArt(x!, y!, q);
      ok(drawn.length === cells.length, `lean ${q}: every collision cell is drawn (${drawn.length}/${cells.length})`);
      for (let i = 0; i < cells.length; i++) {
        const c = cells[i]!;
        const d = drawn[i]!;
        const err = Math.max(Math.abs(d.x - c.l / TD_FP), Math.abs(d.y - c.t / TD_FP), Math.abs(d.x + d.w - c.r / TD_FP), Math.abs(d.y + d.h - c.b / TD_FP));
        worst = Math.max(worst, err);
      }
    }
  }
  ok(worst <= 2, `the drawn craft sits within 2 px of its collision cells (worst ${worst.toFixed(2)} px)`);
  // The pad: the deck's top and ends as drawn against the span the landing reads.
  for (const level of LEVELS) {
    for (let k = 0; k < 3; k++) {
      const p = touchdownPad(4242 + k, level, k);
      for (const t of [0, 133, 400]) {
        const span = touchdownPadSpan(p, t);
        const d = touchdownPadArt(p, t);
        ok(Math.abs(d.l - span.l) <= 2 && Math.abs(d.r - span.r) <= 2 && Math.abs(d.top - p.padY) <= 2, `${level} pad ${k + 1} at tick ${t}: the drawn deck sits within 2 px of the pad (${d.l}…${d.r} @ ${d.top} vs ${span.l}…${span.r} @ ${p.padY})`);
      }
    }
  }
}

if (failures.length) {
  for (const f of failures.slice(0, 40)) console.log(`  - ${f}`);
  console.log(`FAIL touchdown-check: ${failures.length} of ${checks} checks failed`);
  process.exit(1);
}
console.log(`PASS touchdown-check: ${checks} checks`);
