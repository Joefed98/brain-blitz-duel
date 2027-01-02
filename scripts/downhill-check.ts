/**
 * downhill-check (Downhill, downhillRev 1, Sports, Dec 2026; docs/arcade-standard/downhill.md):
 *
 *  1. the sim is integer-only and pure: no Math.random, Math.sin/cos/atan2/sqrt/hypot, Date or performance in
 *     src/lib/arcade/downhill.ts; a step never changes the state it is given; the same seed and log give the same
 *     states and checksums, run twice;
 *  2. the same course for every player: the deal comes from the seed and the level alone; two players skiing
 *     differently face the identical gates, gold flags, finish and par; the gates swing side to side inside the fences
 *     and every gold flag lies between two gates, never before the second;
 *  3. the rules, on built states: the lean is clamped and the sideways speed follows it at the level's turn rate; the
 *     downhill speed settles at the level's top speed running straight and lower carving; a gate is passed between its
 *     poles and missed outside them, once each, in order; a pole slows and bounces the skier, once a gate; a fence stops
 *     the sideways run and costs speed; a gold flag is taken once, on contact; the finish line ends the run as
 *     finished, the 60 s buzzer as out of time;
 *  3b. the pole push and the tuck: the ring's clock runs on flat skis and stops mid-carve; a full push on the beat,
 *     half a little off it, nothing further off, mid-carve or twice a beat; the tuck's turn rate and top speed; a lean
 *     change, standing up or a push ends the tuck; the ring meets no sooner than the human limits allow;
 *  4. the score: the parts sum to 200, the core a straight line of gates full at 24, gold 3 each, speed 40 only on a
 *     finished run, full at par; no input 0, any played run at least 1;
 *  5. the server path: bot and oracle logs, encoded as the phone encodes them, replay to the phone's own score with no
 *     flag; a tampered score is flagged; a run replayed at the wrong level is flagged; out-of-range and garbage logs are
 *     repaired, never a crash;
 *  6. the deal: four lists of DOWNHILL_DEAL_SIZE distinct seeds; a sample re-proved at exactly 200 through the server
 *     replay (CHECKS_FULL=1: every seed, and the file rebuilt byte for byte); generateDownhill stores the level only off
 *     Normal; downhillDealOf reads only a Downhill puzzle;
 *  7. the levels: plain data, distinct, each a step harder than the one before;
 *  8. the tilt mapping (phone only): straight is 0, a dead zone, full lean at 22°, turned with the screen;
 *  9. the arcade-standard entry (scripts/arcade-standard/downhill.ts): arcade-standard-check's parts 1, 3,
 *     4, 5 (on the stage's own help) and the core's straight line, and the entry's own assertions.
 *
 *   bun scripts/downhill-check.ts [--full]
 *
 * Changed on 22 Dec 2026 (the agreed gameplay, docs/gameplay/games/downhill.md): rooms deal downhillRev 2, which
 * sports-gameplay-check proves; this check's own parts are about downhillRev 1, so its deal is pinned to that stamp. The
 * registry's levels and the arcade-standard entry follow the dealt stamp.
 */
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { STD_MAX, stdSpecMax } from "../src/lib/arcade/arcadeStandard";
import {
  downhillBeat, downhillChecksum, downhillGameFor, downhillInit, downhillPlan, downhillPoles, downhillSpeeds, downhillStdParts, downhillStep, DH_BEAT, DH_BEAT_FIRST, DH_FENCE_L,
  DH_FENCE_R, DH_FLAT_VX, DH_GATES, DH_GOLD, DH_GOLD_R, DH_INPUT_ACT, DH_INPUT_LEAN, DH_INPUT_RANGES, DH_PUSH, DH_PUSH_FULL, DH_PUSH_HALF, DH_STAND, DH_TUCK, DH_LEAN_MAX, DH_MIN_VY, DH_PANEL_W, DH_POLE_R, DH_RUN_TICKS, DH_SKIER_R, DOWNHILL_LEVELS, DOWNHILL_STD_SPEC, DOWNHILL_STD_SPEC_V1, type DownhillState,
} from "../src/lib/arcade/downhill";
import { DOWNHILL_LEVELS_V6 } from "../src/lib/arcade/downhillRace";
import { screenTiltDeg, tiltLean, DH_TILT_DEAD_DEG, DH_TILT_FULL_DEG } from "../src/lib/arcade/downhillTilt";
import { decodeDownhillRun, downhillDealOf, encodeDownhillRun, replayDownhillRun } from "../src/lib/duel/downhill";
import { DOWNHILL_DEALS } from "../src/lib/duel/downhillDeal.server";
import { generateDownhill } from "../src/lib/duel/downhill.server";
import { setDealPin } from "../src/lib/duel/dealEra";
import { downhillBotEvents } from "./downhill-bots";
import { downhillEncodeAndReplay, downhillOracleRun } from "./downhill-oracle";
import { DOWNHILL_DEAL_LEVELS, DOWNHILL_DEAL_SIZE } from "./downhill-deal";
import { entry, DOWNHILL_ENTRY_SEEDS } from "./arcade-standard/downhill";
import type { Level } from "../src/lib/levels/levels";
import { GAME_LEVELS } from "../src/lib/levels/gameLevels";

setDealPin("sportsPreGameplay", true);
console.error = () => {};
console.warn = () => {};
const FULL = process.env["CHECKS_FULL"] === "1" || process.argv.includes("--full");
let checks = 0;
const failures: string[] = [];
function ok(cond: boolean, label: string): void {
  checks++;
  if (!cond) failures.push(label);
}
const ev = (t: number, lean: number): ArcadeInputEvent => ({ t, k: DH_INPUT_LEAN, a: lean, b: 0, c: 0, d: 0 });

/** Runs a log on the live sim, returning a checksum a second and the final state. */
function play(seed: number, events: readonly ArcadeInputEvent[], level: Level = "normal"): { sums: number[]; state: DownhillState } {
  const game = downhillGameFor(level);
  const at = new Map(events.map((e) => [e.t, e]));
  let s = game.init(seed);
  const sums: number[] = [];
  while (!game.isOver(s)) {
    s = game.step(s, at.get(s.tick + 1) ?? null);
    if (s.tick % 60 === 0) sums.push(downhillChecksum(s));
  }
  return { sums, state: s };
}

/* 1. Integer-only, pure, deterministic. */
{
  const src = readFileSync(new URL("../src/lib/arcade/downhill.ts", import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
  for (const bad of ["Math.random", "Math.sin", "Math.cos", "Math.atan2", "Math.sqrt", "Math.hypot", "Math.pow", "Math.round", "Date", "performance"]) ok(!src.includes(bad), `sim: no ${bad} in downhill.ts`);
  ok(!/\d\.\d/.test(src), "sim: no decimal literal in downhill.ts");
  const bot = downhillBotEvents(77, "normal", "good").events;
  const a = play(77, bot);
  const b = play(77, bot);
  ok(a.sums.length > 10 && JSON.stringify(a.sums) === JSON.stringify(b.sums) && downhillChecksum(a.state) === downhillChecksum(b.state), "sim: the same seed and log give the same states, twice");
  const game = downhillGameFor("normal");
  let s = game.init(9);
  let pure = true;
  for (let t = 1; t <= 1500 && !game.isOver(s); t++) {
    const before = JSON.stringify(s);
    const next = game.step(s, t % 17 === 0 ? ev(t, ((t * 37) % 129) - 64) : null);
    if (JSON.stringify(s) !== before) pure = false;
    s = next;
  }
  ok(pure, "sim: a step never changes the state it is given");
}

/* 2. The same course for everyone. */
{
  ok(JSON.stringify(downhillPlan(4242, "hard")) === JSON.stringify(downhillPlan(4242, "hard")), "deal: the course is the seed's and the level's alone");
  ok(JSON.stringify(downhillPlan(4242, "normal")) !== JSON.stringify(downhillPlan(4243, "normal")), "deal: another seed, another course");
  const idle = play(31, []).state;
  const busy = play(31, downhillBotEvents(31, "normal", "near").events).state;
  ok(JSON.stringify(idle.plan) === JSON.stringify(busy.plan), "deal: two players who ski differently face the identical course");
  for (const level of DOWNHILL_DEAL_LEVELS) {
    const lv = DOWNHILL_LEVELS[level];
    let inside = true;
    let swings = true;
    let order = true;
    let goldOk = true;
    for (const seed of [555, 556, 557, 558]) {
      const p = downhillPlan(seed, level);
      ok(p.gates.length === DH_GATES && p.gold.length === DH_GOLD, `deal: ${level}: ${DH_GATES} gates and ${DH_GOLD} gold flags`);
      for (let i = 0; i < p.gates.length; i++) {
        const g = p.gates[i]!;
        const [l, r] = downhillPoles(lv, g);
        if (l >> 8 < DH_FENCE_L || r >> 8 > DH_FENCE_R) inside = false;
        if (i > 0) {
          const prev = p.gates[i - 1]!;
          const dy = g.y - prev.y;
          if (dy < lv.spacing[0] || dy > lv.spacing[1]) order = false;
          const dx = Math.abs(g.x - prev.x);
          if (dx > lv.swing[1]) swings = false;
        }
      }
      for (const f of p.gold) {
        const after = p.gates.findIndex((g) => g.y > f.y);
        if (after < 2 || f.x < DH_FENCE_L || f.x > DH_FENCE_R) goldOk = false;
      }
      ok(p.finish > p.gates[DH_GATES - 1]!.y && p.par > 0 && p.par < DH_RUN_TICKS, `deal: ${level} seed ${seed}: the finish lies past the last gate and par inside the clock`);
    }
    ok(inside, `deal: ${level}: every gate's poles inside the fences`);
    ok(order && swings, `deal: ${level}: gates spaced and swung within the level's ranges`);
    ok(goldOk, `deal: ${level}: every gold flag between two gates, never before the second, inside the fences`);
  }
}

/* 3. The rules, on built states. */
{
  const lv = DOWNHILL_LEVELS.normal;
  const base = downhillInit(1);
  const empty = { ...base, plan: { gates: Array.from({ length: DH_GATES }, (_, i) => ({ x: 200, y: 950_000 + i * 400 })), gold: [], finish: 999_999, par: 2000 }, acted: 1 };
  const run = (s: DownhillState, until: number, input: (t: number) => ArcadeInputEvent | null = () => null) => {
    let st = s;
    while (st.tick < until && !st.ended) st = downhillStep(st, input(st.tick + 1));
    return st;
  };
  // The lean.
  ok(downhillStep(empty, ev(1, 999)).lean === DH_LEAN_MAX && downhillStep(empty, ev(1, -999)).lean === -DH_LEAN_MAX, "lean: clamped to ±64");
  const one = downhillSpeeds(lv, 0, 1000, 64);
  ok(one.vx === lv.turn, "lean: the sideways speed moves toward the lean at the level's turn rate a tick");
  let sp = { vx: 0, vy: 1000 };
  for (let i = 0; i < 200; i++) sp = downhillSpeeds(lv, sp.vx, sp.vy, 64);
  ok(sp.vx === lv.lat, "lean: full lean settles at the level's full sideways speed");
  let st = { vx: 0, vy: DH_MIN_VY };
  for (let i = 0; i < 2000; i++) st = downhillSpeeds(lv, st.vx, st.vy, 0);
  ok(Math.abs(st.vy - lv.top) <= 8, `speed: running straight settles at the top speed (${st.vy} vs ${lv.top})`);
  ok(sp.vy < st.vy - 100, "speed: carving at full lean settles well below the top speed");
  ok(downhillSpeeds(lv, 0, 0, 0).vy >= DH_MIN_VY, "speed: never below the floor");
  // Gates: between the poles passes, outside misses, in order, once.
  const gate = { x: 200, y: 100 };
  const withGate = (x: number): DownhillState => ({ ...empty, plan: { ...empty.plan, gates: [gate, ...Array.from({ length: DH_GATES - 1 }, (_, i) => ({ x: 200, y: 900_000 + i }))] }, px: x * 256, py: 0, vx: 0, vy: 1024 });
  const through = run(withGate(200), 40);
  ok(through.passed === 1 && through.missed === 0 && through.next === 1 && (through.gmask & 1) === 1, "gate: between the poles is a pass");
  const wide = run(withGate(200 + (lv.gateW >> 1) + 30), 40);
  ok(wide.passed === 0 && wide.missed === 1 && wide.next === 1, "gate: outside the poles is a miss");
  ok(run(withGate(200), 120).passed === 1, "gate: counted once");
  // A pole: slows and bounces, once a gate.
  const poleX = 200 - (lv.gateW >> 1);
  const clip = run(withGate(poleX + 2), 40);
  ok(clip.poles === 1 && (clip.pmask & 1) === 1, "pole: clipping it counts one pole hit");
  const [beforeTouch, touchTick] = (() => {
    let s = withGate(poleX + 2);
    let prev = s;
    while (s.poles === 0 && s.tick < 60) {
      prev = s;
      s = downhillStep(s, null);
    }
    return [prev, s] as const;
  })();
  const atTouch = downhillSpeeds(lv, beforeTouch.vx, beforeTouch.vy, beforeTouch.lean);
  ok(touchTick.vy === Math.max(DH_MIN_VY, atTouch.vy >> 1) && touchTick.vx > 0, `pole: half the speed and a bounce away from the pole (${atTouch.vy} → ${touchTick.vy})`);
  ok(stdOk(downhillPoles(lv, gate)), "pole: the poles sit half the gate's width either side of its centre");
  // The panel (rule 3, Dec 2026: what the 3D view draws is what collides): each side is solid from its inner pole out
  // along its panel to the outer pole, DH_PANEL_W px; through the panel is a pole hit and a bounce outward.
  const panelMid = poleX - (DH_PANEL_W >> 1);
  const intoPanel = run(withGate(panelMid), 40);
  ok(intoPanel.poles === 1 && intoPanel.passed === 0, "panel: running through a gate's panel is a pole hit, not a pass");
  const panelBounce = (() => {
    let s = withGate(panelMid);
    while (s.poles === 0 && s.tick < 60) s = downhillStep(s, null);
    return s;
  })();
  ok(panelBounce.vx < 0, "panel: the bounce off a panel is outward, away from the gate");
  const outerPole = poleX - DH_PANEL_W;
  ok(run(withGate(outerPole - DH_SKIER_R - DH_POLE_R + 1), 40).poles === 1, "panel: the outer pole is solid to its edge");
  ok(run(withGate(outerPole - DH_SKIER_R - DH_POLE_R - 2), 40).poles === 0, "panel: just past the outer pole is clear");
  // Fences.
  const fence = run({ ...empty, px: (DH_FENCE_L + 3) * 256, vx: -600, vy: 1024 }, 10, (t) => (t === 1 ? ev(1, -64) : null));
  ok(fence.px === DH_FENCE_L * 256 && fence.fences === 1 && fence.vx === 0, "fence: stops the sideways run at the fence line and counts once");
  ok(fence.vy < 1024 + 10 * lv.grav, "fence: costs speed");
  // Gold.
  const gold = { x: 200, y: 60 };
  const withGold = (x: number): DownhillState => ({ ...empty, plan: { ...empty.plan, gold: [gold] }, px: x * 256, vy: 1024 });
  const took = run(withGold(200), 80);
  ok(took.gold === 1 && took.got === 1, "gold: taken on contact, once");
  ok(run(withGold(200 + DH_GOLD_R + DH_SKIER_R + 2), 80).gold === 0, "gold: not from just outside its reach");
  // Finish and buzzer.
  const fin = run({ ...empty, plan: { ...empty.plan, finish: 50 }, vy: 1024 }, 200);
  ok(fin.ended === 1 && fin.endTick > 0, "finish: crossing the line ends the run as finished");
  const out = downhillStep({ ...empty, tick: DH_RUN_TICKS - 1 }, null);
  ok(out.ended === 2 && out.endTick === DH_RUN_TICKS, "buzzer: 60 s ends the run out of time");
}

/* 3b. The pole push and the tuck (Joe's gallery, #724). */
{
  const lv = DOWNHILL_LEVELS.normal;
  const base = downhillInit(1);
  const empty: DownhillState = { ...base, plan: { gates: Array.from({ length: DH_GATES }, (_, i) => ({ x: 200, y: 950_000 + i * 400 })), gold: [], finish: 999_999, par: 2000 }, acted: 1, vy: 1000 };
  const act = (t: number, a: number): ArcadeInputEvent => ({ t, k: DH_INPUT_ACT, a, b: 0, c: 0, d: 0 });
  const at = (s: DownhillState, flat: number, beat = 0): DownhillState => ({ ...s, flat, beat, vx: 0 });
  const vyAfter = (s: DownhillState, input: ArcadeInputEvent | null) => downhillStep(s, input).vy;
  // The push ring's clock.
  const flatRun = (() => {
    let s = empty;
    for (let i = 0; i < 30; i++) s = downhillStep(s, null);
    return s;
  })();
  ok(flatRun.flat === 30 && flatRun.beat === 0, "push: the ring's clock runs while the skis run flat");
  const carving = (() => {
    let s = { ...flatRun };
    for (let i = 0; i < 20; i++) s = downhillStep(s, i === 0 ? ev(s.tick + 1, 64) : null);
    return s;
  })();
  ok(carving.flat === 0 && Math.abs(carving.vx) > DH_FLAT_VX, "push: carving stops the ring's clock (it starts again when the skis next run flat)");
  ok(downhillBeat(DH_BEAT_FIRST).beat === 1 && downhillBeat(DH_BEAT_FIRST).off === 0 && downhillBeat(DH_BEAT_FIRST + DH_BEAT).beat === 2 && downhillBeat(DH_BEAT_FIRST + DH_BEAT).off === 0, "push: the ring first meets 0.4 s after the skis go flat, then every 0.73 s");
  // Full, half, none; one a beat; never mid-carve.
  const none = vyAfter(at(empty, DH_BEAT_FIRST), null);
  const full = downhillStep(at(empty, DH_BEAT_FIRST), act(1, DH_PUSH));
  ok(full.vy === none + lv.push && full.pushes === 1 && full.beat === 1, `push: on the beat, a full push (+${lv.push})`);
  ok(vyAfter(at(empty, DH_BEAT_FIRST + DH_PUSH_FULL), act(1, DH_PUSH)) === none + lv.push && vyAfter(at(empty, DH_BEAT_FIRST - DH_PUSH_FULL), act(1, DH_PUSH)) === none + lv.push, "push: full within 4 ticks either side of the meeting");
  const half = downhillStep(at(empty, DH_BEAT_FIRST + DH_PUSH_FULL + 1), act(1, DH_PUSH));
  ok(half.vy === none + (lv.push >> 1) && half.halfPushes === 1 && half.pushes === 0, "push: a little early or late, a half push");
  ok(vyAfter(at(empty, DH_BEAT_FIRST + DH_PUSH_HALF + 1), act(1, DH_PUSH)) === none, "push: further off the beat, nothing");
  ok(vyAfter(at(empty, DH_BEAT_FIRST, 1), act(1, DH_PUSH)) === none, "push: one push a beat");
  ok(vyAfter(at(empty, DH_BEAT_FIRST + DH_BEAT), act(1, DH_PUSH)) === none + lv.push, "push: the next beat pushes again");
  const midCarve = downhillStep({ ...empty, flat: 0, vx: 600, lean: 64 }, act(1, DH_PUSH));
  ok(midCarve.vy === downhillStep({ ...empty, flat: 0, vx: 600, lean: 64 }, null).vy && midCarve.pops.at(-1)?.k === 10, "push: mid-carve a push does nothing");
  ok(full.pops.at(-1)?.k === 7 && half.pops.at(-1)?.k === 8, "push: the moments a full and a half push show");
  // The tuck.
  const tucked = downhillStep(empty, act(1, DH_TUCK));
  ok(tucked.tuck === 1 && tucked.pops.at(-1)?.k === 11, "tuck: a tuck input tucks");
  ok(downhillSpeeds(lv, 0, 1000, 64, 1).vx === lv.tuckTurn && lv.tuckTurn < lv.turn, "tuck: the sideways speed follows the lean at the tuck's lower turn rate (wider turns)");
  let tk = { vx: 0, vy: DH_MIN_VY };
  for (let i = 0; i < 3000; i++) tk = downhillSpeeds(lv, tk.vx, tk.vy, 0, 1);
  ok(Math.abs(tk.vy - lv.tuckTop) <= 8 && lv.tuckTop > lv.top, `tuck: running straight tucked settles at the tuck's top speed (${tk.vy} vs ${lv.tuckTop})`);
  ok(downhillStep(tucked, ev(2, 20)).tuck === 0, "tuck: a change of lean ends it");
  ok(downhillStep(tucked, ev(2, 0)).tuck === 1, "tuck: the same lean sent again keeps it");
  ok(downhillStep(tucked, act(2, DH_STAND)).tuck === 0, "tuck: standing up ends it");
  ok(downhillStep(tucked, act(2, DH_PUSH)).tuck === 0, "tuck: a push stands him up");
  for (const level of DOWNHILL_DEAL_LEVELS) {
    const l = DOWNHILL_LEVELS[level];
    ok(l.push > 0 && l.tuckTop > l.top && l.tuckTurn > 0 && l.tuckTurn < l.turn, `levels: ${level}'s push, tuck top speed and tuck turn rate are set`);
  }
  // Readable under the human limits (0.25 s to react, 0.15 s to move): the ring shows from the moment the skis go flat,
  // at least that long before it first meets, and each later meeting is a beat after the last.
  const limits = Math.ceil(0.25 * 60) + Math.ceil(0.15 * 60);
  ok(DH_BEAT_FIRST >= limits && DH_BEAT >= limits, `push: the ring meets no sooner than a human can react and swipe (${DH_BEAT_FIRST} and ${DH_BEAT} ticks ≥ ${limits})`);
  // The inputs' ranges: kind 10 carries 1 … 3 only.
  ok(DH_INPUT_RANGES.some((r) => r.k === DH_INPUT_ACT && r.a[0] === DH_PUSH && r.a[1] === DH_STAND), "input: kind 10 carries push, tuck and stand up only");
}

function stdOk([l, r]: [number, number]): boolean {
  const lv = DOWNHILL_LEVELS.normal;
  return r - l === (lv.gateW >> 1) * 2 * 256 && l === (200 - (lv.gateW >> 1)) * 256 && DH_POLE_R > 0;
}

/* 4. The score. */
{
  ok(stdSpecMax(DOWNHILL_STD_SPEC_V1) === STD_MAX && DOWNHILL_STD_SPEC_V1.parts[0]!.key === "core", "score: the parts sum to 200, the core first");
  const s = downhillInit(3);
  const g = downhillGameFor("normal");
  ok(g.score(s) === 0, "score: no input scores 0");
  ok(g.score({ ...s, acted: 1, tick: DH_RUN_TICKS, ended: 2, endTick: DH_RUN_TICKS }) === 1, "score: a played run scores at least 1");
  const full = { ...s, acted: 1, tick: s.plan.par, ended: 1, endTick: s.plan.par, passed: DH_GATES, gold: DH_GOLD };
  ok(g.score(full) === 200, "score: every gate, every flag and a finish at par is 200");
  ok(g.score({ ...full, passed: DH_GATES - 1 }) === 200 - 6, "score: one gate missed costs its share of the core");
  ok(g.score({ ...full, ended: 2, endTick: DH_RUN_TICKS, tick: DH_RUN_TICKS }) === 160, "score: no finish, no speed points");
  const parts = downhillStdParts({ ...s, acted: 1, passed: 12, ended: 2, endTick: DH_RUN_TICKS })!;
  ok(parts[0]!.points === 65, "score: half the gates is half the core");
}

/* 5. The server path. */
{
  for (const [seed, skill] of [[101, "weak"], [102, "average"], [103, "great"], [104, "elite"]] as const) {
    const { events, state } = downhillBotEvents(seed, "normal", skill);
    const { result } = downhillEncodeAndReplay(seed, events, "normal");
    ok(!result.flagged && result.score === downhillGameFor("normal").score(state), `replay: ${skill} bot on seed ${seed} replays to its own score (${result.score}) unflagged`);
  }
  const hardBot = downhillBotEvents(105, "hard", "good");
  const hr = downhillEncodeAndReplay(105, hardBot.events, "hard");
  ok(!hr.result.flagged && hr.result.score === downhillGameFor("hard").score(hardBot.state), "replay: a Hard run replays at its level");
  ok(replayDownhillRun(105, hr.raw, "normal").flagged, "replay: replayed at the wrong level it is flagged");
  const events = downhillBotEvents(106, "normal", "good").events;
  const { raw } = downhillEncodeAndReplay(106, events, "normal");
  const decoded = decodeDownhillRun(raw);
  ok(decoded.seed === 106 && JSON.stringify(decoded.events) === JSON.stringify(events), "replay: encode → decode keeps the log");
  const tampered = encodeDownhillRun({ ...decoded, claimedScore: decoded.claimedScore + 7 });
  ok(replayDownhillRun(106, tampered).flagged, "replay: a tampered score is flagged");
  const wild = encodeDownhillRun({ ...decoded, events: [ev(5, 9999), ev(5, 1), ev(-3, 2), { t: 9, k: 3, a: 0, b: 0, c: 0, d: 0 }] });
  const wr = replayDownhillRun(106, wild);
  ok(wr.flagged && wr.inputDiag.clamped + wr.inputDiag.dropped > 0, "replay: out-of-range, out-of-order and unknown inputs are repaired and flagged");
  let crashed = false;
  for (const junk of ["", "|||", "abc", "1|2|x:y|0|", "106|0|1:7:5:5:0:0,1:7:5:5:0:0|3600|"]) {
    try {
      replayDownhillRun(106, junk);
    } catch {
      crashed = true;
    }
  }
  ok(!crashed, "replay: garbage never crashes the replay");
  ok(replayDownhillRun(106, "").score === 0, "replay: an empty answer scores 0");
}

/* 6. The deal. */
{
  const all = new Set<number>();
  for (const level of DOWNHILL_DEAL_LEVELS) {
    const list = DOWNHILL_DEALS[level];
    ok(list.length === DOWNHILL_DEAL_SIZE && new Set(list).size === list.length, `deal: ${level} holds ${DOWNHILL_DEAL_SIZE} distinct seeds`);
    for (const s of list) all.add(s);
    const sample = FULL ? list.map((_, i) => i) : level === "normal" ? [] : [Math.floor(list.length / 2)];
    for (const i of sample) {
      const r = downhillOracleRun(list[i]!, level).result;
      ok(r.score === 200 && !r.flagged, `deal: ${level} seed ${list[i]} scores 200 through the server replay (got ${r.score})`);
    }
  }
  ok(all.size === DOWNHILL_DEAL_LEVELS.length * DOWNHILL_DEAL_SIZE, "deal: no seed in two levels' lists");
  const n = generateDownhill(12345);
  const h = generateDownhill(12345, "hard");
  ok(n.downhillRev === 1 && !("level" in n) && DOWNHILL_DEALS.normal.includes(n.seed), "deal: Normal stores no level and a seed from its list");
  ok(h.level === "hard" && DOWNHILL_DEALS.hard.includes(h.seed), "deal: Hard stores its level and a seed from its list");
  ok(
    downhillDealOf(n) === n && downhillDealOf(h) === h && downhillDealOf({ ...n, type: "storm" }) === null && downhillDealOf({ ...n, downhillRev: 7 }) === null && downhillDealOf({ ...n, level: "silly" }) === null && downhillDealOf(null) === null,
    "deal: downhillDealOf reads only a Downhill puzzle",
  );
  if (FULL) {
    let same = true;
    try {
      execFileSync("bun", [new URL("./downhill-deal.ts", import.meta.url).pathname, "--check"], { stdio: "pipe" });
    } catch {
      same = false;
    }
    ok(same, "deal: the file is what downhill-deal.ts builds");
  }
}

/* 7. The levels. */
{
  const order = ["easy", "normal", "hard", "expert"] as const;
  const L = order.map((l) => DOWNHILL_LEVELS[l]);
  ok(new Set(L.map((l) => JSON.stringify(l))).size === 4, "levels: four distinct levels");
  const down = (f: (l: (typeof L)[number]) => number) => L.every((l, i) => i === 0 || f(l) <= f(L[i - 1]!));
  const up = (f: (l: (typeof L)[number]) => number) => L.every((l, i) => i === 0 || f(l) >= f(L[i - 1]!));
  ok(down((l) => l.gateW) && down((l) => l.spacing[0]) && down((l) => l.spacing[1]), "levels: narrower gates closer together, step by step");
  ok(up((l) => l.swing[0]) && up((l) => l.swing[1]) && up((l) => l.top) && up((l) => l.grav), "levels: bigger swings and faster skis, step by step");
  // The registry's copy (gameLevels.ts, the Games page's levels and lever picture) is the sim's, level for level.
  const reg = GAME_LEVELS.downhill.levels as Record<string, { settings: unknown }>;
  for (const l of ["easy", "hard", "expert"] as const) ok(JSON.stringify(reg[l]?.settings) === JSON.stringify(DOWNHILL_LEVELS_V6[l]), `levels: gameLevels.ts's ${l} mirrors DOWNHILL_LEVELS_V6`);
}

/* 8. The tilt mapping (phone only). */
{
  ok(tiltLean(0) === 0 && tiltLean(DH_TILT_DEAD_DEG) === 0 && tiltLean(-DH_TILT_DEAD_DEG) === 0, "tilt: straight and the dead zone are lean 0");
  ok(tiltLean(DH_TILT_FULL_DEG) === DH_LEAN_MAX && tiltLean(-40) === -DH_LEAN_MAX, "tilt: full lean at 22°, held beyond");
  ok(tiltLean(12) > 0 && tiltLean(12) < DH_LEAN_MAX && tiltLean(-12) === -tiltLean(12), "tilt: in between on a line, the same both ways");
  ok(tiltLean(Number.NaN) === 0, "tilt: no reading is straight");
  ok(screenTiltDeg({ beta: 10, gamma: 5 }, 0) === 5 && screenTiltDeg({ beta: 10, gamma: 5 }, 90) === 10 && screenTiltDeg({ beta: 10, gamma: 5 }, -90) === -10 && screenTiltDeg({ beta: null, gamma: 5 }, 0) === null, "tilt: side to side as the screen is turned");
}

/* 9. The arcade-standard entry (arcade-standard-check's parts 1, 3, 4, 5 and 6). */
{
  const t = entry.type;
  ok(stdSpecMax(entry.parts) === STD_MAX && entry.parts[0]?.key === "core" && entry.parts.every((p) => Number.isInteger(p.max) && p.max > 0) && new Set(entry.parts.map((p) => p.key)).size === entry.parts.length, `${t}: parts sum to 200, the core first, whole and unique`);
  ok(entry.parts.every((p) => p.of !== undefined && p.of > 0), `${t}: every part has a positive item count`);
  ok(entry.spec === DOWNHILL_STD_SPEC && entry.spec.field === entry.field && entry.spec.rev === entry.rev, `${t}: the sim's spec is the entry's`);
  ok(DOWNHILL_ENTRY_SEEDS.length > 0, `${t}: at least one perfect run`);
  for (const r of await entry.perfect()) {
    ok(r.score === STD_MAX, `${t}: perfect run (${r.label}) scores 200 (got ${r.score})`);
    ok(JSON.stringify(Object.keys(r.parts ?? {})) === JSON.stringify(entry.parts.map((p) => p.key)), `${t}: perfect run's parts are the spec's, in order`);
    for (const p of entry.parts) ok(r.parts?.[p.key] === p.max && r.partMaxes?.[p.key] === p.max, `${t}: perfect run (${r.label})'s ${p.key} is its maximum ${p.max} (got ${r.parts?.[p.key]})`);
  }
  for (const r of (await entry.played?.()) ?? []) ok(r.want !== undefined ? r.score === r.want : r.score >= 1, `${t}: ${r.label} scores ${r.want ?? "at least 1"} (got ${r.score})`);
  for (const r of (await entry.idle?.()) ?? []) ok(r.score === 0, `${t}: ${r.label} scores 0 (got ${r.score})`);
  const { downhillPuzzleParts } = await import("../src/puzzles/downhill");
  const help = downhillPuzzleParts.instructions.score;
  ok(help.endsWith("Total 200."), `${t}: the help ends "Total 200."`);
  for (const p of entry.parts) ok(help.includes(String(p.max)), `${t}: the help states ${p.label}'s maximum ${p.max}`);
  for (const p of entry.parts.slice(1)) ok(help.includes(p.label), `${t}: the help names ${p.label}`);
  for (const term of entry.help?.terms ?? []) ok(help.includes(term), `${t}: the help says "${term}"`);
  if (entry.core) {
    const coreMax = entry.parts[0]!.max;
    const { fullAt, at, parts: partsOf } = entry.core;
    let lineOk = true;
    for (let v = 0; v <= fullAt + 3; v++) {
      const parts = partsOf(at(v));
      const core = parts?.find((p) => p.key === "core");
      const want = Math.floor((coreMax * Math.min(v, fullAt)) / fullAt);
      const features = (parts ?? []).filter((p) => p.key !== "core").reduce((a, p) => a + p.points, 0);
      if (!core || core.points !== want || features !== 0) {
        lineOk = false;
        failures.push(`${t}: core at ${v} is ${core?.points}, want ${want}, features ${features}`);
        break;
      }
    }
    ok(lineOk, `${t}: the core is a straight line to ${coreMax} at ${fullAt}`);
  }
  if (entry.older) ok(entry.older(), `${t}: a state on no downhillRev has no standard parts`);
  await entry.extra?.(ok);
}

if (failures.length) {
  for (const f of failures) console.log(`  - ${f}`);
  console.log(`FAIL downhill-check: ${failures.length} of ${checks} checks failed`);
  process.exit(1);
}
console.log(`PASS downhill-check: ${checks} checks (${FULL ? "full" : "quick"} depth)`);
