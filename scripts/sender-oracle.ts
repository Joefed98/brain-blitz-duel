/**
 * Return to Sender's oracle (senderRev 1 and 2; docs/arcade-standard/sender.md): a planner that sends every ship its own missile and
 * keeps all three domes, and hands back the input log a phone would have sent. The log is then played through the server's own
 * replay (replaySenderRun), and only that score counts as proof.
 *
 * It looks ahead by playing: from the state it is in it tries wells round the missiles that matter, holds each on in the real
 * sim, and at every tick a caught missile points at the ship that fired it (or away from the city) lifts in a copy of the sim
 * and watches what comes of it. The best thing found is played, and it looks again. Script-only: floats are fine here.
 */
import { recordInput, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import {
  SENDER_CHECKPOINT_INTERVAL, SENDER_INPUT_HOLD, SENDER_INPUT_LIFT, SENDER_LEVELS, SENDER_REACH, SENDER_REV_FIRST, SENDER_SHIP_R, SENDER_YOURS, SENDER_CITY_HITS, SENDER_WELL_TOP, angleTo, senderAim, senderCheckpoint, senderCity, senderGameFor, senderLevelOf, senderShipX, senderStep, type SenderCheckpoint, type SenderMissile, type SenderRev, type SenderState,
} from "../src/lib/arcade/sender";
import { iatan2 } from "../src/lib/arcade/trig";
import { encodeSenderRun, replaySenderRun, type SenderResult } from "../src/lib/duel/sender";
import type { Level } from "../src/lib/levels/levels";

const U = 256;
const hold = (t: number, x: number, y: number): ArcadeInputEvent => ({ t, k: SENDER_INPUT_HOLD, a: x, b: y, c: 0, d: 0 });
const lift = (t: number): ArcadeInputEvent => ({ t, k: SENDER_INPUT_LIFT, a: 0, b: 0, c: 0, d: 0 });

/** Does this missile, let go now, look set to hit the ship that fired it? */
function aimed(s: SenderState, m: SenderMissile, slack = 1): boolean {
  if (m.swept <= SENDER_YOURS) return false;
  // On senderRev 2 the sim itself knows, the send-off's turn and all.
  if (s.rev !== SENDER_REV_FIRST) return Boolean(senderAim(s.ships, m, s.level, s.rev)?.home);
  const q = s.ships.find((v) => v.id === m.from);
  if (!q) return false;
  const T = Math.hypot(q.x - m.x, q.y - m.y) / m.speed;
  const ex = senderShipX(q.plan, (q.angle + Math.round(125 * T)) & 65535);
  const d = Math.hypot(ex - m.x, q.y - m.y);
  const off = Math.abs(angleTo(m.angle, iatan2(q.y - m.y, ex - m.x))) / 10430;
  return Math.tan(Math.min(1.4, off)) * d < (SENDER_SHIP_R[q.kind] + 6) * U * slack;
}

/** How good a state is for a run that wants everything. */
function worth(s: SenderState): number {
  let v = s.returned * 1000 - (s.sunk - s.returned) * 3000 - (6 - senderCity(s.domes)) * 4000;
  for (const q of s.ships) v += (q.own * 1000) / SENDER_LEVELS[s.level].own[q.kind] - q.other * 60;
  // Missiles on their way down are trouble to come.
  for (const m of s.missiles) if (!m.caught && m.y > 520 * U && Math.sin((m.angle / 65536) * Math.PI * 2) > 0) v -= 150;
  return v;
}

interface Plan {
  x: number;
  y: number;
  /** Ticks to wait before the hold, and to hold. */
  wait: number;
  held: number;
  v: number;
}

/** Runs on with no hand on it for `n` ticks. */
function coast(s: SenderState, n: number): SenderState {
  for (let i = 0; i < n && !s.ended; i++) s = senderStep(s, null);
  return s;
}

/** The best next hold from `s`; `null` when nothing beats waiting. */
function think(s: SenderState, rnd: () => number, tries: number): Plan | null {
  const o = SENDER_LEVELS[s.level];
  const idle = worth(coast(s, 150));
  let best: Plan | null = null;
  const targets = s.missiles.filter((m) => !m.caught && m.y > 0 && s.ships.some((q) => q.id === m.from)).sort((a, b) => b.y - a.y).slice(0, 4);
  if (!targets.length) return null;
  for (let i = 0; i < tries; i++) {
    const m = targets[i % targets.length]!;
    const wait = Math.floor(rnd() * 14);
    const ahead = 20 + rnd() * 110;
    const side = (rnd() < 0.5 ? -1 : 1) * (28 + rnd() * 50);
    const a = (m.angle / 65536) * Math.PI * 2;
    const x = Math.round(m.x / U + Math.cos(a) * (ahead + (wait * m.speed) / U) - Math.sin(a) * side);
    const y = Math.round(m.y / U + Math.sin(a) * (ahead + (wait * m.speed) / U) + Math.cos(a) * side);
    if (x < 12 || x > 378 || y < SENDER_WELL_TOP || y > 680) continue;
    let h = coast(s, wait);
    if (h.ended || h.cool) continue;
    h = senderStep(h, hold(h.tick + 1, x, y));
    if (!h.well) continue;
    let checks = 0;
    const defend = m.y > 420 * U || rnd() < 0.15;
    let was = false;
    for (let t = 1; t < o.hold && h.well && !h.ended && checks < 5; t++) {
      const caught = h.missiles.filter((k) => k.caught);
      if (!caught.length && t > 70) break;
      const now = caught.some((k) => aimed(h, k)) || (defend && caught.some((k) => k.swept > 0) && caught.every((k) => Math.sin((k.angle / 65536) * Math.PI * 2) < -0.2));
      if (now && (!was || rnd() < 0.2)) {
        checks++;
        let f = senderStep(h, lift(h.tick + 1));
        f = coast(f, 110);
        // Sooner is better: a small price a tick for the wait and the hold.
        const v = worth(f) - (wait + t) * 1.5;
        if (v > idle + 100 && (!best || v > best.v)) best = { x, y, wait, held: t, v };
      }
      was = now;
      h = senderStep(h, null);
    }
  }
  return best;
}

/** Ticks since the wave in the sky came in, read off a ship's sway (125 a tick, which 30,933 undoes in 65536). */
const sinceWave = (s: SenderState): number => (s.ships.length ? (((s.ships[0]!.angle - s.ships[0]!.plan.phase) & 65535) * 30_933) % 65_536 : -1);

/** A hold of the first stamp's run, by the wave it was made in and how far into it. */
interface Hint {
  wave: number;
  at: number;
  x: number;
  y: number;
  held: number;
}
/** The first stamp's run on this deal as holds: a wave is the same wave on both stamps, whenever it comes in. */
export function hintsOf(seed: number, level: Level): Hint[] {
  const { events } = senderOracleEvents(seed, level, 60, 1, 90);
  const by = new Map(events.map((e) => [e.t, e]));
  const g = senderGameFor(level);
  const out: Hint[] = [];
  let open: Hint | null = null;
  let from = 0;
  for (let s = g.init(seed); !g.isOver(s); ) {
    const e = by.get(s.tick + 1) ?? null;
    if (e && !s.well && s.ships.length) {
      open = { wave: s.wave, at: sinceWave(s), x: e.a, y: e.b, held: 0 };
      from = s.tick;
    } else if (e && s.well && open) {
      out.push({ ...open, held: s.tick - from });
      open = null;
    }
    s = g.step(s, e);
  }
  return out;
}

/** The first stamp's next hold, let go of within a few ticks of when it was, whichever leaves things best; null when none does here. */
function follow(s: SenderState, hints: readonly Hint[]): Plan | null {
  const now = sinceWave(s);
  const h = now < 0 ? undefined : hints.find((q) => q.wave === s.wave && q.at >= now - 3);
  if (!h) return null;
  const wait = Math.max(0, h.at - now, s.letGo ? 9 - (s.tick - s.letGo.at) : 0);
  let f = coast(s, wait);
  if (f.ended || f.cool || f.wave !== s.wave) return null;
  f = senderStep(f, hold(f.tick + 1, h.x, h.y));
  let best: Plan | null = null;
  for (let t = 1; t <= h.held + 8 && f.well && !f.ended; t++) {
    if (t >= h.held - 8) {
      const end = coast(senderStep(f, lift(f.tick + 1)), 150);
      const v = worth(end) - 20 * Math.abs(t - h.held);
      if (perfect(end) && (!best || v > best.v)) best = { x: h.x, y: h.y, wait, held: t, v };
    }
    f = senderStep(f, null);
  }
  return best && best.v > worth(s) - 400 ? best : null;
}

const perfect = (s: SenderState) => senderCity(s.domes) === SENDER_CITY_HITS && s.sunk === s.returned;

/**
 * The oracle's run. Every hold it settles on is a rung; when a dome falls, a ship goes down to the wrong missile or a wave drags
 * on, it climbs back a few rungs and looks again with other dice, until the run is perfect or `budget` rungs are spent.
 */
export function senderOracleEvents(seed: number, levelName?: Level | null, tries = 60, salt = 1, budget = 260, rev: SenderRev = SENDER_REV_FIRST, hints: readonly Hint[] = []): { events: ArcadeInputEvent[]; state: SenderState } {
  const level = senderLevelOf(levelName);
  const game = senderGameFor(level, rev);
  let a = (seed ^ Math.imul(salt, 0x9e3779b1)) >>> 0;
  const rnd = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  let events: ArcadeInputEvent[] = [];
  let s = game.init(seed);
  const rungs: { s: SenderState; events: number }[] = [{ s, events: 0 }];
  let best = { s, events, v: -Infinity };
  let back = 1;
  let led = true;
  let top = 0;
  for (let n = 0; n < budget; n++) {
    let plan: Plan | null = null;
    while (!s.ended && perfect(s)) {
      plan = (led && hints.length ? follow(s, hints) : null) ?? (s.cool ? null : think(s, rnd, tries));
      led = true;
      if (plan) break;
      s = coast(s, 8);
    }
    if (plan) {
      s = coast(s, plan.wait);
      s = game.step(s, recordInput(events, hold(s.tick + 1, plan.x, plan.y), game.inputRanges));
      for (let t = 1; t < plan.held; t++) s = game.step(s, null);
      s = game.step(s, recordInput(events, lift(s.tick + 1), game.inputRanges));
      s = coast(s, 5);
    }
    const v = game.score(s);
    if (v > best.v) best = { s, events: events.slice(), v };
    if (s.ended === 1 && perfect(s)) return { events, state: s };
    if (perfect(s) && !s.ended) {
      rungs.push({ s, events: events.length });
      if (rungs.length > top) {
        top = rungs.length;
        back = 1;
      }
      continue;
    }
    // Climb back: further each time it falls without getting any higher.
    const to = Math.max(0, rungs.length - 1 - Math.floor(back));
    back = Math.min(back + 0.34, 12);
    rungs.length = to + 1;
    s = rungs[to]!.s;
    events = events.slice(0, rungs[to]!.events);
    // It fell from here on the known way: the next step is its own.
    led = false;
  }
  return { events: best.events, state: best.s };
}

function checkpoints(seed: number, level: Level | null | undefined, events: readonly ArcadeInputEvent[], rev: SenderRev): SenderCheckpoint[] {
  const game = senderGameFor(level, rev);
  const by = new Map(events.map((e) => [e.t, e]));
  const out: SenderCheckpoint[] = [];
  let s = game.init(seed);
  while (!game.isOver(s)) {
    s = game.step(s, by.get(s.tick + 1) ?? null);
    if (s.tick % SENDER_CHECKPOINT_INTERVAL === 0) out.push(senderCheckpoint(s));
  }
  return out;
}

/** Any log through the server's replay on the stamp it was played on, with the checkpoints a phone sends. */
export function senderProve(seed: number, level: Level | null | undefined, events: ArcadeInputEvent[], state: SenderState): { answer: string; result: SenderResult; state: SenderState } {
  const answer = encodeSenderRun({ seed, claimedScore: senderGameFor(level).score(state), events, endTick: state.tick, checkpoints: checkpoints(seed, level, events, state.rev) });
  return { answer, result: replaySenderRun(seed, answer, level, undefined, state.rev), state };
}

/** The oracle's run through the server's replay: the proof. It has another go or two, looking harder, when a run falls short. */
export function senderOracleRun(seed: number, level?: Level | null, goes = 3, budget = 260, rev: SenderRev = SENDER_REV_FIRST): { answer: string; result: SenderResult; state: SenderState } {
  let best: { events: ArcadeInputEvent[]; state: SenderState } | null = null;
  // On senderRev 2 it follows the first stamp's run where that still works, and many short goes with other dice beat a few long ones;
  // the last few look harder.
  const first = rev === SENDER_REV_FIRST;
  const hints = first ? [] : hintsOf(seed, senderLevelOf(level));
  const most = first || goes === 1 ? goes : 6 * goes;
  for (let g = 0; g < most; g++) {
    const run = first ? senderOracleEvents(seed, level, 60 + g * 30, g + 1, budget) : senderOracleEvents(seed, level, g < 12 ? 30 : 60, g + 1, g < 12 ? 90 : 160, rev, hints);
    if (!best || senderGameFor(level).score(run.state) > senderGameFor(level).score(best.state)) best = run;
    if (run.state.ended === 1 && senderCity(run.state.domes) === SENDER_CITY_HITS && run.state.returned === run.state.plan.ships) break;
  }
  return senderProve(seed, level, best!.events, best!.state);
}

if (import.meta.main) {
  const n = Number(process.argv[2] ?? 4);
  const levels = process.argv.slice(3).length ? (process.argv.slice(3) as Level[]) : (["easy", "normal", "hard", "expert"] as Level[]);
  for (const level of levels) {
    const t0 = Date.now();
    const rows = Array.from({ length: n }, (_, i) => senderOracleRun(1000 + i * 77, level, 2).result);
    console.log(level, rows.map((r) => `${r.score}${r.flagged ? "!" : ""}/${(r.state.tick / 60).toFixed(0)}s/w${r.waves}/${r.returned}+${r.sunk - r.returned}/d${r.domes}`).join(" "), `${((Date.now() - t0) / n / 1000).toFixed(1)}s each`);
  }
}
