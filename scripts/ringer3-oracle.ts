/**
 * Ringer's comeback oracle (alleyRollRev 3; docs/arcade-standard/alleyroll.md "alleyRollRev 3"): a flawless run on one
 * seed and level, built on the sim's own physics and checked ball by ball on the real step, then replayed through the
 * server (`replayAlleyRollRun`): five called cups (120 each) and four bank shots into the 100 pockets, every ball 100 or
 * more, so the core (1,000 ring points against 600), called cups (5), banks (4) and the streak (8 pairs) are all full:
 * 200.
 *
 * How: a library of rolls traced on the seed's own layout with the ring taken away (where each roll passes down through
 * the ring's rim height, after how many ticks, and where it lands otherwise). For a called cup it looks ahead tick by
 * tick for a roll whose rim crossing meets the called cup's centre when it gets there; for a bank it takes a roll that
 * comes off the back cushion into a pocket. Each pick is played on the real step from the run's state before it is
 * kept, so lane pulses, the pin and the dead panel are all as the round has them.
 */
import { AR2_VMAX, AR2_VMIN, AR_BALLS, AR_FLY, AR_INPUT_ROLL, AR_MAX_ANGLE_DEN, AR_MAX_ANGLE_NUM, AR_ROLL, AR_RUN_TICKS, AR_SHOW, AR_WAIT, type ArState } from "../src/lib/arcade/alleyroll";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import {
  ALLEYROLL_REV_COMEBACK, arBoardPoints, AR3_F_BANK, AR3_F_CALLED, AR3_RING_CX, AR3_RING_CY, AR3_RING_CUPS, AR3_RING_H, ar3Cups, arInitV3, stepV3,
  type Ar3Level, type Ar3State,
} from "../src/lib/arcade/ringer3";
import { encodeAlleyRollRun, replayAlleyRollRun, type AlleyRollResult } from "../src/lib/duel/alleyroll";

/** Joe's human limit: no roll sooner than 0.25 s after its ball is ready (scripts/arcade-skill-bands HUMAN_LIMITS). */
export const R3_REACT = 15;

export interface R3Shot {
  a: number;
  b: number;
  c: number;
  d: number;
  /** Where it passes down through the ring's rim height (1/256 px) and the ticks from the input to that step; null: never. */
  cross: { x: number; y: number; dt: number } | null;
  /** Its landing with no ring: points and whether it banked. */
  points: number;
  bank: boolean;
}

/** Traces one roll on the layout with the ring taken away. */
function trace(base: Ar3State, a: number, b: number, c: number, d: number): R3Shot {
  let s: Ar3State = { ...base, acted: 1 };
  s = stepV3(s, { t: 1, k: AR_INPUT_ROLL, a, b, c, d });
  const hz = AR3_RING_H * 256;
  let cross: R3Shot["cross"] = null;
  while (s.phase === AR_ROLL || s.phase === AR_FLY) {
    const prev = s;
    s = stepV3(s, null);
    if (prev.phase === AR_FLY && !cross && prev.z > hz) {
      // The same crossing ar3Catch tests: the flight's step before any settle (gravity, walls), interpolated to the rim.
      const nz = prev.z + prev.vz - 64;
      if (nz <= hz) {
        const nx = s.phase === AR_FLY ? s.x : prev.x + prev.vx;
        const ny = s.phase === AR_FLY ? s.y : prev.y + prev.vy;
        const num = prev.z - hz;
        const den = prev.z - nz;
        cross = { x: prev.x + Math.trunc(((nx - prev.x) * num) / den), y: prev.y + Math.trunc(((ny - prev.y) * num) / den), dt: s.tick - 1 };
      }
    }
  }
  const ball = s.balls[0]!;
  return { a, b, c, d, cross, points: ball.points, bank: ((ball.f ?? 0) & AR3_F_BANK) !== 0 };
}

const libraries = new Map<string, R3Shot[]>();

/** The roll library on a seed's layout (cached per layout). */
export function ringer3Library(seed: number, level: Ar3Level, rev: number = ALLEYROLL_REV_COMEBACK): R3Shot[] {
  const init = arInitV3(seed, level, rev);
  const key = `${rev}:${level}:${init.r3.pinX}:${init.r3.dead}`;
  const hit = libraries.get(key);
  if (hit) return hit;
  const base = { ...init, r3: { ...init.r3, rings: [], pulse: 0 } } as Ar3State;
  const shots: R3Shot[] = [];
  for (let a = -88; a <= 88; a += 4)
    for (let c = AR2_VMIN; c <= AR2_VMAX; c += 16) {
      const most = Math.floor((c * AR_MAX_ANGLE_NUM) / AR_MAX_ANGLE_DEN);
      for (let b = -most; b <= most; b += Math.max(1, Math.floor(most / 6))) for (const d of [0, -3, 3]) shots.push(trace(base, a, b, c, d));
    }
  libraries.set(key, shots);
  return shots;
}

/** Plays the run's state forward to `t0`, applies the roll there and plays to its settle: the state and the ball. */
function tryRoll(s: Ar3State, t0: number, shot: Pick<R3Shot, "a" | "b" | "c" | "d">): { state: Ar3State; points: number; f: number } | null {
  let x = s;
  while (x.tick < t0 - 1) x = stepV3(x, null);
  x = stepV3(x, { t: t0, k: AR_INPUT_ROLL, a: shot.a, b: shot.b, c: shot.c, d: shot.d });
  if (x.phase !== AR_ROLL) return null;
  while ((x.phase === AR_ROLL || x.phase === AR_FLY) && !x.ended) x = stepV3(x, null);
  if (x.phase !== AR_SHOW) return null;
  const ball = x.balls[x.balls.length - 1]!;
  return { state: x, points: ball.points, f: ball.f ?? 0 };
}

/** The next tick a roll can go (the ball before it shown and gone). */
function readyTick(s: Ar3State): Ar3State {
  let x = s;
  while (x.phase !== AR_WAIT && !x.ended) x = stepV3(x, null);
  return x;
}

/** The earliest called-cup roll from state `s` (waiting), looking up to `ahead` ticks on. */
function calledRoll(s: Ar3State, lib: R3Shot[], ahead: number): { t0: number; shot: R3Shot; state: Ar3State } | null {
  const rr = (s.r3.catchR - 1) * (s.r3.catchR - 1) * 65536;
  const ring = s.r3.rings[Math.floor(s.called / AR3_RING_CUPS)]!;
  const near = lib.filter((sh) => {
    if (!sh.cross) return false;
    const dx = sh.cross.x - AR3_RING_CX * 256;
    const dy = sh.cross.y - AR3_RING_CY * 256;
    const d = Math.sqrt(dx * dx + dy * dy) / 256;
    return Math.abs(d - ring.r) <= s.r3.catchR;
  });
  for (let t0 = s.tick + R3_REACT; t0 <= s.tick + ahead && t0 < AR_RUN_TICKS - 200; t0++) {
    const cands: { shot: R3Shot; e: number }[] = [];
    for (const sh of near) {
      const cup = ar3Cups(s.r3, t0 + sh.cross!.dt)[s.called]!;
      const dx = sh.cross!.x - cup.x;
      const dy = sh.cross!.y - cup.y;
      const e = dx * dx + dy * dy;
      if (e <= rr) cands.push({ shot: sh, e });
    }
    cands.sort((p, q) => p.e - q.e);
    for (const { shot } of cands.slice(0, 6)) {
      const r = tryRoll(s, t0, shot);
      if (r && r.f & AR3_F_CALLED) return { t0, shot, state: r.state };
    }
  }
  return null;
}

/** The earliest bank shot into a pocket from state `s`. */
function bankRoll(s: Ar3State, lib: R3Shot[], ahead: number): { t0: number; shot: R3Shot; state: Ar3State } | null {
  const banks = lib.filter((sh) => sh.bank && sh.points === arBoardPoints(s.rev, 100));
  for (let t0 = s.tick + R3_REACT; t0 <= s.tick + ahead && t0 < AR_RUN_TICKS - 200; t0++) {
    for (const shot of banks.slice(0, 40)) {
      const r = tryRoll(s, t0, shot);
      if (r && r.points === arBoardPoints(s.rev, 100) && r.f & AR3_F_BANK) return { t0, shot, state: r.state };
    }
  }
  return null;
}

/** The oracle's events for a seed and level (null when it can't find a flawless run). */
export function ringer3OracleEvents(seed: number, level: Ar3Level, rev: number = ALLEYROLL_REV_COMEBACK): ArcadeInputEvent[] | null {
  const lib = ringer3Library(seed, level, rev);
  let s: Ar3State = { ...arInitV3(seed, level, rev) };
  const events: ArcadeInputEvent[] = [];
  let called = 0;
  let banks = 0;
  for (let n = 0; n < AR_BALLS; n++) {
    s = readyTick(s);
    if (s.ended) return null;
    const left = AR_BALLS - n;
    const needCalled = 5 - called;
    const needBanks = 4 - banks;
    let pick: { t0: number; shot: R3Shot; state: Ar3State } | null = null;
    let kind: "called" | "bank" = "called";
    if (needCalled > 0) {
      // Take a called cup if one comes soon; else a bank now (while banks are still wanted) and the cup next ball.
      pick = calledRoll(s, lib, needBanks > 0 && left > needCalled ? 70 : 420);
      if (!pick && needBanks > 0) {
        kind = "bank";
        pick = bankRoll(s, lib, 120);
      }
      if (!pick) pick = calledRoll(s, lib, 900);
      if (pick && kind === "bank" && !pick) kind = "called";
    } else {
      kind = "bank";
      pick = bankRoll(s, lib, 240);
    }
    if (!pick) return null;
    events.push({ t: pick.t0, k: AR_INPUT_ROLL, a: pick.shot.a, b: pick.shot.b, c: pick.shot.c, d: pick.shot.d });
    s = pick.state;
    const last = s.balls[s.balls.length - 1]!;
    if ((last.f ?? 0) & AR3_F_CALLED) called++;
    else if ((last.f ?? 0) & AR3_F_BANK && last.points > 0) banks++;
  }
  return events;
}

export function ringer3OracleRun(seed: number, level: Ar3Level, rev: number = ALLEYROLL_REV_COMEBACK): { events: ArcadeInputEvent[] | null; result: AlleyRollResult | null } {
  const events = ringer3OracleEvents(seed, level, rev);
  if (!events) return { events, result: null };
  const raw = encodeAlleyRollRun({ seed, claimedScore: 200, events, endTick: 0, checkpoints: [] });
  return { events, result: replayAlleyRollRun(seed, raw, rev, level) };
}

export type { ArState };

if (import.meta.main) {
  const level = (process.argv[2] ?? "normal") as Ar3Level;
  const from = Number(process.argv[3] ?? 1);
  const count = Number(process.argv[4] ?? 20);
  let at200 = 0;
  const t = performance.now();
  for (let seed = from; seed < from + count; seed++) {
    const { result } = ringer3OracleRun(seed, level);
    if (result?.score === 200) at200++;
    else console.log(`seed ${seed}: ${result ? `${result.score} (${result.parts.map((p) => `${p.key} ${p.points}`).join(", ")})` : "no run"}`);
  }
  console.log(`${level}: ${at200}/${count} at 200 (${((performance.now() - t) / count).toFixed(0)} ms a seed)`);
}
