/**
 * nightshift-heist-check: Night Shift on shiftRev 2, the bank heist (22 Dec 2026; docs/gameplay/games/nightshift.md,
 * docs/arcade-standard/nightshift.md "shiftRev 2"). nightshift-check keeps rev 1.
 *
 *  1. Rooms deal rev 2 from its proved deal; the deal pin deals rev 1 as before; the levels' mirror (gameLevels.ts) agrees.
 *  2. The proved deal: dealt seeds reach exactly 200 through the server's grade, unseen and unflagged, by the oracle and by
 *     the same walk with a person's hands (at most NS_HANDS_PER_S taps a second); a sample, every seed with --full.
 *  3. The floors: security keeps its cycle, the entrance is never seen, taking the gold is never a trap, a second way out
 *     past Easy, conveyors never run into a wall.
 *  4. The rules on a built floor: the gold, the shutters, the warm-up, doors, conveyors, being spotted, the settle order.
 *  5. The score; 6. the replay (deterministic, tamper-proof, whole numbers); 7. the light is drawn on the tiles that see,
 *     and a tap lands on the tile drawn under it; 8. the words.
 */
import { createCanvas } from "@napi-rs/canvas";
import {
  NS2, NS_BEAT, NS_COLS, NS_CYCLE_STEPS, NS_FREEZE_BEATS, NS_HEIST_LEVELS, NS_LIVE, NS_PACE_LEVELS, NS_QUIET, NS_ROWS, NS_TILES, NS_WARMING, SHIFT_REV_DEALT, T_FLOOR, T_WALL,
  nightshiftGameFor, nightshiftScore, nightshiftStdParts, nsBeat, nsCarried, nsCol, nsCycleBeats, nsDoorOpen, nsGridAt, nsGuardAt, nsHeistPath, nsInit, nsLitTiles, nsMode,
  nsNeighbours, nsOracleTap, nsPickupsSafe, nsRow, nsSeenAt, nsStep, nsTile, nsWalkPath, type NsFloor, type NsState,
} from "../src/lib/arcade/nightshift";
import { nightshiftArtGame, nsTileAtView, nsTileRectOnView } from "../src/lib/arcade/nightshift.renderer";
import { generateNightshiftDealt, pinShiftPreHeist } from "../src/lib/duel/arcade.server";
import { setDealPin } from "../src/lib/duel/dealEra";
import { NIGHTSHIFT_V2_DEAL } from "../src/lib/duel/nightshiftDealV2.server";
import { nightshiftDealOf, replayNightshiftRun } from "../src/lib/duel/nightshift";
import { PUZZLE_INSTRUCTIONS } from "../src/lib/duel/instructions";
import { GAME_LEVELS } from "../src/lib/levels/gameLevels";
import { ACTION_LEVELS } from "./action-gameplay-lib";
import { go } from "./nightshift-lib";
import { NS_HANDS_PER_S, heistProof } from "./nightshift-heist-deal";
import { nightshiftHandsEvents, nightshiftOracleRun } from "./nightshift-oracle";

const FULL = process.argv.includes("--full") || process.env["CHECKS_FULL"] === "1";
let checks = 0;
const failures: string[] = [];
function ok(cond: boolean, label: string): void {
  checks += 1;
  if (!cond) failures.push(label);
}

/* 1. Rooms and levels. */
ok(SHIFT_REV_DEALT === 3, "stamp: rooms deal shiftRev 3");
// shiftRev 2 as rooms dealt it until the difficulty pass (2 Jan 2027, shiftRev 3).
setDealPin("arcadePreDifficulty", true);
for (const level of ACTION_LEVELS) {
  const p = generateNightshiftDealt(98765, level);
  const deal = NIGHTSHIFT_V2_DEAL[level];
  ok(p.shiftRev === 2 && deal.includes(p.seed) && (level === "normal") === (p.level === undefined), `rooms: ${level} deals shiftRev 2 from its proved deal`);
  ok(nightshiftDealOf(p)?.shiftRev === 2, `rooms: ${level}'s stored puzzle reads back on rev 2`);
  ok(deal.length >= 200 && new Set(deal).size === deal.length, `deal: ${level} keeps at least 200 distinct seeds (${deal.length})`);
  const lv = NS_PACE_LEVELS[level];
  const h = lv.heist!;
  const mirror = (GAME_LEVELS as unknown as Record<string, { levels: Record<string, { settings: Record<string, unknown> }> }>)["nightshift"]!.levels[level]?.settings;
  const want = { guards: lv.guards.join("-"), sentries: h.sentries.join("-"), cameras: h.cameras.join("-"), lights: h.lights.join("-"), doors: h.doors.join("-"), guardBeats: lv.guardBeats, reach: lv.reach, spread: lv.spread, crates: lv.crates, parPct: lv.parPct, nonePct: lv.nonePct };
  ok(level === "normal" ? mirror === undefined : Object.entries({ ...want, seconds: lv.runTicks / 60 }).every(([k, v]) => mirror?.[k] === v), `levels: ${level}'s mirror in gameLevels.ts is the sim's`);
}
pinShiftPreHeist(true);
ok(generateNightshiftDealt(98765, "hard").shiftRev === 1, "rooms: with shiftPreHeist pinned, shiftRev 1 is dealt");
pinShiftPreHeist(false);

/* 2 and 3. The proved deal and its floors. */
for (const level of ACTION_LEVELS) {
  const lv = NS_HEIST_LEVELS[level];
  const seeds = NIGHTSHIFT_V2_DEAL[level].filter((_, i) => FULL || i % 13 === 0);
  let at200 = 0;
  let hands = 0;
  let most = 0;
  let rules = 0;
  let safe = 0;
  let second = 0;
  let floors = 0;
  for (const seed of seeds) {
    const o = heistProof(seed, level);
    if (o.score === 200 && !o.flagged && o.live.seen === 0 && o.live.unseenFloors === 3) at200++;
    const taps = nightshiftHandsEvents(seed, level);
    const h = heistProof(seed, level, taps);
    if (h.score === 200 && !h.flagged && h.live.seen === 0) hands++;
    most = Math.max(most, taps.length / (h.live.finishTick / 60));
    for (const f of nsInit(seed, level, 2).floors) {
      floors++;
      let good = [f.start, f.battery, f.exit].every((t) => f.grid[t] === T_FLOOR);
      for (const g of f.guards) {
        const loop = g.faces?.length ?? g.route.length;
        good &&= NS_CYCLE_STEPS % loop === 0;
        if (g.kind === "camera" || g.kind === "light") good &&= f.grid[g.route[0]!] !== T_FLOOR;
        else good &&= g.route.every((t) => f.grid[t] === T_FLOOR && t !== f.battery && t !== f.start && t !== f.exit);
        if (!g.faces) good &&= g.route.every((t, i) => nsNeighbours(f.grid, t).includes(g.route[(i + 1) % g.route.length]!));
        if (g.faces && g.route.length !== 1) good = false;
      }
      for (let b = 0; b < nsCycleBeats(lv); b++) for (const m of [NS_QUIET, NS_WARMING, NS_LIVE]) if (nsSeenAt(f, lv, b, f.start, m)) good = false;
      for (const b of f.belts!) good &&= f.grid[nsCarried(f, b.tile)] === T_FLOOR && !f.doors!.some((d) => d.tile === nsCarried(f, b.tile));
      if (good) rules++;
      if (nsPickupsSafe(f, lv)) safe++;
      const cut = f.shutters!.find((x) => x.opens === 1);
      if (level === "easy" || (cut && nsHeistPath({ ...f, grid: f.grid.map((v, t) => (t === cut.tile ? T_WALL : v)), shutters: f.shutters!.filter((x) => x !== cut) }, lv))) second++;
    }
  }
  ok(at200 === seeds.length, `deal: ${level}: ${at200} of ${seeds.length} dealt seeds reach 200 through the server's grade, never seen or flagged`);
  ok(hands === seeds.length && most <= NS_HANDS_PER_S, `deal: ${level}: ${hands} of ${seeds.length} reach 200 on a person's taps (at most ${most.toFixed(2)} a second)`);
  ok(rules === floors, `floors: ${level}: security keeps its cycle and the entrance is never seen on ${rules} of ${floors}`);
  ok(safe === floors, `floors: ${level}: taking the gold is never a trap on ${safe} of ${floors}`);
  ok(second === floors, `floors: ${level}: ${level === "easy" ? "one way out is enough" : "a second unseen way out"} on ${second} of ${floors}`);
}

/* 4. The rules, on a built floor: a wall across it at row 8 with an opening shutter (3), a closing one (6), a door (9). */
const grid = new Array<number>(NS_TILES).fill(T_FLOOR);
for (let c = 0; c < NS_COLS; c++) grid[nsTile(c, 0)] = grid[nsTile(c, NS_ROWS - 1)] = T_WALL;
for (let r = 0; r < NS_ROWS; r++) grid[nsTile(0, r)] = grid[nsTile(NS_COLS - 1, r)] = T_WALL;
for (let c = 1; c < NS_COLS - 1; c++) if (![3, 6, 9].includes(c)) grid[nsTile(c, 8)] = T_WALL;
const built: NsFloor = {
  grid, start: nsTile(3, 17), battery: nsTile(3, 12), exit: nsTile(3, 1), oracleBeats: 10,
  shutters: [{ tile: nsTile(3, 8), opens: 1 }, { tile: nsTile(6, 8), opens: 0 }], doors: [{ tile: nsTile(9, 8), phase: 0 }],
  belts: [5, 6, 7].map((c) => ({ tile: nsTile(c, 15), dir: 2 })),
  guards: [{ kind: "light", route: [nsTile(1, 8)], phase: 0, faces: [0], reach: 5, spread: 0 }],
};
{
  const base = nsInit(5, "normal", 2);
  const lv = base.lv;
  const at = (tile: number, more: Partial<NsState> = {}): NsState => ({ ...base, floors: [built, built, built], pos: tile, from: tile, target: tile, acted: 1, ...more });
  const run = (s: NsState, beats: number): NsState => {
    let x = s;
    for (let i = 0; i < beats * NS_BEAT && !x.ended; i++) x = nsStep(x, null);
    return x;
  };
  const open = (beat: number, taken: boolean, c: number) => nsGridAt(built, beat, taken)[nsTile(c, 8)] === T_FLOOR;
  ok(!open(0, false, 3) && open(0, true, 3) && open(0, false, 6) && !open(0, true, 6), "rules: taking the gold opens one shutter and closes the other");
  let opens = 0;
  for (let b = 0; b < NS2.doorCycle; b++) if (open(b, false, 9) === nsDoorOpen(built.doors![0]!, b) && open(b, false, 9) === open(b, true, 9)) opens += open(b, false, 9) ? 1 : 0;
  ok(opens === NS2.doorOpen, "rules: an automatic door stands open its part of the cycle, gold or no gold");
  const took = run(at(nsTile(3, 13), { target: built.battery }), 1);
  ok(took.battery === 1 && took.units === 1 && took.takenBeat === nsBeat(took), "rules: stepping on the gold takes it");
  const early = run(at(nsTile(3, 2), { target: built.exit }), 2);
  ok(early.fi === 0 && early.pos === built.exit, "rules: the exit stays locked without the gold");
  ok(nsMode(took) === NS_WARMING && nsMode(run(took, NS2.warm)) === NS_LIVE && nsMode(at(built.start)) === NS_QUIET, "rules: the security lights come on after the warm-up");
  ok(!nsLitTiles(built, lv, 3, NS_WARMING).has(nsTile(1, 6)) && nsLitTiles(built, lv, 3, NS_LIVE).has(nsTile(1, 6)), "rules: a security light sees only once it is on");
  const held = run(at(nsTile(1, 6), { battery: 1, takenBeat: 0 }), NS2.warm - 1);
  ok(held.seen === 0 && run(held, 1).seen === 1, "rules: its tiles are safe until the beat it comes on");
  // Being spotted.
  const caught = run(at(nsTile(1, 6), { battery: 1, units: 1, takenBeat: 0, fTick: 40 * NS_BEAT, tick: 1000 }), 1);
  ok(caught.pos === built.start && caught.battery === 0 && caught.units === 0 && caught.takenBeat === -1 && caught.seenHere === 1, "rules: spotted goes back to the entrance, the gold back on its pedestal, the floor no longer unseen");
  ok(nsMode(caught) === NS_QUIET && !nsGridAt(built, nsBeat(caught), false).slice(nsTile(3, 8), nsTile(3, 8) + 1).includes(T_FLOOR), "rules: spotted resets the triggered security");
  ok(caught.tick === 1000 + NS_BEAT && nsBeat(caught) === 41, "rules: spotted, the clock and the guards carry on");
  const again = run({ ...caught, target: nsTile(3, 15) }, NS_FREEZE_BEATS + 1);
  ok(caught.frozenUntil === nsBeat(caught) + NS_FREEZE_BEATS && again.pos !== built.start && run({ ...caught, target: nsTile(3, 15) }, NS_FREEZE_BEATS - 1).pos === built.start, `rules: spotted pauses ${((NS_FREEZE_BEATS * NS_BEAT) / 60).toFixed(1)} s, then the walk goes on`);
  // The settle order.
  const both: NsFloor = { ...built, guards: [{ kind: "sentry", route: [nsTile(3, 3)], phase: 0, faces: [0] }] };
  const last = { ...at(nsTile(4, 1), { battery: 1, units: 7, takenBeat: 0, fi: 2, target: built.exit }), floors: [both, both, both], tick: lv.runTicks - NS_BEAT, unseenFloors: 2 };
  const out = run(last, 1);
  ok(nsSeenAt(both, lv, 1, built.exit) && out.ended === 1 && out.fi === 3 && out.unseenFloors === 3 && out.seen === 0, "rules: an escape on the beat a light reaches the exit, on the last tick, is an escape");
  ok(run({ ...last, tick: lv.runTicks - NS_BEAT + 1 }, 1).fi === 2, "rules: a tick after the buzzer it is not");
  const pick: NsFloor = { ...built, guards: [{ kind: "sentry", route: [nsTile(3, 10)], phase: 0, faces: [3] }] };
  const p1 = run({ ...at(nsTile(4, 12), { target: built.battery }), floors: [pick, pick, pick] }, 1);
  ok(p1.battery === 0 && p1.units === 0 && p1.seen === 1, "rules: gold taken on a lit pedestal is spotted at once");
  // Conveyors and doors.
  const ride = run(at(nsTile(4, 15), { target: nsTile(5, 15) }), 1);
  ok(ride.pos === nsTile(6, 15) && ride.via === nsTile(5, 15), "rules: a conveyor carries you one more tile in its direction");
  ok(run(ride, 3).pos === nsTile(8, 15), "rules: a conveyor that was tapped is ridden to its end");
  const against = run(at(nsTile(8, 15), { target: nsTile(3, 15) }), 30);
  ok(against.pos === nsTile(3, 15), "rules: the walk goes round a conveyor running the other way");
  const onlyDoor = run(at(nsTile(9, 9), { target: nsTile(9, 7), fTick: (NS2.doorOpen + 1) * NS_BEAT }), 2);
  const through = run(onlyDoor, NS2.doorCycle);
  ok(onlyDoor.pos === nsTile(9, 9) && through.pos === nsTile(9, 7), "rules: the walk waits at a shut automatic door");
  const way = nsWalkPath(built, false, built.start, nsTile(6, 5));
  ok(way.includes(nsTile(6, 8)) && !way.includes(nsTile(3, 8)), "rules: the way shown goes by the open shutter");
}

/* 5. The score. */
{
  const base = { ...nsInit(5, "normal", 2), acted: 1, ended: 1 };
  const part = (s: NsState) => nightshiftStdParts(s).map((p) => p.points).join(",");
  const done = { ...base, fi: 3, units: 9, unseenFloors: 3 };
  ok(part({ ...done, finishTick: done.parTicks }) === "90,60,50" && nightshiftScore({ ...done, finishTick: done.parTicks }) === 200, "score: three bars, three escapes, on target and unseen is 200");
  ok(part({ ...done, finishTick: done.lv.runTicks }) === "90,0,50", "score: Speed is 0 at the buzzer");
  ok(part({ ...base, units: 1, battery: 1 }) === "10,0,0" && part({ ...base, units: 3, fi: 1, unseenFloors: 1 }) === "30,0,15", "score: a bar 10, an escape 20, an unseen floor 15");
  ok(part({ ...done, unseenFloors: 2, finishTick: done.parTicks }) === "90,60,30", "score: the perfect heist's 5 needs all three unseen");
  ok(nightshiftScore(nsInit(5, "normal", 2)) === 0 && nightshiftScore(base) === 1, "score: untouched is 0, played is at least 1");
}

/* 6. The replay. */
for (const level of ACTION_LEVELS) {
  const [seed, other] = [NIGHTSHIFT_V2_DEAL[level][1]!, NIGHTSHIFT_V2_DEAL[level][2]!];
  const honest = nightshiftOracleRun(seed, level, 2);
  const twice = replayNightshiftRun(seed, honest.raw, level, undefined, 2);
  ok(!twice.flagged && twice.score === honest.liveScore && JSON.stringify(twice.state) === JSON.stringify(honest.live), `replay: ${level}: the server's run is the phone's, field by field`);
  const f = honest.raw.split("|");
  ok(replayNightshiftRun(seed, [f[0], String(honest.liveScore - 7), ...f.slice(2)].join("|"), level, undefined, 2).flagged, `replay: ${level}: a claimed score that isn't the run's is flagged`);
  ok(replayNightshiftRun(other, honest.raw, level, undefined, 2).flagged && replayNightshiftRun(seed, honest.raw, level, undefined, 1).flagged, `replay: ${level}: another seed, or the old stamp, is flagged`);
  let whole = true;
  const walk = (v: unknown): void => {
    if (typeof v === "number") whole &&= Number.isInteger(v);
    else if (v && typeof v === "object") Object.values(v).forEach(walk);
  };
  walk(honest.live);
  ok(whole, `replay: ${level}: the state stays in whole numbers`);
}

/* 7. The art: light exactly where the rule sees (doors, shutters, posts and their edges left out: they have their own art). */
{
  let wrong = 0;
  let sampled = 0;
  let liveLit = 0;
  let taps = 0;
  let tapsOk = 0;
  for (const [level, size] of [["normal", { width: 390, height: 784 }], ["expert", { width: 375, height: 607 }]] as const) {
    const game = nightshiftArtGame(level, undefined, 2);
    let s = nightshiftGameFor(level, 2).init(NIGHTSHIFT_V2_DEAL[level][0]!);
    while (!s.ended) {
      for (let i = 0; i < 29 && !s.ended; i++) s = nsStep(s, nsOracleTap(s));
      if (s.ended) break;
      const canvas = createCanvas(size.width, size.height);
      const ctx = canvas.getContext("2d");
      game.draw(ctx as unknown as CanvasRenderingContext2D, s, size);
      const img = ctx.getImageData(0, 0, size.width, size.height).data;
      const floor = s.floors[s.fi]!;
      const beat = nsBeat(s);
      const mode = nsMode(s);
      const lit = nsLitTiles(floor, s.lv, beat, mode);
      if (mode === NS_LIVE) liveLit += lit.size - nsLitTiles(floor, s.lv, beat, NS_WARMING).size;
      const near = (t: number, u: number) => Math.max(Math.abs(nsCol(t) - nsCol(u)), Math.abs(nsRow(t) - nsRow(u))) <= 1;
      const glowing = [floor.exit, floor.start, s.pos, s.from, floor.battery, ...(s.via! >= 0 ? [s.via!] : [])];
      for (const g of floor.guards) for (const b of [beat, Math.max(0, beat - 1)]) glowing.push(nsGuardAt(g, b, s.lv.guardBeats).tile);
      const own = new Set([...floor.doors!.map((d) => d.tile), ...floor.shutters!.map((x) => x.tile), ...floor.belts!.map((b) => b.tile), ...nsWalkPath(floor, s.battery === 1, s.pos, s.target)]);
      for (let t = 0; t < NS_TILES; t++) {
        const r = nsTileRectOnView(s, size, t);
        if (!r.inView || r.x < 28 || r.x + r.w > size.width - 28 || r.y < 68 || r.y + r.h > size.height - 42) continue;
        taps++;
        const on = nsTileAtView(s, size, r.x + r.w / 2, r.y + r.h / 2);
        if (on && nsTile(on.col, on.row) === t) tapsOk++;
        if (floor.grid[t] !== T_FLOOR || own.has(t) || glowing.some((u) => near(t, u))) continue;
        // Off the tile's middle, where a dashed edge never runs.
        const k = (Math.round(r.y + r.h * 0.4) * size.width + Math.round(r.x + r.w * 0.4)) * 4;
        sampled++;
        // Torch light is warm and bright; the dark floor is a deep blue.
        const warm = img[k]! > 60 && img[k]! > img[k + 2]!;
        if (warm !== lit.has(t)) wrong++;
      }
    }
  }
  ok(sampled > 500 && wrong === 0, `art: the light is drawn on exactly the tiles that see (${wrong} of ${sampled} differ)`);
  ok(liveLit > 0, "art: the frames looked at include security lights that are on");
  ok(taps > 500 && tapsOk === taps, `art: a tap lands on the tile drawn under it (${tapsOk} of ${taps})`);
}

/* 8. The words. */
{
  const words = JSON.stringify((PUZZLE_INSTRUCTIONS as unknown as Record<string, unknown>)["nightshift"]).toLowerCase();
  ok(!words.includes("battery") && words.includes("gold") && words.includes("van"), "words: the instructions tell the heist");
}

if (failures.length) {
  for (const f of failures) console.log(`FAIL ${f}`);
  console.log(`nightshift-heist-check: ${failures.length} of ${checks} failed`);
  process.exit(1);
}
console.log(`nightshift-heist-check: all passed (${checks} assertions)`);
process.exit(0);
