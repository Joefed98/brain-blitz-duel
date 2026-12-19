/**
 * Swerve swerveRev 2's oracle (the proved deal and the checks): it flies the line the field was laid out round. In each
 * wave it holds the wave's waypoint (steering to the next one once SV_HOLD_TO of the wave is behind it), shoots the big
 * teal rock as soon as it is on the waypoint, and fires the Lance at the column when the charge is full. It reads the
 * field (that is the oracle's job); a player reads the same field on screen.
 */
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import {
  SV_CHARGE, SV_HOLD_TO, SV_INPUT_STEER, SV_ROLE_TARGET, SV_RUN_TICKS, SV_W_BIG, SV_W_LANCE, SWERVE_REV_COMEBACK, svInit, svShipZ, svStep, swerveGame2, type SvLevel, type SvState,
} from "../src/lib/arcade/swerve2";

const P = 256;

export function swerve2OracleRun(seed: number, level: SvLevel, rev: number = SWERVE_REV_COMEBACK): { events: ArcadeInputEvent[]; state: SvState; score: number } {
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
