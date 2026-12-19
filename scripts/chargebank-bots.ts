/**
 * Charge & Bank's skill-band bots (bankRev 1; docs/arcade-standard/chargebank.md), built on the skill-band tool's Human
 * (scripts/arcade-skill-bands/human.ts). A bot sees what a player sees and nothing more: the lights as they come on
 * (after its reaction time), the meters and the clock; it never reads the dealt schedule ahead.
 *
 * - CHARGE: it hammers the pad at its own cadence (taps a second by level, with spread); a tap inside the 6-tick gap
 *   is wasted, as a real too-fast tap is.
 * - BANK: on each warning it decides once whether to go for the clutch (a chance by level). Going for it, it waits for
 *   the second light, reads the interval between the first two, and presses at the third light plus a part of the
 *   clutch window it has learnt (timing error by level): early is a plain bank, late is a wipe. Not going for it, it
 *   banks as soon as it sees the second light. A fizzle simply ends the warning; it keeps holding.
 * - After banking under a lit warning it stops tapping until it sees the warning end.
 * - It banks when the multiplier tops out (seen after a reaction) and just before the buzzer (aimed by level).
 */
import { CB_INPUT_BANK, CB_INPUT_CHARGE, CB_LIGHTS, CB_SURGE_TICKS, CB_RUN_TICKS, cbCycleAt, cbInit, cbLerp, cbStep, type CbCycle } from "../src/lib/arcade/chargebank";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import type { Level } from "../src/lib/levels/levels";
import { Human, type HumanLimits, type SkillLevel } from "./arcade-skill-bands/human";
import { ev, phoneRun } from "./chargebank-lib";

/** Taps a second each level keeps up (mean), the chance it goes for the clutch, where in the window it aims, how early it banks before the buzzer (ticks). */
export const BOT_STYLE: Record<SkillLevel, { tapsPerSec: number; clutch: number; aim: number; endMargin: number }> = {
  weak: { tapsPerSec: 5, clutch: 0.25, aim: 0.5, endMargin: 90 },
  average: { tapsPerSec: 6, clutch: 0.45, aim: 0.45, endMargin: 60 },
  good: { tapsPerSec: 7, clutch: 0.65, aim: 0.45, endMargin: 40 },
  great: { tapsPerSec: 8, clutch: 0.8, aim: 0.45, endMargin: 25 },
  near: { tapsPerSec: 9, clutch: 0.9, aim: 0.45, endMargin: 15 },
  elite: { tapsPerSec: 9.5, clutch: 0.95, aim: 0.45, endMargin: 10 },
  perfect: { tapsPerSec: 10, clutch: 1, aim: 0.5, endMargin: 1 },
};

export function chargebankBotEvents(seed: number, level: Level, skill: SkillLevel, limits: HumanLimits | null = null): ArcadeInputEvent[] {
  const h = new Human("chargebank", seed + (level === "normal" ? 0 : level.length * 7919), skill, limits);
  const style = BOT_STYLE[skill];
  let s = cbInit(seed, level);
  const events: ArcadeInputEvent[] = [];
  const gapTicks = () => (skill === "perfect" ? 6 : Math.max(4, Math.round((60 / style.tapsPerSec) * (1 + 0.15 * h.normal()))));
  let nextTap = 1 + h.reactTicks();
  const pendingBanks: number[] = [];
  // Per warning: what the bot has seen and planned.
  let plannedCycle: CbCycle | null = null;
  let goClutch = false;
  let planned = false;
  const endBank = Math.max(1, CB_RUN_TICKS - style.endMargin + (skill === "perfect" ? 0 : h.timingTicks(2)));
  pendingBanks.push(Math.min(CB_RUN_TICKS, endBank));
  let maxSeenAt = -1;
  // After banking under a lit warning it stops tapping until it sees the warning end (a surge would wipe new charge).
  let quietCycle: CbCycle | null = null;
  let quietUntil = 0;
  while (!s.ended) {
    const t = s.tick + 1;
    const ci = cbCycleAt(s.cycles, s.ci, t);
    const c = s.cycles[ci];
    // A new warning: decide once.
    if (c && c !== plannedCycle && c.lights[0]! <= t) {
      plannedCycle = c;
      goClutch = h.chance(style.clutch);
      planned = false;
    }
    if (c && plannedCycle === c && !planned && c.lights.length >= 2) {
      const l1 = c.lights[0]!;
      const l2 = c.lights[1]!;
      const seenL2 = l2 + (skill === "perfect" ? 1 : h.reactTicks()) + h.moveTicks();
      if (t >= l2) {
        planned = true;
        if (!goClutch) pendingBanks.push(seenL2);
        else {
          // The third light anticipated from the first two; then a part of the window it has learnt.
          const pip = l2 - l1;
          const window = cbLerp(s.lv.hold0, s.lv.hold1, l2 + pip);
          const aim = l2 + pip + Math.max(0, Math.round(window * style.aim)) + (skill === "perfect" ? 0 : h.timingTicks());
          pendingBanks.push(skill === "perfect" ? l2 + pip + window - 1 : aim);
        }
      }
    }
    // The multiplier topped out: bank once it is seen.
    if (s.held >= s.lv.multTicks && maxSeenAt < 0) maxSeenAt = t + h.reactTicks();
    let e: ArcadeInputEvent | null = null;
    pendingBanks.sort((a, b) => a - b);
    while (pendingBanks.length && pendingBanks[0]! < t) pendingBanks.shift();
    if ((pendingBanks[0] === t || maxSeenAt === t) && s.charge > 0) {
      e = ev(t, CB_INPUT_BANK);
      if (c && c.lights[0]! <= t && t < c.end) {
        quietCycle = c;
        quietUntil = (c.surge ? c.end + CB_SURGE_TICKS : c.end) + h.reactTicks();
      }
      pendingBanks.shift();
      maxSeenAt = -1;
    } else if (maxSeenAt === t) maxSeenAt = -1;
    else if (pendingBanks[0] === t) pendingBanks.shift();
    if (quietCycle && t >= quietUntil) quietCycle = null;
    if (!e && t >= nextTap && !quietCycle) {
      e = ev(t, CB_INPUT_CHARGE);
      nextTap = t + gapTicks();
    }
    if (e) events.push(e);
    s = cbStep(s, e);
  }
  void CB_LIGHTS;
  return events;
}

export function chargebankBotRun(seed: number, level: Level, skill: SkillLevel, limits: HumanLimits | null = null) {
  return phoneRun(seed, level, chargebankBotEvents(seed, level, skill, limits));
}
