/**
 * vertigo-race-check: Vertigo on vertigoRev 2, the race (22 Dec 2026; docs/gameplay/games/vertigo.md,
 * docs/arcade-standard/vertigo.md "vertigoRev 2"). vertigo-check keeps rev 1.
 *
 *  1. Rooms deal rev 2 from its proved deal; the deal pin deals rev 1 as before.
 *  2. The proved deal: dealt seeds at every level reach exactly 200 through the server's grade, unflagged, and can be flown
 *     clean by the wide roads with no boost (a sample; every seed with CHECKS_FULL=1 or --full).
 *  3. Splits: both roads cover the same distances (so progress compares at every point), the wide one takes longer, a
 *     clean short road gains real time, and a high bridge takes a boosted hop.
 *  4. Boosts: no overlap, a strip pays once, also after a fall.
 *  5. Falls: exactly two seconds, back on the last checkpoint, the furthest point and the cells kept, the clock running; one
 *     fall leaves a finish; a fall at the buzzer ends the run; the gate on the last tick is a finish.
 *  6. The stop rule: the centre line with timed hops never reaches 200 (nor near it).
 *  7. Scoring: 150 + 50, unfinished under 150, gems worth nothing, and the round's time left is the verified finish time.
 *  8. The replay is deterministic and tamper-proof, and the state stays in whole numbers.
 *  9. The view: the camera and the Dart never jump at a split, a rejoin or a bridge; the reveal's board; the strip.
 * 10. The signed look (Dec 2026): the ball is drawn where the sim has it, the finishes fit the state, and nothing is written.
 */
import "../src/lib/duel/wordfallDict.server";
import {
  VG2, VG_BACK, VG_BOOST_TICKS, VG_CELLS_MAX, VG_DECK, VG_FALL, VG_GAP, VG_INPUT, VG_MOVER, VG_AIR, VG_RUN, VG_RUN_TICKS, VG_STD_SPEC_RACE, VERTIGO_REV, VERTIGO_REV_RACE, vertigoGameFor,
  vertigoScore, vertigoStdParts, vgCheckpoint, vgCourseShare, vgDeal, vgInit, vgNext, vgRouteOf, vgSpeedAt, vgStep, type VgLevel, type VgState,
} from "../src/lib/arcade/vertigo";
import { vgRaceRun } from "../src/lib/arcade/vertigoRaceLine";
import { vgCamSpec, vgDartAt, vgLayout, vgPt, vgStateLayout, VG_HOVER } from "../src/lib/arcade/vertigoView";
import { vgSummaryCollector, vgSummaryWords } from "../src/lib/arcade/vertigoSummary";
import { generateVertigo, pinVertigoPreDrag, pinVertigoPreRace } from "../src/lib/duel/arcade.server";
import { VERTIGO_V2_DEAL } from "../src/lib/duel/vertigoDealV2.server";
import { decodeVertigoRun, encodeVertigoRun, replayVertigoRun } from "../src/lib/duel/vertigo";
import { VERTIGO_TIME_MS } from "../src/lib/duel/types";
import { PUZZLE_INSTRUCTIONS } from "../src/lib/duel/instructions";
import { COURSE_PROGRESS_GAMES } from "../src/lib/live/courseProgress";
import { ACTION_LEVELS } from "./action-gameplay-lib";
import { drawVertigo, vgNewView } from "../src/lib/arcade/vertigo.renderer";
import { VG_BALL } from "../src/lib/arcade/vertigoBall";
import { VERTIGO_FINISH_MS, vertigoOutcome } from "../src/lib/arcade/vertigoFinish.renderer";
import { sceneOf, see, VG_STEEL } from "../src/lib/arcade/vertigoStone.renderer";
import { setRoundEndMoment } from "../src/lib/roundEnd/moment";
import { WIDE_NO_BOOST, vertigoRaceProof } from "./vertigo-race-deal";

const FULL = process.argv.includes("--full") || process.env["CHECKS_FULL"] === "1";
let checks = 0;
const failures: string[] = [];
function ok(cond: boolean, label: string): void {
  checks += 1;
  if (!cond) failures.push(label);
}
const R2 = VERTIGO_REV_RACE;
const press = (s: VgState, a = 0, b = 0, c = 0) => ({ t: s.tick + 1, k: VG_INPUT, a, b, c, d: 0 });
const sample = (level: VgLevel, every: number) => VERTIGO_V2_DEAL[level].filter((_, i) => FULL || i % every === 0);

/* 1. Rooms. */
ok(R2 === 2, "stamp: the race is vertigoRev 2");
pinVertigoPreDrag(true);
for (const level of ACTION_LEVELS) {
  const p = generateVertigo(level === "normal" ? undefined : level);
  ok(p.vertigoRev === 2 && VERTIGO_V2_DEAL[level].includes(p.seed), `rooms: ${level} deals vertigoRev 2 from its proved deal`);
  ok(VERTIGO_V2_DEAL[level].length >= 200, `deal: ${level} keeps at least 200 seeds (${VERTIGO_V2_DEAL[level].length})`);
}
pinVertigoPreRace(true);
ok(generateVertigo("hard").vertigoRev === VERTIGO_REV, "rooms: with vertigoPreRace pinned, vertigoRev 1 is dealt");
pinVertigoPreRace(false);
pinVertigoPreDrag(false);

/* 2 and 3. The proved deal and the splits. */
let highs = 0;
for (const level of ACTION_LEVELS) {
  const seeds = sample(level, 9);
  let at200 = 0;
  let clean = 0;
  let same = 0;
  let gain = Number.POSITIVE_INFINITY;
  let splits = 0;
  let bridges = 0;
  let bridgeOk = 0;
  for (const seed of seeds) {
    const best = vertigoRaceProof(seed, level);
    if (best.score === 200 && !best.flagged) at200++;
    const wide = vertigoRaceProof(seed, level, WIDE_NO_BOOST);
    if (wide.extra["finished"] && wide.extra["falls"] === 0 && !wide.flagged) clean++;
    const c = vgDeal(seed, level, R2);
    const routes = c.routes!;
    splits += routes.length / 2;
    // The short road against the wide one, both flown without a boost, a split at a time.
    const plain = vgRaceRun(seed, level, { boost: false }).state;
    const shorts = routes.filter((r) => r.kind === "narrow").length;
    if (shorts) gain = Math.min(gain, (wide.state.endTick - plain.endTick) / shorts);
    let good = true;
    for (let k = 0; k < routes.length; k += 2) {
      const [a, b] = [routes[k]!, routes[k + 1]!];
      good &&= a.kind === "wide" && b.kind !== "wide" && a.s1 === b.s1 && a.s2 === b.s2 && a.side === -b.side && a.long > b.long && a.hw > b.hw;
      for (const r of [k + 1, k + 2]) {
        const ps = c.pieces.filter((p) => p.route === r);
        good &&= ps[0]!.s1 === a.s1 && ps[ps.length - 1]!.s2 === a.s2 && ps.every((p, i) => i === 0 || p.s1 === ps[i - 1]!.s2);
      }
    }
    good &&= c.pieces.every((p, i) => i === c.pieces.length - 1 || vgNext(c, i).every((j) => c.pieces[j]!.s1 === p.s2));
    if (good) same++;
    for (const r of routes.filter((q) => q.kind === "high")) {
      bridges++;
      // Taken with a boost by the reference racer; the same line with no boost falls at its front.
      const i = c.pieces.findIndex((p) => p.route && routes[p.route - 1] === r);
      const gap = c.pieces[i]!;
      const v = vgSpeedAt(c, gap.s1);
      const from = { ...vgInit(seed, level, R2), acted: 1, phase: VG_RUN, tick: 1000, s: gap.s1 - 2, best: gap.s1 - 2, u: r.c, tu: r.c, pi: c.pieces.findIndex((p) => p.nx?.includes(i)) };
      const hop = (boost: number): VgState => {
        let s: VgState = vgStep({ ...from, boost }, press({ ...from } as VgState, 0, 1));
        while (s.air > 0 && s.phase !== VG_FALL) s = vgStep(s, null);
        return s;
      };
      if (hop(0).phase === VG_FALL && hop(VG_BOOST_TICKS).phase === VG_RUN && hop(VG_BOOST_TICKS).s > gap.s2 && gap.kind === VG_GAP && gap.s2 - gap.s1 > 42 * v) bridgeOk++;
    }
  }
  highs += bridges;
  ok(at200 === seeds.length, `deal: ${level}: ${at200} of ${seeds.length} dealt seeds reach 200 through the server's grade, unflagged`);
  ok(clean === seeds.length, `deal: ${level}: ${clean} of ${seeds.length} fly clean by the wide roads with no boost`);
  ok(same === seeds.length, `splits: ${level}: both roads run from the split to the rejoin over the same distances on ${same} of ${seeds.length}`);
  ok(splits === seeds.length * VG2.splits[level], `splits: ${level} has ${VG2.splits[level]} a course`);
  ok(gain >= 60, `splits: ${level}: a clean short road gains at least a second on the wide one (least ${(gain / 60).toFixed(2)} s)`);
  ok(bridges > 0 && bridgeOk === bridges, `splits: ${level}: the best plain hop falls at the high bridge and a boosted one lands on it (${bridgeOk} of ${bridges})`);
}
ok(highs > 0, "splits: some courses offer a high bridge");

/* 4. Boosts. */
{
  const seed = VERTIGO_V2_DEAL.normal[0]!;
  let s = { ...vgInit(seed, "normal", R2), phase: VG_RUN, cells: 2 };
  s = vgStep(s, press(s, 0, 0, 1));
  ok(s.boost === VG_BOOST_TICKS - 1 && s.cells === 1 && s.boosts === 1, "boost: a swipe spends a cell");
  s = vgStep(s, press(s, 0, 0, 1));
  ok(s.boosts === 1 && s.cells === 1 && s.rejects === 1, "boost: a second one while it burns is refused");
  const c = vgDeal(seed, "normal", R2);
  const i = c.pieces.findIndex((p) => p.strip);
  const p = c.pieces[i]!;
  const ride = (from: VgState): VgState => {
    const u = Math.trunc((p.strip * p.hw * 80) / 100);
    let x: VgState = { ...from, phase: VG_RUN, pi: i, s: p.s1 + 1, u, tu: u, air: 0, route: 0, sp: -1, prog: 0 };
    while (x.pi === i && x.phase === VG_RUN) x = vgStep(x, null);
    return x;
  };
  const once = ride({ ...vgInit(seed, "normal", R2), cells: 0 });
  ok(once.cells === 1 && ride(once).cells === 1 && ride({ ...once, falls: 1 }).cells === 1, "boost: a strip fills one cell, and none on a second ride after a fall");
  ok(ride({ ...vgInit(seed, "normal", R2), cells: VG_CELLS_MAX }).cells === VG_CELLS_MAX, "boost: three cells at most");
}

/* 5. Falls. */
for (const level of ACTION_LEVELS) {
  const seeds = sample(level, 26);
  let good = 0;
  let back = 0;
  for (const seed of seeds) {
    const { events } = vgRaceRun(seed, level);
    const c = vgDeal(seed, level, R2);
    // The reference run, thrown over the side half way: it goes over, waits, then flies itself on.
    const at = new Map(events.map((e) => [e.t, e]));
    let s = vgInit(seed, level, R2);
    while (s.tick < 1000 || s.air > 0 || c.pieces[s.pi]!.kind !== VG_DECK || c.pieces[s.pi]!.route) s = vgStep(s, at.get(s.tick + 1) ?? null);
    const before = { ...s, boost: 40, cells: 2 };
    let f: VgState = { ...before };
    while (f.phase !== VG_FALL) f = vgStep(f, press(f, 4096));
    const over = f;
    while (f.phase !== VG_RUN) f = vgStep(f, null);
    const cp = c.pieces[f.cp!]!;
    if (
      f.tick - over.tick === VG2.recover && over.fallTick === over.tick && f.falls === 1 && f.boost === 0 && f.cells === over.cells && f.paid === over.paid && !!cp.cp && !cp.route &&
      f.s >= cp.s1 && f.s < cp.s1 + VG2.cpIn + 1 && f.s <= over.s && f.best! >= over.best! && f.route === 0 && f.air === 0 && f.pi === f.cp
    )
      good++;
    // One fall still leaves a finish: about the two seconds and the ground flown again.
    let x = f;
    const v = vgSpeedAt(c, x.s);
    if (x.tick + Math.ceil(((c.gate - x.s) * 12) / (v * 10)) < VG_RUN_TICKS) back++;
  }
  ok(good === seeds.length, `falls: ${level}: back on the last checkpoint after exactly two seconds, cells and the furthest point kept, the boost gone (${good} of ${seeds.length})`);
  ok(back === seeds.length, `falls: ${level}: a fall half way still leaves time to finish (${back} of ${seeds.length})`);
}
{
  const seed = VERTIGO_V2_DEAL.hard[3]!;
  const c = vgDeal(seed, "hard", R2);
  const base = vgInit(seed, "hard", R2);
  const late: VgState = { ...base, acted: 1, phase: VG_FALL, tick: VG_RUN_TICKS - 30, fallTick: VG_RUN_TICKS - 60, s: c.s0 + 40_000, best: c.s0 + 40_000, falls: 1 };
  let s = late;
  while (!s.ended) s = vgStep(s, null);
  ok(s.ended === 3 && s.tick === VG_RUN_TICKS && s.best === late.best && vertigoScore(s) === Math.floor((150 * 40_000) / (c.gate - c.s0)), "falls: one still in progress at the buzzer ends the run at the furthest point");
  const fin = c.pieces.length - 1;
  const near: VgState = { ...base, acted: 1, phase: VG_RUN, tick: VG_RUN_TICKS - 1, s: c.gate - 10, best: c.gate - 10, pi: fin };
  const end = vgStep(near, null);
  ok(end.ended === 1 && end.endTick === VG_RUN_TICKS && vertigoScore(end) === 150, "gate: reached on the buzzer's own tick, it is a finish: 150 and no speed");
}

/* 6. The stop rule. */
function lazyRun(seed: number, level: VgLevel, boostAll: boolean): number {
  const d = vgDeal(seed, level, R2);
  let s = vgInit(seed, level, R2);
  while (!s.ended) {
    const nx = vgNext(d, s.pi).map((j) => d.pieces[j]!).find((p) => p.kind === VG_GAP || p.kind === VG_MOVER);
    const D = VG_AIR * vgSpeedAt(d, s.s);
    const b = s.phase === VG_RUN && s.air === 0 && nx && nx.s1 - s.s < (D - (nx.s2 - nx.s1)) / 2 + 60 ? 1 : 0;
    const c = s.phase === VG_RUN && s.boost === 0 && s.cells > 0 && boostAll ? 1 : 0;
    const a = Math.max(-4096, Math.min(4096, -s.tu));
    s = vgStep(s, a || b || c ? press(s, a, b, c) : null);
  }
  return vertigoScore(s);
}
for (const level of ACTION_LEVELS)
  for (const boostAll of [false, true]) {
    const scores = sample(level, 9).map((seed) => lazyRun(seed, level, boostAll)).sort((x, y) => x - y);
    const top = scores[scores.length - 1]!;
    ok(top < 200 && scores[scores.length >> 1]! < 150, `stop rule: at ${level} the centre line with timed hops${boostAll ? " and every boost at once" : ""} never reaches 200 (best ${top}, median ${scores[scores.length >> 1]})`);
  }

/* 7. Scoring. */
{
  ok(VG_STD_SPEC_RACE.parts.map((p) => p.max).join("+") === "150+50", "score: Course 150 and Speed 50, 200 in all");
  const seed = VERTIGO_V2_DEAL.normal[1]!;
  const c = vgDeal(seed, "normal", R2);
  const base = vgInit(seed, "normal", R2);
  const at = (best: number, more: Partial<VgState> = {}): VgState => ({ ...base, acted: 1, s: best, best, ended: 3, endTick: VG_RUN_TICKS, tick: VG_RUN_TICKS, ...more });
  ok(vertigoScore(base) === 0 && vertigoScore(at(c.s0)) === 1, "score: untouched 0, a played run at least 1");
  ok(vertigoScore(at(c.gate - 1)) <= 149 && vertigoScore(at(c.gate - 1, { gems: 40 })) === vertigoScore(at(c.gate - 1)), "score: an unfinished run stays under 150, gems add nothing");
  const won = (endTick: number) => at(c.gate, { ended: 1, endTick, tick: endTick });
  const by = Array.from({ length: 60 }, (_, k) => vertigoScore(won(c.par - 60 + k * 20)));
  ok(by[0] === 200 && vertigoScore(won(c.par)) === 200 && vertigoScore(won(c.par + 40)) < 200 && by.every((v, k) => k === 0 || v <= by[k - 1]!) && by.every((v) => v >= 150), "score: all the speed at the target time, less the later the finish");
  const fast = vertigoRaceProof(seed, "normal");
  const slow = vertigoRaceProof(seed, "normal", WIDE_NO_BOOST);
  const left = (t: number) => Math.round(VERTIGO_TIME_MS - (t * 1000) / 60);
  ok(fast.storedMs === left(fast.state.endTick) && slow.storedMs === left(slow.state.endTick) && fast.storedMs > slow.storedMs, "ranking: the time left stored is the replay's own finish time, so rooms place finishers in time order");
  const short = vgRaceRun(seed, "normal", { until: 900 });
  const g = vertigoGameFor("normal", 2);
  const raw = encodeVertigoRun({ seed, claimedScore: 0, events: short.events, endTick: 0, checkpoints: [] } as never);
  const un = replayVertigoRun(seed, raw, 2);
  ok(!un.finished && un.finishTick === null && un.score < 150 && un.score > 0 && g.runTicks === VG_RUN_TICKS, "ranking: an unfinished run is placed on its progress alone");
}

/* 8. The replay. */
{
  const seed = VERTIGO_V2_DEAL.expert[2]!;
  const { raw } = vertigoRaceProof(seed, "expert");
  const d = decodeVertigoRun(raw);
  ok(raw === vertigoRaceProof(seed, "expert").raw && !replayVertigoRun(seed, raw, 2, "expert").flagged, "replay: the same log, the same run, unflagged");
  ok(replayVertigoRun(seed, encodeVertigoRun({ ...d, claimedScore: 150 }), 2, "expert").flagged, "replay: a changed claimed score is flagged");
  ok(replayVertigoRun(seed, encodeVertigoRun({ ...d, checkpoints: d.checkpoints.map((c, i) => (i ? c : { ...c, checksum: (c.checksum ^ 1) >>> 0 })) }), 2, "expert").flagged, "replay: a changed checkpoint is flagged");
  let ints = true;
  let s = vgInit(seed, "expert", R2);
  const at = new Map(d.events.map((e) => [e.t, e]));
  while (!s.ended) {
    s = vgStep(s, at.get(s.tick + 1) ?? null);
    ints &&= Object.values(s).every((v) => (Array.isArray(v) ? v.every(Number.isInteger) : typeof v !== "number" || Number.isInteger(v)));
  }
  ok(ints, "engine: every number in the state is whole, every tick");
  const a = vgCheckpoint(vgInit(seed, "expert", R2));
  ok(JSON.stringify(a) !== JSON.stringify(vgCheckpoint({ ...vgInit(seed, "expert", R2), falls: 1 })), "replay: the checkpoint covers the race's own state");
}

/* 9. The view, the board and the strip. */
for (const level of ACTION_LEVELS) {
  let eye = 0;
  let dart = 0;
  let pr = true;
  for (const seed of sample(level, 65))
    for (const plan of [{}, WIDE_NO_BOOST]) {
      const { events } = vgRaceRun(seed, level, plan);
      const at = new Map(events.map((e) => [e.t, e]));
      const L = vgLayout(vgDeal(seed, level, R2));
      let s = vgInit(seed, level, R2);
      let pe: readonly number[] | null = null;
      let pd: readonly number[] | null = null;
      let last = 0;
      const D = (x: readonly number[], y: readonly number[]) => Math.hypot(x[0]! - y[0]!, x[1]! - y[1]!, x[2]! - y[2]!);
      while (!s.ended) {
        s = vgStep(s, at.get(s.tick + 1) ?? null);
        if (s.ended) break;
        const cam = vgCamSpec(L, s, 0.55);
        const d = vgDartAt(s);
        const p = vgPt(vgStateLayout(L, s), d.s, d.u, d.lift);
        if (pe) eye = Math.max(eye, D(cam.eye, pe));
        if (pd) dart = Math.max(dart, D(p, pd));
        pe = cam.eye;
        pd = p;
        const share = vgCourseShare(s, 1000);
        pr &&= share >= last && share <= 1000;
        last = share;
      }
    }
  ok(eye < 0.2 && dart < 0.25, `view: at ${level} neither the camera nor the Dart jumps through a split, a rejoin or a bridge (most ${eye.toFixed(3)} and ${dart.toFixed(3)} units a tick)`);
  ok(pr, `strip: at ${level} the progress only ever rises, 0 to 1000`);
}
{
  const seed = VERTIGO_V2_DEAL.normal[4]!;
  const { raw } = vertigoRaceProof(seed, "normal");
  const events = decodeVertigoRun(raw).events.filter((e) => e.t < 700);
  const c = vgSummaryCollector();
  const r = replayVertigoRun(seed, encodeVertigoRun({ seed, claimedScore: 0, events: [...events, { t: 701, k: VG_INPUT, a: 4096, b: 0, c: 0 }], endTick: 0, checkpoints: [] } as never), 2, undefined, c.observe);
  const sum = c.finish(r.state);
  ok(sum.falls!.length === r.falls && r.falls > 0 && sum.line.filter((p) => p.cut).length >= r.falls - 1 && vgSummaryWords(sum).title === "Out of time", "reveal: the board marks every fall and starts the line again at the checkpoint");
  ok(COURSE_PROGRESS_GAMES.has("vertigo"), "strip: a room's strip goes on Vertigo's progress");
  const words = JSON.stringify(PUZZLE_INSTRUCTIONS.vertigo);
  ok(/splits/.test(words) && /half a second/.test(words) && /underneath/.test(words) && !/gems|boost/i.test(words), "help: the split, the way underneath and what a fall costs; no gems and no boost");
  ok(vertigoStdParts(vgInit(seed, "normal", R2)) !== undefined && vgRouteOf(vgDeal(seed, "normal", R2), { route: 1 })?.kind === "wide", "routes: a state's route is read from the deal");
  ok(VG_BACK === 3, "phases: the wait at a checkpoint is its own phase");
}

/* 10. The look. */
{
  let path: number[][] = [];
  let balls: number[][] = [];
  const pen: Record<string, unknown> = {};
  const ctx = new Proxy(pen, {
    get: (o, k) => {
      if (k in o) return o[k as string];
      if (k === "beginPath") return () => void (path = []);
      if (k === "moveTo" || k === "lineTo") return (x: number, y: number) => void path.push([x, y]);
      if (k === "fill") return () => void (o["fillStyle"] === VG_STEEL && balls.push([Math.min(...path.map((q) => q[0]!)), Math.max(...path.map((q) => q[0]!)), Math.max(...path.map((q) => q[1]!))]));
      if (k === "canvas" || k === "getTransform") return undefined;
      return String(k).startsWith("create") ? () => ({ addColorStop() {} }) : () => undefined;
    },
  }) as unknown as CanvasRenderingContext2D;
  const size = { width: 375, height: 615 };
  let worst = 0;
  let seen = 0;
  let same = true;
  for (const level of ACTION_LEVELS) {
    const seed = VERTIGO_V2_DEAL[level][1]!;
    const at = new Map(vgRaceRun(seed, level, {}).events.map((e) => [e.t, e]));
    let s = vgInit(seed, level, R2);
    const view = vgNewView();
    while (!s.ended) {
      s = vgStep(s, at.get(s.tick + 1) ?? null);
      if (s.ended || s.tick % 60) continue;
      const before = JSON.stringify(s);
      balls = [];
      drawVertigo(ctx, s, size, view);
      same &&= JSON.stringify(s) === before;
      if (s.phase !== VG_RUN) continue;
      // The ball rests on the road at the sim's place: its sides and its foot, on screen.
      const v = sceneOf(ctx, s, size);
      const d = vgDartAt(s);
      const c = see(v, vgPt(vgStateLayout(v.L, s), d.s, d.u, d.lift - VG_HOVER + VG_BALL.r));
      const b = balls[0];
      if (!c || !b) continue;
      // A ball below the eye line shows its true outline, a little longer than a flat circle's.
      const down = (c.y - size.height / 2) / v.f;
      const foot = size.height / 2 + v.f * Math.tan(Math.atan(down) + Math.asin(VG_BALL.r / (c.d * Math.hypot(1, down))));
      seen += 1;
      worst = Math.max(worst, Math.abs((b[0]! + b[1]!) / 2 - c.x), Math.abs(b[2]! - foot));
    }
    const end = vertigoOutcome(s);
    ok(end.result === "win" && vertigoOutcome({ ended: 3, falls: 0 }).cause === "clock" && vertigoOutcome({ ended: 3, falls: 2 }).cause === "edge", `finish: at ${level} the gate is the win; the clock's loss is the edge for a run that fell and the iron for one that never did`);
    for (const [state, outcome] of [[s, end], [{ ...s, ended: 3, falls: 0 }, { result: "loss", cause: "clock" }], [{ ...s, ended: 3, falls: 1, fs: 9000 }, { result: "loss", cause: "edge" }]] as const) {
      const before = JSON.stringify(state);
      for (const back of [0, 900, 1800, 2700, 3400]) {
        setRoundEndMoment({ type: "vertigo", phase: "finish", outcome, startedAt: performance.now() - back, ms: 3400, still: false });
        drawVertigo(ctx, state as VgState, size, view);
      }
      setRoundEndMoment(null);
      same &&= JSON.stringify(state) === before;
    }
  }
  ok(seen > 60 && worst <= 2, `look: the ball is drawn within 2 px of where the sim has it (${seen} moments, worst ${worst.toFixed(2)} px)`);
  ok(same, "look: play and the finishes read the state and change nothing");
  const loss = VERTIGO_FINISH_MS.loss as { clock: number; edge: number };
  ok([VERTIGO_FINISH_MS.win, loss.clock, loss.edge].every((ms) => ms >= 2500 && ms <= 4000), "finish: each runs 2.5 to 4 seconds");
}

if (failures.length) {
  console.log(failures.map((f) => `  - ${f}`).join("\n"));
  console.log(`FAIL vertigo-race-check: ${failures.length} of ${checks} checks failed`);
  process.exit(1);
}
console.log(`PASS vertigo-race-check: ${checks} checks`);
