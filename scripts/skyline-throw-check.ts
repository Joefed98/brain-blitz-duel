/**
 * skyline-throw-check: High Rise on skylineRev 16, the thrown floor (1 Jan 2027; docs/arcade-standard/skyline.md "skylineRev
 * 16"). The older skyline-* checks keep the older stamps.
 *
 *  1. Rooms deal rev 16 from its proved deal; the deal pin deals rev 15 as before; the levels' mirror and words agree.
 *  2. The proved deal: dealt seeds reach exactly 200 through the server's grade, by a run held to a person's limits; a
 *     sample, every seed with --full.
 *  3. The plan: weights, gusts and setbacks, by level.
 *  4. The throw: swing kept, slide by weight, wind by weight; flush, both, lean, pair, part, snap, miss, the kept tap.
 *  5. The end and the score; 6. the replay (deterministic, tamper-proof, whole numbers).
 *  7. Three strengths of player on dealt towers: the gaps, what leaning is worth and what the wind costs.
 *  8. The roof and the hanging floor are drawn where they collide; 9. the words.
 *  10. Every older stamp: 150 runs recorded before skylineRev 16 (skyline-throw-legacy-record.ts) grade and play tick by tick as they did.
 *
 *   bun scripts/skyline-throw-check.ts [--full] [--part=rules|deal|players|legacy]
 */
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { createCanvas } from "@napi-rs/canvas";
import {
  skylineCheckpoint, skylineEnded, skylineGameFor, skylineLevelFloors, skylineStands, skylineStdParts, SKYLINE_REV_PAIRS, SKYLINE_RUN_TICKS, SKYLINE_STD_SPEC_V16, type SkylineState,
} from "../src/lib/arcade/skyline";
import { sk15Cam, sk15Frame, SK15_FLOOR } from "../src/lib/arcade/skyline15Look.renderer";
import { sk16Hanging, sk16Top, sk16Tower } from "../src/lib/arcade/skyline16Look.renderer";
import {
  SKYLINE_REV_THROW, THR, throwGust, throwHold, throwHookX, throwLevelShown, throwPlan, throwRoof, throwRulesOf, throwSway, throwWeight, throwWidth,
  THROW_HEAVY, THROW_LIGHT, THROW_RULES, THROW_STANDARD, type SkylineThrow, type ThrowFloor,
} from "../src/lib/arcade/skylineThrow";
import { generateSkyline, pinSkylinePreThrow } from "../src/lib/duel/arcade.server";
import { PUZZLE_INSTRUCTIONS } from "../src/lib/duel/instructions";
import { encodeSkylineRun, replaySkylineRun } from "../src/lib/duel/skyline";
import { SKYLINE_V16_DEAL } from "../src/lib/duel/skylineDealV16.server";
import { skylineRunSummary } from "../src/lib/duel/skylineSummary";
import { gameLevelSettings } from "../src/lib/levels/gameLevels";
import { SKYLINE_PICTURE_NORMAL } from "../src/lib/levels/pictures/retro-action/skyline";
import { ACTION_LEVELS, graded } from "./action-gameplay-lib";
import { LEGACY_DEALS, legacyOutcome, SKYLINE_THROW_LEGACY, type ThrowLegacyRun } from "./skyline-throw-legacy-record";
import { HANDS, playThrow } from "./skyline-throw-players";
import { throwOracle, throwProof, throwPuzzle, THROW_SETTLE } from "./skyline-throw-deal";

const FULL = process.argv.includes("--full") || process.env["CHECKS_FULL"] === "1";
const PART = process.argv.find((a) => a.startsWith("--part="))?.slice(7);
const part = (name: string) => !PART || PART === name;
const PX = 256;
let checks = 0;
const failures: string[] = [];
function ok(cond: boolean, label: string): void {
  checks += 1;
  if (!cond) failures.push(label);
}
const gameOf = (level: string) => skylineGameFor(SKYLINE_REV_THROW, level);

if (part("rules")) {
  /* 1. Rooms and levels. */
  for (const level of ACTION_LEVELS) {
    const p = generateSkyline(level);
    const deal = SKYLINE_V16_DEAL[level];
    ok(p.skylineRev === SKYLINE_REV_THROW && deal.includes(p.seed), `rooms: ${level} deals skylineRev 16 from its proved deal`);
    ok(deal.length >= 200 && new Set(deal).size === deal.length, `deal: ${level} keeps at least 200 distinct seeds (${deal.length})`);
    const mirror = gameLevelSettings<Record<string, unknown>>("skyline", level);
    ok(level === "normal" ? !mirror : Object.entries(throwLevelShown(level)).every(([k, v]) => mirror?.[k] === v), `levels: ${level}'s mirror in gameLevels.ts is the sim's`);
  }
  ok(Object.entries(SKYLINE_PICTURE_NORMAL).every(([k, v]) => (throwLevelShown("normal") as Record<string, number>)[k] === v), "levels: the picture's Normal is the sim's");
  pinSkylinePreThrow(true);
  ok(generateSkyline("hard").skylineRev === SKYLINE_REV_PAIRS, "rooms: with skylinePreThrow pinned, skylineRev 15 is dealt");
  pinSkylinePreThrow(false);

  /* 3. The plan. */
  for (const level of ACTION_LEVELS) {
    const r = THROW_RULES[level];
    const many = SKYLINE_V16_DEAL[level].map((seed) => throwPlan(seed, r));
    const kinds = [0, 0, 0];
    for (const p of many) for (let i = 1; i < THR.floors; i++) kinds[throwWeight(p, i)]! += 1;
    const all = kinds[0]! + kinds[1]! + kinds[2]!;
    ok([r.light, r.standard, 100 - r.light - r.standard].every((want, k) => Math.abs((kinds[k]! * 100) / all - want) < 2), `plan: ${level}: the three weights come in their shares`);
    ok(many.every((p) => p.gusts.length >= 30 && p.gusts.every((g, i) => i % 3 !== 0 || (i === 0 ? g >= r.calm[0] : g - p.gusts[i - 2]! >= r.calm[0]) && p.gusts[i + 1]! > g)), `plan: ${level}: gusts all through the run, with calm between them`);
    ok(many.some((p) => p.gusts[2]! > 0) && many.some((p) => p.gusts[2]! < 0), `plan: ${level}: the wind comes from either side`);
    ok(many.every((p) => p.sets[0]! >= r.setFirst[0] && p.sets[0]! <= r.setFirst[0] + r.setFirst[1]), `plan: ${level}: the first setback is where the level says`);
    ok(JSON.stringify(throwPlan(SKYLINE_V16_DEAL[level][0]!, r)) === JSON.stringify(many[0]), `plan: ${level}: the same seed is the same tower`);
  }
  const at = (k: "gustFrom" | "swayFrom" | "fullFloors") => (["easy", "normal", "hard", "expert"] as const).map((l) => THROW_RULES[l][k]);
  ok([at("gustFrom"), at("swayFrom"), at("fullFloors")].every((a) => a.every((v, i) => i === 0 || v <= a[i - 1]!)), "plan: each level up, wind and sway start no later");

  /* 4. The throw. */
  const game = gameOf("normal");
  const base = game.init(SKYLINE_V16_DEAL.normal[0]!);
  const ROOF = throwRoof(base.thr!);
  /** A state with these floors to come, the first hanging still over `mid`, in still air. */
  function hanging(floors: readonly [w: number, k: number][], over: Partial<SkylineThrow> = {}, state: Partial<SkylineState> = {}): SkylineState {
    const plan = [...base.thr!.plan.floors];
    floors.forEach(([w, k], i) => plan.splice((i + 1) * 2, 2, w * PX, k));
    return { ...base, ...state, thr: { ...base.thr!, hang: 40, plan: { ...base.thr!.plan, floors: plan, gusts: [], sets: [] }, ...over } };
  }
  /** Flies a floor from here: its middle and its speed as it leaves the hook. Returns the state once it has stopped or gone. */
  function fly(s: SkylineState, x: number, v = 0): SkylineState {
    let q: SkylineState = { ...s, thr: { ...s.thr!, fly: s.thr!.i, mode: 1, ft: 0, fx: Math.round(x), fv: v } };
    while (q.thr!.mode !== 0 && !game.isOver(q)) q = game.step(q, false);
    return q;
  }
  const mid = (ROOF.l + ROOF.r) / 2;
  const P150: [number, number][] = [[150, THROW_STANDARD], [150, THROW_STANDARD], [150, THROW_STANDARD]];
  {
    // The throw: what it has when the crane lets go is the crane's own speed that tick.
    let s = hanging(P150);
    while (s.thr!.ph < 200_000) s = game.step(s, false);
    const before = throwHookX(s.thr!);
    const q = game.step(s, true);
    ok(q.thr!.mode === 1 && q.thr!.fv !== 0 && q.thr!.fv === q.thr!.fx - before && q.thr!.fx === throwHookX(q.thr!), "throw: a floor leaves the crane with the crane's swing");
    const n = game.step(q, false);
    ok(n.thr!.fx - q.thr!.fx === q.thr!.fv, "throw: and keeps it in the air");
    const slid = [THROW_LIGHT, THROW_STANDARD, THROW_HEAVY].map((k) => {
      const f = fly(hanging([[125, k]]), mid - 50 * PX, 500);
      return f.thr!.floors[1]!.x - (f.thr!.marks.landX - (125 * PX) / 2);
    });
    ok(slid[0]! > slid[1]! && slid[1]! > slid[2]! && slid[2]! > PX, `slide: a light floor slides furthest, a heavy one stops short (${slid.map((d) => (d / PX).toFixed(0)).join(", ")} px)`);
    const gusts = [-100_000, 100_000, 256];
    const windy = (k: number) => {
      const still = hanging([[125, k]], {}, { placed: 30, tick: 600 });
      const blown = { ...still, thr: { ...still.thr!, plan: { ...still.thr!.plan, gusts } } };
      return fly(blown, mid).thr!.marks.landX - fly(still, mid).thr!.marks.landX;
    };
    const drift = [THROW_LIGHT, THROW_STANDARD, THROW_HEAVY].map(windy);
    ok(drift[0]! > drift[1]! && drift[1]! > drift[2]! && drift[0]! > 20 * PX, `wind: it pushes a light floor most, and far enough to matter by floor 30 (${drift.map((d) => (d / PX).toFixed(0)).join(", ")} px in the air)`);
    ok(throwGust({ lv: 0, plan: { floors: [], gusts, sets: [] } }, THROW_RULES.normal.gustFrom - 1, 600) === 0, "wind: none below the level's floor");
  }
  {
    const flush = fly(hanging(P150), ROOF.l + 75 * PX + 3 * PX);
    ok(flush.placed === 1 && flush.thr!.flush === 1 && flush.thr!.floors[1]!.x === ROOF.l && !flush.thr!.lean, "flush: within 4 px of an edge lines up with it");
    ok(throwRoof(flush.thr!).r === ROOF.r, "flush: steel fills the roof beside a narrower floor, so the roof keeps its width");
    const over = fly(hanging(P150), ROOF.r - 75 * PX + 30 * PX);
    const L = over.thr!.lean!;
    ok(L.side === 1 && L.over === 30 * PX && throwRoof(over.thr!).r === ROOF.r + 30 * PX && over.placed === 1 && skylineLevelFloors(over.thr!) === 0, "lean: an overhang stays, the roof reaches with it and the tower tips that way");
    const pair = fly(over, ROOF.l + 75 * PX - 30 * PX);
    ok(pair.thr!.pairs === 1 && !pair.thr!.lean && throwRoof(pair.thr!).r - throwRoof(pair.thr!).l === ROOF.w + 60 * PX && skylineLevelFloors(pair.thr!) === 2 && pair.thr!.brace > pair.tick, "pair: the other side balances it: both kept, the roof 60 px wider, the sway steadied");
    const heavy = fly(hanging([[150, THROW_HEAVY]]), ROOF.r - 75 * PX + 30 * PX).thr!.lean!;
    const light = fly(hanging([[150, THROW_LIGHT]]), ROOF.r - 75 * PX + 30 * PX).thr!.lean!;
    ok(heavy.pull > L.pull && L.pull > light.pull && heavy.hold <= L.hold && L.hold <= light.hold, "lean: the same overhang pulls harder, and holds no longer, the heavier it is");
    const r = THROW_RULES.normal;
    ok(throwHold(r, L.pull, 30) < throwHold(r, L.pull, 10) && throwHold(r, L.pull, 60) < throwHold(r, L.pull, 30), "lean: an overhang snaps sooner the higher it is");
    const part1 = fly(over, ROOF.l + 75 * PX - 8 * PX);
    ok(part1.thr!.pairs === 0 && part1.thr!.lean!.side === 1 && part1.thr!.lean!.pull < L.pull, "pair: too little the other way leaves it tipping, but less");
    const both = fly(hanging([[175, THROW_STANDARD]], { floors: [{ ...ROOF, x: mid - 60 * PX, w: 120 * PX, l: mid - 60 * PX, r: mid + 60 * PX }] }), mid);
    ok(both.thr!.both === 1 && !both.thr!.lean && throwRoof(both.thr!).r - throwRoof(both.thr!).l === 175 * PX, "both: a floor evenly over both edges balances itself");
    let s: SkylineState = { ...over, thr: { ...over.thr!, hang: 1 } };
    const due = L.from + L.hold;
    while (!s.thr!.snaps && s.tick < due + 9) s = game.step(s, false);
    ok(s.tick === due + 1 && s.placed === 1 && throwRoof(s.thr!).r === ROOF.r && s.thr!.floors[1]!.torn === 1 && s.thr!.floors[1]!.w === 120 * PX, "snap: left too long, what hangs over breaks off at the edge and the floor still counts");
  }
  {
    const s = hanging(P150, {}, { tick: 100 });
    const lost = fly(s, ROOF.r + 30 * PX);
    ok(lost.livesLost === 1 && lost.placed === 0 && lost.thr!.hang === -THROW_RULES.normal.miss && lost.blocks.length === 1, "miss: a lamp goes and the crane is away for three seconds");
    const over = fly(s, ROOF.r - 75 * PX + 30 * PX);
    const missed = fly(over, ROOF.r + 99 * PX);
    ok(missed.thr!.lean!.from === over.thr!.lean!.from + THROW_RULES.normal.miss, "miss: an overhang's time stands still while the crane is away");
    const edge = fly(hanging([[150, THROW_LIGHT], [150, THROW_HEAVY]], {}, { tick: 100 }), ROOF.r - 20 * PX - THR.fall * 900, 900);
    ok(edge.livesLost === 1 && edge.thr!.marks.lostSlid === 1 && edge.thr!.i === 2, "miss: a floor can land and slide off; the next one waits its turn");
    const third = fly({ ...s, livesLost: 2, lives: 1, placed: 12 }, 0);
    ok(Boolean(third.missed) && skylineEnded(third) && !skylineStands(third) && third.placed === 12, "end: the third miss ends the run, its floors kept");
    // A tap as the next floor comes down is kept for it.
    let early = hanging(P150, { hang: THR.lower - THR.early });
    early = game.step(early, true);
    ok(early.thr!.mode === 0, "tap: too soon to go");
    while (early.thr!.hang < THR.lower) early = game.step(early, false);
    ok(early.thr!.mode === 1, "tap: a tap just before the floor is ready lets it go as soon as it is");
    let far = game.step(hanging(P150, { hang: -30 }), true);
    while (far.thr!.hang < THR.lower + 5) far = game.step(far, false);
    ok(far.thr!.mode === 0, "tap: one long before it is ready is forgotten");
  }

  /* 5. The end and the score. */
  for (const level of ACTION_LEVELS) {
    const r = THROW_RULES[level];
    const b = gameOf(level).init(5);
    const of = (placed: number, flush: number) => ({ ...b, acted: 1, placed, perfects: flush, thr: { ...b.thr!, flush } }) as SkylineState;
    const full = skylineStdParts(of(r.fullFloors, r.fullLevel))!;
    ok(full.length === 2 && full[0]!.points === 160 && full[1]!.points === 40 && gameOf(level).score(of(r.fullFloors, r.fullLevel)) === 200, `score: ${level}: height 160 and level floors 40 are exactly 200`);
    ok(gameOf(level).score(of(r.fullFloors - 1, r.fullLevel)) < 200 && gameOf(level).score(of(r.fullFloors, r.fullLevel - 1)) < 200 && gameOf(level).score(of(99, 99)) === 200, `score: ${level}: a floor short of either is less, past both is still 200`);
    ok(gameOf(level).score(of(0, 0)) === 1 && gameOf(level).score(b) === 0, `score: ${level}: a played run is 1, an untouched one 0`);
  }
  ok(SKYLINE_STD_SPEC_V16.parts.reduce((a, p) => a + p.max, 0) === 200, "score: the spec's parts sum to 200");
  {
    const late = { ...hanging(P150), tick: SKYLINE_RUN_TICKS - 3 };
    const q = fly(late, mid);
    ok(game.isOver(q) && q.tick === SKYLINE_RUN_TICKS && q.placed === 1 && skylineStands(q) && q.thr!.mode === 0 && q.thr!.marks.late === 1, "end: a floor in the air at the buzzer comes down and counts");
    const gone = fly(late, ROOF.r + 40 * PX);
    ok(game.isOver(gone) && gone.placed === 0 && gone.livesLost === 1, "end: one that misses after the buzzer is a miss");
    ok(game.step(q, true) === q, "end: nothing after it counts");
    let idle = base;
    while (!game.isOver(idle)) idle = game.step(idle, false);
    ok(idle.tick === SKYLINE_RUN_TICKS && game.score(idle) === 0, "end: an untouched run ends at 60 s on 0");
  }

  /* 6. The replay. */
  const ints = (v: unknown): boolean => (typeof v === "number" ? Number.isInteger(v) : Array.isArray(v) ? v.every(ints) : v && typeof v === "object" ? Object.values(v).every(ints) : true);
  for (const level of ACTION_LEVELS) {
    const seed = SKYLINE_V16_DEAL[level][3]!;
    const run = playThrow(seed, level, HANDS.good);
    const a = throwProof(seed, level, run.taps);
    ok(a.raw === throwProof(seed, level, run.taps).raw && !a.flagged && a.score === gameOf(level).score(run.s), `replay: ${level}: a good player's run replays the same (${a.score})`);
    ok(graded(throwPuzzle(seed, level), a.raw.replace(/\|\d+\|/, "|200|")).flagged, `replay: ${level}: a claimed score the replay doesn't give is flagged`);
    const cps = a.raw.split("|");
    ok(graded(throwPuzzle(seed, level), [...cps.slice(0, 2), cps[2]!.split(",").slice(1).join(","), ...cps.slice(3)].join("|")).flagged, `replay: ${level}: a log with a tap taken out is flagged`);
    let whole = true;
    let inside = true;
    let s = gameOf(level).init(seed);
    const on = new Set(run.taps);
    while (!gameOf(level).isOver(s)) {
      s = gameOf(level).step(s, on.has(s.tick + 1));
      if (!ints(s.thr)) whole = false;
      const top = throwRoof(s.thr!);
      if (top.l < THR.plot[0] || top.r > THR.plot[1] || top.r - top.l < THR.least) inside = false;
    }
    ok(whole && inside, `replay: ${level}: whole numbers, every roof inside the plot`);
    const sum = skylineRunSummary(seed, a.raw, SKYLINE_REV_THROW, level);
    ok(sum.placed === run.s.placed && sum.floors.length === run.s.blocks.length && sum.thrown!.pairs === run.s.thr!.pairs && sum.floors.filter((f) => f.kind === "perfect").length <= sum.perfects && sum.losses.length === run.s.livesLost, `replay: ${level}: the reveal's tower is the run's`);
  }
  ok(replaySkylineRun(1, encodeSkylineRun({ seed: 1, claimedScore: 0, inputs: [], endTick: SKYLINE_RUN_TICKS, checkpoints: [] }), SKYLINE_REV_THROW).score === 0, "replay: an empty log is 0");
  {
    const a = skylineCheckpoint(base).checksum;
    const t = base.thr!;
    ok([{ fx: 9 }, { amp: 9 }, { brace: 9 }, { hang: 9 }, { mid: t.mid + 1 }, { lean: { side: 1, pull: 9, from: 0, hold: 9, at: 1, l: 0, r: 9, over: 9 } }].every((o) => skylineCheckpoint({ ...base, thr: { ...t, ...o } }).checksum !== a), "replay: the throw, the sway, the crane and the lean are in the checkpoint");
  }

  /* 8. The art: the roof and the hanging floor within 2 px of the sim. */
  {
    Object.defineProperty(globalThis, "document", { configurable: true, value: { documentElement: { dataset: {} }, createElement: () => createCanvas(1, 1) } });
    const SIZE = { width: 390, height: 735 };
    const f = sk15Frame(SIZE);
    /** The solid pixels across the storey whose middle is at `y` (a leaning one turns about it), in world px. */
    const extent = (paint: (c: CanvasRenderingContext2D) => void, y: number): [number, number] => {
      const canvas = createCanvas(SIZE.width, SIZE.height);
      const ctx = canvas.getContext("2d");
      ctx.scale(f.k, f.k);
      ctx.translate(-f.left, 0);
      paint(ctx as unknown as CanvasRenderingContext2D);
      // (Not its foot, where the storey below's deck shows beside it, a pixel or two behind in the sway.)
      const H = 10;
      const d = (ctx.getImageData(0, Math.round(y * f.k) - 6, SIZE.width, H) as { data: Uint8ClampedArray }).data;
      let lo = SIZE.width;
      let hi = 0;
      for (let i = 0; i < SIZE.width * H; i++) if (d[i * 4 + 3]! > 200) { lo = Math.min(lo, i % SIZE.width); hi = Math.max(hi, (i % SIZE.width) + 1); }
      return [lo / f.k + f.left, hi / f.k + f.left];
    };
    let worst = 0;
    let roofs = 0;
    let hooks = 0;
    for (const level of ACTION_LEVELS) {
      const run = playThrow(SKYLINE_V16_DEAL[level][1]!, level, HANDS.master);
      const on = new Set(run.taps);
      let s = gameOf(level).init(SKYLINE_V16_DEAL[level][1]!);
      while (!gameOf(level).isOver(s)) {
        s = gameOf(level).step(s, on.has(s.tick + 1));
        const t = s.thr!;
        const roof: ThrowFloor = throwRoof(t);
        if (s.tick % 20 || roof.i < 0 || s.tick - roof.born < 14) continue;
        const cam = sk15Cam(f, sk16Top(t));
        const sway = throwSway(t, s.placed) / PX;
        const lean = t.lean ? t.lean.side * 0.03 : 0;
        const [lo, hi] = extent((c) => sk16Tower(c, s, f, cam, { up: sk16Top(t), tick: s.tick, sway, lean }), cam.roof + SK15_FLOOR / 2);
        // (An edge the sway has carried off the side of the screen has nothing to compare.)
        for (const [drawn, real] of [[lo, roof.l / PX + sway], [hi, roof.r / PX + sway]] as const) if (real > 0 && real < 390) worst = Math.max(worst, Math.abs(drawn - real));
        roofs++;
        if (t.hang < 20 || t.mode) continue;
        const foot = cam.roof - cam.hang;
        const [a, b] = extent((c) => sk16Hanging(c, t, t.i, throwHookX(t) / PX, foot, 195, cam.jib, cam.eye, 0), foot - SK15_FLOOR / 2);
        const w = throwWidth(t.plan, t.i);
        for (const [drawn, real] of [[a, (throwHookX(t) - w / 2) / PX], [b, (throwHookX(t) + w / 2) / PX]] as const) if (real > 0 && real < 390) worst = Math.max(worst, Math.abs(drawn - real));
        hooks++;
      }
    }
    ok(roofs > 200 && hooks > 100 && worst <= 2, `art: the roof and the hanging floor are drawn within 2 px of where they collide (${roofs} roofs, ${hooks} floors, worst ${worst.toFixed(2)} px)`);
    Reflect.deleteProperty(globalThis, "document");
  }

  /* 9. The words. */
  const help = JSON.stringify(PUZZLE_INSTRUCTIONS.skyline);
  ok(!/overcharge|gold|\bstreak\b|rescue|trim|narrow floor|40 floors/i.test(help), "words: the help names nothing the stamp dropped");
  ok(["Weights", "Overhangs", "Wind", "Setbacks", "Next floors", "A miss"].every((w) => help.includes(w)), "words: the help explains the weights, the lean, the wind, the setbacks, the preview and a miss");
}

/* 2. The proved deal. */
if (part("deal"))
  for (const level of ACTION_LEVELS) {
    const seeds = SKYLINE_V16_DEAL[level].filter((_, i) => FULL || i % 15 === 0);
    let at200 = 0;
    let human = 0;
    for (const seed of seeds) {
      const o = throwOracle(seed, level);
      const g = throwProof(seed, level, o.taps);
      if (g.score === 200 && !g.flagged && g.state.placed >= throwRulesOf(g.state.thr!).fullFloors) at200++;
      // No tap sooner than it takes to see the floor that has come down.
      const s = new Map<number, number>();
      let q = gameOf(level).init(seed);
      while (!gameOf(level).isOver(q)) { q = gameOf(level).step(q, o.taps.includes(q.tick + 1)); if (q.thr!.marks.drop === q.tick) s.set(q.tick, q.thr!.hang); }
      if (o.taps.every((t) => (s.get(t) ?? 0) >= THROW_SETTLE)) human++;
    }
    ok(at200 === seeds.length, `deal: ${level}: ${at200} of ${seeds.length} seeds reach 200 through the server's grade`);
    ok(human === seeds.length, `deal: ${level}: no tap sooner than ${THROW_SETTLE} ticks after its floor comes in (${human} of ${seeds.length})`);
  }

/* 7. The players. */
if (part("players"))
  for (const level of ACTION_LEVELS) {
    const seeds = SKYLINE_V16_DEAL[level].slice(0, 24);
    const mean = (h: (typeof HANDS)["master"], value: (s: SkylineState) => number = (s) => s.placed) => seeds.reduce((a, seed) => a + value(playThrow(seed, level, h).s), 0) / seeds.length;
    const [master, good, beginner] = [mean(HANDS.master), mean(HANDS.good), mean(HANDS.beginner)];
    const never = mean({ ...HANDS.master, lean: 0 });
    const windless = mean({ ...HANDS.master, wind: 0 });
    const score = (s: SkylineState) => gameOf(level).score(s);
    const points = mean(HANDS.good, score);
    const say = `${master.toFixed(1)} / ${good.toFixed(1)} / ${beginner.toFixed(1)}, never leans ${never.toFixed(1)}, ignores the wind ${windless.toFixed(1)}`;
    console.log(`players: ${level}: ${say}`);
    ok(master - good >= 12 && good - beginner >= 11, `players: ${level}: master, good and beginner are at least 12 and 11 floors apart (${say})`);
    ok(master - never >= 4, `players: ${level}: leaning on purpose is worth four floors or more to a master (${say})`);
    ok(master - windless >= 4, `players: ${level}: not allowing for the wind costs a master four floors or more (${say})`);
    // Changed 2 Jan 2027 at Joe's ask (the score was too harsh; this read points < 130): where each player's average lands.
    const [top, low, straight] = [mean(HANDS.master, score), mean(HANDS.beginner, score), mean({ ...HANDS.master, lean: 0 }, score)];
    const marks = `${top.toFixed(0)} / ${points.toFixed(0)} / ${low.toFixed(0)}, never leans ${straight.toFixed(0)}`;
    console.log(`points: ${level}: ${marks}`);
    ok(low >= (level === "easy" ? 50 : 60) && low <= 100 && points >= 130 && points <= 165 && top >= 185, `players: ${level}: a beginner scores 60 to 100 (50 on Easy, whose full height is further up), a good player 130 to 165 and a master 185 or more (${marks})`);
    ok(top - straight >= 8, `players: ${level}: a master who never leans scores well below one who does (${marks})`);
    ok(seeds.every((seed) => score(playThrow(seed, level, HANDS.good).s) < 200), `players: ${level}: no good, steady player reaches 200`);
  }

/* 10. Older stamps. */
if (part("legacy")) {
  const { runs } = JSON.parse(gunzipSync(readFileSync(SKYLINE_THROW_LEGACY)).toString()) as { runs: ThrowLegacyRun[] };
  for (const [rev, level] of LEGACY_DEALS) {
    const own = runs.filter((r) => ((r.puzzle as { skylineRev?: number }).skylineRev ?? null) === rev && ((r.puzzle as { level?: string }).level ?? "normal") === level);
    const same = own.filter((r) => {
      const now = legacyOutcome(r.puzzle, r.raw);
      return now.score === r.score && now.tick === r.tick && now.extra === r.extra && now.states === r.states;
    }).length;
    ok(own.length === 5 && same === 5, `legacy: skylineRev ${rev ?? "none"} ${level}: ${same} of ${own.length} recorded runs grade and play as before`);
  }
}

for (const f of failures) console.log(`FAIL ${f}`);
console.log(`skyline-throw-check${PART ? ` (${PART})` : ""}: ${checks - failures.length} passed, ${failures.length} failed`);
if (failures.length) process.exit(1);
