/**
 * The human-limited planning player for Pinball pinRev 11 (22 Dec 2026): it proves that all eight parts of a table fit in
 * one 90-second run. Its limits: a flip answers a ball only REACT ticks (250 ms) after that ball's last bounce, a thumb
 * presses again no sooner than MOVE ticks (150 ms) after its last press, and it holds a flip for at least HOLD ticks. It
 * aims the plunger's press inside the flashing lane's zone. Everything else is choosing: it plays each flip it could make
 * forward through the real sim to the ball's next return and keeps the most useful one.
 *
 * `play` is one run with no second thoughts; `prove` tries several, then keeps the best of several as they go, and returns a
 * 200-point log. Each takes the stamp to play (`rev`): pinRev 11's table, pinRev 12's taller one, or pinRev 13's
 * plunger, which it pulls through the phone's own touch tracker: a thumb lands REACT ticks after the ball is ready at the
 * earliest and takes PULL ticks to go the full way down.
 */
import { PIN_BALL_R, PIN_CHECKPOINT_INTERVAL, PIN_INPUT_FLIPPERS, PIN_INPUT_PLUNGER, PIN_PULL_MAX, PIN_REV_BUILD, PIN_REV_CALLS, PIN_REV_PLUNGER, PIN_REV_TALL, PIN_V5_RUN_TICKS, type PinState } from "../src/lib/arcade/pinball";
import { P4_AUTO_LAUNCH, P4_MID_X, P4_RAIL, p4PlungeLane, p4PowerAt, p4Multiball, p4TableOf, pinCheckpointAny, pinball11For, pinball12For, pinball13For, pinball14For, type P4Ball, type Pin4State } from "../src/lib/arcade/pinball4";
import { pinCallLetters, pinCallMaxOf, pinCallPoints } from "../src/lib/arcade/pinballCalls";
import { PIN_CALL_TUNING as T } from "../src/lib/arcade/pinballCallTuning";
import { pinPlungerTracker, pinPullOf } from "../src/lib/arcade/pinballInput";
import { PLUNGER_CANCEL_PX, PLUNGER_PULL_PX } from "../src/lib/arcade/pinballPlungerTuning";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { encodePinballRun, replayPinballRun } from "../src/lib/duel/pinball";
import type { Level } from "../src/lib/levels/levels";

export const REACT = 15;
export const MOVE = 9;
export const HOLD = 6;
/** pinRev 13: a full pull takes a thumb this long (250 ms), a shorter one its share, and never less than HOLD. */
export const PULL = 15;
/** How many of the best flips are looked at one return further. */
const DEEP = 6;
/** How often `prove` compares its runs, ticks. */
const ROUND = 120;

type S = Pin4State;
type Game = ReturnType<typeof pinball11For>;
const FP = 256;
/** A ball has come down to the flippers this far (px) above their pivots, and is all but lost this far below. */
const LINE = 54;
const LATE = 20;
const flippersY = (s: S): number => p4TableOf(s).pivots[0]![1];
const gameOf = (rev: number, level: Level): Game => (rev === PIN_REV_BUILD ? pinball14For(level) : rev === PIN_REV_PLUNGER ? pinball13For(level) : rev === PIN_REV_TALL ? pinball12For(level) : pinball11For(level));

const balls = (s: S): P4Ball[] => (s.live ? [s as unknown as P4Ball, ...s.extras] : s.extras);
const event = (t: number, a: number): ArcadeInputEvent => ({ t, k: PIN_INPUT_FLIPPERS, a, b: 0, c: 0, d: 0 });

/** The furthest a thumb goes down for each pull: the middle of the travel that gives it. */
const TRAVEL = Array.from({ length: PIN_PULL_MAX + 1 }, (_, pull) => (pull ? PLUNGER_CANCEL_PX + ((pull - 0.5) * PLUNGER_PULL_PX) / PIN_PULL_MAX : 0));
/** What the phone logs for a thumb that lands on `side` at tick `t`, goes down evenly to `pull` and lifts. */
export function pullOf(t: number, side: number, pull: number): ArcadeInputEvent[] {
  if (pinPullOf(TRAVEL[pull]!) !== pull) throw new Error(`a pull of ${pull}`);
  const ticks = Math.max(HOLD, Math.ceil((PULL * TRAVEL[pull]!) / TRAVEL[PIN_PULL_MAX]!));
  const thumb = pinPlungerTracker();
  const out: ArcadeInputEvent[] = [];
  thumb.down(1, side, 500);
  for (let k = 0; k <= ticks; k++) {
    if (k) thumb.move(1, 500 + (TRAVEL[pull]! * k) / ticks);
    if (k === ticks) thumb.up(1);
    const p = thumb.takeTick();
    if (p) out.push({ t: t + k, k: PIN_INPUT_PLUNGER, a: p.pull, b: p.sides, c: p.go, d: 0 });
  }
  return out;
}

/** How useful a state is: the points made, what they still lead to, and the balls kept. */
export function worth(s: S): number {
  const c = s.call!;
  const p = pinCallPoints(s);
  const max = pinCallMaxOf(s);
  let v = 0;
  for (const k of Object.keys(max) as (keyof typeof max)[]) v += p[k];
  // Progress inside the general table, between whole points.
  const near = (got: number, each: number) => Math.min(T.tableEach, got / each);
  // All the goals' points: 200 to pinRev 13; pinRev 14 pays its ball bonus beside them.
  const all = Object.values(max).reduce((a: number, b) => a + b, 0);
  const rest = all - v - (max.table - p.table);
  if (p.table < max.table) v += (rest === 0 ? 3 : 1) * (near(s.bumps, T.bumpsAPoint) + near(s.slings, T.slingsAPoint) + near(s.spins, T.spinsAPoint));
  // With the jackpots made, another multiball still fills the table: three balls hit more of it.
  if (p.table < max.table && p.jackpots >= max.jackpots) v += p4Multiball(s) ? 24 + 5.6 * s.extras.length : 8 * s.locks + 4 * s.lockLit;
  // The way to multiball: the lock lit, then each ball locked.
  if (p.jackpots < max.jackpots && !p4Multiball(s)) v += (s.lockLit ? 6 : 0) + 7 * s.locks;
  if (s.tick < s.mbUntil && p.jackpots < max.jackpots) {
    v += 14 * (s.extras.length + s.releases.length);
    let down = 0;
    for (let i = 0; i < 4; i++) down += (s.targets >> i) & 1;
    v += 1.5 * down;
  }
  // A combination still to make, with time left for it.
  if (c.clock > 0 && ((c.last === 1 && !c.lr) || (c.last === 2 && !c.rl))) v += 3;
  if (p.letters < max.letters) v += 0.2 * pinCallLetters(s);
  return v - 45 * s.lost - 0.012 * s.tick;
}

interface Arrival {
  tick: number;
  side: number;
  /** The last tick this ball bounced before it. */
  bounced: number;
  /** It is lying on the flipper. */
  lying: boolean;
}

/** Whether any ball changed its path in a tick by more than gravity. */
function bounce(before: readonly P4Ball[], now: readonly P4Ball[]): boolean {
  if (now.length !== before.length) return false;
  return now.some((b, i) => {
    const a = before[i]!;
    return !a.ride && !b.ride && (Math.abs(b.vx - a.vx) > 24 || Math.abs(b.vy - a.vy) > 90);
  });
}

/** Plays forward with no more flips until a ball comes down to the flippers (or `until`). */
function arrival(g: Game, from: S, until: number, bounced: number): { state: S; at: Arrival | null } {
  let s = from;
  let last = bounced;
  while (s.tick < until && !g.isOver(s)) {
    const before = balls(s);
    s = g.step(s, null);
    const now = balls(s);
    if (bounce(before, now)) last = s.tick;
    for (const b of now) {
      if (b.ride || b.y < (flippersY(s) - LINE) * FP) continue;
      if (b.vy > -64) return { state: s, at: { tick: s.tick, side: b.x < P4_MID_X * FP ? 0 : 1, bounced: last, lying: Math.abs(b.vy) < 64 } };
    }
  }
  return { state: s, at: null };
}

/** The danger of a ball that has come down where a flipper can hardly reach it. */
function danger(s: S): number {
  let d = 0;
  for (const b of balls(s)) {
    if (b.ride) continue;
    const x = b.x / FP, y = b.y / FP;
    if (y < flippersY(s) - LINE) continue;
    if (x < 100 || x > 2 * P4_MID_X - 100) d += 26;
    else if (Math.abs(x - P4_MID_X) < PIN_BALL_R + 5) d += y > flippersY(s) + LATE ? 40 : 12;
  }
  return s.extras.length ? d / 3 : d;
}

function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface PinRunOf {
  state: S;
  score: number;
  events: ArcadeInputEvent[];
  raw: string;
}

/** The phone's encoding of a log, with its checkpoints. */
export function pinRunOf(seed: number, level: Level, events: readonly ArcadeInputEvent[], rev: number = PIN_REV_CALLS): PinRunOf {
  const g = gameOf(rev, level);
  const at = new Map(events.map((e) => [e.t, e]));
  let s = g.init(seed) as S;
  const checkpoints: ReturnType<typeof pinCheckpointAny>[] = [];
  while (!g.isOver(s)) {
    s = g.step(s, at.get(s.tick + 1) ?? null);
    if (s.tick % PIN_CHECKPOINT_INTERVAL === 0) checkpoints.push(pinCheckpointAny(s as unknown as PinState));
  }
  const score = g.score(s);
  const list = events.filter((e) => e.t <= s.tick);
  return { state: s, score, events: list, raw: encodePinballRun({ seed, claimedScore: score, events: list, endTick: s.tick, checkpoints }) };
}

/** The run as the server replays it. */
export function served(seed: number, level: Level, raw: string, rev: number = PIN_REV_CALLS): { score: number; flagged: boolean } {
  const r = replayPinballRun(seed, raw, rev, level);
  return { score: r.score, flagged: r.flagged };
}

/** Weaker hands than the proof's (scripts/arcade-difficulty/players/pinball.ts). None: the proof's own. */
export interface PinHands {
  /** Ticks to answer a bounce. */
  react: number;
  /** How far off its moment a press lands, ticks. */
  off: () => number;
  /** How much the choice is blurred (points). */
  blur: number;
  /** Looks one return further. */
  deep: boolean;
}

/** One player at one moment of a run: `decide` plays the next plunge, letter shift or flip. */
class Player {
  s: S;
  events: ArcadeInputEvent[] = [];
  /** Each thumb's last press, and the last bounce seen. */
  pressed = [-99, -99];
  bounced = -99;
  constructor(readonly g: Game, seed: number, readonly roll: () => number, readonly hands: PinHands | null = null) {
    this.s = g.init(seed) as S;
  }
  clone(): Player {
    const p = Object.create(Player.prototype) as Player;
    return Object.assign(p, this, { events: this.events.slice(), pressed: this.pressed.slice() });
  }
  decide(): void {
    const { g, roll, hands } = this;
    const react = hands?.react ?? REACT;
    const blur = () => (hands ? (roll() + roll() - 1) * hands.blur : 0);
    const run = (from: S, list: readonly ArcadeInputEvent[], until: number): S => {
      let q = from;
      let i = 0;
      while (q.tick < until && !g.isOver(q)) {
        while (i < list.length && list[i]!.t <= q.tick) i++;
        q = g.step(q, list[i]?.t === q.tick + 1 ? list[i++]! : null);
      }
      return q;
    };
    const commit = (list: readonly ArcadeInputEvent[], until: number) => {
      for (const e of list) {
        this.events.push(e);
        // A thumb on the plunger is busy until it lifts.
        const mask = e.k === PIN_INPUT_PLUNGER ? e.b : e.a;
        for (const side of [0, 1]) if ((mask >> side) & 1) this.pressed[side] = e.t;
      }
      let i = 0;
      while (this.s.tick < until && !g.isOver(this.s)) {
        const before = balls(this.s);
        this.s = g.step(this.s, list[i]?.t === this.s.tick + 1 ? list[i++]! : null);
        if (bounce(before, balls(this.s))) this.bounced = this.s.tick;
      }
    };
    /** Presses `mask` at `t` for `hold` ticks. */
    const tap = (t: number, mask: number, hold: number) => [event(t, mask), event(t + hold, 0)];
    const free = (t: number, mask: number) => [0, 1].every((side) => !((mask >> side) & 1) || t - this.pressed[side]! >= MOVE);
    const { s, pressed, bounced } = this;
    /* The plunger. */
    if (!s.live && s.extras.length === 0) {
      if (s.charge < 0) {
        commit([], s.tick + Math.max(1, s.wait));
        return;
      }
      if (s.plunge) {
        // Every pull into the flashing lane, and a few others, from either half.
        const t = s.tick + Math.max(1, react - s.charge);
        const pulls: number[] = [];
        for (let pull = 1; pull <= PIN_PULL_MAX; pull++) if (p4PlungeLane(pull - 1) === s.skillLane) pulls.push(pull);
        for (let pull = 1 + Math.trunc(roll() * 5); pull <= PIN_PULL_MAX; pull += 5) pulls.push(pull);
        let best: { v: number; list: ArcadeInputEvent[]; until: number } | null = null;
        for (const pull of pulls)
          for (const side of [0, 1]) {
            if (!free(t, 1 << side)) continue;
            const list = pullOf(t, side, pull);
            const go = list.at(-1)!.t;
            const end = arrival(g, run(s, list, go + 1), go + 420, go);
            const v = worth(end.state) - danger(end.state) + roll() * 3 + blur();
            if (!best || v > best.v) best = { v, list, until: go };
          }
        if (best) commit(best.list, best.until);
        else commit([], s.tick + 1);
        return;
      }
      const spots: number[] = [];
      for (let k = Math.max(REACT, s.charge + 1); k < P4_AUTO_LAUNCH - 1; k++) {
        const power = p4PowerAt(k);
        if (s.skillLane >= 0 && p4PlungeLane(power) === s.skillLane) spots.push(s.tick + (k - s.charge));
      }
      let best: { v: number; list: ArcadeInputEvent[]; until: number } | null = null;
      const others: number[] = [];
      for (let k = Math.max(REACT, s.charge + 1) + Math.trunc(roll() * 10); k < P4_AUTO_LAUNCH - 1; k += 14) others.push(s.tick + (k - s.charge));
      for (const t of [...spots.slice(0, 14), ...others])
        for (const mask of [1, 2]) {
          if (!free(t, mask)) continue;
          const list = tap(t, mask, HOLD);
          const end = arrival(g, run(s, list, t + HOLD + 1), t + 420, t);
          const v = worth(end.state) - danger(end.state) + roll() * 3 + blur();
          if (!best || v > best.v) best = { v, list, until: t + HOLD };
        }
      if (!best) {
        commit([], s.tick + 1);
        return;
      }
      commit(best.list, best.until);
      return;
    }
    /* The rail and the left ramp drop the ball through a lane: shift a dark letter onto it. */
    const riding = s.live && (s.ride === P4_RAIL || s.ride === 1) && s.extras.length === 0;
    if (riding && s.rideT < 6 && pinCallLetters(s) < 5) {
      const t = Math.max(s.tick + 2, pressed[0]! + MOVE, pressed[1]! + MOVE);
      let best: { v: number; list: ArcadeInputEvent[] } = { v: -Infinity, list: [] };
      for (const [mask, times] of [[1, 0], [1, 1], [2, 1], [1, 2], [2, 2]] as const) {
        const list = Array.from({ length: times }, (_, i) => tap(t + i * MOVE, mask, 5)).flat();
        const end = run(s, list, s.tick + 110);
        const v = pinCallLetters(end) * 10 - times * 0.1;
        if (v > best.v) best = { v, list };
      }
      commit(best.list, best.list.length ? best.list.at(-1)!.t : s.tick + 6);
      return;
    }
    /* A ball on its way down. */
    const seen = arrival(g, s, s.tick + 50, bounced);
    if (!seen.at) {
      commit([], Math.min(s.tick + 5, seen.state.tick));
      return;
    }
    const at = seen.at;
    const from = Math.max(s.tick + 1, at.bounced + react);
    const found: { v: number; list: ArcadeInputEvent[]; until: number; next: S; at: Arrival | null }[] = [];
    const multi = s.extras.length > 0;
    const consider = (list: ArcadeInputEvent[], until: number) => {
      const after = run(s, list, until);
      const next = multi ? { state: run(after, [], until + 70), at: null } : arrival(g, after, until + 260, until);
      // A real shot over a tap that leaves the ball at the flippers: its flight counts for it.
      const v = worth(next.state) - danger(next.state) + 0.03 * (next.state.tick - until) + roll() * 1.5 + blur();
      found.push({ v, list, until, next: next.state, at: next.at });
    };
    // Leave it (a sling or a post sends it back), but never lying on a flipper.
    if (!at.lying || from > s.tick + 1) consider([], Math.min(at.tick + 6, s.tick + 56));
    for (let press = Math.max(from, at.tick - 6); press <= Math.max(from, at.tick) + 26; press += multi ? 2 : 1) {
      for (const mask of at.side === 0 ? [1, 2, 3] : [2, 1, 3]) {
        if (!free(press, mask)) continue;
        if (mask === 3 && press % 3) continue;
        consider(tap(press, mask, 12), press + 12);
      }
    }
    found.sort((a, b) => b.v - a.v);
    let best = found[0];
    if (!best) {
      commit([], s.tick + 1);
      return;
    }
    if (!multi && hands?.deep !== false) {
      // Look one return further from the most useful few: what can that ball still do?
      let top = -Infinity;
      for (const f of found.slice(0, DEEP)) {
        let reach = f.v;
        if (f.at) {
          const last = f.list[0]?.t ?? -99;
          reach -= 6;
          for (let press = f.at.tick - 4; press <= f.at.tick + 24; press += 2) {
            const mask = 1 << f.at.side;
            if (press <= f.next.tick || press < f.at.bounced + react || press - last < MOVE) continue;
            const q = arrival(g, run(f.next, tap(press, mask, 12), press + 12), press + 240, press + 12).state;
            reach = Math.max(reach, worth(q) - danger(q));
          }
        }
        if (reach > top) {
          top = reach;
          best = f;
        }
      }
    }
    // A weaker thumb lands a little off the moment it meant.
    const off = hands && best.list.length ? Math.max(hands.off(), s.tick + 1 - best.list[0]!.t) : 0;
    commit(off ? best.list.map((e) => ({ ...e, t: e.t + off })) : best.list, best.until + off);
  }
}

/** One run with no second thoughts (the attempt varies its choices). */
export function play(seed: number, level: Level, attempt = 0, rev: number = PIN_REV_CALLS, hands: PinHands | null = null): ArcadeInputEvent[] {
  const p = new Player(gameOf(rev, level), seed, rng(Math.imul(seed ^ 0x5bd1e995, attempt + 1) + attempt), hands);
  while (!p.g.isOver(p.s)) p.decide();
  return p.events;
}

/**
 * A 200-point run on a seed, or null. Several of the same player start together; every ROUND ticks the least useful runs
 * give way to copies of the best, which choose on from there. The run returned is one unbroken log inside the limits.
 */
export function prove(seed: number, level: Level, crowd = 10, latest: number = PIN_V5_RUN_TICKS, rev: number = PIN_REV_CALLS): ArcadeInputEvent[] | null {
  const g = gameOf(rev, level);
  // Plain runs first, each on its own: on two balls they win more often than a crowd that keeps copying its leaders.
  for (let attempt = 1; attempt <= crowd; attempt++) {
    const run = pinRunOf(seed, level, play(seed, level, attempt, rev), rev);
    if (run.score === 200 && run.state.tick <= latest) return run.events;
  }
  const roll = rng(seed ^ Math.imul(crowd, 0x2545f491));
  let field = Array.from({ length: crowd }, () => new Player(g, seed, roll));
  for (let until = ROUND; until <= latest + ROUND; until += ROUND) {
    for (const p of field) while (!g.isOver(p.s) && p.s.tick < until) p.decide();
    const won = field.filter((p) => g.isOver(p.s) && g.score(p.s) === 200 && p.s.tick <= latest).sort((a, b) => a.s.tick - b.s.tick)[0];
    if (won) return won.events.filter((e) => e.t <= won.s.tick);
    // A run a little further on is not better for it: the clock already counts in `worth`.
    const best = field.filter((p) => !g.isOver(p.s)).map((p) => ({ p, v: worth(p.s) - danger(p.s) })).sort((a, b) => b.v - a.v);
    if (!best.length) return null;
    const kept = best.slice(0, Math.max(2, Math.trunc(crowd / 3))).map((x) => x.p);
    field = Array.from({ length: crowd }, (_, k) => kept[k % kept.length]!.clone());
  }
  return null;
}

if (import.meta.main) {
  const [levels = "easy,normal,hard,expert", count = "4", stamp = "11"] = process.argv.slice(2);
  const rev = Number(stamp);
  for (const level of levels.split(",") as Level[])
    for (let n = 0; n < Number(count); n++) {
      const seed = 1000 + n;
      const t0 = performance.now();
      const events = prove(seed, level, 10, PIN_V5_RUN_TICKS, rev) ?? prove(seed, level, 24, PIN_V5_RUN_TICKS, rev);
      const r = events && pinRunOf(seed, level, events, rev);
      const spent = `${((performance.now() - t0) / 1000).toFixed(1)} s to find`;
      console.log(level, seed, r ? `${r.score} (server ${JSON.stringify(served(seed, level, r.raw, rev))}) in ${(r.state.tick / 60).toFixed(1)} s, ${r.events.length} inputs, balls lost ${r.state.lost}` : "no 200", spent);
    }
}
