/**
 * Hover hoverRev 16's pilots, for the deal builder and the check.
 *
 * hoverRaceOracleRun: flies a dealt course cleanly inside a player's limits and returns the server's replay of its log.
 * It searches forward a tick at a time over tap timings, keeping one flight for each small box of height and speed and,
 * past each barrier, the ORACLE_KEEP best placed. Its limits: taps at least ORACLE_TAP_GAP ticks apart; every opening
 * ORACLE_ROOM px smaller each side than the sim's; every motion met with ORACLE_VY to spare (two ticks early or late still
 * answers); the first tap ORACLE_START ticks after green (inside the flying start's window, never a guess on red); the
 * boost ORACLE_BOOST ticks after it is stored; the wide lane of every fork, so neither the narrow lanes nor the spare
 * shield are needed.
 *
 * hoverRaceCrashRun: a pilot that taps only to keep off the floor and lets every barrier wreck it.
 */
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import {
  hoverRaceCheckpoint, hoverRaceGameFor, HOVER_RACE_LEVELS, HR_CHECKPOINT_INTERVAL, HR_BOOST, HR_FALL, HR_FLOOR, HR_INPUT, HR_LEVEL,
  HR_RISE, HR_SHIP_R, HR_SHIP_X, HR_START_TICKS, HR_TAP, hrTouches, type HoverRaceState,
} from "../src/lib/arcade/hoverRace";
import { encodeHoverRaceRun, replayHoverRaceRun, type HoverRaceResult } from "../src/lib/duel/hoverRace";
import type { Level } from "../src/lib/levels/levels";

export const ORACLE_TAP_GAP = 10;
export const ORACLE_ROOM = 6;
export const ORACLE_VY = 180;
export const ORACLE_START = 12;
export const ORACLE_BOOST = 24;
export const ORACLE_KEEP = 40;

export const ev = (t: number, a: number): ArcadeInputEvent => ({ t, k: HR_INPUT, a, b: 0, c: 0, d: 0 });

interface Node { s: HoverRaceState; from: Node | null; a: number; tapped: number; storedAt: number }

/** Plays a log as the phone does and returns the server's replay of what it sends. */
export function hoverRacePlay(seed: number, level: Level, events: ArcadeInputEvent[], claim?: number): { raw: string; result: HoverRaceResult; events: ArcadeInputEvent[] } {
  const game = hoverRaceGameFor(level);
  const at = new Map(events.map((e) => [e.t, e]));
  const checkpoints = [];
  let s = game.init(seed);
  while (!game.isOver(s)) {
    s = game.step(s, at.get(s.tick + 1) ?? null);
    if (s.tick % HR_CHECKPOINT_INTERVAL === 0) checkpoints.push(hoverRaceCheckpoint(s));
  }
  const raw = encodeHoverRaceRun({ seed, claimedScore: claim ?? game.score(s), events: events.filter((e) => e.t <= s.tick), endTick: s.tick, checkpoints });
  return { raw, result: replayHoverRaceRun(seed, raw, level), events };
}

export function hoverRaceOracleRun(seed: number, level: Level): { raw: string; result: HoverRaceResult; events: ArcadeInputEvent[] } | null {
  const game = hoverRaceGameFor(level);
  const lv = HOVER_RACE_LEVELS[level];
  let s0 = game.init(seed);
  while (s0.tick < HR_START_TICKS + ORACLE_START - 1) s0 = game.step(s0, null);
  s0 = game.step(s0, ev(s0.tick + 1, HR_TAP));
  const first: Node = { s: s0, from: null, a: HR_TAP, tapped: s0.tick, storedAt: 0 };
  let live: Node[] = [first];
  const { items } = s0.course;
  const room = ORACLE_ROOM * 256;
  while (live.length) {
    const seen = new Map<number, Node>();
    let passed = false;
    for (const n of live) {
      const t = n.s.tick + 1;
      const boost = n.s.stored && t - n.storedAt >= ORACLE_BOOST;
      const acts = boost ? [HR_BOOST] : t - n.tapped >= ORACLE_TAP_GAP ? [0, HR_TAP] : [0];
      for (const a of acts) {
        const s = game.step(n.s, a ? ev(t, a) : null);
        if (s.wrecks || s.used || s.ghost || s.wrong) continue;
        if (s.y - HR_SHIP_R < room || s.y + HR_SHIP_R > HR_FLOOR * 256 - room) continue;
        const near = [items[s.next], items[s.next - 1]].find((i) => i && i.x - s.distance < HR_SHIP_X + HR_SHIP_R && i.x + i.w - s.distance > HR_SHIP_X - HR_SHIP_R);
        if (near && (hrTouches(near, s.distance, s.y - room) || hrTouches(near, s.distance, s.y + room))) continue;
        if (s.next > n.s.next) {
          passed = true;
          const item = items[n.s.next]!;
          if (item.ask === HR_RISE && s.vy > -256 - ORACLE_VY) continue;
          if (item.ask === HR_FALL && s.vy < 256 + ORACLE_VY) continue;
          if (item.ask === HR_LEVEL && Math.abs(s.vy) > lv.level - ORACLE_VY) continue;
          // The wide lane only.
          if (s.narrows) continue;
        }
        const node: Node = { s, from: n, a, tapped: a === HR_TAP ? t : n.tapped, storedAt: s.stored ? (n.s.stored ? n.storedAt : t) : 0 };
        if (s.ended === 1) {
          const events: ArcadeInputEvent[] = [];
          for (let m: Node | null = node; m; m = m.from) if (m.a) events.push(ev(m.s.tick, m.a));
          return hoverRacePlay(seed, level, events.reverse());
        }
        if (s.ended) continue;
        const key = (s.y >> 12) * 64 + ((s.vy + 2304) >> 8) + (t - node.tapped < ORACLE_TAP_GAP ? 1 << 20 : 0);
        const old = seen.get(key);
        if (!old || node.tapped < old.tapped) seen.set(key, node);
      }
    }
    live = [...seen.values()];
    if (passed && live.length > ORACLE_KEEP) {
      // The best placed for the next opening: nearest its middle.
      const next = items[live[0]!.s.next];
      const want = next ? (next.narrow === 0 ? next.top2! + (next.h2! >> 1) : next.top + (next.h >> 1)) : (HR_FLOOR * 256) >> 1;
      live.sort((a, b) => Math.abs(a.s.y - want) - Math.abs(b.s.y - want));
      // Half the nearest, half spread through the rest.
      const rest = live.slice(ORACLE_KEEP / 2);
      const stride = Math.max(1, Math.floor(rest.length / (ORACLE_KEEP / 2)));
      live = [...live.slice(0, ORACLE_KEEP / 2), ...rest.filter((_, i) => i % stride === 0)];
    }
  }
  return null;
}

/** Keeps off the floor, answers nothing, and flies into whatever is there. */
export function hoverRaceCrashRun(seed: number, level: Level): HoverRaceResult {
  const game = hoverRaceGameFor(level);
  const events: ArcadeInputEvent[] = [];
  let s = game.init(seed);
  while (!game.isOver(s)) {
    const t = s.tick + 1;
    const e = t > HR_START_TICKS + 30 && !s.stall && s.y > HR_FLOOR * 256 * 0.6 && s.vy >= 0 ? ev(t, HR_TAP) : null;
    if (e) events.push(e);
    s = game.step(s, e);
  }
  return hoverRacePlay(seed, level, events).result;
}
