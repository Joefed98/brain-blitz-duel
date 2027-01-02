/**
 * skyline-pairs-check: High Rise on skylineRev 15, the planned pairs (22 Dec 2026; docs/gameplay/games/skyline.md,
 * docs/arcade-standard/skyline.md "skylineRev 15"). The older skyline-* checks keep the older stamps.
 *
 *  1. Rooms deal rev 15 from its proved deal; the deal pin deals rev 14 as before; the levels' mirror (gameLevels.ts) agrees.
 *  2. The proved deal: dealt seeds reach exactly 200 through the server's grade, by a run held to a person's limits; a
 *     sample, every seed with --full.
 *  3. The plan: pairs whole, sides in turn, the first within 20 s, closer together each level up.
 *  4. The drops: every row of the page's table, both sides, the snap, thin roofs, growth, misses, the rearm.
 *  5. The end and the score; 6. the replay (deterministic, tamper-proof, whole numbers).
 *  7. The steel, the roof and the hanging floor are drawn where they collide; 8. the words.
 */
import { createCanvas } from "@napi-rs/canvas";
import {
  skylineAimOf, skylineCheckpoint, skylineEnded, skylineGameFor, skylineLandingOf, skylinePairDrop, skylinePlan, skylineStands, skylineStdParts,
  SKY15, SKYLINE_PAIR_RULES, SKYLINE_PLAN_FLOOR, SKYLINE_PLAN_NARROW_L, SKYLINE_PLAN_NARROW_R, SKYLINE_PLAN_WIDE, SKYLINE_REV_PAIRS, SKYLINE_RUN_TICKS, SKYLINE_WORLD_RIGHT,
  type SkylineState,
} from "../src/lib/arcade/skyline";
import { riseView } from "../src/lib/arcade/action.renderer";
import { drawSkylineArt } from "../src/lib/arcade/skyline.renderer";
import { generateSkyline, pinSkylinePrePairs, pinSkylinePreThrow } from "../src/lib/duel/arcade.server";
import { SKYLINE_V15_DEAL } from "../src/lib/duel/skylineDealV15.server";
import { encodeSkylineRun, replaySkylineRun } from "../src/lib/duel/skyline";
import { skylineRunSummary } from "../src/lib/duel/skylineSummary";
import { PUZZLE_INSTRUCTIONS } from "../src/lib/duel/instructions";
import { gameLevelSettings } from "../src/lib/levels/gameLevels";
import { throwLevelShown } from "../src/lib/arcade/skylineThrow";
import { ACTION_LEVELS, graded, type ActionLevel } from "./action-gameplay-lib";
import { pairsOracle, pairsProof, pairsPuzzle, PAIRS_SETTLE } from "./skyline-pairs-deal";

const FULL = process.argv.includes("--full") || process.env["CHECKS_FULL"] === "1";
let checks = 0;
const failures: string[] = [];
function ok(cond: boolean, label: string): void {
  checks += 1;
  if (!cond) failures.push(label);
}
const WIN = 6_400;

/* 1. Rooms and levels. Rooms deal skylineRev 16 since 1 Jan 2027 (skyline-throw-check); this file pins the era before it. */
pinSkylinePreThrow(true);
for (const level of ACTION_LEVELS) {
  const p = generateSkyline(level);
  const deal = SKYLINE_V15_DEAL[level];
  ok(p.skylineRev === SKYLINE_REV_PAIRS && deal.includes(p.seed), `rooms: ${level} deals skylineRev 15 from its proved deal`);
  ok(deal.length >= 200 && new Set(deal).size === deal.length, `deal: ${level} keeps at least 200 distinct seeds (${deal.length})`);
  const mirror = gameLevelSettings<Record<string, unknown>>("skyline", level);
  ok(level === "normal" ? !mirror : Object.entries(throwLevelShown(level)).every(([k, v]) => mirror?.[k] === v), `levels: ${level}'s mirror in gameLevels.ts is the sim's`); // Changed 1 Jan 2027 (routine consequence of skylineRev 16): the mirror is the dealt stamp's (was SKYLINE_PAIR_RULES[level])
}
pinSkylinePrePairs(true);
ok(generateSkyline("hard").skylineRev === 14, "rooms: with skylinePrePairs pinned, skylineRev 14 is dealt");
pinSkylinePrePairs(false);

/* 2 and 3. The proved deal and its plans. */
const between: Record<string, number> = {};
for (const level of ACTION_LEVELS) {
  const r = SKYLINE_PAIR_RULES[level];
  const seeds = SKYLINE_V15_DEAL[level].filter((_, i) => FULL || i % 15 === 0);
  let at200 = 0;
  let human = 0;
  let soon = 0;
  for (const seed of seeds) {
    const o = pairsOracle(seed, level);
    const g = pairsProof(seed, level, o.taps);
    if (g.score === 200 && !g.flagged && g.state.livesLost === 0 && g.state.placed === SKY15.floors) at200++;
    if (o.taps.every((t, i) => t - (o.taps[i - 1] ?? 0) >= PAIRS_SETTLE)) human++;
    const pair = o.state.pairs!.plan.findIndex((k) => k !== SKYLINE_PLAN_FLOOR);
    if (pair >= 0 && o.taps[pair]! <= 20 * 60) soon++;
  }
  ok(at200 === seeds.length, `deal: ${level}: ${at200} of ${seeds.length} seeds reach 200 through the server's grade`);
  ok(human === seeds.length, `deal: ${level}: no tap sooner than ${PAIRS_SETTLE} ticks after the one before`);
  ok(soon === seeds.length, `plan: ${level}: the first pair comes within 20 s`);
  let whole = 0;
  let turns = 0;
  let pairs = 0;
  let firstLeft = 0;
  for (const seed of SKYLINE_V15_DEAL[level]) {
    const plan = skylinePlan(seed, r);
    const at = plan.flatMap((k, i) => (k === SKYLINE_PLAN_NARROW_L || k === SKYLINE_PLAN_NARROW_R ? [i] : []));
    if (plan.length === SKY15.floors && at.every((i) => plan[i + 1] === SKYLINE_PLAN_WIDE) && at.length === plan.filter((k) => k === SKYLINE_PLAN_WIDE).length) whole++;
    if (at.every((i, n) => n === 0 || plan[i] !== plan[at[n - 1]!])) turns++;
    if (plan[at[0]!] === SKYLINE_PLAN_NARROW_L) firstLeft++;
    pairs += at.length;
  }
  const n = SKYLINE_V15_DEAL[level].length;
  between[level] = pairs / n;
  ok(whole === n, `plan: ${level}: a narrow floor is always followed by its wide one, never cut off at the top`);
  ok(turns === n, `plan: ${level}: the supports' side alternates`);
  ok(firstLeft > n / 4 && firstLeft < (n * 3) / 4, `plan: ${level}: the first side is drawn (${firstLeft} of ${n} left)`);
}
ok(between["easy"]! < between["normal"]! && between["normal"]! < between["hard"]! && between["hard"]! < between["expert"]!, `plan: more pairs each level up (${ACTION_LEVELS.map((l) => between[l]!.toFixed(1)).join(", ")})`);

/* 4. The drops, on Normal's eight-window roof. */
const game = skylineGameFor(SKYLINE_REV_PAIRS, "normal");
const base = game.init(SKYLINE_V15_DEAL.normal[0]!);
/** A state on a roof with this floor hanging next. */
function hanging(kind: number, over: Partial<SkylineState> = {}, roof = 8 * WIN, x = 20_000): SkylineState {
  const plan = [kind, kind === SKYLINE_PLAN_NARROW_L || kind === SKYLINE_PLAN_NARROW_R ? SKYLINE_PLAN_WIDE : SKYLINE_PLAN_FLOOR, ...Array.from({ length: 38 }, () => SKYLINE_PLAN_FLOOR)];
  const narrow = plan[1] === SKYLINE_PLAN_WIDE;
  const w = narrow ? Math.min(roof, Math.max(SKY15.least * 2, Math.trunc((roof * 3) / 4))) : roof;
  return { ...base, blocks: [{ x, w: roof }], w, pairs: { ...base.pairs!, plan, roof }, ...over };
}
const dropAt = (s: SkylineState, x: number) => game.step({ ...s, x }, true);
const top = (s: SkylineState) => s.blocks[s.blocks.length - 1]!;
{
  const s = hanging(SKYLINE_PLAN_NARROW_L);
  ok(s.w === 6 * WIN, "pair: on eight windows of roof the narrow floor is six wide");
  const flush = dropAt(s, 20_000 + 2 * WIN);
  ok(flush.pairs!.bx === 20_000 && flush.pairs!.bw === 2 * WIN && flush.w === 8 * WIN && flush.perfects === 1 && flush.pairs!.flush === 1, "pair: flush right, the left steel covers both bare windows and the wide floor is eight");
  const kept = dropAt(flush, 20_000);
  ok(top(kept).w === 8 * WIN && top(kept).x === 20_000 && kept.pairs!.bw === 0, "pair: an accurate wide floor on it keeps all eight");
  const mid = dropAt(s, 20_000 + WIN);
  ok(mid.pairs!.bx === 20_000 && mid.pairs!.bw === WIN && skylineLandingOf(mid).w === 7 * WIN && mid.perfects === 0, "pair: centred, only the left window is covered");
  ok(top(dropAt(mid, 20_000)).w === 7 * WIN && top(dropAt(mid, 20_000 - WIN)).w <= 7 * WIN, "pair: at most seven windows can stay");
  const far = dropAt(s, 20_000 + 3 * WIN);
  ok(top(far).w === 5 * WIN && far.pairs!.bw === 2 * WIN && far.pairs!.bx === 20_000 + WIN && skylineLandingOf(far).w === 7 * WIN, "pair: past the right edge, the overhang breaks off and the steel cannot make it up");
  const wrong = dropAt(s, 20_000);
  ok(wrong.pairs!.bw === 0 && top(wrong).w === 6 * WIN && wrong.perfects === 0 && top(dropAt(wrong, 20_000)).w === 6 * WIN, "pair: flush on the steel's own side, nothing opens and two windows go");
  const R = hanging(SKYLINE_PLAN_NARROW_R);
  const rf = dropAt(R, 20_000);
  ok(rf.pairs!.bx === 20_000 + 6 * WIN && rf.pairs!.bw === 2 * WIN && rf.pairs!.flush === 1 && top(dropAt(rf, 20_000)).w === 8 * WIN, "pair: right-hand steel is the mirror image");
  // Steel only ever stands on roof: every drop position, both sides.
  let floats = 0;
  let wider = 0;
  for (const st of [s, R])
    for (let x = 0; x + st.w <= SKYLINE_WORLD_RIGHT; x += 97) {
      const d = skylinePairDrop(st, x);
      if (!d) continue;
      if (d.bw < 0 || (d.bw > 0 && (d.bx < 20_000 || d.bx + d.bw > 20_000 + 8 * WIN))) floats++;
      if (d.w + d.bw > 8 * WIN || d.bw > 2 * WIN) wider++;
    }
  ok(floats === 0 && wider === 0, "pair: from any drop, the steel stands on bare roof on its own side, never further than it reaches");
  const missWide = dropAt(flush, 90_000 - flush.w > 0 ? SKYLINE_WORLD_RIGHT - flush.w : 0);
  const off = game.step({ ...flush, x: 0, blocks: [flush.blocks[0]!, { x: 70_000, w: 6 * WIN }], pairs: { ...flush.pairs!, bx: 57_200 } }, true);
  ok(off.livesLost === 1 && off.placed === 1 && off.pairs!.bw === 2 * WIN && off.w === flush.w, "miss: the wide floor missed, the braces stay and the same floor comes again");
  ok(missWide.placed >= 1, "miss: the roof stays");
}
{
  const snap = SKYLINE_PAIR_RULES.normal.snap;
  for (const roof of [8 * WIN, 2 * WIN, 2_000]) {
    const s = hanging(SKYLINE_PLAN_FLOOR, {}, roof);
    const inside = [skylinePairDrop(s, 20_000 + snap), skylinePairDrop(s, 20_000 - snap)];
    const outside = skylinePairDrop(s, 20_000 + snap + 1);
    ok(inside.every((d) => d?.perfect === true) && !outside?.perfect, `snap: ${roof / 256} px of roof: within ${snap / 256} px is flush, further is not`);
    ok(inside.every((d) => d!.w === Math.min(51_200, roof + Math.max(1_600, Math.trunc((51_200 - roof) / 8)))), `growth: ${roof / 256} px of roof wins some width back, never past the start`);
    const n = hanging(SKYLINE_PLAN_NARROW_L, {}, roof);
    const near = skylinePairDrop(n, 20_000 + roof - n.w - snap + 1);
    ok(near?.perfect === true && near.x + near.w === 20_000 + roof && near.w + near.bw === roof, `snap: ${roof / 256} px of roof: a narrow floor near the far edge slides flush, whole`);
  }
  const s = hanging(SKYLINE_PLAN_FLOOR);
  const trim = dropAt(s, 20_000 + WIN);
  ok(top(trim).w === 7 * WIN && trim.w === 7 * WIN && trim.placed === 1 && trim.perfects === 0, "floor: an ordinary drop keeps its overlap");
  const late = [2, 4, 8].reduce((t) => { const a = dropAt(t, skylineAimOf(t)); return a; }, hanging(SKYLINE_PLAN_FLOOR, {}, 1_024));
  ok(top(late).w > 12_000, "growth: three perfect floors bring a 4 px roof back to a tower");
}
{
  const s = hanging(SKYLINE_PLAN_FLOOR, { tick: 200 }, 2 * WIN, 60_000);
  const lost = dropAt(s, 0);
  ok(lost.lives === 2 && lost.livesLost === 1 && lost.placed === 0 && lost.blocks.length === 1 && lost.w === s.w && !lost.missed && skylineStdParts(lost)![0]!.points === 0, "miss: a life goes, nothing scored, the roof stays, the same floor again");
  let r = lost;
  for (let i = 0; i < SKY15.rearm; i++) r = game.step(r, true);
  ok(r.lives === 2, "miss: a tap in the next half second is ignored");
  const last = dropAt({ ...s, lives: 1, livesLost: 2, placed: 12 }, 0);
  ok(last.missed && skylineEnded(last) && !skylineStands(last) && game.score(last) === 60, "end: the last life ends the run, its floors kept");
}

/* 5. The end and the score. */
{
  for (const n of [1, 17, 39, 40]) ok(game.score({ ...base, acted: 1, placed: n }) === n * 5, `score: ${n} floors is ${n * 5}`);
  ok(game.score({ ...base, acted: 1 }) === 1, "score: a played run with no floor is the standard's 1");
  ok(game.score(base) === 0 && skylineStdParts(base)!.length === 1, "score: an untouched run is 0; floors are the only part");
  const done = dropAt({ ...hanging(SKYLINE_PLAN_FLOOR), placed: 39, tick: 1_000 }, 20_000);
  ok(done.placed === 40 && skylineEnded(done) && skylineStands(done) && game.isOver(done) && game.step(done, true) === done, "end: the fortieth floor ends the run");
  const buzzer = dropAt({ ...hanging(SKYLINE_PLAN_FLOOR), tick: SKYLINE_RUN_TICKS - 1 }, 20_000);
  ok(buzzer.placed === 1 && game.isOver(buzzer) && skylineStands(buzzer) && game.step(buzzer, true) === buzzer, "end: a drop on the last tick counts, nothing after it does");
  let idle = base;
  while (!game.isOver(idle)) idle = game.step(idle, false);
  ok(idle.tick === SKYLINE_RUN_TICKS && game.score(idle) === 0, "end: an untouched run ends at 60 s on 0");
}

/* 6. The replay. */
for (const level of ACTION_LEVELS) {
  const seed = SKYLINE_V15_DEAL[level][3]!;
  const o = pairsOracle(seed, level);
  // A rougher hand: every third tap late.
  const taps = o.taps.map((t, i) => t + (i % 3 === 0 ? 2 : 0));
  const rough = pairsProof(seed, level, taps);
  const again = pairsProof(seed, level, taps);
  ok(rough.raw === again.raw && !rough.flagged && rough.score === game.score(rough.state), `replay: ${level}: a rough run replays the same (${rough.score})`);
  ok(graded(pairsPuzzle(seed, level), rough.raw.replace(/\|\d+\|/, "|200|")).flagged || rough.score === 200, `replay: ${level}: a claimed score the replay doesn't give is flagged`);
  const cps = rough.raw.split("|");
  ok(graded(pairsPuzzle(seed, level), [...cps.slice(0, 2), cps[2]!.split(",").slice(1).join(","), ...cps.slice(3)].join("|")).flagged, `replay: ${level}: a log with a tap taken out is flagged`);
  let whole = true;
  let s = skylineGameFor(SKYLINE_REV_PAIRS, level).init(seed);
  const on = new Set(taps);
  while (!game.isOver(s)) {
    s = skylineGameFor(SKYLINE_REV_PAIRS, level).step(s, on.has(s.tick + 1));
    const t = top(s);
    if (![s.x, s.w, t.x, t.w, s.pairs!.bx, s.pairs!.bw, s.pairs!.roof].every(Number.isInteger) || t.x < 0 || t.x + t.w > SKYLINE_WORLD_RIGHT || t.w < SKY15.least) whole = false;
  }
  ok(whole, `replay: ${level}: whole numbers, every floor inside the world`);
  const sum = skylineRunSummary(seed, rough.raw, SKYLINE_REV_PAIRS, level);
  ok(sum.placed === rough.state.placed && sum.survived === skylineStands(rough.state) && sum.steel.length === rough.state.pairs!.steel.length, `replay: ${level}: the reveal's tower is the run's`);
}
ok(replaySkylineRun(1, encodeSkylineRun({ seed: 1, claimedScore: 0, inputs: [], endTick: SKYLINE_RUN_TICKS, checkpoints: [] }), SKYLINE_REV_PAIRS).score === 0, "replay: an empty log is 0");
{
  const a = skylineCheckpoint(base);
  const b = skylineCheckpoint({ ...base, pairs: { ...base.pairs!, bw: 5 } });
  ok(a.checksum !== b.checksum, "replay: the steel is in the checkpoint");
}

/* 7. The art: steel, roof and hanging floor within 2 px of the sim. */
{
  // The tower's scenery asks the page for spare canvases; here they are this library's.
  Object.defineProperty(globalThis, "document", { configurable: true, value: { documentElement: { dataset: {} }, createElement: () => createCanvas(1, 1) } });
  const W = 390;
  const H = 735;
  let worst = 0;
  let steel = 0;
  // A clean run and one with late taps (trims, thin roofs) at every level.
  for (const [level, late] of (ACTION_LEVELS as readonly ActionLevel[]).flatMap((l) => [[l, 0], [l, 5]] as const)) {
    const g = skylineGameFor(SKYLINE_REV_PAIRS, level);
    const seed = SKYLINE_V15_DEAL[level][1]!;
    const on = new Set(pairsOracle(seed, level).taps.map((t, i) => t + (i % 4 === 1 ? late : 0)));
    let s = g.init(seed);
    while (!g.isOver(s) && s.placed < 20) {
      const before = s.placed;
      s = g.step(s, on.has(s.tick + 1));
      if (s.placed === before || !s.pairs!.bw || g.isOver(s)) continue;
      const canvas = createCanvas(W, H);
      const ctx = canvas.getContext("2d") as unknown as CanvasRenderingContext2D;
      drawSkylineArt(ctx, s, { width: W, height: H });
      const v = riseView(s, W, H);
      // The steel's bright top rail, on the landing line.
      const row = (canvas.getContext("2d").getImageData(0, v.top, W, 1) as { data: Uint8ClampedArray }).data;
      let lo = W;
      let hi = -1;
      for (let x = 0; x < W; x++) if (row[x * 4]! > 200 && row[x * 4 + 1]! > 130 && row[x * 4 + 1]! < 190 && row[x * 4 + 2]! < 90) { lo = Math.min(lo, x); hi = Math.max(hi, x + 1); }
      steel++;
      worst = Math.max(worst, Math.abs(lo - v.project(s.pairs!.bx)), Math.abs(hi - v.project(s.pairs!.bx + s.pairs!.bw)));
    }
  }
  ok(steel >= 8 && worst <= 2, `art: the open steel is drawn within 2 px of where a floor lands on it (${steel} pairs, worst ${worst.toFixed(1)} px)`);
  Reflect.deleteProperty(globalThis, "document");
}

/* 8. The words. */
{
  const help = JSON.stringify(PUZZLE_INSTRUCTIONS.skyline);
  ok(!/overcharge|gold|streak|rescue/i.test(help), "words: the help names nothing the stamp dropped");
  ok(help.includes("steel") && help.includes("all of it at 39 on Easy, 33 on Normal, 32 on Hard and 32 on Expert") && help.includes("Next floors"), "words: the help explains the steel, the preview and the full height"); // Changed 1 Jan 2027 (routine consequence of skylineRev 16): the live help is the thrown floor's, which has no fortieth and last floor (was `${SKY15.floors} floors`)
}

for (const f of failures) console.log(`FAIL ${f}`);
console.log(`skyline-pairs-check: ${checks - failures.length} passed, ${failures.length} failed`);
if (failures.length) process.exit(1);
