/**
 * Swerve's comeback (swerveRev 2): a ship flies into the rock field for 60 s, steered by a relative drag, firing with
 * the Fire button. Only swerveRev 2 has a bot (the unstamped lane runner has no engine replay).
 *
 * The player reads each wave as it comes (the oracle's line, scripts/swerve2-oracle.ts, is where the field was laid
 * out round), so each wave's spot is the oracle's waypoint moved by the hand's pointing error (a drag on a 390 px
 * screen across the 220-unit box: about 0.56 units a px). Each wave is on screen two seconds before it arrives, so the
 * drag to it starts on an anticipated moment (when the oracle moves, off by 1.5× the timing error; a slip adds a
 * reaction). Weak and average players fly the safe line, a band's width and 4 u further from each wave's near-miss
 * rock (fewer near misses, fewer hits); good players and better fly the scoring line. On the spot they press Fire once
 * when the big rock is still whole, or when the Lance is charged on a column wave, on an anticipated moment (off by
 * twice the timing error; a slip adds a reaction, a second slip skips the shot). A big rock is left whole once it is
 * within 300 u (its pieces would not drift clear) and swerved round on an anticipated moment; a Lance wave without the
 * charge is planned beside the column. On swerveRev 4 an orange rock is shot from 20 ticks out (the drifting pair is in
 * reach by then) and swerved round if it is still whole at 9; the Lance is pressed 26 ticks out, once the iron is clear. Swerves go to the side nearer the box's middle. The perfect level is the oracle.
 * swerveRev 5 (the gun fires by itself) is played by the reader (swerveReader.ts), who knows nothing of the field's line.
 */
import type { ArcadeInputEvent } from "../../../src/lib/arcade/engine";
import { SV_BLAST, SV_CHARGE, SV_HOLD_TO, SV_BIG_R, SV_INPUT_LANCE, SV_INPUT_STEER, SV_V, SV_W_BLAST, SWERVE_REV_AUTO, SWERVE_REV_LANCE, SV_LEVELS, SV_SHIP_R, SV_ROLE_COLUMN, SV_ROLE_NEAR, SV_ROLE_TARGET, SV_W_BIG, SV_W_LANCE, svLevelName, svShipZ, type SvState } from "../../../src/lib/arcade/swerve2";
import { swerve2OracleRun } from "../../swerve2-oracle";
import { driveEvents, type SkillBot } from "../bot";
import { swerveReader } from "./swerveReader";

const P = 256;
const WORLD_PER_PX = 220 / 390;
/** How close (u) a whole big rock gets before a player who did not break it swerves round it. */
const DODGE_AT = 300;
/** The closest (u) a player still shoots a big rock from: its split pieces need about that long to drift clear. */
const FIRE_CLEAR = 300;

export const bot: SkillBot = ({ game, seed, human }) => {
  const init = game.init(seed) as SvState;
  if (human.tier === "perfect") return { events: swerve2OracleRun(seed, svLevelName(init), init.rev).events };
  if (init.rev >= SWERVE_REV_AUTO) return swerveReader({ game, seed, human });
  const waves = init.setup.waves;
  const band = SV_LEVELS[svLevelName(init)].band;
  const safe = human.tier === "weak" || human.tier === "average";
  let wave = 0;
  let planned = -1;
  let spot = { a: 0, b: 0 };
  let moveAt = 0;
  let fireAt = -1;
  let fired = -1;
  let dodgeAt = -1;
  let held = { a: 0, b: 0, c: 0 };
  const v4 = init.rev >= SWERVE_REV_LANCE;
  return driveEvents(game as never, (s: SvState, t): Omit<ArcadeInputEvent, "t"> | null => {
    const z = svShipZ(t);
    while (wave + 1 < waves.length && z >= waves[wave]!.z + SV_HOLD_TO) wave++;
    const w = waves[wave]!;
    if (planned !== wave) {
      planned = wave;
      // The safe line: weak and average players keep a band's width (and a little) further from the near-miss rock.
      let ax = w.x / P;
      let ay = w.y / P;
      const near = safe ? s.setup.rocks.find((r) => r.wave === wave && r.role === SV_ROLE_NEAR) : undefined;
      if (near) {
        const dx = ax - near.x / P;
        const dy = ay - near.y / P;
        const len = Math.max(1, Math.hypot(dx, dy));
        ax += ((band + 4) * dx) / len;
        ay += ((band + 4) * dy) / len;
      }
      // A Lance wave without the charge: the column stands on the line, so the plan is a line beside it.
      if (w.kind === SV_W_LANCE && s.charge < SV_CHARGE) ax += (ax > 0 ? -1 : 1) * (SV_SHIP_R + SV_BIG_R + 6);
      spot = { a: Math.round(ax + human.aim(WORLD_PER_PX)), b: Math.round(ay + human.aim(WORLD_PER_PX)) };
      // The wave was on screen for two seconds: the move to it is an anticipated moment, off by the timing error.
      moveAt = t + Math.max(-4, human.timingTicks(1.5)) + (human.slip() ? human.reactTicks() : 0);
      fireAt = -1;
    }
    const want = t >= moveAt ? { ...spot, c: 0 } : { a: held.a, b: held.b, c: 0 };
    // A big rock still whole close ahead (the shot missed or never went): swerve off the line round it, once seen.
    // So is the Lance's column when the charge is short (the column stands on the line).
    const block = s.setup.rocks.find(
      (r) => r.wave === wave && (r.role === SV_ROLE_TARGET || r.role === SV_ROLE_COLUMN || r.kind === SV_BLAST) && !s.gone[r.id] && r.z > z && r.z - z < (r.kind === SV_BLAST ? 9 * SV_V : DODGE_AT) && !(r.role === SV_ROLE_COLUMN && s.charge >= SV_CHARGE && fired !== wave),
    );
    if (block) {
      // It has been in sight for seconds: the swerve is anticipated (off by the timing error), a lapse adds a reaction.
      if (dodgeAt < 0) dodgeAt = t + Math.max(0, human.timingTicks(2)) + (human.slip() ? human.reactTicks() : 0);
      if (t >= dodgeAt) want.a = Math.round(block.x / P + (block.x / P > 0 ? -1 : 1) * (SV_SHIP_R + Math.max(SV_BIG_R, block.r) + 6));
    } else dodgeAt = -1;
    const there = want.a === spot.a && Math.abs(s.x / P - spot.a) <= 1 && Math.abs(s.y / P - spot.b) <= 1;
    if (there && fired !== wave && s.cool === 0) {
      const big = s.setup.rocks.find((r) => r.wave === wave && (r.role === SV_ROLE_TARGET || r.kind === SV_BLAST));
      const shot =
        (w.kind === SV_W_BIG && big && !s.gone[big.id]) ||
        (w.kind === SV_W_BLAST && big && !s.gone[big.id] && big.z - z <= 20 * SV_V) ||
        (w.kind === SV_W_LANCE && s.charge >= SV_CHARGE && (!v4 || w.z - z <= 26 * SV_V));
      // Seen two seconds out, the shot is anticipated too: on the spot, off by the timing error (a lapse adds a reaction).
      if (shot && fireAt < 0) fireAt = t + Math.max(0, human.timingTicks(2)) + (human.slip() ? human.reactTicks() : 0);
      // Too close to break it and clear the pieces: leave it and swerve round it.
      const late = w.kind === SV_W_BIG && big !== undefined && big.z - z < FIRE_CLEAR;
      if (shot && !late && fireAt >= 0 && t >= fireAt) {
        fired = wave;
        if (!human.slip()) {
          // swerveRev 4: the Lance is its own press.
          if (v4 && w.kind === SV_W_LANCE) return { k: SV_INPUT_LANCE, a: 0, b: 0, c: 0, d: 0 };
          want.c = 1;
        }
      }
    }
    if (want.a === held.a && want.b === held.b && want.c === held.c) return null;
    held = want;
    return { k: SV_INPUT_STEER, a: want.a, b: want.b, c: want.c, d: 0 };
  }, init as never);
};
