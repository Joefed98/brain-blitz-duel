/**
 * Flightpath: a player dragging the chalk reticle onto the board and letting go.
 *
 * The phone shows where a release right now would land (sway included, wind
 * not). So the human: looks at the new dart (a reaction), reads the wind, the
 * ring layout and any balloon, drags the reticle to a spot (think time), and
 * lets go at a chosen moment. The ideal drag comes from the sim's own landing
 * maths (that stands in for experience); the human then adds
 *   - wind misjudgement: the compensation is off by a relative error,
 *   - visual placement error of the reticle (aim sd, phone px = world px),
 *   - release timing error against the circling sway, the drifting target or
 *     the floating balloon (the release moment is anticipated, not reacted to),
 *   - finger jitter at lift-off, in drag pixels (amplified by the drag-to-landing gain),
 *   - slips: a botched release, or misreading the shuffled rings and aiming at the middle.
 * On drifting-target darts the player either waits for the target to reach the
 * end of its swing (where it pauses; the stronger habit of better players) or
 * leads it through the middle.
 */
import { BULLSEYE_REV_COMEBACK, BULLSEYE_REV_TRUE, FP12_DRAW_TICKS, FP12_LEVELS, fpLevelName, FP_AIM_MAX, FP_DRAW, FP_DRAW_MAX, FP_INPUT_HOLD, FP_INPUT_RELEASE, FP_READY, type FpState } from "../../../src/lib/arcade/flight10";
import { fpOracleAim, FP_ORACLE_WAIT } from "../../flight10-oracle";
import { flight12Aim } from "../../sports-feel/bullseye";
import {
  bullseyeBoard,
  bullseyeDxOf,
  bullseyeWindShiftFor,
  BULLSEYE_EXPAND,
  BULLSEYE_V8_FLIGHT_NUM,
  BULLSEYE_FLIGHT_NUM,
  bullseyeBalloonPos,
  bullseyeBalloonValue,
  bullseyeDrag,
  bullseyeInInnerBull,
  bullseyeRingAt,
  bullseyeRingValue,
  bullseyeRingValues,
  bullseyeScalePct,
  bullseyeSway,
  bullseyeTargetDx,
  BULLSEYE_ARROWS,
  BULLSEYE_BOW_X,
  BULLSEYE_BOW_Y,
  BULLSEYE_CX,
  BULLSEYE_CY,
  BULLSEYE_DRIFT_FROM,
  BULLSEYE_DRIFT_PERIOD,
  BULLSEYE_FLIGHT_TICKS,
  BULLSEYE_INPUT_SHOT,
  BULLSEYE_REF_V,
  BULLSEYE_RING_STEP,
  BULLSEYE_TUNE,
  type BullseyeState,
} from "../../../src/lib/arcade/bullseye";
import { DRAG_FULL_PX, DRAG_MAX_SCALE_256, DRAG_MIN_PX, DRAG_MIN_SCALE_256 } from "../../../src/lib/arcade/engine";
import type { SkillLevel } from "../human";
import { driveEvents, type SkillBot } from "../bot";

/** Relative error judging how far a wind point pushes (shared with Swish). */
const WIND_READ: Record<SkillLevel, number> = { weak: 0.45, average: 0.3, good: 0.2, great: 0.12, near: 0.06, elite: 0.04, perfect: 0 };
/** Chance of waiting for the drifting target's turnaround rather than leading it through the middle. */
const WAIT_END: Record<SkillLevel, number> = { weak: 0.15, average: 0.35, good: 0.6, great: 0.85, near: 0.95, elite: 1, perfect: 1 };
/**
 * Competence fix (ctx.fixes, Oct 2026): on drifting-target darts the reticle still circles (the
 * sim adds the sway on every dart), and the phone draws it circling, so a player times the release
 * against both. The v1 bot ignored the sway there (5–9 px off on 7 of 10 darts, at every level).
 * The share of the sway each level allows for: a casual player hardly reads it, a top player fully.
 */
const SWAY_DRIFT: Record<SkillLevel, number> = { weak: 0.2, average: 0.45, good: 0.65, great: 0.8, near: 0.92, elite: 0.97, perfect: 1 };
/**
 * Levels with the balloon policy (ctx.fixes): throw through the part of the balloon over the 10
 * (or the inner bull) rather than its middle, and only when the pop plus the ring under it pays at
 * least the plain dart would.
 */
const SMART_BALLOON: Record<SkillLevel, boolean> = { weak: false, average: false, good: false, great: false, near: true, elite: true, perfect: true };

/** Landing distance per launch unit (the sim's flight constant). */
const REACH = (BULLSEYE_BOW_Y - BULLSEYE_CY) / BULLSEYE_REF_V;

/** The drag (finger travel, phone px) that puts the swayless landing at (x, y); bullRev 8 reaches 1.5 times as far. */
function dragFor(x: number, y: number, expand = false): { dx: number; dy: number } {
  const ox = x - BULLSEYE_BOW_X;
  const oy = y - BULLSEYE_BOW_Y;
  const dist = Math.hypot(ox, oy);
  const reach = expand ? (REACH * BULLSEYE_V8_FLIGHT_NUM) / BULLSEYE_FLIGHT_NUM : REACH;
  const scale = (dist / reach / BULLSEYE_REF_V) * 256;
  let len = DRAG_MIN_PX + ((scale - DRAG_MIN_SCALE_256) * (DRAG_FULL_PX - DRAG_MIN_PX)) / (DRAG_MAX_SCALE_256 - DRAG_MIN_SCALE_256);
  len = Math.max(DRAG_MIN_PX, Math.min(DRAG_FULL_PX, len));
  return { dx: (ox / dist) * len, dy: (oy / dist) * len };
}

/**
 * bullRev 10 (Flightpath's comeback, archery, 18 Dec 2026): the oracle's aim for each arrow (scripts/flight10-oracle.ts),
 * shot with the hand's error: the draw comes full a reaction and a think after the arrow is nocked, the aim off by the
 * hand's error (in quarter centimetres on the face), and the release a little early or late against the aim's moment
 * (the sway and a moving boss make that cost). The level is the round's.
 */
const botV10: SkillBot = ({ game, seed, human }) => {
  const init = game.init(seed) as unknown as FpState;
  let planned = -1;
  let plan: { hold: number; at: number; b: number; c: number } | null = null;
  return driveEvents(game as never, (s: FpState, t) => {
    if (s.phase !== FP_READY && s.phase !== FP_DRAW) return null;
    if (planned !== s.arrowIndex) {
      planned = s.arrowIndex;
      const tr = t + FP_ORACLE_WAIT + human.reactTicks() + human.thinkTicks(900);
      const aim = fpOracleAim(s, tr) ?? { b: 0, c: 0 };
      const clamp = (v: number) => Math.max(-FP_AIM_MAX, Math.min(FP_AIM_MAX, Math.round(v)));
      plan = { hold: tr - 12, at: tr + Math.round(human.timingTicks(0.3)), b: clamp(aim.b + human.aim(12)), c: clamp(aim.c + human.aim(12)) };
    }
    if (!plan) return null;
    if (t === plan.hold || (t > plan.hold && s.phase === FP_READY && t < plan.at)) return { t, k: FP_INPUT_HOLD, a: FP_DRAW_MAX, b: plan.b, c: plan.c, d: 0 };
    if (t >= plan.at) {
      const ev = { t, k: FP_INPUT_RELEASE, a: FP_DRAW_MAX, b: plan.b, c: plan.c, d: 0 };
      plan = null;
      return ev;
    }
    return null;
  }, init as never);
};

/** bullRev 12 ("Sports feel", 30 Dec 2026): presses, drags the dot to the gold off by the hand's error, waits for the ring to close and lets go. */
const botV12: SkillBot = ({ game, seed, human }) => {
  const init = game.init(seed) as unknown as FpState;
  let planned = -1;
  let plan: { press: number; at: number; b: number; c: number } | null = null;
  return driveEvents(game as never, (s: FpState, t) => {
    if (s.phase !== FP_READY && s.phase !== FP_DRAW) return null;
    if (planned !== s.arrowIndex) {
      planned = s.arrowIndex;
      const press = t + human.reactTicks();
      const at = press + FP12_DRAW_TICKS + FP12_LEVELS[fpLevelName(s)].steady + 8 + human.thinkTicks(500);
      const aim = flight12Aim(s, at) ?? { b: 0, c: 0 };
      const clamp = (v: number) => Math.max(-FP_AIM_MAX, Math.min(FP_AIM_MAX, Math.round(v)));
      plan = { press, at: at + Math.round(human.timingTicks(0.3)), b: clamp(aim.b + human.aim(12)), c: clamp(aim.c + human.aim(12)) };
    }
    if (!plan) return null;
    if (t >= plan.at && s.phase === FP_DRAW && s.drawV >= FP_DRAW_MAX) {
      const ev = { t, k: FP_INPUT_RELEASE, a: FP_DRAW_MAX, b: plan.b, c: plan.c, d: 0 };
      plan = null;
      return ev;
    }
    return t >= plan.press && s.phase === FP_READY ? { t, k: FP_INPUT_HOLD, a: FP_DRAW_MAX, b: plan.b, c: plan.c, d: 0 } : null;
  }, init as never);
};

export const bot: SkillBot = (ctx) => ((ctx.rev ?? 0) >= BULLSEYE_REV_TRUE ? botV12(ctx) : (ctx.rev ?? 0) >= BULLSEYE_REV_COMEBACK ? botV10(ctx) : botV9(ctx));

const botV9: SkillBot = ({ game, seed, human, fixes }) => {
  const level = human.level;
  const init = game.init(seed) as BullseyeState;
  let planned = -1;
  let release: { at: number; a: number; b: number } | null = null;
  return driveEvents(game, (s: BullseyeState, t) => {
    if (s.arrowIndex >= BULLSEYE_ARROWS) return null;
    // A dart is on the string once the last flight has finished (a release during flight is ignored).
    if (s.flightTick > 1) return null;
    const arrow = s.arrowIndex;
    if (planned !== arrow) {
      planned = arrow;
      // Notice the new dart, read the wind and board, drag the reticle into place.
      const ready = t + human.reactTicks() + human.thinkTicks(1300);
      // bullRev 8: each dart's board has its own height and size (and its drift stays on the range).
      const expand = s.expand === BULLSEYE_EXPAND;
      const board = bullseyeBoard(s, arrow);
      const boardDx = (u: number) => (expand ? bullseyeDxOf(s, arrow, u) : bullseyeTargetDx(arrow, u, s.driftPhase, s.driftDir));
      const scale = board.scalePct / 100;
      const ring = BULLSEYE_RING_STEP * scale;
      const balloon = s.balloons?.[arrow] ?? null;
      let goBalloon = Boolean(balloon) && !human.slip();
      const drift = arrow >= BULLSEYE_DRIFT_FROM;
      // The gold 10: the middle, or the top of its band when the rings are shuffled.
      const values = bullseyeRingValues(s, arrow);
      let tenAt = Math.max(0, values.indexOf(10));
      if (tenAt > 0 && human.slip()) tenAt = 0; // misread the shuffled board
      const ringOff = tenAt === 0 ? 0 : ring * (tenAt + 0.5);
      // When to let go, and where the spot is at landing.
      let at = ready;
      let spot: { x: number; y: number } = { x: BULLSEYE_CX, y: board.cy - ringOff };
      let useSway = true;
      let timeScale = 1;
      if (goBalloon && s.tune === BULLSEYE_TUNE) {
        // bullRev 4: the balloon adds to the ring under it, so a patient player
        // waits (up to 4 s) for it to cross the 10 and throws through it there;
        // otherwise they throw at it where it is, or leave it if it is far off.
        const tenSpot = (u: number) => ({ x: BULLSEYE_CX + boardDx(u), y: board.cy - ringOff });
        const wait = human.chance(WAIT_END[level]!);
        let best = ready;
        let bestD = Infinity;
        for (let u = ready; u < ready + (wait ? 240 : 1); u++) {
          const p = bullseyeBalloonPos(s, arrow, u + BULLSEYE_FLIGHT_TICKS)!;
          const t10 = tenSpot(u + BULLSEYE_FLIGHT_TICKS);
          const d = Math.hypot(p.x - t10.x, p.y - t10.y);
          if (d < bestD) {
            bestD = d;
            best = u;
          }
        }
        // bullRev 8: a streak running makes a balloon off the 10 not worth the risk.
        const leave = expand && (s.streak ?? 0) > 0 ? 1 : 2.5;
        if (fixes && SMART_BALLOON[level]) {
          // A top player: over the 4 s, find the moment the balloon covers the most valuable
          // point of the board (the 10, or the inner bull while the 10 is the middle) and throw
          // through the balloon there; leave the balloon when no pass pays at least a plain dart.
          const plain = values[0] === 10 ? 12 : 10;
          const bal = bullseyeBalloonValue(s, arrow);
          const sc = board.scalePct;
          // How far off a throw may land and still be counted on: the player's own spread.
          const spread = 1.5 + human.p.aimSdPx;
          const valueAt = (x: number, y: number) => {
            const r = bullseyeRingAt(x, y, sc, board.cy);
            if (r === 0 && bullseyeInInnerBull(x, y, sc, values, board.cy)) return 12;
            return bullseyeRingValue(r, values);
          };
          const sure = (x: number, y: number) =>
            Math.min(valueAt(x, y), valueAt(x + spread, y), valueAt(x - spread, y), valueAt(x, y + spread), valueAt(x, y - spread));
          const inside = 12 - spread;
          let bestPay = -1;
          let bestSpot: { x: number; y: number } | null = null;
          for (let u = ready; u < ready + (wait ? 240 : 1); u++) {
            const land = u + BULLSEYE_FLIGHT_TICKS;
            const p = bullseyeBalloonPos(s, arrow, land)!;
            const tdx = tenSpot(land).x - BULLSEYE_CX;
            // Points inside the balloon (the player's spread in from its edge), judged on the board under them.
            for (let ox = -inside; ox <= inside; ox += 2)
              for (let oy = -inside; oy <= inside; oy += 2) {
                if (ox * ox + oy * oy > inside * inside) continue;
                const x = Math.round(p.x + ox);
                const y = Math.round(p.y + oy);
                const under = sure(x - tdx, y);
                // bullRev 8: a pass outside the 10 ends the streak, so only passes over the 10 count.
                if (expand && under < 10) continue;
                const pay = under + bal;
                if (pay > bestPay) {
                  bestPay = pay;
                  bestSpot = { x, y };
                  best = u;
                }
              }
          }
          if (bestPay < plain || !bestSpot) goBalloon = false;
          else {
            at = best;
            timeScale = 1.3;
            spot = bestSpot;
          }
        } else if (wait && bestD > ring * leave) goBalloon = false; // not worth leaving the 10 for
        else {
          at = best;
          timeScale = 1.3;
          spot = bullseyeBalloonPos(s, arrow, at + BULLSEYE_FLIGHT_TICKS)!;
        }
      } else if (goBalloon) {
        // Leading a slow floating balloon: the reticle is put on where it will be.
        timeScale = 1.3;
        spot = bullseyeBalloonPos(s, arrow, at + BULLSEYE_FLIGHT_TICKS)!;
      }
      if (goBalloon) {
        // spot and timing set above
      } else if (drift) {
        // Watch the drift and let go ~a flight-time before the target reaches the chosen point.
        const waitEnd = human.chance(WAIT_END[level]!);
        const dxAt = (u: number) => boardDx(u + BULLSEYE_FLIGHT_TICKS);
        for (let u = ready; u < ready + BULLSEYE_DRIFT_PERIOD + 4; u++) {
          const a = dxAt(u - 1);
          const b = dxAt(u);
          const c = dxAt(u + 1);
          const hit = waitEnd ? Math.abs(b) >= Math.abs(a) && Math.abs(b) >= Math.abs(c) && Math.abs(b) > 20 : (a < 0) !== (b < 0) || b === 0;
          if (hit) {
            at = u;
            break;
          }
        }
        useSway = Boolean(fixes);
        timeScale = waitEnd ? 1.3 : 1.5;
        spot = { x: BULLSEYE_CX + dxAt(at), y: board.cy - ringOff };
      }
      // Wind: the player shifts the reticle against it, misjudging the amount.
      const shift = bullseyeWindShiftFor(s, arrow, s.winds[arrow] ?? 0);
      const comp = shift * (1 + WIND_READ[level]! * human.normal());
      // Where the reticle is put (visual placement error), then the sway it is timed against.
      const swayShare = fixes && drift && !goBalloon ? SWAY_DRIFT[level]! : 1;
      const raw = useSway ? bullseyeSway(arrow, at, board.scalePct) : { dx: 0, dy: 0 };
      const sway = { dx: raw.dx * swayShare, dy: raw.dy * swayShare };
      const aimX = spot.x - comp + human.aim(1) - sway.dx;
      const aimY = spot.y + human.aim(1) - sway.dy;
      const drag = dragFor(aimX, aimY, expand);
      // Finger jitter on lift-off; a slip is a botched release.
      const jitter = human.slip() ? 6 : 0.25;
      const fx = drag.dx + human.aim(1, jitter);
      const fy = drag.dy + human.aim(1, jitter);
      const launch = bullseyeDrag(fx, fy);
      const fire = Math.max(t, at + human.timingTicks(timeScale));
      release = launch ? { at: fire, a: launch.vx, b: Math.min(0, launch.vy) } : null;
      // A drag too short to throw: the player drags again (plans this dart afresh next tick).
      if (!launch && expand) planned = -1;
    }
    if (release && t >= release.at && s.flightTick <= 1) {
      const ev = { k: BULLSEYE_INPUT_SHOT, a: release.a, b: release.b, c: 0, d: 0 };
      release = null;
      return ev;
    }
    return null;
  }, init);
};
