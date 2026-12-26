/**
 * Gold Rush goldrushRev 2 (22 Dec 2026, the surface depot; docs/arcade-standard/goldrush.md "goldrushRev 2"):
 *
 *  1. the deal: every seed of every level's list (goldrushDealV2.server.ts) banks exactly 200 through the server replay
 *     with six seconds to spare, one input a tick; under the pin goldrushPreDeep rooms deal their level's list on
 *     goldrushRev 2 (goldrushRev 3, the deep dig, has its own check: goldrush3-check);
 *  2. the caves: nothing is loose at the start, the depot opens a route, every cave holds more than 200, the shallow half
 *     never does (a shallow loop cannot win), the vaults are shut;
 *  3. the rules: dig, tunnel and damaged speeds, tap and hold, the queued turn, gems, the depot's bank and repair, fuse,
 *     blast, chain, what a blast spares, falls, stacking, the vehicle under a rock, one blast and two, destruction and
 *     recovery (load lost, bank kept, no TNT back), crates, the buzzer and the end at 200;
 *  4. replay: a phone's random log replays to the same state, the claimed score is ignored, a changed checkpoint is
 *     caught; the input format is kind 10, values 0 … 7;
 *  5. scoring and the levels' plain tables; the art inside its cell.
 *
 *   bun scripts/goldrush2-check.ts
 */
import { inputAt, recordInput, rngStep, rngValue, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import {
  goldrush2Cave, goldrush2CaveValue, goldrush2Checkpoint, goldrush2Checksum, goldrush2GameFor, goldrush2Init, goldrush2Step, gr2GemValue, gr2IsGem,
  GOLDRUSH2_LEVELS, GR2_BED, GR2_CHECKPOINT_INTERVAL, GR2_COLS, GR2_CRATE, GR2_DEPOT, GR2_DIG_TICKS, GR2_DOWN, GR2_EMPTY, GR2_FALL_TICKS, GR2_FUSE_TICKS,
  GR2_GEM, GR2_INPUT, GR2_INPUT_RANGES, GR2_LEFT, GR2_RECOVER, GR2_RECOVER_OFF, GR2_RECOVER_TICKS, GR2_RELEASE, GR2_REPEAT_TICKS, GR2_RESPAWN_TICKS,
  GR2_RIGHT, GR2_ROCK, GR2_RUN_TICKS, GR2_SOIL, GR2_TNT, GR2_UP, GR2_WALK_TICKS, GR2_WOBBLE_TICKS, type Goldrush2State,
} from "../src/lib/arcade/goldrush2";
import { decodeGoldrush2Run, encodeGoldrush2Run, replayGoldrush2Run } from "../src/lib/duel/goldrush2";
import { withDealOptions } from "../src/lib/duel/dealEra";
import { goldrushDealOf } from "../src/lib/duel/goldrush";
import { generateGoldrush } from "../src/lib/duel/goldrush.server";
import { GOLDRUSH2_DEALS, goldrush2DealSeed } from "../src/lib/duel/goldrushDealV2.server";
import { GOLDRUSH2_LEVELS_PLAIN, GOLDRUSH2_NORMAL_PLAIN } from "../src/lib/levels/goldrushLevels.data";
import { LEVELS, type Level } from "../src/lib/levels/levels";
import { goldrush2OracleRun, GR2_ORACLE_BY } from "./goldrush2-oracle";

const DEAL_SIZE = 120;
let checks = 0;
const failures: string[] = [];
function ok(cond: boolean, label: string): void {
  checks++;
  if (!cond) failures.push(label);
}
const W = GR2_COLS;
const ev = (t: number, a: number): ArcadeInputEvent => ({ t, k: GR2_INPUT, a, b: 0, c: 0, d: 0 });
/** Steps `s` with `a` on its next tick, then `n - 1` ticks with none. */
function run(s: Goldrush2State, a: number | null, n = 1): Goldrush2State {
  let out = goldrush2Step(s, a === null ? null : ev(s.tick + 1, a));
  for (let i = 1; i < n && !out.ended; i++) out = goldrush2Step(out, null);
  return out;
}

/* 1. The deal. */
for (const level of LEVELS) {
  const list = GOLDRUSH2_DEALS[level];
  ok(list.length === DEAL_SIZE && new Set(list).size === list.length, `${level}: ${DEAL_SIZE} distinct deal seeds (${list.length})`);
  let last = 0;
  for (const seed of list) {
    const o = goldrush2OracleRun(seed, level);
    last = Math.max(last, o.result.state.tick);
    ok(o.result.score === 200 && !o.result.flagged && o.result.complete, `${level} deal seed ${seed}: the oracle's run scores ${o.result.score} through the server replay`);
    ok(o.result.state.tick <= GR2_ORACLE_BY, `${level} deal seed ${seed}: 200 with six seconds left (tick ${o.result.state.tick})`);
    ok(o.events.every((e, i) => i === 0 || e.t > o.events[i - 1]!.t), `${level} deal seed ${seed}: one input a tick`);
  }
  console.log(`  ${level}: ${list.length} deal seeds, every one 200 through the server replay, the slowest at ${(last / 60).toFixed(1)} s`);
  for (const room of [0, 1, 7, 12345, 0x7fffffff, -5]) {
    const d = withDealOptions({ pins: ["goldrushPreDeep"] }, () => generateGoldrush(room, level));
    ok(list.includes(d.seed) && d.seed === goldrush2DealSeed(room, level) && d.goldrushRev === 2, `${level}: room seed ${room} deals one of the level's proved seeds on goldrushRev 2`);
    ok(level === "normal" ? d.level === undefined : d.level === level, `${level}: the level is stored only off Normal`);
    ok(goldrushDealOf(d)?.goldrushRev === 2, `${level}: the stored puzzle reads back`);
  }
}

/* 2. The caves. */
for (const level of LEVELS) {
  const lv = GOLDRUSH2_LEVELS[level];
  for (const seed of GOLDRUSH2_DEALS[level].slice(0, 40)) {
    const g = goldrush2Cave(seed, level);
    const tag = `${level} seed ${seed}`;
    ok(g.length === W * lv.rows && g.slice(0, W).every((c) => c === GR2_EMPTY) && g.slice(-W).every((c) => c === GR2_BED), `${tag}: an open surface over ${lv.rows} rows and a bedrock floor`);
    ok(g.every((c, i) => !(c === GR2_ROCK || c >= GR2_GEM) || g[i + W] !== GR2_EMPTY), `${tag}: nothing is loose at the start`);
    ok(goldrush2CaveValue(g) > 200, `${tag}: the cave holds more than 200 (${goldrush2CaveValue(g)})`);
    const shallow = goldrush2CaveValue(g.slice(0, W * Math.floor(lv.rows / 2)));
    ok(shallow < 100, `${tag}: the shallow half holds less than half of 200 (${shallow}), so shallow loops cannot win`);
    ok(g[GR2_DEPOT + W] === GR2_EMPTY, `${tag}: a route opens under the depot`);
    ok(g.filter((c) => c === GR2_CRATE).length === lv.crates, `${tag}: ${lv.crates} supply crates`);
  }
}

/* 3. The rules. */
{
  const base = goldrush2Init(11, "normal");
  /** Solid soil (or `fill`) with an open surface and the vehicle at (x, y). */
  const scene = (x: number, y: number, fill = GR2_SOIL, over: Record<number, number> = {}): Goldrush2State => {
    const grid = base.grid.map((_, i) => (i < W ? GR2_EMPTY : i >= base.grid.length - W ? GR2_BED : fill));
    grid[y * W + x] = GR2_EMPTY;
    for (const [c, v] of Object.entries(over)) grid[Number(c)] = v;
    return { ...base, grid, loose: [], at: y * W + x, from: y * W + x };
  };
  const at = (x: number, y: number) => y * W + x;
  const dig = run(scene(4, 3), GR2_RIGHT);
  ok(dig.at === at(5, 3) && dig.busy === dig.tick + GR2_DIG_TICKS && dig.grid[dig.at] === GR2_EMPTY, "a move into soil digs it, in GR2_DIG_TICKS");
  const back = run(run(run(dig, GR2_RELEASE, GR2_DIG_TICKS), GR2_LEFT), null);
  ok(back.at === at(4, 3) && back.moveTicks === GR2_WALK_TICKS && GR2_WALK_TICKS < GR2_DIG_TICKS, "the tunnel stays and is quicker");
  ok(run(run(scene(4, 3), GR2_RIGHT, 4), GR2_RELEASE, 90).at === at(5, 3), "a tap moves one tile");
  ok(run(run(scene(2, 3), GR2_RIGHT, GR2_REPEAT_TICKS + GR2_DIG_TICKS * 3), GR2_RELEASE, 60).at >= at(5, 3), "a held direction keeps digging");
  const turn = run(run(scene(4, 3), GR2_RIGHT, 5), GR2_DOWN, GR2_DIG_TICKS);
  ok(turn.at === at(5, 4), "a press during a move is the queued turn");
  ok(run(scene(4, 3, GR2_SOIL, { [at(5, 3)]: GR2_ROCK }), GR2_RIGHT, 30).at === at(4, 3) && run(scene(4, 3, GR2_SOIL, { [at(5, 3)]: GR2_BED }), GR2_RIGHT, 30).at === at(4, 3), "rock and bedrock stop the vehicle");
  // Gems, the depot, the buzzer.
  for (let t = 0; t < 4; t++) {
    const g = run(scene(4, 3, GR2_SOIL, { [at(5, 3)]: GR2_GEM + t }), GR2_RIGHT);
    ok(g.load === [1, 3, 5, 10][t] && g.carried === 1 && g.banked === 0, `gem ${t + 1} goes aboard worth ${[1, 3, 5, 10][t]}, unbanked`);
  }
  const home = run(run({ ...scene(GR2_DEPOT, 1), carried: 4, load: 22, hull: 1 }, GR2_UP), null, 12);
  ok(home.banked === 22 && home.load === 0 && home.trips === 1 && home.hull === 2, "reaching the depot banks the load and repairs the vehicle");
  const late = run({ ...scene(3, 6), carried: 4, load: 22, banked: 10, tick: GR2_RUN_TICKS - 2, acted: 1 }, null, 4);
  ok(late.ended === 2 && late.tick === GR2_RUN_TICKS && goldrush2GameFor("normal").score(late) === 10, "at the buzzer the bank stands and the load is lost");
  const full = run(run({ ...scene(GR2_DEPOT, 1), carried: 4, load: 22, banked: 190 }, GR2_UP), null, 12);
  ok(full.ended === 1 && goldrush2GameFor("normal").score(full) === 200, "200 banked ends the run");
  // TNT: the fuse, the 3 × 3, what it spares.
  const kinds = { [at(4, 5)]: GR2_ROCK, [at(5, 5)]: GR2_GEM + 2, [at(6, 5)]: GR2_CRATE, [at(4, 6)]: GR2_BED, [at(4, 7)]: GR2_ROCK, [at(7, 6)]: GR2_ROCK };
  let b = run(scene(5, 6, GR2_SOIL, kinds), GR2_TNT);
  ok(b.tnt === base.tnt - 1 && b.charges.length === 1, "one tap places one charge");
  ok(run(b, GR2_TNT).charges.length === 1 && run(b, GR2_TNT).tnt === base.tnt - 1, "a tile takes one charge");
  ok(run({ ...scene(5, 6), tnt: 0 }, GR2_TNT).charges.length === 0, "no TNT, no charge");
  b = { ...scene(5, 12, GR2_SOIL, kinds), charges: b.charges.map((q) => ({ ...q })) };
  ok(run(b, null, GR2_FUSE_TICKS - 2).blasts === 0, "the fuse burns GR2_FUSE_TICKS");
  const blown = run(b, null, GR2_FUSE_TICKS + 1);
  ok(blown.blasts === 1 && blown.grid[at(4, 5)] === GR2_EMPTY && blown.grid[at(4, 7)] === GR2_EMPTY && blown.grid[at(6, 7)] === GR2_EMPTY, "the blast clears soil and rock one tile each way");
  ok(blown.grid[at(4, 6)] === GR2_BED && blown.grid[at(5, 5)] === GR2_GEM + 2 && blown.grid[at(6, 5)] === GR2_CRATE && blown.grid[at(7, 6)] === GR2_ROCK, "bedrock, gems, crates and the rock outside survive");
  const chain = run({ ...scene(5, 12), charges: [{ c: at(5, 6), t: 5 }, { c: at(6, 7), t: 150 }, { c: at(9, 9), t: 150 }] }, null, 6);
  ok(chain.blasts === 2 && chain.chained === 1 && chain.charges.length === 1, "a blast sets off the charges in its reach, no others");
  // One blast damages, a second destroys.
  const hit = run({ ...scene(5, 6), carried: 2, load: 8, banked: 30, charges: [{ c: at(5, 6), t: 1 }] }, null);
  ok(hit.hull === 1 && hit.damages === 1 && hit.load === 8 && !hit.out, "one blast damages the vehicle and leaves the load");
  const slow = run(run(hit, null, 2), GR2_RIGHT);
  ok(slow.moveTicks * 3 === GR2_WALK_TICKS * 4 || slow.moveTicks * 3 === GR2_DIG_TICKS * 4, "a damaged vehicle is a quarter slower");
  const gone = run({ ...hit, charges: [{ c: hit.at, t: 1 }] }, null);
  ok(gone.out > 0 && gone.lost === 1 && gone.load === 0 && gone.banked === 30 && gone.lostValue === 8, "a second destroys it: the load lost, the bank kept");
  ok(run({ ...scene(5, 6), charges: [{ c: at(5, 6), t: 1 }, { c: at(6, 6), t: 90 }] }, null).out > 0, "two charges going off together destroy it");
  const respawn = run(gone, null, GR2_RESPAWN_TICKS);
  ok(respawn.out === 0 && respawn.at === GR2_DEPOT && respawn.hull === 2 && respawn.tnt === gone.tnt, "back at the depot after GR2_RESPAWN_TICKS, with no TNT given back");
  // Falls.
  const under = scene(5, 6, GR2_SOIL, { [at(5, 5)]: GR2_ROCK });
  ok(run(under, null, 200).lost === 0, "the vehicle holds up a rock resting on it");
  const left = run(under, GR2_RIGHT, GR2_WOBBLE_TICKS + GR2_FALL_TICKS + 4);
  ok(left.grid[at(5, 6)] === GR2_ROCK && left.grid[at(5, 5)] === GR2_EMPTY && left.lost === 0, "driven out from under, the rock shakes and falls behind");
  const crushed = run(scene(5, 8, GR2_SOIL, { [at(5, 5)]: GR2_ROCK, [at(5, 6)]: GR2_EMPTY, [at(5, 7)]: GR2_EMPTY }), null, GR2_WOBBLE_TICKS + GR2_FALL_TICKS * 3 + 4);
  ok(crushed.lost === 1 && crushed.out > 0, "a falling rock destroys the vehicle");
  const caught = run(scene(5, 8, GR2_SOIL, { [at(5, 5)]: GR2_GEM + 3, [at(5, 6)]: GR2_EMPTY, [at(5, 7)]: GR2_EMPTY }), null, GR2_WOBBLE_TICKS + GR2_FALL_TICKS * 3 + 4);
  ok(caught.load === 10 && caught.lost === 0, "a falling gem is collected on contact at its value");
  const pile = run(scene(1, 1, GR2_SOIL, { [at(8, 5)]: GR2_ROCK, [at(8, 6)]: GR2_GEM + 1, [at(8, 7)]: GR2_GEM + 2, [at(8, 8)]: GR2_EMPTY, [at(8, 9)]: GR2_EMPTY }), null, 200);
  ok(pile.grid[at(8, 9)] === GR2_GEM + 2 && pile.grid[at(8, 8)] === GR2_GEM + 1 && pile.grid[at(8, 7)] === GR2_ROCK, "falling gems stack in order and end up under the rock");
  // Crates and recovery.
  const crate = run(scene(4, 3, GR2_SOIL, { [at(5, 3)]: GR2_CRATE }), GR2_RIGHT);
  ok(crate.tnt === base.tnt + GOLDRUSH2_LEVELS.normal.crateTnt && crate.grid[at(5, 3)] === GR2_EMPTY && crate.load === 0, "a crate gives its TNT once and no points");
  const loaded = { ...scene(5, 9), carried: 5, load: 31, banked: 12 };
  ok(run(run(loaded, GR2_RECOVER, GR2_RECOVER_TICKS - 5), GR2_RECOVER_OFF, 30).recoveries === 0, "recovery let go early does nothing");
  const rec = run(loaded, GR2_RECOVER, GR2_RECOVER_TICKS + 2);
  ok(rec.recoveries === 1 && rec.load === 0 && rec.banked === 12 && rec.out > 0, "recovery held costs the load and the respawn, never the bank");
  ok(run(rec, null, GR2_RESPAWN_TICKS).at === GR2_DEPOT && run(rec, null, GR2_RESPAWN_TICKS).banked === 12, "recovery ends at the depot and banks nothing");
}

/* 4. Replay. */
for (const level of LEVELS) {
  const game = goldrush2GameFor(level);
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
    const r1 = replayGoldrush2Run(seed, raw, level);
    ok(!replayGoldrush2Run(seed, encodeGoldrush2Run({ seed, claimedScore: game.score(s), events, endTick: s.tick, checkpoints }), level).flagged, `${level} seed ${seed}: an honest log is unflagged`);
    ok(goldrush2Checksum(r1.state) === goldrush2Checksum(s) && r1.score === game.score(s), `${level} seed ${seed}: the server's replay ends in the phone's state, score ${r1.score}`);
    ok(goldrush2Checksum(replayGoldrush2Run(seed, raw, level).state) === goldrush2Checksum(r1.state), `${level} seed ${seed}: the replay is deterministic`);
    ok(decodeGoldrush2Run(raw).claimedScore === 200 && r1.score !== 200, `${level} seed ${seed}: the claimed score is ignored`);
    const bad = checkpoints.map((c, i) => (i === 0 ? { ...c, checksum: c.checksum ^ 1 } : c));
    ok(replayGoldrush2Run(seed, encodeGoldrush2Run({ seed, claimedScore: 0, events, endTick: s.tick, checkpoints: bad }), level).flagged, `${level} seed ${seed}: a changed checkpoint is flagged`);
  }
}
{
  const recorded = (a: number, k: number = GR2_INPUT) => {
    const events: ArcadeInputEvent[] = [];
    recordInput(events, { ...ev(1, a), k }, GR2_INPUT_RANGES);
    return events.length ? events[0]!.a : null;
  };
  ok([GR2_RELEASE, GR2_UP, GR2_RIGHT, GR2_DOWN, GR2_LEFT, GR2_TNT, GR2_RECOVER, GR2_RECOVER_OFF].every((a, i) => a === i && recorded(a) === a), "values 0 … 7 are recorded as sent");
  ok(recorded(9) === GR2_RECOVER_OFF && recorded(-1) === GR2_RELEASE && recorded(GR2_UP, 3) === null, "values out of 0 … 7 are clamped, other kinds dropped");
}

/* 5. Scoring, the levels and the art. */
{
  const game = goldrush2GameFor("normal");
  const s = goldrush2Init(5, "normal");
  ok(game.score(s) === 0 && game.score(run(s, null, GR2_RUN_TICKS)) === 0, "no input scores 0");
  ok(game.score({ ...s, acted: 1, ended: 2, load: 90 }) === 1, "a played run with nothing banked scores 1");
  const plain = { ...GOLDRUSH2_LEVELS_PLAIN, normal: GOLDRUSH2_NORMAL_PLAIN } as Record<Level, unknown>;
  for (const level of LEVELS) ok(JSON.stringify(plain[level]) === JSON.stringify(GOLDRUSH2_LEVELS[level]), `${level}: the Games page's table is the sim's`);
  ok(gr2IsGem(GR2_GEM) && gr2IsGem(GR2_GEM + 3) && !gr2IsGem(GR2_CRATE) && gr2GemValue(GR2_GEM + 3) === 10, "the four gems' codes");
}

if (failures.length) {
  console.error(`FAIL goldrush2-check: ${failures.length} of ${checks} checks`);
  for (const f of failures.slice(0, 60)) console.error(`  ${f}`);
  process.exit(1);
}
console.log(`PASS goldrush2-check: ${checks} checks`);
