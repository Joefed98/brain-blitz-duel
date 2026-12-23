/**
 * Gold Rush (goldrushRev 1, Retro, Dec 2026; docs/arcade-standard/goldrush.md):
 *
 *  1. the deal: every seed of every level's list (goldrushDeal.server.ts) scores exactly 200 through the server replay
 *     (the oracle's run: every gem of all three depths, no life lost, out by the ladder with the par lamp left), each
 *     list is GR_DEAL_SIZE distinct seeds, a room deals from its level's list, Normal stores no level;
 *  2. the caves: a route from the shaft to the chamber holds every gem, rocks rest (on dirt, or a rock on dirt) where the route never digs, beetle
 *     tunnels and loops are open, the last depth has no hatch;
 *  3. the rules: digging and walking take their ticks, a gem fills the pack, the chamber opens at the quota, the ladder
 *     banks the pack, the hatch goes down, a rock left without support shakes then falls and crushes, a prop braces it,
 *     TNT clears a 3 × 3 (rocks and beetles too), a beetle's touch costs a life, the lamp going out ends the run;
 *  4. replay: deterministic, a phone's log replays to the same state, the claimed score is ignored, a changed
 *     checkpoint is caught; the input format is kind 10, values 0 … 8;
 *  5. scoring: no input 0, a played run at least 1, a pack not carried out scores no gems;
 *  6. the levels: the Games page's plain table (goldrushLevels.data.ts) is the sim's own; the art draws each cell's
 *     sprite inside its 10 × 10 tile (the bounds rule); scenery ore sits only in dealt dirt, inside its cell.
 *
 *   bun scripts/goldrush-check.ts
 */
import { inputAt, recordInput, rngStep, rngValue, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import {
  GOLDRUSH_LEVELS, goldrushCave, goldrushChecksum, goldrushCheckpoint, goldrushFullValue, goldrushGameFor, goldrushInit, goldrushOpen, goldrushQuota, goldrushStdParts, goldrushStep,
  GR_ARM_PROP, GR_ARM_TNT, GR_BED, GR_CHECKPOINT_INTERVAL, GR_DEPTHS, GR_DIG_TICKS, GR_DIRT, GR_DOWN, GR_EMPTY, GR_FALL_TICKS, GR_GEM, GR_GEM_VALUE,
  GR_HATCH, GR_INPUT, GR_INPUT_RANGES, GR_LADDER, GR_LEFT, GR_LIVES, GR_PROP, GR_RELEASE, GR_RIGHT, GR_ROCK, GR_TAKE_EXIT, GR_TAKE_HATCH, GR_UP,
  GR_WALK_TICKS, GR_WOBBLE_TICKS, type GoldrushState,
} from "../src/lib/arcade/goldrush";
import { GOLDRUSH_CELL_SPRITES, goldrushOreSpot } from "../src/lib/arcade/goldrush.renderer";
import { decodeGoldrushRun, encodeGoldrushRun, replayGoldrushRun } from "../src/lib/duel/goldrush";
import { generateGoldrush } from "../src/lib/duel/goldrush.server";
import { GOLDRUSH_DEALS, goldrushDealSeed } from "../src/lib/duel/goldrushDeal.server";
import { GOLDRUSH_LEVELS_PLAIN, GOLDRUSH_NORMAL_PLAIN } from "../src/lib/levels/goldrushLevels.data";
import { LEVELS, type Level } from "../src/lib/levels/levels";
import { goldrushOracleRun } from "./goldrush-oracle";
import { withDealOptions } from "../src/lib/duel/dealEra";

/** Seeds a level's deal list holds (scripts/goldrush-deal.ts). */
const GR_DEAL_SIZE = 120;
let checks = 0;
const failures: string[] = [];
function ok(cond: boolean, label: string): void {
  checks++;
  if (!cond) failures.push(label);
}
const ev = (t: number, a: number): ArcadeInputEvent => ({ t, k: GR_INPUT, a, b: 0, c: 0, d: 0 });
/** Steps `s` with `a` on its next tick, then `n - 1` idle ticks. */
function run(s: GoldrushState, a: number | null, n = 1): GoldrushState {
  let out = goldrushStep(s, a === null ? null : ev(s.tick + 1, a));
  for (let i = 1; i < n && !out.ended; i++) out = goldrushStep(out, null);
  return out;
}

/* 1. The deal. */
{
  const started = Date.now();
  let runs = 0;
  for (const level of LEVELS) {
    const list = GOLDRUSH_DEALS[level];
    ok(list.length === GR_DEAL_SIZE && new Set(list).size === list.length, `${level}: ${GR_DEAL_SIZE} distinct deal seeds (${list.length})`);
    let worst = 200;
    for (const seed of list) {
      const o = goldrushOracleRun(seed, level);
      runs++;
      if (o.result.score !== 200 || o.result.flagged || !o.result.escaped) {
        worst = Math.min(worst, o.result.score);
        failures.push(`${level} deal seed ${seed}: the oracle's run scores ${o.result.score} through the server replay${o.result.flagged ? " (flagged)" : ""}`);
      }
      checks++;
    }
    console.log(`  ${level}: ${list.length} deal seeds, every one 200 through the server replay${worst < 200 ? ` (worst ${worst})` : ""}`);
    for (const room of [0, 1, 7, 12345, 0x7fffffff, -5]) {
      const d = withDealOptions({ pins: ["goldrushPreDepot"] }, () => generateGoldrush(room, level));
      ok(list.includes(d.seed) && d.seed === goldrushDealSeed(room, level) && d.goldrushRev === 1, `${level}: room seed ${room} deals one of the level's proved seeds`);
      ok(level === "normal" ? d.level === undefined : d.level === level, `${level}: the level is stored only off Normal`);
    }
  }
  console.log(`  ${runs} deal runs in ${((Date.now() - started) / 1000).toFixed(1)} s`);
}

/* 2. The caves. */
for (const level of LEVELS) {
  const lv = GOLDRUSH_LEVELS[level];
  for (let seed = 1; seed <= 40; seed++) {
    for (let depth = 0; depth < GR_DEPTHS; depth++) {
      const cave = goldrushCave(seed * 7919, level, depth);
      const W = cave.cols;
      const tag = `${level} seed ${seed * 7919} depth ${depth + 1}`;
      const g = cave.grid;
      ok(g.filter((c) => c === GR_GEM).length === lv.gems, `${tag}: ${lv.gems} gems`);
      ok(cave.path.every((c, i) => i === 0 || Math.abs((c % W) - (cave.path[i - 1]! % W)) + Math.abs(Math.floor(c / W) - Math.floor(cave.path[i - 1]! / W)) === 1), `${tag}: the route is a walk of single steps`);
      ok(g.every((c, i) => c !== GR_GEM || cave.path.includes(i)), `${tag}: every gem is on the route`);
      ok(cave.path.every((c) => g[c] !== GR_ROCK && g[c] !== GR_BED), `${tag}: the route never meets a rock or the bedrock`);
      ok(g.every((c, i) => c !== GR_ROCK || g[i + W] === GR_DIRT || g[i + W] === GR_ROCK), `${tag}: every rock rests on dirt or on another rock`);
      ok(g.every((c, i) => c !== GR_ROCK || !cave.path.includes(i + W)), `${tag}: no rock rests on dirt the route digs`);
      ok(Math.floor(cave.start / W) === 0 && g[cave.start] === GR_EMPTY, `${tag}: the start is in the top row`);
      ok(g[cave.ladder] === GR_LADDER && Math.floor(cave.ladder / W) === cave.rows - 1, `${tag}: the ladder is in the chamber`);
      ok(depth === GR_DEPTHS - 1 ? cave.hatch === -1 && !g.includes(GR_HATCH) : g[cave.hatch] === GR_HATCH, `${tag}: a hatch on depths 1 and 2 only`);
      ok(cave.beetles.length === lv.beetles && cave.beetles.filter((b) => b.loop).length === lv.loops, `${tag}: ${lv.beetles} beetles, ${lv.loops} on a loop`);
      ok(cave.beetles.every((b) => b.route.every((c) => g[c] === GR_EMPTY)), `${tag}: the beetles' tunnels are open`);
    }
  }
}

/* 3. The rules (Normal seed 11's first depth, rebuilt by hand where a rule needs a scene). */
{
  const s0 = goldrushInit(11, "normal");
  const W = s0.cave.cols;
  /** A cleared cave with the digger at (x, y). */
  const scene = (x: number, y: number, fill = GR_DIRT): GoldrushState => {
    const grid = s0.grid.map((c) => (c === GR_BED || c === GR_LADDER || c === GR_HATCH ? c : fill));
    grid[y * W + x] = GR_EMPTY;
    return { ...s0, grid, rocks: [], bugs: [], at: y * W + x, from: y * W + x, cave: { ...s0.cave, beetles: [] } };
  };
  // Digging takes GR_DIG_TICKS, walking GR_WALK_TICKS.
  let s = run(scene(4, 3), GR_RIGHT);
  ok(s.at === 3 * W + 5 && s.busy === s.tick + GR_DIG_TICKS && s.grid[s.at] === GR_EMPTY, "a move into dirt digs it, in GR_DIG_TICKS");
  s = run(s, GR_LEFT, GR_DIG_TICKS + 2);
  ok(s.at === 3 * W + 4, "held, the digger moves on once the dig is done");
  s = run(s, GR_RELEASE, GR_DIG_TICKS + 1);
  const free = run(s, GR_RIGHT);
  ok(free.busy === free.tick + GR_WALK_TICKS, "a move into an open cell is a walk, in GR_WALK_TICKS");
  // A held direction repeats; a release stops.
  let h = run(scene(2, 3), GR_RIGHT, GR_DIG_TICKS * 2 + 1);
  ok(h.at === 3 * W + 5, `a held direction digs on, a cell each GR_DIG_TICKS (${h.at % W})`);
  h = run(h, GR_RELEASE, GR_DIG_TICKS * 3);
  ok(h.at === 3 * W + 5, "a release stops the digger");
  // A gem fills the pack at the depth's value.
  const gemScene = scene(3, 2);
  gemScene.grid[2 * W + 4] = GR_GEM;
  const got = run(gemScene, GR_RIGHT);
  ok(got.pack === 1 && got.packValue === GR_GEM_VALUE[0] && got.depthGems === 1, "a gem goes into the pack at the depth's value");
  // The chamber opens at the quota; the ladder banks the pack; the hatch goes down.
  const quota = goldrushQuota(s0.lv);
  const lx = s0.cave.ladder % W;
  const inChamber = { ...scene(lx + 2, s0.cave.rows - 1, GR_EMPTY), pack: quota, packValue: quota * 4, depthGems: quota - 1 };
  ok(!goldrushOpen(inChamber) && run(inChamber, GR_TAKE_EXIT).ended === 0, "the chamber is shut below the quota");
  const open = { ...inChamber, depthGems: quota };
  const out = run(open, GR_TAKE_EXIT);
  ok(out.ended === 1 && out.banked === quota && out.bankedValue === quota * 4 && out.lampLeft === open.lamp, "Exit banks the pack with the lamp left");
  const walked = run(run(open, GR_LEFT, GR_WALK_TICKS + 1), GR_LEFT);
  ok(walked.ended === 1, "walking onto the open ladder climbs out");
  const down = run(open, GR_TAKE_HATCH);
  ok(down.ended === 0 && down.depth === 1 && down.reached === 2 && down.pack === quota && down.lamp === s0.lv.lamp[1] && down.props === 2 && down.tnt === 1, "Deeper goes down the hatch: the pack kept, a fresh lamp and tools");
  // A rock left unsupported shakes, then falls and crushes the digger under it.
  const rockScene = scene(5, 6, GR_EMPTY);
  rockScene.grid[2 * W + 5] = GR_ROCK;
  rockScene.rocks = [{ c: 2 * W + 5, st: 0, t: 0 }];
  let r = run(rockScene, null);
  ok(r.rocks[0]!.st === 1 && r.rocks[0]!.t === GR_WOBBLE_TICKS, "an unsupported rock starts to shake");
  r = run(r, null, GR_WOBBLE_TICKS + GR_FALL_TICKS * 5);
  ok(r.ended === 2 && r.why === 1, `the rock falls and crushes the digger under it (ended ${r.ended}, why ${r.why})`);
  // The digger holds a rock up while he stands under it; armed, the prop goes in as he steps off.
  const held = scene(5, 4);
  held.grid[3 * W + 5] = GR_ROCK;
  held.rocks = [{ c: 3 * W + 5, st: 0, t: 0 }];
  ok(run(held, null, 60).rocks[0]!.st === 0, "a rock over the digger rests while he stands under it");
  const armed = run(held, GR_ARM_PROP);
  ok(armed.armed === GR_ARM_PROP, "Prop arms");
  const propped = run(armed, GR_RIGHT, 120);
  ok(propped.grid[4 * W + 5] === GR_PROP && propped.props === 1 && propped.propsUsed === 1 && propped.rocks[0]!.st === 0 && propped.ended === 0, "the prop goes in as he steps off and holds the rock");
  const unbraced = run(held, GR_RIGHT, GR_WOBBLE_TICKS + 30);
  ok(unbraced.rocks[0]!.st !== 0 || unbraced.rocks[0]!.c !== 3 * W + 5, "without a prop the rock comes down");
  // TNT clears a 3 × 3 where he moves next.
  const tnt = scene(2, 5);
  tnt.grid[5 * W + 4] = GR_ROCK;
  tnt.rocks = [{ c: 5 * W + 4, st: 0, t: 0 }];
  const blasted = run(run(tnt, GR_ARM_TNT), GR_RIGHT);
  ok([4, 5, 6].every((y) => [2, 3, 4].every((x) => (x === 2 && y === 5) || blasted.grid[y * W + x] === GR_EMPTY)) && blasted.rocks.length === 0 && blasted.tnt === 0 && blasted.blasts === 1, "TNT clears the 3 × 3 ahead, rocks too");
  ok(blasted.at === tnt.at, "the blast does not move the digger");
  // A beetle's touch costs a life, then a grace.
  const bug = scene(5, 5, GR_EMPTY);
  bug.cave = { ...bug.cave, beetles: [{ route: [5 * W + 4, 5 * W + 5, 5 * W + 6], loop: 0 }] };
  bug.bugs = [{ i: 0, dir: -1, t: 1, alive: 1 }];
  const bit = run(bug, null, 2);
  ok(bit.lives === GR_LIVES - 1 && bit.touches === 1, `a beetle's touch costs a life (${bit.lives})`);
  // The lamp going out ends the run; so does the clock.
  const dark = run({ ...s0, lamp: 2 }, null, 3);
  ok(dark.ended === 2 && dark.why === 3, "the lamp going out ends the run");
}

/* 4. Replay. */
{
  const game = goldrushGameFor("hard");
  for (const seed of [3, 99, 2024]) {
    let s = game.init(seed);
    const events: ArcadeInputEvent[] = [];
    const checkpoints = [];
    let rng = seed | 1;
    for (let t = 1; t <= 2400 && !game.isOver(s); t++) {
      rng = rngStep(rng);
      if (rngValue(rng) % 9 === 0) recordInput(events, ev(t, rngValue(rngStep(rng)) % 9), GR_INPUT_RANGES);
      s = game.step(s, inputAt(events, t));
      if (s.tick % GR_CHECKPOINT_INTERVAL === 0) checkpoints.push(goldrushCheckpoint(s));
    }
    const raw = encodeGoldrushRun({ seed, claimedScore: 200, events, endTick: s.tick, checkpoints });
    const r1 = replayGoldrushRun(seed, raw, "hard");
    const r2 = replayGoldrushRun(seed, raw, "hard");
    ok(goldrushChecksum(r1.state) === goldrushChecksum(s) && r1.score === game.score(s), `hard seed ${seed}: the server's replay ends in the phone's state, score ${r1.score}`);
    ok(goldrushChecksum(r2.state) === goldrushChecksum(r1.state), `hard seed ${seed}: the replay is deterministic`);
    ok(decodeGoldrushRun(raw).claimedScore === 200 && r1.score !== 200, `hard seed ${seed}: the claimed score is ignored`);
    if (checkpoints.length) {
      const bad = checkpoints.map((c, i) => (i === 0 ? { ...c, checksum: c.checksum ^ 1 } : c));
      ok(replayGoldrushRun(seed, encodeGoldrushRun({ seed, claimedScore: 0, events, endTick: s.tick, checkpoints: bad }), "hard").flagged, `hard seed ${seed}: a changed checkpoint is flagged`);
    }
  }
  ok(GR_INPUT_RANGES.length === 1 && GR_INPUT_RANGES[0]!.k === GR_INPUT, "one input kind (10)");
  const recorded = (a: number, k: number = GR_INPUT) => {
    const events: ArcadeInputEvent[] = [];
    recordInput(events, { ...ev(1, a), k }, GR_INPUT_RANGES);
    return events.length ? events[0]!.a : null;
  };
  ok([GR_RELEASE, GR_UP, GR_RIGHT, GR_DOWN, GR_LEFT, GR_ARM_PROP, GR_ARM_TNT, GR_TAKE_EXIT, GR_TAKE_HATCH].every((a) => recorded(a) === a), "values 0 … 8 are recorded as sent");
  ok(recorded(9) === GR_TAKE_HATCH && recorded(-1) === GR_RELEASE && recorded(GR_UP, 3) === null, "values out of 0 … 8 are clamped, other kinds dropped");
}

/* 5. Scoring. */
{
  const game = goldrushGameFor("normal");
  const s = goldrushInit(5, "normal");
  ok(game.score(s) === 0 && game.score({ ...s, ended: 2, why: 3, tick: 1500 }) === 0, "no input scores 0");
  ok(game.score({ ...s, acted: 1, ended: 2, why: 1 }) >= 1, "a played run scores at least 1");
  ok(game.score({ ...s, acted: 1, ended: 2, why: 1, pack: 20, packValue: 150, reached: 1 }) === 5, "a pack not carried out scores no gems (depth only)");
}

/* 5b. The revision 1 standard entry's own assertions, moved here on 22 Dec 2026 when STANDARD_ROSTER went to goldrushRev 2. */
{
  const base = goldrushInit(3, "normal");
  const part = (st: GoldrushState, key: string) => goldrushStdParts(st)!.find((p) => p.key === key)!.points;
  const partMax = goldrushStdParts({ ...base, acted: 1 })!.map((p) => [p.key, p.max].join(" ")).join(", ");
  ok(partMax === "core 120, escape 40, lives 25, depth 15", `the parts are 120, 40, 25 and 15 (${partMax})`);
  const full = goldrushFullValue(base.lv);
  ok(full === 8 * 19, "Normal's core is full at every gem of three depths (8 × (4 + 6 + 9))");
  let lineOk = true;
  for (let v = 0; v <= full + 3; v++) {
    const st: GoldrushState = { ...base, acted: 1, ended: 1, why: 0, endTick: 600, tick: 600, lampLeft: 0, lives: 1, reached: 0, banked: Math.ceil(v / 4), bankedValue: v };
    if (part(st, "core") !== Math.floor((120 * Math.min(v, full)) / full) || part(st, "escape") + part(st, "lives") + part(st, "depth") !== 0) lineOk = false;
  }
  ok(lineOk, `the core is a straight line to 120 at ${full}, with nothing else earned`);
  const out = { ...base, acted: 1, ended: 1, why: 0, endTick: 900, tick: 900, banked: 3, bankedValue: 12, lives: GR_LIVES, reached: 1 };
  ok(part({ ...base, acted: 1, ended: 2, why: 1, pack: 20, packValue: 120 }, "core") === 0, "a pack not carried out scores no gems in the core");
  ok(part({ ...out, lampLeft: base.lv.parLamp }, "escape") === 40 && part({ ...out, lampLeft: base.lv.parLamp + 600 }, "escape") === 40, "escape is full with the par lamp left or more");
  ok(part({ ...out, lampLeft: 0 }, "escape") === 0 && part({ ...out, lampLeft: base.lv.parLamp / 2 }, "escape") === 20, "escape falls on a straight line to 0 with the lamp out");
  ok(part({ ...base, acted: 1, ended: 2, why: 3, lampLeft: 999 }, "escape") === 0, "no escape points without climbing out");
  ok(part(out, "lives") === 25 && part({ ...out, lives: 2 }, "lives") === 12 && part({ ...out, lives: 1 }, "lives") === 0, "lives 25 with three kept, 12 with two, 0 with one");
  ok(part({ ...out, lives: 3, ended: 2, why: 2 }, "lives") === 0, "no lives points without climbing out");
  ok(part({ ...out, reached: 1 }, "depth") === 5 && part({ ...out, reached: 3 }, "depth") === 15 && part({ ...out, ended: 2, why: 1, reached: 2 }, "depth") === 10, "5 a depth reached, escape or not");
  const game = goldrushGameFor("normal");
  ok(game.score({ ...base, acted: 1, ended: 2, why: 1, endTick: 200, tick: 200, reached: 0 }) === 1, "a move, then crushed with an empty pack, scores 1");
  ok(goldrushStdParts({ ...base, rev: 0, acted: 1 }) === null, "a state before the standard has no standard parts");
}

/* 6. The levels and the art's bounds. */
{
  const plain = { ...GOLDRUSH_LEVELS_PLAIN, normal: GOLDRUSH_NORMAL_PLAIN } as Record<Level, unknown>;
  for (const level of LEVELS) ok(JSON.stringify(plain[level]) === JSON.stringify(GOLDRUSH_LEVELS[level]), `${level}: the Games page's table is the sim's`);
  for (const [name, sp] of Object.entries(GOLDRUSH_CELL_SPRITES)) {
    const w = Math.max(...sp.rows.map((r) => r.length));
    const h = sp.rows.length;
    // The drawn pixels' box (a sprite row's "." is clear), wherever it moves, within 2 px of its 10 × 10 cell.
    let x0 = 99, x1 = -1, y0 = 99, y1 = -1;
    sp.rows.forEach((row, y) => [...row].forEach((ch, x) => {
      if (ch === ".") return;
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    }));
    ok(sp.x + x0 - sp.move >= -2 && sp.x + x1 + sp.move <= 9 + 2 && sp.y + y0 - sp.move >= -2 && sp.y + y1 + sp.move <= 9 + 2, `the ${name} sprite (${w} × ${h}) stays within 2 px of its cell`);
    ok(sp.x + x0 >= 0 && sp.x + x1 <= 9 && sp.y + y0 >= 0 && sp.y + y1 <= 9, `the ${name} sprite at rest fills no more than its cell`);
  }
  // Scenery ore (display only) sits only in dealt dirt, inside the ore sprite's furthest offset, and never on a gem.
  const ore = GOLDRUSH_CELL_SPRITES["ore"]!;
  for (const level of LEVELS)
    for (let seed = 1; seed <= 20; seed++)
      for (let depth = 0; depth < GR_DEPTHS; depth++) {
        const cave = goldrushCave(seed, level, depth);
        const s = { ...goldrushInit(seed, level), cave, grid: cave.grid.slice(), depth };
        let n = 0;
        for (let c = 0; c < cave.grid.length; c++) {
          const o = goldrushOreSpot(s, c);
          if (!o) continue;
          n++;
          ok(cave.grid[c] === GR_DIRT && o.x >= 1 && o.x <= ore.x && o.y >= 2 && o.y <= ore.y, `${level} seed ${seed} depth ${depth + 1}: ore at cell ${c} sits in dealt dirt, inside its cell`);
        }
        ok(n >= 6, `${level} seed ${seed} depth ${depth + 1}: the cave shows scenery ore (${n})`);
      }
}

if (failures.length) {
  for (const f of failures.slice(0, 40)) console.log(`  - ${f}`);
  console.log(`FAIL goldrush-check: ${failures.length} of ${checks} checks failed`);
  process.exit(1);
}
console.log(`PASS goldrush-check: ${checks} checks`);
