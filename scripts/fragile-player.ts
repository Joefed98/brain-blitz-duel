/**
 * Fragile's scripted players (fragileRev 1): one thumb each, sending only what a finger sends (down, its places, up, one
 * event a tick) and reading only what is on screen; `rev` picks the revision it plays (1 when absent). `random` flicks at whatever it sees, `beginner` and `good` have a
 * person's speed, wait and aim error, `great` is quick and accurate: its clean rounds prove the deals
 * (scripts/fragile-deal.ts). Deterministic: the same seed, level and player always give the same log.
 */
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { rngBelow } from "../src/lib/arcade/engine";
import {
  FR_CHECKPOINT_INTERVAL, FR_JUGGLE_OF, fragileMarked, FR_FLOOR_Y, FR_FP, FR_INPUT, FR_MOUTH_Y, FR_RACK_X, FR_RACK_Y, FR_W, FRAGILE_LEVELS, FRAGILE_PACE_LEVELS, fragileCheckpoint, fragileFull, fragileInit, fragileRingX, fragileScore, fragileStep,
  type FragileFlyer, type FragileRev, type FragileState,
} from "../src/lib/arcade/fragile";
import { encodeFragileRun, replayFragileRun, type FragileResult } from "../src/lib/duel/fragile";
import type { Level } from "../src/lib/levels/levels";

export type FragilePlayer = "random" | "beginner" | "good" | "great";
interface Hand {
  /** Globes it dares have up; the spare time it wants before bringing one in (ticks). */
  max: (up: number) => number;
  spare: number;
  /** Finger speed off the glass (px a tick), rest between flicks, how late it takes a globe, aim error (px), pace and height error. */
  speed: number;
  rest: number;
  late: number;
  aim: number;
  pace: number;
  /** Chance it sees that a globe is gold. */
  sees: number;
}
const HANDS: Record<FragilePlayer, Hand> = {
  random: { max: () => 2, spare: 80, speed: 9, rest: 12, late: 6, aim: 26, pace: 2.2, sees: 0.2 },
  beginner: { max: () => 2, spare: 60, speed: 13, rest: 7, late: 10, aim: 12, pace: 0.8, sees: 0.6 },
  good: { max: (up) => Math.min(4, up), spare: 34, speed: 19, rest: 3, late: 16, aim: 6, pace: 0.24, sees: 1 },
  great: { max: (up) => up, spare: 20, speed: 27, rest: 1, late: 20, aim: 1.2, pace: 0.03, sees: 1 },
};

export interface FragileTuning {
  /** Seeds the player's own errors. */
  salt: number;
  /** One more globe up than the level's number, for the great player. */
  extra: number;
  /** The great player's spare time before it brings one in, how early it takes a globe, and how high it sends one (its own when absent). */
  spare?: number;
  late?: number;
  high?: number;
  /** It builds its group first: until enough globes are marked it brings them in this close together (ticks of spare time), and takes them this early. */
  group?: { spare: number; late: number; more: number };
}

/** One run's log. */
export function fragilePlay(seed: number, level: Level, player: FragilePlayer, tuning: FragileTuning = player === "great" ? fragileTries(level)[0]! : { salt: 1, extra: 0 }, rev: FragileRev = 1): { events: ArcadeInputEvent[]; state: FragileState } {
  const hand: Hand = player === "great" ? { ...HANDS.great, spare: tuning.spare ?? HANDS.great.spare, late: tuning.late ?? HANDS.great.late } : HANDS[player];
  const lv = (rev === 3 ? FRAGILE_PACE_LEVELS : FRAGILE_LEVELS)[level];
  let rng = (seed ^ (tuning.salt * 0x9e3779b1)) | 0;
  const r = () => {
    const d = rngBelow(rng, 1 << 20);
    rng = d.state;
    return d.value / (1 << 20);
  };
  const gauss = () => r() + r() + r() + r() - 2;
  const px = (v: number) => v / FR_FP;
  let s = fragileInit(seed, level, rev);
  const events: ArcadeInputEvent[] = [];
  const m = { x: 195, y: 600, rest: 0 };
  let flick: { vx: number; vy: number; n: number; len: number } | null = null;
  let last = "";
  const top = hand.max(lv.up) + (player === "great" ? tuning.extra : 0);
  const G = (e: FragileFlyer) => (s.rack[e.id]!.heavy ? lv.heavyG : lv.g) / FR_FP;
  const R = (e: FragileFlyer) => s.rack[e.id]!.r;
  const go = (x: number, y: number, v: number) => {
    const d = Math.hypot(x - m.x, y - m.y);
    const k = Math.min(1, v / Math.max(d, 0.01));
    m.x += (x - m.x) * k;
    m.y += (y - m.y) * k;
    return d <= v;
  };
  const decide = (): boolean => {
    if (flick) {
      const f = flick;
      f.n++;
      if (f.n > 1) {
        m.x += f.vx;
        m.y += f.vy;
      }
      if (f.n >= f.len) {
        flick = null;
        m.rest = hand.rest;
      }
      return true;
    }
    if (m.rest-- > 0) return false;
    const line = FR_FLOOR_Y - 120;
    const g0 = player === "great" ? tuning.group : undefined;
    const marked = s.juggled + s.up.filter(fragileMarked).length;
    const building = g0 !== undefined && marked < FR_JUGGLE_OF;
    const spare = building ? g0.spare : hand.spare;
    const late = building ? g0.late : hand.late;
    const most = building ? lv.up + g0.more : top;
    const until = (e: FragileFlyer) => {
      const g = G(e);
      const q = px(e.vy) ** 2 + 2 * g * (line - px(e.y));
      return q < 0 ? 0 : (-px(e.vy) + Math.sqrt(q)) / g;
    };
    const falling = s.up.filter((e) => e.cd <= 0).map((e) => ({ e, t: until(e) })).sort((a, b) => a.t - b.t);
    const first = falling[0];
    const soon = first ? first.t : 1e9;
    if (s.up.length < most && s.next < s.rack.length && !s.load && soon > spare) {
      if (go(FR_RACK_X, FR_RACK_Y + 6, hand.speed)) flick = { vx: gauss() * 1.5 * hand.pace + (s.next % 2 ? 6 : -6), vy: -12, n: 0, len: 4 };
      return false;
    }
    if (!first) return false;
    const e = first.e;
    const g = G(e);
    const ex = px(e.x);
    const ey = px(e.y);
    const evx = px(e.vx);
    const evy = px(e.vy);
    const hit = Math.max(1, Math.hypot(ex - m.x, ey + R(e) - m.y) / hand.speed);
    const tx = Math.max(24, Math.min(FR_W - 24, ex + evx * hit));
    const ty = ey + evy * hit + 0.5 * g * hit * hit;
    const err = gauss() * hand.aim;
    const gold = e.f >= fragileFull(s);
    if (soon > late + hit && !(gold && hand.sees === 1 && ty > 260 && evy > -1)) {
      go(m.x + (tx - m.x) * 0.7 + err, Math.min(FR_FLOOR_Y - 40, Math.max(ty + 60, 480)), hand.speed * 0.5);
      return false;
    }
    if (go(tx + err, ty + R(e) + 12, hand.speed)) {
      const height = ey - (FR_MOUTH_Y + R(e));
      let high: number;
      let vx: number;
      if (gold && r() < hand.sees) {
        high = Math.min(565, height + 36);
        const V = Math.sqrt(2 * g * high);
        const fly = (V - Math.sqrt(Math.max(0, V * V - 2 * g * height))) / g;
        vx = (px(fragileRingX(s, s.tick + Math.round(fly) + 2)) - ex) / Math.max(12, fly) + gauss() * hand.pace;
      } else {
        high = Math.max(200, Math.min(height - 30, { random: 300, beginner: 300, good: 350, great: tuning.high ?? 385 }[player] + gauss() * 40));
        const slot = player === "great" ? [70, 320, 130, 260, 195, 100, 290][e.id % 7]! : 195;
        vx = (slot - ex) / ((Math.sqrt(2 * g * high) / g) * 2) + gauss() * hand.pace * 1.6;
      }
      const v = Math.max(3, Math.min(25, (high - 200) / 15));
      flick = { vx: Math.max(-18, Math.min(18, (vx - (ex - m.x) * 0.035) / 0.3)), vy: -v, n: 0, len: Math.max(3, Math.ceil(26 / v) + 2) };
    }
    return false;
  };
  const cps: ReturnType<typeof fragileCheckpoint>[] = [];
  while (!s.ended) {
    const down = decide();
    const ev = { t: s.tick + 1, k: FR_INPUT, a: Math.round(Math.max(0, Math.min(FR_W, m.x))), b: Math.round(Math.max(0, Math.min(790, m.y))), c: down ? 1 : 0, d: 0 };
    // A lifted finger sends nothing until it is down again.
    const key = down ? `${ev.a},${ev.b}` : "up";
    const send = key !== last;
    last = key;
    if (send && (down || events.length)) {
      if (!down) {
        const at = events.at(-1)!;
        ev.a = at.a;
        ev.b = at.b;
      }
      events.push(ev);
      s = fragileStep(s, ev);
    } else s = fragileStep(s, null);
    if (s.tick % FR_CHECKPOINT_INTERVAL === 0) cps.push(fragileCheckpoint(s));
  }
  checkpoints.set(events, cps);
  return { events, state: s };
}
const checkpoints = new WeakMap<ArcadeInputEvent[], ReturnType<typeof fragileCheckpoint>[]>();

/** The run as the phone sends it, and the server's replay of it. */
export function fragileServerRun(seed: number, level: Level, run: { events: ArcadeInputEvent[]; state: FragileState }, rev: FragileRev = 1): { raw: string; result: FragileResult } {
  const raw = encodeFragileRun({ seed, claimedScore: fragileScore(run.state), events: run.events, endTick: run.state.tick, checkpoints: checkpoints.get(run.events) ?? [] });
  return { raw, result: replayFragileRun(seed, raw, level, undefined, rev) };
}

/** The settings the oracle tries on a seed, in order: the first clean 200 is the seed's proof. */
const GROUP: Record<Level, FragileTuning["group"]> = { easy: { spare: 6, late: 40, more: 0 }, normal: { spare: 6, late: 56, more: 0 }, hard: { spare: 6, late: 40, more: 0 }, expert: { spare: 14, late: 40, more: 0 } };
export const fragileTries = (level: Level, rev: FragileRev = 1): FragileTuning[] => [
  ...Array.from({ length: rev >= 2 ? 16 : 4 }, (_, k) => k + 1).flatMap((salt) =>
    (level === "expert"
      ? [{ late: 32, high: 385 }, { late: 32, high: 440 }, { late: 32, high: 340 }]
      : [{ late: 20, high: 440 }, { late: 20, high: 340 }, { late: 32, high: 385 }]
    ).map((t) => ({ salt, extra: 0, ...t, group: GROUP[level]! })),
  ),
  // The kinder touch (rev 2) bounces a globe a tick sooner, so some Hard and Expert deals want another way of building the group.
  ...(rev >= 2 ? [1, 2, 3, 4].flatMap((salt) => [{ spare: 10, late: 50, more: 1 }, { spare: 14, late: 40, more: 0 }].flatMap((group) => [20, 26, 32].flatMap((late) => [340, 370, 400, 440].map((high) => ({ salt, extra: 0, late, high, group }))))) : []),
];

/** A proved 200 on this seed through the server replay, or null. */
export function fragileOracle(seed: number, level: Level, rev: FragileRev = 1): { raw: string; result: FragileResult; events: ArcadeInputEvent[] } | null {
  for (const t of fragileTries(level, rev)) {
    const run = fragilePlay(seed, level, "great", t, rev);
    if (fragileScore(run.state) !== 200) continue;
    const sent = fragileServerRun(seed, level, run, rev);
    if (sent.result.score === 200 && !sent.result.flagged) return { ...sent, events: run.events };
  }
  return null;
}
