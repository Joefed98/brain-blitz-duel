/**
 * Slipstream's oracle and its riders (slipstreamRev 1; docs/arcade-standard/slipstream.md).
 *
 * A rider is a small race plan with a few numbers (`RidePlan`): from `moveFromM` metres in it moves up the line one
 * wheel at a time, jumping out of the wheel it sits in (into the other lane, sprinting) once it holds `jumpE` energy
 * and there is another rider ahead to land behind; it bridges to a wheel ahead with `bridgeE` energy or more; it never
 * leads mid-race (it stays on the front rider's wheel and recovers); `finalM` metres from the line it goes all out,
 * round anyone in its lane. It plays through the real sim (slipstreamStep) and sends what a phone sends: sprint and lane
 * (kind 10) only on ticks where either changes.
 *
 * The oracle (`slipstreamOracleRun`) tries a grid of plans on the seed (it sees the whole race) and keeps the best;
 * slipstream-deal.ts keeps only seeds on which its log, encoded as the phone encodes it, scores exactly 200 through the
 * server replay. The skill-band bots (scripts/slipstream-bots.ts) ride the same plans with a Human's limits.
 *
 * Every function takes the slipstreamRev it plays (1 when absent; 2 is dealt since 22 Dec 2026).
 *
 *   bun scripts/slipstream-oracle.ts [--level=hard] [--rev=2] [seed…]
 *
 * Script-only: floats and Math are fine here; the result is an input log the sim replays.
 */
import { recordInput, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import {
  rivalAt, slipstreamCheckpoint, slipstreamGameFor, slipstreamInBend, slipstreamLapPos, SS_CHECKPOINT_INTERVAL, SS_EXIT_1, SS_INPUT_RIDE,
  SS_INPUT_SWIPE, SS_LAP, SS_M, SS_RIVALS, SS_SWIPE_DOWN, SS_SWIPE_LEFT, SS_SWIPE_RIGHT, SS_SWIPE_UP, type SlipstreamState,
} from "../src/lib/arcade/slipstream";
import { slipstreamCam, slipstreamSees } from "../src/lib/arcade/slipstreamView";
import { encodeSlipstreamRun, replaySlipstreamRun } from "../src/lib/duel/slipstream";
import type { Level } from "../src/lib/levels/levels";

export interface RidePlan {
  /** Energy to jump out of a wheel and pass mid-race, and to bridge a gap to a wheel ahead. */
  jumpE: number;
  bridgeE: number;
  /** The first metre it moves up from, and the metres from the line it goes all out. */
  moveFromM: number;
  finalM: number;
  /** The farthest gap it will bridge (m). */
  bridgeM: number;
  /** It holds a wheel that speeds up (sprinting in its slipstream) while it has more energy than this. */
  holdE: number;
  /** Ease off after a pass to tuck in behind a rider just ahead (1) or carry the sprint on (0). */
  settle: number;
  /** The second half's gestures: swoop off the banking at the bends' exits (1) and cover attacks seen close ahead (1).
   * `diveLeadM`: how far before the exit it dives (a person allows for their own reaction). Absent = 0 (off). */
  swoop?: number;
  cover?: number;
  diveLeadM?: number;
}

/** What a rider sees of the others at a tick (a bot may see them late); null: not on the screen. */
export type RiderView = (i: number) => { pos: number; lat: number; v: number } | null;

/** SS_SEE_ALL=1: riders see every rival wherever they are (the first half's riders; for before/after figures only). */
const SEE_ALL = process.env["SS_SEE_ALL"] === "1";

/**
 * Only what the chase camera shows (slipstreamView.ts): a rival off the screen (behind you, or out of the picture's
 * sides) is not seen. `at` is the tick the picture is from (a bot sees it a reaction time late) and `myPosAt` where you
 * were then: a late picture shows the gaps as they were, so each rival is placed that gap ahead of where you are now.
 */
export function cameraView(s: SlipstreamState, at: number = s.tick, myPosAt: number = s.pos, myLatAt: number = s.lat): RiderView {
  const shift = s.pos - myPosAt;
  const moved = (i: number) => {
    const o = rivalAt(s.rivals, i, at);
    return { ...o, pos: o.pos + shift };
  };
  if (SEE_ALL) return moved;
  const cam = slipstreamCam(myPosAt, myLatAt);
  return (i) => {
    const o = rivalAt(s.rivals, i, at);
    return slipstreamSees(cam, o.pos, o.lat) ? moved(i) : null;
  };
}

export interface Ride {
  sprint: number;
  lane: number;
  /** A swipe to send this tick (SS_INPUT_SWIPE's `a`), before any change of sprint or lane. */
  swipe?: number;
}

/** Metres to the next bend exit ahead (the dive's mark). */
export function metresToExit(pos: number): number {
  const m = slipstreamLapPos(pos);
  const a = (SS_EXIT_1 - m + SS_LAP) % SS_LAP;
  const b = (SS_LAP - m) % SS_LAP;
  return Math.min(a, b) / SS_M;
}

/** A rider following `plan`: call it every tick with the state; it keeps its own jump target. */
export function slipstreamRider(plan: RidePlan) {
  let jumpOn = -1;
  return (s: SlipstreamState, see: RiderView = cameraView(s)): Ride => {
    const togo = s.rivals.dist - s.pos;
    const lane = s.lat >= 128 ? 1 : 0;
    const others = Array.from({ length: SS_RIVALS }, (_, i) => ({ i, o: see(i) }))
      .filter((x): x is { i: number; o: { pos: number; lat: number; v: number } } => x.o !== null && x.o.pos < s.rivals.dist)
      .map(({ i, o }) => ({ i, ...o }));
    const ahead = others.filter((o) => o.pos > s.pos).sort((a, b) => a.pos - b.pos);
    const laneOf = (o: { lat: number }) => (o.lat >= 128 ? 1 : 0);
    const blockedIn = (l: number) => ahead.some((o) => laneOf(o) === l && o.pos - s.pos < 3 * SS_M);

    // The swoop: climb late in a bend, dive just before its exit (not mid-jump).
    if (plan.swoop && jumpOn < 0) {
      const toExit = metresToExit(s.pos);
      if (s.up === 0 && s.height === 0 && s.cover < 0 && slipstreamInBend(s.pos) && toExit <= 26 && toExit > 14 && togo > 12 * SS_M) return { sprint: s.sprint, lane, swipe: SS_SWIPE_UP };
      if (s.up === 1 && toExit <= (plan.diveLeadM ?? 0) + 0.6) return { sprint: s.sprint, lane, swipe: SS_SWIPE_DOWN };
      if (s.up === 1) return { sprint: togo <= plan.finalM * SS_M ? 1 : 0, lane };
    }
    // The cover: a rival seen attacking close ahead, inside his window: swipe to his side.
    if (plan.cover && jumpOn < 0 && s.cover < 0 && s.height === 0) {
      for (let k = s.coverK + 1; k < s.rivals.attacks.length; k++) {
        const a = s.rivals.attacks[k]!;
        if (a.t > s.tick) break;
        if (s.tick >= a.t + s.lv.coverTicks - 2) continue;
        const o = see(a.r);
        if (!o || o.pos <= s.pos || o.pos - s.pos > s.lv.coverReach - SS_M || o.pos >= s.rivals.dist) continue;
        return { sprint: s.sprint, lane: a.lane, swipe: a.lane === 1 ? SS_SWIPE_RIGHT : SS_SWIPE_LEFT };
      }
    }
    // On a covered wheel: ride it (the sim holds his pace) until the final.
    if (s.cover >= 0 && togo > plan.finalM * SS_M) return { sprint: 0, lane };
    // All out to the line.
    if (togo <= plan.finalM * SS_M) {
      jumpOn = -1;
      const l = blockedIn(lane) && !blockedIn(1 - lane) ? 1 - lane : lane;
      return { sprint: 1, lane: l };
    }
    // A jump in progress: round the rider, then back in behind the next one.
    if (jumpOn >= 0) {
      // Out of the picture (gone past behind you): the jump is done.
      const o = see(jumpOn) ?? { pos: -Infinity, lat: 0, v: 0 };
      // Settling: once past, ease off and tuck in behind the next rider if one is just ahead.
      const nextUp = plan.settle ? ahead.find((a) => a.i !== jumpOn && a.pos - s.pos < 5 * SS_M) : undefined;
      if (nextUp && s.pos > o.pos) {
        jumpOn = -1;
        return { sprint: 0, lane: laneOf(nextUp) };
      }
      if (o.pos >= s.rivals.dist || s.pos > o.pos + 1.5 * SS_M || s.energy <= 20) jumpOn = -1;
      else return { sprint: 1, lane: 1 - laneOf(o) };
    }
    const moving = s.pos >= plan.moveFromM * SS_M;
    // The wheel you're in is right in front of you (always on the screen; the sim's own cue says whose it is).
    const wheel = s.draft >= 0 ? (see(s.draft) ?? rivalAt(s.rivals, s.draft, s.tick)) : null;
    if (wheel && s.draft >= 0) {
      // In a wheel: jump only if someone else is ahead to land behind.
      const next = ahead.find((o) => o.i !== s.draft && o.pos > wheel.pos);
      if (moving && next && s.energy >= plan.jumpE && next.pos - wheel.pos <= plan.bridgeM * SS_M) {
        jumpOn = s.draft;
        return { sprint: 1, lane: 1 - laneOf(wheel) };
      }
      // Hold the wheel: when it goes faster than you can follow cruising, sprint in its slipstream (cheap).
      const follow = wheel.v > s.lv.cruise + s.lv.draftBonus - 1 && s.energy > plan.holdE ? 1 : 0;
      return { sprint: follow, lane: laneOf(wheel) };
    }
    // Not in a wheel: bridge to the nearest one ahead.
    const target = ahead[0];
    if (target) {
      const gap = target.pos - s.pos;
      const go = gap <= plan.bridgeM * SS_M && s.energy >= plan.bridgeE;
      return { sprint: go ? 1 : 0, lane: laneOf(target) };
    }
    return { sprint: 0, lane: 0 };
  };
}

/** The grid of plans the oracle tries. */
export const ORACLE_PLANS: RidePlan[] = (() => {
  const out: RidePlan[] = [];
  for (const jumpE of [150, 300, 500, 700])
    for (const bridgeE of [100, 300, 600])
      for (const moveFromM of [0, 150, 300, 450])
        for (const finalM of [60, 80, 100, 120, 140, 160, 190, 220])
          for (const bridgeM of [12, 30]) out.push({ jumpE, bridgeE, moveFromM, finalM, bridgeM, holdE: 0, settle: 1, swoop: 1, cover: 1, diveLeadM: 0 });
  return out;
})();

/** A plan ridden on `seed`: the phone's log and the end state. */
export function slipstreamRideEvents(seed: number, plan: RidePlan, level?: Level | null, rev = 1): { events: ArcadeInputEvent[]; state: SlipstreamState } {
  const game = slipstreamGameFor(level, rev);
  let s = game.init(seed);
  const rider = slipstreamRider(plan);
  const events: ArcadeInputEvent[] = [];
  while (!game.isOver(s)) {
    const r = rider(s);
    let ev: ArcadeInputEvent | null = null;
    if (r.swipe) ev = recordInput(events, { t: s.tick + 1, k: SS_INPUT_SWIPE, a: r.swipe, b: 0, c: 0, d: 0 }, game.inputRanges);
    else if (r.sprint !== s.sprint || r.lane !== s.lane) ev = recordInput(events, { t: s.tick + 1, k: SS_INPUT_RIDE, a: r.sprint, b: r.lane, c: 0, d: 0 }, game.inputRanges);
    s = game.step(s, ev);
  }
  return { events, state: s };
}

/** Plans near `p`: every number nudged up and down (the oracle's second pass). */
export function nearPlans(p: RidePlan): RidePlan[] {
  const out: RidePlan[] = [];
  for (const dF of [-30, -20, -14, -10, -6, -4, -2, 2, 4, 6, 10, 14, 20, 30]) out.push({ ...p, finalM: Math.max(20, p.finalM + dF) });
  for (const jumpE of [60, 100, 200, 250, 400, 600, 850]) out.push({ ...p, jumpE });
  for (const bridgeE of [40, 200, 450, 800]) out.push({ ...p, bridgeE });
  for (const bridgeM of [6, 8, 16, 20, 45]) out.push({ ...p, bridgeM });
  for (const moveFromM of [50, 100, 200, 250, 350, 400, 500, 550]) out.push({ ...p, moveFromM });
  for (const holdE of [150, 300, 500]) out.push({ ...p, holdE });
  out.push({ ...p, settle: 1 - p.settle });
  out.push({ ...p, swoop: p.swoop ? 0 : 1 });
  out.push({ ...p, cover: p.cover ? 0 : 1 });
  out.push({ ...p, swoop: 0, cover: 0 });
  return out;
}

/** The oracle's log on `seed`: the best plan of the grid, then of the plans near the best (first best wins). */
export function slipstreamOracleEvents(seed: number, level?: Level | null, plans: readonly RidePlan[] = ORACLE_PLANS, rev = 1): { events: ArcadeInputEvent[]; state: SlipstreamState; plan: RidePlan } {
  const game = slipstreamGameFor(level, rev);
  let best: { events: ArcadeInputEvent[]; state: SlipstreamState; plan: RidePlan } | null = null;
  let bestScore = -1;
  const tryAll = (list: readonly RidePlan[]) => {
    for (const plan of list) {
      const r = slipstreamRideEvents(seed, plan, level, rev);
      const sc = game.score(r.state);
      if (sc > bestScore) {
        bestScore = sc;
        best = { ...r, plan };
        if (sc >= 200) return;
      }
    }
  };
  tryAll(plans);
  // Two rounds of nudging the best plan.
  for (let round = 0; round < 2 && bestScore < 200; round++) tryAll(nearPlans(best!.plan));
  return best!;
}

/** A log played on the live sim, encoded as the phone encodes it, and replayed by the server. */
export function slipstreamEncodeAndReplay(seed: number, events: ArcadeInputEvent[], level?: Level | null, rev = 1) {
  const game = slipstreamGameFor(level, rev);
  const at = new Map(events.map((e) => [e.t, e]));
  let s = game.init(seed);
  const checkpoints = [];
  while (!game.isOver(s)) {
    s = game.step(s, at.get(s.tick + 1) ?? null);
    if (s.tick % SS_CHECKPOINT_INTERVAL === 0) checkpoints.push(slipstreamCheckpoint(s));
  }
  const raw = encodeSlipstreamRun({ seed, claimedScore: game.score(s), events, endTick: s.tick, checkpoints });
  return { raw, live: s, result: replaySlipstreamRun(seed, raw, level, rev) };
}

export function slipstreamOracleRun(seed: number, level?: Level | null, rev = 1) {
  const { events, plan } = slipstreamOracleEvents(seed, level, ORACLE_PLANS, rev);
  return { events, plan, ...slipstreamEncodeAndReplay(seed, events, level, rev) };
}

if (import.meta.main) {
  const level = (process.argv.find((a) => a.startsWith("--level="))?.slice(8) ?? "normal") as Level;
  const rev = Number(process.argv.find((a) => a.startsWith("--rev="))?.slice(6) ?? 1);
  const seeds = process.argv.slice(2).filter((a) => /^\d+$/.test(a)).map(Number);
  for (const seed of seeds.length ? seeds : [1, 2, 3, 4, 5, 6, 7, 8]) {
    const t0 = performance.now();
    const { result: r, plan } = slipstreamOracleRun(seed, level, rev);
    console.log(
      `${level} seed ${seed}: ${r.score}${r.flagged ? " FLAGGED" : ""} · ${r.parts.map((p) => p.points).join("/")} · beaten ${r.beaten} · draft ${(r.draftTicks / 60).toFixed(1)} s · slings ${r.slingshots} · ${r.finished ? `${(r.time / 60).toFixed(1)} s (par ${(r.par / 60).toFixed(1)} s)` : "not finished"} · plan ${JSON.stringify(plan)} · ${Math.round(performance.now() - t0)} ms`,
    );
  }
}
