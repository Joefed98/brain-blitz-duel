/**
 * Swerve swerveRev 2's oracle (the proved deal and the checks): it flies the line the field was laid out round. In each
 * wave it holds the wave's waypoint (steering to the next one once SV_HOLD_TO of the wave is behind it), shoots the big
 * teal rock as soon as it is on the waypoint, and fires the Lance at the column when the charge is full. It reads the
 * field (that is the oracle's job); a player reads the same field on screen.
 */
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import {
  SV5, SV_BLAST, SV_INPUT_LANCE, SV_V, SV_W_BLAST, SWERVE_REV_AUTO, SWERVE_REV_LANCE, svLanceLine,
  SV_CHARGE, SV_HOLD_TO, SV_INPUT_STEER, SV_ROLE_TARGET, SV_RUN_TICKS, SV_W_BIG, SV_W_LANCE, SWERVE_REV_COMEBACK, svInit, svShipZ, svStep, swerveGame2, type SvLevel, type SvState,
} from "../src/lib/arcade/swerve2";

const P = 256;

export function swerve2OracleRun(seed: number, level: SvLevel, rev: number = SWERVE_REV_COMEBACK): { events: ArcadeInputEvent[]; state: SvState; score: number } {
  if (rev >= SWERVE_REV_AUTO) return swerve5OracleRun(seed, level);
  if (rev >= SWERVE_REV_LANCE) return swerve4OracleRun(seed, level);
  let s = svInit(seed, level, rev);
  const waves = s.setup.waves;
  const events: ArcadeInputEvent[] = [];
  let held = { a: 0, b: 0, c: 0 };
  const fired = new Set<number>();
  let wave = 0;
  while (!s.ended && s.tick < SV_RUN_TICKS) {
    const t = s.tick + 1;
    const z = svShipZ(t);
    while (wave + 1 < waves.length && z >= waves[wave]!.z + SV_HOLD_TO) wave++;
    const w = waves[wave]!;
    const want = { a: w.x / P, b: w.y / P, c: 0 };
    const onLine = s.x === w.x && s.y === w.y;
    if (onLine && !fired.has(wave) && s.cool === 0) {
      const big = s.setup.rocks.find((r) => r.wave === wave && r.role === SV_ROLE_TARGET);
      if (w.kind === SV_W_BIG && big && !s.gone[big.id]) {
        want.c = 1;
        fired.add(wave);
      } else if (w.kind === SV_W_LANCE && s.charge >= SV_CHARGE) {
        want.c = 1;
        fired.add(wave);
      }
    }
    let input: ArcadeInputEvent | null = null;
    if (want.a !== held.a || want.b !== held.b || want.c !== held.c) {
      input = { t, k: SV_INPUT_STEER, a: want.a, b: want.b, c: want.c, d: 0 };
      events.push(input);
      held = want;
    }
    s = svStep(s, input);
  }
  return { events, state: s, score: swerveGame2(level, rev).score(s) };
}

/** The Lance button's lead (ticks): on a Lance wave the oracle lets go of Fire and lines up; it presses once the iron is off the line. */
const PRESS_BEFORE = 24;
/** An orange rock is shot this many ticks before the ship reaches it: the drifting pair is inside its reach by then. */
const BLAST_BEFORE = 18;

/**
 * swerveRev 4's oracle: the same line, a big teal rock shot as soon as the ship is on it, an orange rock shot
 * BLAST_BEFORE ticks out, and the Lance's own press at each column once the iron has crossed. Fire is tapped only at its
 * targets, so it never breaks a column's rocks before the beam. Two inputs never share a tick, and a press or a change of
 * the hold comes at least SV_ORACLE_GAP ticks after the last (the arcade's human input limits).
 */
export const SV_ORACLE_GAP = 6;
export function swerve4OracleRun(seed: number, level: SvLevel, until = SV_RUN_TICKS): { events: ArcadeInputEvent[]; state: SvState; score: number } {
  let s = svInit(seed, level, SWERVE_REV_LANCE);
  const waves = s.setup.waves;
  const rocks = s.setup.rocks;
  const events: ArcadeInputEvent[] = [];
  let held = { a: 0, b: 0, c: 0 };
  let steerAt = -99;
  const done = new Set<number>();
  let wave = 0;
  while (!s.ended && s.tick < until) {
    const t = s.tick + 1;
    const z = svShipZ(t);
    while (wave + 1 < waves.length && z >= waves[wave]!.z + SV_HOLD_TO) wave++;
    const w = waves[wave]!;
    const want = { a: w.x / P, b: w.y / P, c: held.c };
    const onLine = s.x === w.x && s.y === w.y;
    let press = false;
    if (held.c && t - steerAt >= SV_ORACLE_GAP) want.c = 0;
    else if (onLine && !done.has(wave) && !held.c) {
      const big = rocks.find((r) => r.wave === wave && (r.role === SV_ROLE_TARGET || r.kind === SV_BLAST));
      if ((w.kind === SV_W_BIG || w.kind === SV_W_BLAST) && big && !s.gone[big.id] && s.cool === 0) {
        const ahead = big.z - z;
        if (w.kind === SV_W_BIG || ahead <= BLAST_BEFORE * SV_V) {
          want.c = 1;
          done.add(wave);
        }
      } else if (w.kind === SV_W_LANCE && s.charge >= SV_CHARGE && w.z - z <= PRESS_BEFORE * SV_V && t - steerAt >= SV_ORACLE_GAP) {
        press = true;
        done.add(wave);
      }
    }
    let input: ArcadeInputEvent | null = null;
    if (press) input = { t, k: SV_INPUT_LANCE, a: 0, b: 0, c: 0, d: 0 };
    else if (want.a !== held.a || want.b !== held.b || want.c !== held.c) {
      input = { t, k: SV_INPUT_STEER, a: want.a, b: want.b, c: want.c, d: 0 };
      held = want;
      steerAt = t;
    }
    if (input) events.push(input);
    s = svStep(s, input);
  }
  return { events, state: s, score: swerveGame2(level, SWERVE_REV_LANCE).score(s) };
}

/**
 * swerveRev 5's oracle: the gun fires by itself, so it only steers and presses the Lance. It flies the line (every near-miss
 * rock beside it is a graze), and on a column with the charge full it presses once the iron is clear and the beam would cut
 * enough to pay in full. Two inputs are at least SV_ORACLE_GAP ticks apart.
 */
export function swerve5OracleRun(seed: number, level: SvLevel, until = SV_RUN_TICKS): { events: ArcadeInputEvent[]; state: SvState; score: number } {
  let s = svInit(seed, level, SWERVE_REV_AUTO);
  const waves = s.setup.waves;
  const events: ArcadeInputEvent[] = [];
  let held = { a: 0, b: 0 };
  let last = -99;
  let wave = 0;
  while (!s.ended && s.tick < until) {
    const t = s.tick + 1;
    const z = svShipZ(t);
    while (wave + 1 < waves.length && z >= waves[wave]!.z + SV_HOLD_TO) wave++;
    const w = waves[wave]!;
    let input: ArcadeInputEvent | null = null;
    if (t - last >= SV_ORACLE_GAP) {
      const want = { a: w.x / P, b: w.y / P };
      if (want.a !== held.a || want.b !== held.b) {
        input = { t, k: SV_INPUT_STEER, a: want.a, b: want.b, c: 0, d: 0 };
        held = want;
      } else if (w.kind === SV_W_LANCE && s.charge >= SV_CHARGE && svLanceLine(s).length >= SV5.cutPays.length - 1) input = { t, k: SV_INPUT_LANCE, a: 0, b: 0, c: 0, d: 0 };
    }
    if (input) {
      events.push(input);
      last = t;
    }
    s = svStep(s, input);
  }
  return { events, state: s, score: swerveGame2(level, SWERVE_REV_AUTO).score(s) };
}
