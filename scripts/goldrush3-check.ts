/**
 * Gold Rush goldrushRev 3 (23 Dec 2026, the deep dig; docs/arcade-standard/goldrush.md "goldrushRev 3"). The rules it
 * shares with goldrushRev 2 (moving, TNT, falls, damage, recovery, the depot) are goldrush2-check's; this proves its own:
 *
 *  1. the deal: every seed of every level's list (goldrushDealV3.server.ts) banks exactly 200 through the server's
 *     replay and through the server's grader, unflagged, with six seconds to spare and one input a tick; rooms deal their
 *     level's list on goldrushRev 3, and the era pins still deal goldrushRev 2 and 1;
 *  2. the caves: the level's rows, nothing loose at the start, the finds in their own layer and kept apart, the top half
 *     worth no more than its two layers' gems, more than 200 in all;
 *  3. the rules: a tile's dig time in each layer, tunnels the same at every depth, the gems' values, no other cost of
 *     depth; goldrushRev 2 keeps its own times and values;
 *  4. replay: a random log replays to the same state, the claimed score is ignored, a changed checkpoint is caught;
 *  5. the picture: "Depth n of rows", the gauge shows the layers and the digger and nothing of what is in the cave, it
 *     covers no cell, and the digger stays within 2 px of its cell;
 *  6. the levels' plain tables, the help text's numbers and the stored result.
 *
 *   bun scripts/goldrush3-check.ts
 */
import { rngStep, rngValue, recordInput, inputAt, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import {
  goldrush2Cave, goldrush2CaveValue, goldrush2Checkpoint, goldrush2Checksum, goldrush2GameFor, goldrush2Init, goldrush2LayerOf, goldrush2LayerTop, goldrush2Step,
  GOLDRUSH3_LEVELS, GOLDRUSH3_RULES, GOLDRUSH_REV_DEEP, gr2IsGem, GR2_BED, GR2_CHECKPOINT_INTERVAL, GR2_COLS as W, GR2_CRATE, GR2_DEPOT, GR2_DIG_TICKS, GR2_DOWN,
  GR2_EMPTY, GR2_GEM, GR2_INPUT, GR2_INPUT_RANGES, GR2_LEFT, GR2_RIGHT, GR2_ROCK, GR2_RUN_TICKS, GR2_SOIL, GR2_UP, GR2_VAULT_GEMS, GR2_WALK_TICKS, type Goldrush2State,
} from "../src/lib/arcade/goldrush2";
import { DRILL_AT, N } from "../src/lib/arcade/goldrushArt.renderer";
import { GOLDRUSH_ACROSS, goldrushDepthWords, goldrushDigger } from "../src/lib/arcade/goldrushDeep.renderer";
import { drawGoldrush2, GOLDRUSH2_CELL, GOLDRUSH2_GAUGE_W, GOLDRUSH2_WORLD_H, GOLDRUSH2_WORLD_W } from "../src/lib/arcade/goldrush2.renderer";
import { setDealPin, withDealOptions } from "../src/lib/duel/dealEra";
import { goldrushDealOf } from "../src/lib/duel/goldrush";
import { generateGoldrush } from "../src/lib/duel/goldrush.server";
import { decodeGoldrush2Run, encodeGoldrush2Run, replayGoldrush3Run } from "../src/lib/duel/goldrush2";
import { GOLDRUSH3_DEALS, goldrush3DealSeed } from "../src/lib/duel/goldrushDealV3.server";
import { gradeSubmission } from "../src/lib/duel/grade";
import { PUZZLE_INSTRUCTIONS } from "../src/lib/duel/instructions";
import { GOLDRUSH3_LEVELS_PLAIN, GOLDRUSH3_NORMAL_PLAIN } from "../src/lib/levels/goldrushLevels.data";
import { LEVELS, type Level } from "../src/lib/levels/levels";
import { goldrush2OracleRun, GR2_ORACLE_BY } from "./goldrush2-oracle";

const DEAL_SIZE = 120;
const REV = GOLDRUSH_REV_DEEP;
// Since 2 Jan 2027 (the signed size and the difficulty pass) rooms deal goldrushRev 4: this one is read on the deal before it.
setDealPin("arcadePreDifficulty", true);
let checks = 0;
const failures: string[] = [];
function ok(cond: boolean, label: string): void {
  checks++;
  if (!cond) failures.push(label);
}
const ev = (t: number, a: number): ArcadeInputEvent => ({ t, k: GR2_INPUT, a, b: 0, c: 0, d: 0 });
const apart = (a: number, b: number): number => Math.abs((a % W) - (b % W)) + Math.abs(Math.floor(a / W) - Math.floor(b / W));

/* 1. The deal. */
for (const level of LEVELS) {
  const list = GOLDRUSH3_DEALS[level];
  ok(list.length === DEAL_SIZE && new Set(list).size === list.length, `${level}: ${DEAL_SIZE} distinct deal seeds (${list.length})`);
  let last = 0;
  let proved = 0;
  for (const [i, seed] of list.entries()) {
    const o = goldrush2OracleRun(seed, level, REV);
    const r = o.result;
    last = Math.max(last, r.state.tick);
    const tag = `${level} deal seed ${seed}`;
    ok(r.score === 200 && !r.flagged && r.complete && r.state.rev === REV, `${tag}: the oracle's run scores ${r.score} through the server replay`);
    ok(r.state.tick <= GR2_ORACLE_BY, `${tag}: 200 with six seconds left (tick ${r.state.tick})`);
    ok(o.events.every((e, k) => k === 0 || e.t > o.events[k - 1]!.t), `${tag}: one input a tick`);
    const puzzle = generateGoldrush(i, level);
    const g = gradeSubmission(puzzle, o.raw, 3_000);
    ok(puzzle.seed === seed && puzzle.goldrushRev === REV && g.score === 200 && g.isCorrect === true && (g.extra as { flagged?: boolean }).flagged === false, `${tag}: the server's grader gives ${g.score}`);
    if (r.score === 200 && !r.flagged && g.score === 200 && r.state.tick <= GR2_ORACLE_BY) proved += 1;
  }
  console.log(`  ${level}: ${proved} of ${list.length} dealt caves proved to 200 through the server replay, the slowest at ${(last / 60).toFixed(1)} s`);
  for (const room of [0, 1, 7, 12345, 0x7fffffff, -5]) {
    const d = generateGoldrush(room, level);
    ok(list.includes(d.seed) && d.seed === goldrush3DealSeed(room, level) && d.goldrushRev === 3, `${level}: room seed ${room} deals one of the level's proved seeds on goldrushRev 3`);
    ok(level === "normal" ? d.level === undefined : d.level === level, `${level}: the level is stored only off Normal`);
    ok(goldrushDealOf(d)?.goldrushRev === 3, `${level}: the stored puzzle reads back`);
    ok(withDealOptions({ pins: ["goldrushPreDeep"] }, () => generateGoldrush(room, level)).goldrushRev === 2, `${level}: goldrushPreDeep still deals goldrushRev 2`);
    ok(withDealOptions({ pins: ["goldrushPreDepot"] }, () => generateGoldrush(room, level)).goldrushRev === 1, `${level}: goldrushPreDepot still deals goldrushRev 1`);
  }
}

/* 2. The caves. */
const ROWS: Record<Level, number> = { easy: 60, normal: 80, hard: 90, expert: 100 };
for (const level of LEVELS) {
  const lv = GOLDRUSH3_LEVELS[level];
  ok(lv.rows === ROWS[level], `${level}: ${ROWS[level]} rows`);
  const top = lv.gems[0] * GOLDRUSH3_RULES.gemValues[0]! + lv.gems[1] * GOLDRUSH3_RULES.gemValues[1]!;
  for (const seed of GOLDRUSH3_DEALS[level]) {
    const g = goldrush2Cave(seed, level, REV);
    const tag = `${level} seed ${seed}`;
    ok(g.length === W * lv.rows && g.slice(0, W).every((c) => c === GR2_EMPTY) && g.slice(-W).every((c) => c === GR2_BED), `${tag}: an open surface over ${lv.rows} rows and a bedrock floor`);
    ok(g.every((c, i) => !(c === GR2_ROCK || c >= GR2_GEM) || g[i + W] !== GR2_EMPTY), `${tag}: nothing is loose at the start`);
    ok(goldrush2CaveValue(g, REV) > 200, `${tag}: the cave holds more than 200 (${goldrush2CaveValue(g, REV)})`);
    ok(goldrush2CaveValue(g.slice(0, W * Math.floor(lv.rows / 2)), REV) <= top, `${tag}: the top half holds at most ${top}`);
    ok(g[GR2_DEPOT + W] === GR2_EMPTY, `${tag}: a route opens under the depot`);
    ok(g.filter((c) => c === GR2_CRATE).length === lv.crates, `${tag}: ${lv.crates} supply crates`);
    // Loose gems (a vault's lie side by side): each in its own layer, never next to another.
    const gems = g.map((c, i) => (gr2IsGem(c) ? i : -1)).filter((i) => i >= 0);
    const vault = gems.filter((i) => g[i] === GR2_GEM + 3 && gems.some((j) => (j === i - 1 || j === i + 1) && Math.floor(j / W) === Math.floor(i / W)));
    const free = gems.filter((i) => !vault.includes(i));
    ok(gems.length === lv.gems.reduce((a, b) => a + b, 0) + lv.vaults * GR2_VAULT_GEMS, `${tag}: every find is placed (${gems.length})`);
    ok(vault.length === lv.vaults * GR2_VAULT_GEMS, `${tag}: ${lv.vaults} vaults`);
    ok(free.every((i) => goldrush2LayerOf(Math.floor(i / W), lv.rows) === g[i]! - GR2_GEM), `${tag}: a gem of each value lies in its own layer`);
    ok(free.every((i) => free.every((j) => i === j || apart(i, j) >= 4)), `${tag}: loose finds are at least 4 tiles apart`);
  }
}

/* 3. The rules. */
{
  ok(JSON.stringify(GOLDRUSH3_RULES.digTicks) === "[12,18,28,40]" && JSON.stringify(GOLDRUSH3_RULES.gemValues) === "[2,6,15,30]" && GR2_RUN_TICKS === 5400, "dig times 12, 18, 28, 40; finds worth 2, 6, 15, 30; 90 seconds");
  for (const rev of [2, 3] as const) {
    const base = goldrush2Init(11, "normal", rev);
    const scene = (y: number, over: Record<number, number> = {}): Goldrush2State => {
      const grid = base.grid.map((_, i) => (i < W ? GR2_EMPTY : i >= base.grid.length - W ? GR2_BED : GR2_SOIL));
      grid[y * W + 4] = GR2_EMPTY;
      for (const [c, v] of Object.entries(over)) grid[Number(c)] = v;
      return { ...base, grid, loose: [], at: y * W + 4, from: y * W + 4 };
    };
    for (let b = 0; b < 4; b++) {
      const y = goldrush2LayerTop(b, base.rows);
      const want = rev === 3 ? GOLDRUSH3_RULES.digTicks[b]! : GR2_DIG_TICKS;
      const dig = goldrush2Step(scene(y), ev(1, GR2_RIGHT));
      ok(dig.moveTicks === want && dig.busy === dig.tick + want, `goldrushRev ${rev}, layer ${b + 1}: a tile digs in ${want} ticks`);
      const walk = goldrush2Step(scene(y, { [y * W + 5]: GR2_EMPTY }), ev(1, GR2_RIGHT));
      ok(walk.moveTicks === GR2_WALK_TICKS, `goldrushRev ${rev}, layer ${b + 1}: a tunnel takes ${GR2_WALK_TICKS}`);
      if (b) ok(goldrush2Step(scene(y - 1), ev(1, GR2_DOWN)).moveTicks === want, `goldrushRev ${rev}: digging down into layer ${b + 1} takes that layer's time`);
      const gem = goldrush2Step(scene(y, { [y * W + 5]: GR2_GEM + b }), ev(1, GR2_RIGHT));
      ok(gem.load === (rev === 3 ? [2, 6, 15, 30] : [1, 3, 5, 10])[b], `goldrushRev ${rev}: gem ${b + 1} is worth ${gem.load}`);
    }
  }
  ok(!JSON.stringify(Object.keys(goldrush2Init(1, "easy", REV))).includes("fuel"), "no fuel");
}

/* 4. Replay. */
for (const level of LEVELS) {
  const game = goldrush2GameFor(level, REV);
  for (const seed of [3, 99, 2024]) {
    let s = game.init(seed);
    const events: ArcadeInputEvent[] = [];
    const checkpoints = [];
    let rng = seed | 1;
    for (let t = 1; t <= GR2_RUN_TICKS && !game.isOver(s); t++) {
      rng = rngStep(rng);
      if (rngValue(rng) % 11 === 0) recordInput(events, ev(t, rngValue(rngStep(rng)) % 8), GR2_INPUT_RANGES);
      s = game.step(s, inputAt(events, t));
      if (s.tick % GR2_CHECKPOINT_INTERVAL === 0) checkpoints.push(goldrush2Checkpoint(s));
    }
    const raw = encodeGoldrush2Run({ seed, claimedScore: 200, events, endTick: s.tick, checkpoints });
    const r = replayGoldrush3Run(seed, raw, level);
    ok(goldrush2Checksum(r.state) === goldrush2Checksum(s) && r.score === game.score(s), `${level} seed ${seed}: the server's replay ends in the phone's state, score ${r.score}`);
    ok(!replayGoldrush3Run(seed, encodeGoldrush2Run({ seed, claimedScore: game.score(s), events, endTick: s.tick, checkpoints }), level).flagged, `${level} seed ${seed}: an honest log is unflagged`);
    ok(decodeGoldrush2Run(raw).claimedScore === 200 && r.score !== 200, `${level} seed ${seed}: the claimed score is ignored`);
    const bad = checkpoints.map((c, i) => (i === 0 ? { ...c, checksum: c.checksum ^ 1 } : c));
    ok(replayGoldrush3Run(seed, encodeGoldrush2Run({ seed, claimedScore: 0, events, endTick: s.tick, checkpoints: bad }), level).flagged, `${level} seed ${seed}: a changed checkpoint is flagged`);
  }
}

/* 5. The picture, through a context that notes where everything lands (rects, path points and text, in world px). */
interface Mark {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  what: string;
}
function marksOf(s: Goldrush2State, reveal = false): { marks: Mark[]; texts: string[] } {
  const marks: Mark[] = [];
  const texts: string[] = [];
  let m = [1, 0, 0, 1, 0, 0];
  /** Inside a clipped shape: what is drawn there cannot pass the shape already noted. */
  let clipped = 0;
  const stack: [number[], number][] = [];
  let shape = false;
  const at = (x: number, y: number): [number, number] => [m[0]! * x + m[2]! * y + m[4]!, m[1]! * x + m[3]! * y + m[5]!];
  const mul = (n: number[]) => {
    m = [m[0]! * n[0]! + m[2]! * n[1]!, m[1]! * n[0]! + m[3]! * n[1]!, m[0]! * n[2]! + m[2]! * n[3]!, m[1]! * n[2]! + m[3]! * n[3]!, m[0]! * n[4]! + m[2]! * n[5]! + m[4]!, m[1]! * n[4]! + m[3]! * n[5]! + m[5]!];
  };
  const note = (pts: [number, number][], what: string) => {
    if (clipped) return;
    const p = pts.map(([x, y]) => at(x, y));
    marks.push({ x0: Math.min(...p.map((q) => q[0])), y0: Math.min(...p.map((q) => q[1])), x1: Math.max(...p.map((q) => q[0])), y1: Math.max(...p.map((q) => q[1])), what });
  };
  const own: Record<string, unknown> = {
    fillStyle: "",
    save: () => stack.push([m, clipped]),
    restore: () => {
      const p = stack.pop();
      if (p) [m, clipped] = p;
    },
    translate: (x: number, y: number) => mul([1, 0, 0, 1, x, y]),
    scale: (x: number, y: number) => mul([x, 0, 0, y, 0, 0]),
    rotate: (a: number) => mul([Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), 0, 0]),
    beginPath: () => (shape = false),
    clip: () => {
      if (shape) clipped += 1;
    },
    moveTo: (x: number, y: number) => note([[x, y]], "point"),
    lineTo: (x: number, y: number) => {
      shape = true;
      note([[x, y]], "point");
    },
    fillRect: (x: number, y: number, w: number, h: number) => note([[x, y], [x + w, y + h]], `rect ${String(own["fillStyle"])}`),
    measureText: (t: string) => ({ width: t.length * 8 }),
    fillText: (t: string) => texts.push(t),
  };
  const ctx = new Proxy(own, { get: (o, k) => (k in o ? o[k as string] : () => undefined), set: (o, k, v) => ((o[k as string] = v), true) });
  drawGoldrush2(ctx as unknown as CanvasRenderingContext2D, s, { width: GOLDRUSH2_WORLD_W, height: GOLDRUSH2_WORLD_H } as never, { reveal });
  return { marks, texts };
}
const EDGE = GOLDRUSH2_WORLD_W - GOLDRUSH2_GAUGE_W;
const HUD = 78;
for (const level of LEVELS) {
  const base = goldrush2Init(GOLDRUSH3_DEALS[level][0]!, level, REV);
  const rows = GOLDRUSH3_LEVELS[level].rows;
  const row = Math.floor(rows / 2);
  const place = (y: number, dir = GR2_DOWN): Goldrush2State => {
    const at = y * W + 6;
    const from = at - (dir === GR2_DOWN ? W : dir === GR2_UP ? -W : dir === GR2_RIGHT ? 1 : -1);
    const grid = base.grid.slice();
    grid[at] = GR2_EMPTY;
    return { ...base, grid, loose: [], at, from, face: dir === GR2_LEFT ? GR2_LEFT : GR2_RIGHT };
  };
  ok(marksOf(place(43)).texts.includes(`43 of ${rows}`), `${level}: the depth reads "43 of ${rows}"`);
  const strip = (s: Goldrush2State) => JSON.stringify(marksOf(s).marks.filter((k) => k.x0 >= EDGE - 0.01 && k.y0 >= HUD - 0.01));
  const here = place(row);
  const bare = { ...here, grid: here.grid.map((c) => (c === GR2_ROCK || c >= GR2_GEM ? GR2_SOIL : c)) };
  ok(strip(here) === strip(bare) && strip(here).length > 100, `${level}: the gauge is the same with and without the finds and rocks`);
  ok(strip(here) !== strip(place(row + 6)), `${level}: the gauge moves with the digger`);
  ok(new Set(marksOf(here).marks.filter((k) => k.x0 >= EDGE && k.y1 > HUD && k.y1 - k.y0 > 60 && k.what !== "rect #07041a").map((k) => k.what)).size === 4, `${level}: the gauge marks four layers`);
  ok(marksOf(here).marks.every((k) => k.y0 < HUD || k.x1 <= EDGE + 2.01 || k.x0 >= EDGE - 0.01 || k.x1 - k.x0 > EDGE), `${level}: no cell lies under the gauge`);
  // The digger: what is drawn with it in play and not with it away, over the cave.
  for (const dir of [GR2_UP, GR2_RIGHT, GR2_DOWN, GR2_LEFT]) {
    const s = place(row, dir);
    const without = new Map<string, number>();
    for (const k of marksOf({ ...s, out: s.tick + 100 }).marks) without.set(JSON.stringify(k), (without.get(JSON.stringify(k)) ?? 0) + 1);
    const mine = marksOf(s).marks.filter((k) => {
      const key = JSON.stringify(k);
      const n = without.get(key) ?? 0;
      if (n) without.set(key, n - 1);
      return !n && k.y0 >= HUD && k.x1 < EDGE;
    });
    const C = (GOLDRUSH2_CELL * EDGE) / GOLDRUSH2_WORLD_W;
    const x0 = 6 * C;
    const y0 = Math.min(...mine.map((k) => k.y0));
    const y1 = Math.max(...mine.map((k) => k.y1));
    ok(mine.length > 8 && mine.every((k) => k.x0 >= x0 - 2 && k.x1 <= x0 + C + 2) && y1 - y0 <= C + 4, `${level}: the digger facing ${dir} is drawn within 2 px of its cell`);
  }
}

/* 5b. The signed December 2026 look (goldrushDeep.renderer.ts): section 5 measures the plain look it is drawn in place of. */
for (const level of LEVELS) {
  const run = goldrush2OracleRun(GOLDRUSH3_DEALS[level][0]!, level, REV);
  const game = goldrush2GameFor(level, REV);
  const inputs = new Map(run.events.map((e) => [e.t, e]));
  let s = game.init(GOLDRUSH3_DEALS[level][0]!) as Goldrush2State;
  let past = 0;
  let digs = 0;
  let words = true;
  while (!s.ended) {
    s = game.step(s, inputs.get(s.tick + 1) ?? null) as Goldrush2State;
    const d = goldrushDigger(s);
    if (d.digging) digs += 1;
    // Its nose, its tail and the drill's tip against the cells it moves between, in screen px on a 390 px screen.
    const px = 390 / (GOLDRUSH_ACROSS * N);
    const [axis, from, to, way] = d.dy ? [d.y, Math.floor(s.from / W), Math.floor(s.at / W), d.dy] : [d.x, s.from % W, s.at % W, d.dx];
    const mid = (axis + 0.5) * N;
    const tip = mid + way * (DRILL_AT + d.drill);
    const tail = mid - way * 12;
    const lo = Math.min(from, to) * N;
    const hi = (Math.max(from, to) + 1) * N;
    past = Math.max(past, (Math.max(tip, tail) - hi) * px, (lo - Math.min(tip, tail)) * px);
    const [a, b, c] = goldrushDepthWords(s);
    if (!s.out && a + b + c !== `Depth ${Math.floor(s.at / W)} of ${ROWS[level]}`) words = false;
  }
  ok(digs > 200 && past <= 2, `${level}: in the signed look the digger and its drill stay within 2 px of the cells it moves between (${past.toFixed(2)} px past, over ${digs} digging ticks)`);
  ok(words, `${level}: the signed look's depth reads the digger's own row of ${ROWS[level]}`);
}

/* 6. The levels, the help and the stored result. */
{
  const plain = { ...GOLDRUSH3_LEVELS_PLAIN, normal: GOLDRUSH3_NORMAL_PLAIN } as Record<Level, unknown>;
  for (const level of LEVELS) ok(JSON.stringify(plain[level]) === JSON.stringify(GOLDRUSH3_LEVELS[level]), `${level}: the Games page's table is the sim's`);
  const help = JSON.stringify(PUZZLE_INSTRUCTIONS.goldrush);
  ok(help.includes("2, 6, 15 or 30") && !help.includes("1, 3, 5 or 10"), "the help gives goldrushRev 3's gem values");
  ok(LEVELS.every((l) => help.includes(String(ROWS[l]))), "the help gives each level's depth");
  const seed = GOLDRUSH3_DEALS.expert[0]!;
  const o = goldrush2OracleRun(seed, "expert", REV);
  const extra = gradeSubmission(generateGoldrush(0, "expert"), o.raw, 3_000).extra as Record<string, unknown>;
  ok(extra["rows"] === 100 && extra["goldrushRev"] === 3 && extra["part_core"] === 200 && extra["banked"] === o.result.banked, "the stored result keeps the stamp, the rows, the value banked and the one part of 200");
}

if (failures.length) {
  console.error(`FAIL goldrush3-check: ${failures.length} of ${checks} checks`);
  for (const f of failures.slice(0, 60)) console.error(`  ${f}`);
  process.exit(1);
}
console.log(`PASS goldrush3-check: ${checks} checks`);
