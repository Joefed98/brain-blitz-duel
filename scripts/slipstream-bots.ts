/**
 * Slipstream's skill-band bots (slipstreamRev 1; docs/arcade-standard/slipstream.md), built on the shared Human
 * (scripts/arcade-skill-bands/human.ts): weak, average, good, great, near-perfect, elite and flawless.
 *
 * A player rides the oracle's rider (scripts/slipstream-oracle.ts) with a plan of their own, as a person can:
 *  - weak and average riders sit in the line and never move up mid-race; weak ones don't hold a wheel that speeds up,
 *    and both go for the line too early or too late (their final jump drawn wide);
 *  - good riders move up from the second lap, great ones from the first; only good and better ease off after a pass
 *    to tuck in behind the next wheel; the final jump is judged more closely the better they are;
 *  - they see only what the chase camera shows (slipstreamView.ts: nobody behind or out of the picture), and that a
 *    reaction time late: the gaps as they were then (until 13 Dec 2026 the late rivals were set against where the bot
 *    was now, so a rider on a wheel saw it 3 m behind and never pulled out in the final sprint);
 *  - the second half's gestures: weak riders never swoop or cover, average ones cover what they see, good and better
 *    do both, diving a little early to allow for their own reaction (their thumb lands a lag later);
 *  - they decide only every so often (a think time) and their thumb reaches the
 *    buttons a tracking lag after the decision; now and then they slip (let go of Sprint for a moment).
 * Flawless is the oracle itself (the ceiling, no human limits; it tries a grid of plans on the seed).
 *
 * Script-only: floats and Math are fine here; the result is an input log the sim replays.
 */
import { recordInput, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import { slipstreamGameFor, SS_INPUT_RIDE, SS_INPUT_SWIPE, SS_SWIPE_LEFT, SS_SWIPE_RIGHT, type SlipstreamState } from "../src/lib/arcade/slipstream";
import type { Level } from "../src/lib/levels/levels";
import { Human, type SkillLevel } from "./arcade-skill-bands/human";
import { cameraView, slipstreamOracleEvents, slipstreamRider, type Ride, type RidePlan } from "./slipstream-oracle";

interface BotShape {
  plan: Omit<RidePlan, "finalM">;
  /** The final jump's distance from the line, m: [least, most] (drawn per race). */
  finalM: readonly [number, number];
  /** A decision's base think time (an average player's), ms. */
  thinkMs: number;
  /** A slip (Sprint let go for a moment) per decision, as the Human's slip rate scale. */
  slip: number;
}

const SIT = 99_999;
const SHAPES: Record<Exclude<SkillLevel, "perfect">, BotShape> = {
  // The second half (18 Dec 2026): weak riders never swoop or cover; average ones cover the attacks they see but don't
  // swoop; good and better do both, diving a little before the exit to allow for their own reaction (`diveLeadM`).
  weak: { plan: { jumpE: 600, bridgeE: 300, moveFromM: SIT, bridgeM: 8, holdE: 9_999, settle: 0, swoop: 0, cover: 0 }, finalM: [180, 360], thinkMs: 320, slip: 1 },
  average: { plan: { jumpE: 600, bridgeE: 300, moveFromM: SIT, bridgeM: 10, holdE: 300, settle: 0, swoop: 0, cover: 1 }, finalM: [130, 260], thinkMs: 260, slip: 0.8 },
  good: { plan: { jumpE: 500, bridgeE: 300, moveFromM: 300, bridgeM: 12, holdE: 250, settle: 1, swoop: 1, cover: 1, diveLeadM: 4 }, finalM: [90, 180], thinkMs: 220, slip: 0.6 },
  great: { plan: { jumpE: 300, bridgeE: 200, moveFromM: 150, bridgeM: 12, holdE: 200, settle: 1, swoop: 1, cover: 1, diveLeadM: 3.5 }, finalM: [70, 140], thinkMs: 190, slip: 0.5 },
  near: { plan: { jumpE: 200, bridgeE: 100, moveFromM: 150, bridgeM: 12, holdE: 150, settle: 1, swoop: 1, cover: 1, diveLeadM: 3 }, finalM: [55, 110], thinkMs: 160, slip: 0.4 },
  elite: { plan: { jumpE: 150, bridgeE: 100, moveFromM: 100, bridgeM: 12, holdE: 150, settle: 1, swoop: 1, cover: 1, diveLeadM: 3 }, finalM: [45, 90], thinkMs: 140, slip: 0.3 },
};

/** A bot's run: its event log (what a phone sends) and the final state. `over` changes parts of its plan. */
export function slipstreamBotEvents(seed: number, level: Level | null, skill: SkillLevel, human: Human = new Human("slipstream", seed, skill), rev = 1, noDraft = false, over: Partial<RidePlan> = {}): { events: ArcadeInputEvent[]; state: SlipstreamState } {
  if (skill === "perfect") return slipstreamOracleEvents(seed, level, undefined, rev);
  const shape = SHAPES[skill];
  const finalM = Math.round(shape.finalM[0] + human.u() * (shape.finalM[1] - shape.finalM[0]));
  const rider = slipstreamRider({ ...shape.plan, finalM, ...over });
  const game = slipstreamGameFor(level, rev);
  let s = game.init(seed);
  // For measuring only (slipstream-bands --nodraft): the same race with the slipstream saving and giving nothing.
  if (noDraft) s = { ...s, lv: { ...s.lv, draftBonus: 0, regen: 0, draftCost: s.lv.sprintCost } };
  const events: ArcadeInputEvent[] = [];
  let nextThink = 1 + human.reactTicks();
  /** Decisions not yet on the buttons: [tick it lands, ride]. */
  const pending: [number, Ride][] = [];
  let sent: Ride = { sprint: 0, lane: 0 };
  /** Where you were at each tick (a late picture is drawn from there). */
  const myPos: number[] = [s.pos];
  const myLat: number[] = [s.lat];
  while (!game.isOver(s)) {
    const t = s.tick + 1;
    if (s.tick >= nextThink) {
      // What they see is a reaction time old.
      const late = Math.max(0, s.tick - human.reactTicks());
      let r = rider(s, cameraView(s, late, myPos[late]!, myLat[late]!));
      if (r.sprint && human.slip(shape.slip)) r = { ...r, sprint: 0 };
      pending.push([t + human.lagTicks() + human.moveTicks(), r]);
      nextThink = s.tick + human.thinkTicks(shape.thinkMs);
    }
    let ev: ArcadeInputEvent | null = null;
    let take: Ride | null = null;
    // A swipe on the way is sent on its own tick (whatever was decided after it waits for the next).
    while (pending.length && pending[0]![0] <= t) {
      take = pending.shift()![1];
      if (take.swipe) break;
    }
    if (take?.swipe) {
      ev = recordInput(events, { t, k: SS_INPUT_SWIPE, a: take.swipe, b: 0, c: 0, d: 0 }, game.inputRanges);
      if (take.swipe === SS_SWIPE_LEFT || take.swipe === SS_SWIPE_RIGHT) sent = { sprint: sent.sprint, lane: take.swipe === SS_SWIPE_RIGHT ? 1 : 0 };
    } else if (take && (take.sprint !== sent.sprint || take.lane !== sent.lane)) {
      sent = take;
      ev = recordInput(events, { t, k: SS_INPUT_RIDE, a: take.sprint, b: take.lane, c: 0, d: 0 }, game.inputRanges);
    }
    s = game.step(s, ev);
    myPos.push(s.pos);
    myLat.push(s.lat);
  }
  return { events, state: s };
}
