/**
 * Night Shift (Dec 2026, shiftRev 1; shiftRev 2, the bank heist, has nightshift-heist-check): the floors, the sim's rules, the proved deal, the arcade standard's parts, the kit
 * players and the art.
 *
 *  1. The floors: seeds at every level build the same three floors every time, each keeping its rules (walls round the
 *     edge, start, battery and exit on open floor, every guard route a loop of adjacent open tiles whose length divides
 *     24 steps, the start never seen at any beat of the cycle), and each floor's proof walks it unseen through the sim.
 *  2. The rules on built states: a tap walks one tile a beat by the shortest way, a wall or crate is no target, the exit
 *     opens only with the battery, being seen sends the player back to the start with the battery back in place and the
 *     floor no longer unseen, a cleared floor starts the next at its start, the run ends at its length; sight is the
 *     torch's cone in clear line, blocked by crates and walls, never behind.
 *  3. The deal: sampled seeds of every level's proved deal (CHECKS_FULL=1: every seed) re-proved: the oracle clears all
 *     three floors unseen and scores 200 through the server replay; the room's pick is in the deal.
 *  4. The arcade standard's entry (scripts/arcade-standard/nightshift.ts), with arcade-standard-check's assertions:
 *     parts sum to 200, perfect runs at 200 with every part full, played runs at least 1, idle runs 0, the core's
 *     straight line; tampered runs are flagged.
 *  5. The kits: nothing scores 0, the oracle 200, the rest scored as found (figures only).
 *  6. The art (@napi-rs/canvas, the real renderer): the light is drawn on exactly the tiles the sight rule sees.
 *
 *   bun scripts/nightshift-check.ts
 */
import { createCanvas } from "@napi-rs/canvas";
import { STD_MAX, stdSpecMax } from "../src/lib/arcade/arcadeStandard";
import {
  NS_BEAT, NS_COLS, NS_CYCLE_STEPS, NS_FREEZE_BEATS, NS_LEVELS, NS_ROWS, NS_TILES, T_CRATE, T_FLOOR, T_WALL,
  nightshiftGameFor, nsBeat, nsCol, nsCycleBeats, nsGuardAt, nsInit, nsLitTiles, nsNeighbours, nsOracleFloor, nsRow, nsSeenAt, nsSees,
  nsOracleTap, nsStep, nsTile, type NsFloor, type NsState,
} from "../src/lib/arcade/nightshift";
import { nightshiftArtGame, nsTileRectOnView } from "../src/lib/arcade/nightshift.renderer";
import { nightshiftDealOf, replayNightshiftRun } from "../src/lib/duel/nightshift";
import { NIGHTSHIFT_DEALS, generateNightshift } from "../src/lib/duel/nightshiftDeal.server";
import { LEVELS, type Level } from "../src/lib/levels/levels";
import { entry } from "./arcade-standard/nightshift";
import { go } from "./nightshift-lib";
import { nightshiftOracleRun } from "./nightshift-oracle";
import { nightshiftBotRun } from "./nightshift-bots";

let assertions = 0;
const failures: string[] = [];
function ok(cond: unknown, msg: string) {
  assertions += 1;
  if (!cond) failures.push(msg);
}
const FULL = process.env.CHECKS_FULL === "1";

// ── 1. The floors ────────────────────────────────────────────────────────────
function floorProblems(f: NsFloor, lv: (typeof NS_LEVELS)[Level], guards: number): string[] {
  const out: string[] = [];
  for (let c = 0; c < NS_COLS; c++) if (f.grid[nsTile(c, 0)] !== T_WALL || f.grid[nsTile(c, NS_ROWS - 1)] !== T_WALL) out.push("edge");
  for (let r = 0; r < NS_ROWS; r++) if (f.grid[nsTile(0, r)] !== T_WALL || f.grid[nsTile(NS_COLS - 1, r)] !== T_WALL) out.push("edge");
  for (const t of [f.start, f.battery, f.exit]) if (f.grid[t] !== T_FLOOR) out.push("piece off the floor");
  if (f.guards.length !== guards) out.push(`guards ${f.guards.length}`);
  for (const g of f.guards) {
    if (NS_CYCLE_STEPS % g.route.length !== 0) out.push(`route of ${g.route.length}`);
    g.route.forEach((t, i) => {
      const n = g.route[(i + 1) % g.route.length]!;
      if (f.grid[t] !== T_FLOOR || !nsNeighbours(f.grid, t).includes(n)) out.push("route not a walk");
    });
  }
  for (let b = 0; b < nsCycleBeats(lv); b++) if (nsSeenAt(f, lv, b, f.start)) out.push(`start seen at beat ${b}`);
  const path = nsOracleFloor(f, lv);
  if (!path || path.length !== f.oracleBeats) out.push("proof");
  return out;
}

const SEEDS = FULL ? 60 : 12;
for (const level of LEVELS) {
  const lv = NS_LEVELS[level];
  let bad = 0;
  let first = "";
  for (let i = 0; i < SEEDS; i++) {
    const seed = 1000 + i * 7;
    const s = nsInit(seed, level);
    s.floors.forEach((f, fi) => {
      const p = floorProblems(f, lv, lv.guards[fi]!);
      if (p.length) {
        bad += 1;
        first ||= `seed ${seed} floor ${fi}: ${p[0]}`;
      }
    });
    if (i === 0) ok(JSON.stringify(nsInit(seed, level).floors) === JSON.stringify(s.floors), `${level}: the same seed builds the same floors`);
  }
  ok(bad === 0, `${level}: every floor keeps its rules (${bad} broken${first ? `, first ${first}` : ""})`);
  ok(JSON.stringify(nsInit(1, level).floors[0]!.grid) !== JSON.stringify(nsInit(2, level).floors[0]!.grid), `${level}: different seeds build different floors`);
}

// ── 2. The rules on built states ─────────────────────────────────────────────
{
  const grid = new Array<number>(NS_TILES).fill(T_FLOOR);
  for (let c = 0; c < NS_COLS; c++) grid[nsTile(c, 0)] = grid[nsTile(c, NS_ROWS - 1)] = T_WALL;
  for (let r = 0; r < NS_ROWS; r++) grid[nsTile(0, r)] = grid[nsTile(NS_COLS - 1, r)] = T_WALL;
  grid[nsTile(5, 8)] = T_CRATE;
  const lv = NS_LEVELS.normal;
  // A guard at (5, 5) facing down (a 2-tile walk (5,5) ↔ (5,6), standing on (5,5) at beat 0).
  const guard = { route: [nsTile(5, 5), nsTile(5, 6), nsTile(5, 7), nsTile(5, 6)], phase: 0 };
  const floor: NsFloor = { grid, start: nsTile(2, 17), battery: nsTile(2, 12), exit: nsTile(2, 1), guards: [guard], oracleBeats: 10 };
  const g = nsGuardAt(guard, 0, lv.guardBeats);
  ok(g.tile === nsTile(5, 5) && g.dx === 0 && g.dy === 1, "a guard faces the way it walks next");
  ok(nsGuardAt(guard, lv.guardBeats, lv.guardBeats).tile === nsTile(5, 6), "a guard steps every guardBeats beats");
  ok(nsSees(grid, lv, g, nsTile(5, 5)) && nsSees(grid, lv, g, nsTile(5, 6)) && nsSees(grid, lv, g, nsTile(5, 7)), "the torch lights its own tile and straight ahead");
  ok(!nsSees(grid, lv, g, nsTile(5, 4)), "never behind");
  ok(!nsSees(grid, lv, g, nsTile(5, 9)), "a crate blocks the light");
  ok(nsSees(grid, lv, g, nsTile(6, 7)) && !nsSees(grid, lv, g, nsTile(6, 6)), "the cone widens with distance (spread 2: none to the side 1 ahead, 1 at 2 ahead)");
  ok(!nsSees(grid, lv, g, nsTile(5, 5 + lv.reach + 1)), "nothing past the torch's reach");
  const lit = nsLitTiles(floor, lv, 0);
  ok(lit.has(nsTile(5, 6)) && !lit.has(nsTile(5, 4)), "nsLitTiles is the sight rule over the floor");

  // A run on this floor (state built by hand on Normal's level).
  const base = nsInit(5, "normal");
  const fl = [floor, floor, floor];
  const s0: NsState = { ...base, floors: fl, pos: floor.start, from: floor.start, target: floor.start };
  const run = (s: NsState, ticks: number, ev?: (t: number) => ReturnType<typeof go> | null) => {
    let st = s;
    for (let i = 0; i < ticks; i++) st = nsStep(st, ev ? ev(st.tick + 1) : null);
    return st;
  };
  let s = run(s0, 1, (t) => go(t, 2, 12));
  ok(s.target === floor.battery && s.acted === 1, "a tap sets the tile walked to");
  s = run(s, NS_BEAT - 1);
  ok(s.pos === nsTile(2, 16) && s.steps === 1, "one tile a beat");
  s = run(s, NS_BEAT * 3);
  ok(s.pos === nsTile(2, 13), "by the shortest way");
  const wallTap = run(s, 1, (t) => go(t, 0, 5));
  ok(wallTap.target === s.target, "a wall is no target");
  s = run(s, NS_BEAT * 2);
  ok(s.battery === 1 && s.units === 1, "the battery is picked up on its tile");
  const noBat: NsState = { ...s0, pos: nsTile(2, 2), from: nsTile(2, 2), target: floor.exit };
  const atExit = run(noBat, NS_BEAT * 2);
  ok(atExit.pos === floor.exit && atExit.fi === 0, "the exit doesn't open without the battery");
  const carried: NsState = { ...s0, pos: nsTile(2, 2), from: nsTile(2, 2), target: floor.exit, battery: 1, units: 1 };
  const cleared = run(carried, NS_BEAT);
  ok(cleared.fi === 1 && cleared.units === 3 && cleared.unseenFloors === 1 && cleared.pos === floor.start && cleared.fTick === 0, "the exit with the battery clears the floor and starts the next at its start");
  // Seen: walk into the guard's light carrying the battery.
  const lightAhead: NsState = { ...s0, pos: nsTile(6, 7), from: nsTile(6, 7), target: nsTile(5, 7), battery: 1, units: 1 };
  const caught = run(lightAhead, NS_BEAT);
  ok(caught.seen === 1 && caught.seenHere === 1 && caught.pos === floor.start && caught.battery === 0 && caught.units === 0, "seen: back to the start, the battery back in place");
  ok(caught.frozenUntil === nsBeat(caught) + NS_FREEZE_BEATS, "seen: a short freeze");
  const frozen = run({ ...caught, target: nsTile(2, 12) }, NS_BEAT);
  ok(frozen.pos === floor.start, "no step while frozen");
  const outAfter = run({ ...caught, frozenUntil: 0, pos: nsTile(2, 2), from: nsTile(2, 2), target: floor.exit, battery: 1, units: 1 }, NS_BEAT);
  ok(outAfter.fi === 1 && outAfter.unseenFloors === 0, "a floor seen on is cleared but not unseen");
  const end = run({ ...s0, tick: NS_LEVELS.normal.runTicks - 1 }, 1);
  ok(end.ended === 1, "the run ends at its length");
}

// ── 3. The deal ──────────────────────────────────────────────────────────────
for (const level of LEVELS) {
  const list = NIGHTSHIFT_DEALS[level];
  const step = FULL ? 1 : 25;
  let bad = 0;
  for (let i = 0; i < list.length; i += step) {
    const r = nightshiftOracleRun(list[i]!, level).result;
    if (r.flagged || r.score !== 200 || r.seen !== 0 || r.floors !== 3) bad += 1;
  }
  ok(bad === 0, `${level}: the deal's seeds re-prove (oracle unseen, 200 through the server replay; ${bad} short)`);
  ok(new Set(list).size === list.length && list.length === 200, `${level}: 200 distinct seeds`);
  const p = generateNightshift(12345, level);
  ok(list.includes(p.seed) && (level === "normal") === (p.level === undefined), `${level}: a room's pick is in the deal, level stamped off Normal`);
  ok(nightshiftDealOf(p) !== null, `${level}: the stored puzzle reads back`);
}
ok(nightshiftDealOf({ type: "nightshift", seed: 1, shiftRev: 3 }) === null && nightshiftDealOf({ type: "nightshift", seed: 1.5, shiftRev: 1 }) === null && nightshiftDealOf({ type: "nightshift", seed: 1, shiftRev: 1, level: "normal" }) === null, "the guard refuses other stamps, odd seeds and a stamped Normal");

// ── 4. The arcade standard's entry ───────────────────────────────────────────
{
  const e = entry;
  ok(stdSpecMax(e.parts) === STD_MAX, "entry: the parts' maximums sum to 200");
  ok(e.spec?.field === e.field && e.spec.rev === e.rev && e.parts[0]!.key === "core", "entry: the spec's field, revision and core first");
  const perfect = await e.perfect();
  ok(perfect.length >= 10, "entry: perfect runs on every level");
  for (const run of perfect) {
    ok(run.score === STD_MAX, `entry: perfect run (${run.label}) scores 200 (got ${run.score})`);
    for (const p of e.parts) ok(run.parts?.[p.key] === p.max && run.partMaxes?.[p.key] === p.max, `entry: perfect run (${run.label})'s ${p.key} is its maximum ${p.max}`);
  }
  for (const run of (await e.played?.()) ?? []) ok(run.want !== undefined ? run.score === run.want : run.score >= 1, `entry: ${run.label} scores ${run.want ?? "at least 1"} (got ${run.score})`);
  for (const run of (await e.idle?.()) ?? []) ok(run.score === 0, `entry: ${run.label} scores 0 (got ${run.score})`);
  const core = e.core!;
  const coreMax = e.parts[0]!.max;
  let line = true;
  for (let v = 0; v <= core.fullAt + 2; v++) {
    const parts = core.parts(core.at(v))!;
    const want = Math.floor((coreMax * Math.min(v, core.fullAt)) / core.fullAt);
    if (parts[0]!.points !== want || parts.slice(1).some((p) => p.points !== 0)) line = false;
  }
  ok(line, `entry: the core is a straight line to ${coreMax} at ${core.fullAt}, no other points on the way`);
  await e.extra?.(ok);
  // Tampered runs: a claimed score that isn't the replay's, and a desynced checkpoint.
  const seed = NIGHTSHIFT_DEALS.normal[0]!;
  const honest = nightshiftOracleRun(seed, "normal");
  const parts = honest.raw.split("|");
  const lie = replayNightshiftRun(seed, [parts[0], String(honest.liveScore - 7), ...parts.slice(2)].join("|"), "normal");
  ok(lie.flagged, "a claimed score the replay doesn't reach is flagged");
  const wrongSeed = replayNightshiftRun(NIGHTSHIFT_DEALS.normal[1]!, honest.raw, "normal");
  ok(wrongSeed.flagged, "a run replayed on another seed is flagged");
  const again = replayNightshiftRun(seed, honest.raw, "normal");
  ok(again.score === honest.result.score && !again.flagged && again.state.finishTick === honest.live.finishTick, "the server's replay equals the phone's run");
}

// ── 5. The kits ──────────────────────────────────────────────────────────────
{
  for (const level of LEVELS) {
    const seed = NIGHTSHIFT_DEALS[level][3]!;
    ok(nightshiftBotRun(seed, level, "nothing").result.score === 0, `${level}: no input scores 0`);
    const r = nightshiftBotRun(seed, level, "perfect").result;
    ok(r.score === 200 && !r.flagged, `${level}: the oracle kit scores 200`);
    const near = nightshiftBotRun(seed, level, "near").result;
    ok(!near.flagged && near.score >= 1, `${level}: a bot's run replays unflagged and scores (${near.score})`);
  }
  // Walking straight in (the "rush" kit) is seen far more than a careful bot.
  const lvl: Level = "normal";
  let rushSeen = 0;
  let goodSeen = 0;
  for (let i = 0; i < 6; i++) {
    const seed = NIGHTSHIFT_DEALS[lvl][i]!;
    rushSeen += nightshiftBotRun(seed, lvl, "rush").result.seen;
    goodSeen += nightshiftBotRun(seed, lvl, "good").result.seen;
  }
  ok(rushSeen > goodSeen * 3, `rushing in is seen far more than a careful bot (${rushSeen} vs ${goodSeen})`);
}

// ── 6. The art ───────────────────────────────────────────────────────────────
// The light is drawn on exactly the tiles the guards see. The play screen draws through the follow camera at the slot's
// shape, so each floor tile in view is sampled through the renderer's own mapping (nsTileRectOnView), at both phone
// sizes; tiles beside the glowing pieces (a guard, the thief, the battery, the exit, the hatch) and at the view's edge
// (the chevrons) are left out, as their own glow is drawn there.
{
  const game = nightshiftArtGame("normal");
  let mismatched = 0;
  let checked = 0;
  for (const size of [{ width: 390, height: 784 }, { width: 375, height: 607 }]) {
    let s = nightshiftGameFor("normal").init(NIGHTSHIFT_DEALS.normal[2]!);
    for (let frame = 0; frame < 40; frame++) {
      for (let i = 0; i < 37; i++) s = nsStep(s, nsOracleTap(s));
      if (s.ended) break;
      const canvas = createCanvas(size.width, size.height);
      const ctx = canvas.getContext("2d") as unknown as CanvasRenderingContext2D;
      game.draw(ctx, s, size);
      const img = (canvas.getContext("2d") as unknown as { getImageData: (x: number, y: number, w: number, h: number) => { data: Uint8ClampedArray } }).getImageData(0, 0, size.width, size.height).data;
      const floor = s.floors[s.fi]!;
      const beat = nsBeat(s);
      const lit = nsLitTiles(floor, s.lv, beat);
      const near = (t: number, u: number) => Math.max(Math.abs(nsCol(t) - nsCol(u)), Math.abs(nsRow(t) - nsRow(u))) <= 1;
      const glowing = [floor.exit, floor.start, s.pos, s.from, ...(s.battery ? [] : [floor.battery])];
      for (const g of floor.guards) glowing.push(nsGuardAt(g, beat, s.lv.guardBeats).tile, nsGuardAt(g, Math.max(0, beat - 1), s.lv.guardBeats).tile);
      for (let t = 0; t < NS_TILES; t++) {
        if (floor.grid[t] !== T_FLOOR || glowing.some((u) => near(t, u))) continue;
        const r = nsTileRectOnView(s, size, t);
        if (!r.inView || r.x < 28 || r.x + r.w > size.width - 28 || r.y < 40 + 28 || r.y + r.h > size.height - 14 - 28) continue;
        const x = Math.round(r.x + r.w / 2);
        const y = Math.round(r.y + r.h / 2);
        const k = (y * size.width + x) * 4;
        const warm = img[k]! > 60 && img[k]! > img[k + 2]! + 10;
        checked += 1;
        if (warm !== lit.has(t)) mismatched += 1;
      }
    }
  }
  ok(checked > 500 && mismatched === 0, `the light is drawn on exactly the tiles the guards see (${mismatched} of ${checked} differ)`);
}

if (failures.length) {
  for (const f of failures) console.log(`FAIL ${f}`);
  console.log(`nightshift-check: ${failures.length} of ${assertions} assertions failed`);
  process.exit(1);
}
console.log(`nightshift-check: all passed (${assertions} assertions)`);
process.exit(0);
