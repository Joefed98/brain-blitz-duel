/** Landing Lights landingRev 2 (docs/gameplay/games/landing.md): Expert's two traffic peaks, contacts before landings, nothing for no landing, and 200 on every deal. */
import type { ArcadeInputEvent } from "../../src/lib/arcade/engine";
import {
  LANDING_REV_RECORD, landingAdvance, landingClone, landingGameFor, landingInit, landingIsOver, landingLevelSpec, landingPeaks, landingRunways, landingScoreParts, landingStdParts,
  LL_FP, LL_H, LL_INPUT, LL_KIND_HELI, LL_KIND_JET, LL_KIND_PROP, LL_OFF, LL_PEAK_PLANES, LL_RUN_TICKS, LL_STAGGER, LL_TOUCH_CAP, type LandingArrival, type LandingPlane, type LandingState,
} from "../../src/lib/arcade/landing";
import { dealLanding } from "../../src/lib/arcade/landingDeal";
import { LANDING_TIME_MS, type LandingPuzzleData } from "../../src/lib/duel/landing";
import { splitPuzzle } from "../../src/lib/duel/secrets";
import { landingPhoneRun } from "../landing-run";
import { LEVELS, dealAt, dealsPerLevel, extraOf, gradeAnswer, norm, type Fail } from "./lib";

/** The page's table: runways, planes in the plan, goal, low fuel. */
const WANT = { easy: [2, 4, 18, false], normal: [3, 6, 26, true], hard: [3, 8, 32, true], expert: [4, 10, 38, true] } as const;

const plane = (id: number, c: number, x: number, y: number, more: Partial<LandingPlane> = {}): LandingPlane => ({ id, c, kind: LL_KIND_PROP, x: x * LL_FP, y: y * LL_FP, vx: 137, vy: 0, path: [], ok: 0, fuel: -1, inside: 1, ...more });
const state = (more: Partial<LandingState> = {}): LandingState => ({ ...landingInit("normal", [], LANDING_REV_RECORD), acted: 1, ...more });
/** A drag: press at the first point, then one finger point a tick, let go on the last. */
function drag(t0: number, points: readonly (readonly [number, number])[]): ArcadeInputEvent[] {
  const out = points.map(([a, b], i): ArcadeInputEvent => ({ t: t0 + i, k: LL_INPUT, a, b, c: 1, d: 0 }));
  const [a, b] = points[points.length - 1]!;
  return [...out, { t: t0 + points.length, k: LL_INPUT, a, b, c: 0, d: 0 }];
}

function rules(fail: Fail): void {
  // A plane reaching its runway while another touches it: the touch comes first, and it has not landed.
  const rw = landingRunways("normal")[0]!;
  const goal = landingLevelSpec("normal", LANDING_REV_RECORD).goal;
  const home = (id: number) => plane(id, rw.c, 0, rw.y, { x: rw.x * LL_FP - 100, path: [rw.x * LL_FP, rw.y * LL_FP], ok: 1 });
  const landed = Array.from({ length: goal }, (_, i) => ({ id: 100 + i, c: 0, kind: 0, tick: 1, fuel: 0 }));
  const both = landingAdvance(state({ tick: LL_RUN_TICKS - 1, planes: [home(1), plane(2, 1, rw.x + 20, rw.y)], landings: [...landed], pts: goal }), null);
  const p = landingScoreParts(both);
  if (!both.crash || both.landings.length !== goal || both.planes.length !== 2) fail("landing: a plane lands on the tick it is touched");
  if (p.score !== LL_TOUCH_CAP || p.core + p.survive + p.clean !== p.score || landingStdParts(both).reduce((n, q) => n + q.points, 0) !== p.score) fail(`landing: a touch on the last tick with all else full scores ${p.score}`);
  const alone = landingAdvance(state({ tick: LL_RUN_TICKS - 1, planes: [home(1)], landings: landed.slice(1), pts: goal - 1 }), null);
  if (alone.crash || alone.landings.length !== goal || landingScoreParts(alone).score !== 200) fail(`landing: a landing on the last tick is not banked (${landingScoreParts(alone).score})`);
  // No landing: nothing, however long it flew.
  if (landingScoreParts(state({ tick: LL_RUN_TICKS })).score !== 0 || landingScoreParts(state({ tick: 600, crash: { tick: 600, a: 0, b: 1, x: 0, y: 0 } })).score !== 0) fail("landing: a run with no landing scores");
  // 5 less for each close call and each diversion.
  const one = { landings: landed, pts: goal, tick: LL_RUN_TICKS };
  const left = { id: 1, c: 0, kind: 0, tick: 1, x: 0, y: 0, vx: 0, vy: 0 };
  if (landingScoreParts(state({ ...one, close: 2, diverts: [left] })).score !== 185) fail("landing: two close calls and a diversion do not cost 15");
  // Halfway to the goal at half time, then a touch: 60 + 25 + 30.
  if (landingScoreParts(state({ landings: landed.slice(0, goal / 2), pts: goal / 2, tick: LL_RUN_TICKS / 2, crash: { tick: LL_RUN_TICKS / 2, a: 0, b: 1, x: 0, y: 0 } })).score !== 115) fail("landing: half the goal and half the time do not score 60 + 25 + 30");
  // A near miss under a second is recorded and costs nothing; a pair that comes back is a new one.
  let s = state({ planes: [plane(1, 0, 100, 300), plane(2, 1, 100, 370)] });
  for (let i = 0; i < 30; i++) landingAdvance(s, null);
  s.planes[1]!.y += 60 * LL_FP;
  landingAdvance(s, null);
  s.planes[1]!.y -= 60 * LL_FP;
  for (let i = 0; i < 70; i++) landingAdvance(s, null);
  const near = s.rec!.near;
  if (near.length !== 2 || near[0]!.ticks !== 30 || near[0]!.counted || !near[1]!.counted || near[1]!.px !== 70 || s.close !== 1) fail(`landing: near misses are recorded as ${JSON.stringify(near)} with ${s.close} close calls`);
  // Two planes for one runway, the low one second: the first is sent the long way round, the low one lands first.
  const order: LandingArrival[] = [[1, -14, 218, 180, 218, 0, LL_KIND_PROP, 0], [120, -14, 340, 180, 340, 0, LL_KIND_PROP, 1]];
  const game = landingGameFor("normal", order, LANDING_REV_RECORD);
  s = game.init(1);
  const plan = new Map<number, ArcadeInputEvent>();
  const on = [rw.x + 20, rw.y + LL_OFF] as const;
  while (s.tick < 1_600) {
    if (s.tick === 100) {
      const q = s.planes[0]!;
      const at = [Math.trunc(q.x / LL_FP), Math.trunc(q.y / LL_FP)] as const;
      for (const e of drag(101, [at, [150, 170], [260, 170], [300, 260], [250, 200], [150, 160], [60, 160], [40, 215], [50, 250], on])) plan.set(e.t, e);
    }
    if (s.tick === 220) {
      const q = s.planes.find((x) => x.id === 1)!;
      for (const e of drag(221, [[Math.trunc(q.x / LL_FP), Math.trunc(q.y / LL_FP)], [30, 300], [36, 262], on])) plan.set(e.t, e);
    }
    s = game.step(s, plan.get(s.tick + 1) ?? null);
  }
  if (s.landings.map((l) => l.id).join() !== "1,0" || s.pts !== 3 || s.crash) fail(`landing: the low-fuel plane does not land while the other goes round (${JSON.stringify(s.landings)}, ${s.crash?.tick})`);
  // Peaks: unbroken for 2 s, and apart.
  const peaks: [[number, number][], number][] = [[[[100, 120], [400, 120]], 2], [[[100, 119], [400, 120]], 1], [[[100, 200], [310, 400]], 1], [[[100, 200], [330, 5], [340, 200]], 1], [[[100, 200], [370, 5], [380, 200]], 2]];
  for (const [spells, n] of peaks) if (landingPeaks(spells) !== n) fail(`landing: ${JSON.stringify(spells)} counts ${landingPeaks(spells)} peaks`);
}

export function checkLanding(fail: Fail): string {
  rules(fail);
  let deals = 0;
  const most: number[] = [];
  const busy: number[] = [];
  let slowest = 0;
  for (const level of LEVELS) {
    const [rws, air, goal, fuel] = WANT[level];
    const spec = landingLevelSpec(level, LANDING_REV_RECORD);
    if (spec.rws !== rws || spec.maxAir !== air || spec.goal !== goal || spec.fuel !== fuel) fail(`landing ${level}: not the page's table`);
    for (let i = 0; i < dealsPerLevel(24, 240); i++) {
      const seed = 6_203 + i * 71;
      const tag = `landing ${level} seed ${seed}`;
      const p = dealAt("landing", level, seed) as LandingPuzzleData;
      deals++;
      if (p.landingRev !== LANDING_REV_RECORD) { fail(`${tag}: rev ${p.landingRev}`); continue; }
      const t0 = performance.now();
      const deal = dealLanding(p.seed, level, LANDING_REV_RECORD);
      slowest = Math.max(slowest, performance.now() - t0);
      const pub = splitPuzzle(p).pub as unknown as LandingPuzzleData;
      if (norm(deal.arrivals) !== norm(p.arrivals) || norm(pub.arrivals) !== norm(p.arrivals)) fail(`${tag}: not the same planes for everyone`);
      const kinds = new Set(p.arrivals.map((a) => a[6]));
      if (kinds.has(LL_KIND_JET) !== (level === "hard" || level === "expert") || kinds.has(LL_KIND_HELI) !== (level === "expert") || p.arrivals.some((a) => a[7] === 1) !== fuel) fail(`${tag}: the wrong planes for the level`);
      for (let k = 1; k < p.arrivals.length; k++) {
        const [a, b] = [p.arrivals[k - 1]!, p.arrivals[k]!];
        if (b[0] - a[0] < 60 || Math.hypot(a[1] - b[1], a[2] - b[2]) < LL_STAGGER) fail(`${tag}: planes ${k} and ${k + 1} come in together`);
      }
      const run = landingPhoneRun(pub, deal.events);
      const g = gradeAnswer(p, run.answer, LANDING_TIME_MS - LL_RUN_TICKS * (1000 / 60) - 500);
      const x = extraOf(g);
      if (g.score !== 200 || !g.isCorrect || x["close"] !== 0 || x["diverted"] !== 0) fail(`${tag}: the clean run scores ${g.score}`);
      // The run's busiest moments, counted here from the planes themselves.
      const events = new Map(deal.events.map((e) => [e.t, e]));
      let s = landingInit(level, p.arrivals, LANDING_REV_RECORD);
      let peak = 0;
      const up: boolean[] = [false];
      while (!landingIsOver(s)) {
        s = landingAdvance(landingClone(s), events.get(s.tick + 1) ?? null);
        peak = Math.max(peak, s.planes.length);
        up.push(s.planes.length >= LL_PEAK_PLANES);
      }
      const seven = up.filter(Boolean).length;
      const spells = up.map((v) => (v ? "1" : "0")).join("").split("0").filter((w) => w.length >= 120).length;
      const traffic = x["traffic"] as { peak: number; busySeconds: number; peaks: number };
      if (traffic.peak !== peak || Math.abs(traffic.busySeconds - seven / 60) > 0.051 || peak > air) fail(`${tag}: records ${JSON.stringify(traffic)}, the planes say ${peak} and ${seven} ticks`);
      if (level === "expert" && (traffic.peaks < 2 || spells < 2)) fail(`${tag}: ${traffic.peaks} peaks, ${spells} long spells`);
      if (level === "expert") {
        most.push(peak);
        busy.push(seven / 60);
      }
      if (gradeAnswer(p, landingPhoneRun(pub, []).answer, 0).score !== 0) fail(`${tag}: an untouched run scores`);
      if (p.arrivals.some((a) => a[1] > -10 && a[1] < 370 && a[2] > -10 && a[2] < LL_H + 10)) fail(`${tag}: a plane starts inside the field`);
    }
  }
  const mid = [...busy].sort((a, b) => a - b)[busy.length >> 1]!;
  return `landing: ${deals} deals reach 200; every Expert clean run has two peaks of seven (most in the air ${Math.min(...most)} to ${Math.max(...most)}, seven or more for ${mid.toFixed(0)} s of the 75); slowest deal ${slowest.toFixed(0)} ms`;
}
