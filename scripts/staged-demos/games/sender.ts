import { SENDER_INPUT_HOLD } from "../../../src/lib/arcade/sender";
import { SENDER_BLINK, SENDER_LIFT_GONE, SENDER_LIFT_OFF, VOLLEY_READY, volleyInit, volleyStep, type VolleyMoment, type VolleyState } from "../../../src/lib/arcade/senderVolley";
import type { ArcadeInputEvent } from "../../../src/lib/arcade/engine";
import { Human } from "../../arcade-skill-bands/human";
import { volleyPlayFrom, type VolleyHand } from "../../sender-volley-bots";
import type { Play } from "../lib";

/** The well opens this far above the thumb (src/puzzles/sender.tsx). */
const ABOVE = 70;

interface Plan {
  events: ArcadeInputEvent[];
  said: VolleyMoment[];
  /** The first hold, its two thumbs off and the last ship of it going down. */
  open: number;
  blinks: number[];
  down: number;
  /** The hold that sends a whole volley home. */
  from: number;
  full: number;
}

/** A steady hand, its blinks slow enough to see. */
const HAND: VolleyHand = { blink: 1, gather: 1, lead: 1, power: 1, mix: 0, timing: 0.4, place: 1, notice: 0.9, off: 8, offSd: 0 };

/** That hand on the example: a first hold that sends two home one at a time, then a whole volley from one short hold soon after. */
function planned(seed: number): Plan {
  for (let t = 0; t < 400; t++) {
    const human = new Human("sender-demo", t, "elite");
    const { events } = volleyPlayFrom(volleyInit(seed, "normal"), HAND, human, 1, (s) => s.full > 2 || s.tick > 2400);
    const said: VolleyMoment[] = [];
    const at = new Map(events.map((e) => [e.t, e]));
    for (let s = volleyInit(seed, "normal"); s.tick < (events.at(-1)?.t ?? 0) + 120 && !s.ended; ) {
      s = volleyStep(s, at.get(s.tick + 1) ?? null);
      said.push(...s.moments.filter((m) => m.t === s.tick));
    }
    const open = said.find((m) => m.k === "well")!.t;
    const second = said.filter((m) => m.k === "sunk" && m.own)[1]?.t ?? Infinity;
    const offs = events.filter((e) => e.k === 2 && e.a === SENDER_LIFT_OFF && e.t < second).map((e) => e.t);
    if (offs.length !== 2) continue;
    // A full house whose three ships all went down from one short hold, with nothing missed before it.
    const house = said
      .filter((m) => m.k === "full")
      .map((m) => ({ full: m.t, from: said.findLast((w) => w.k === "well" && w.t < m.t)!.t }))
      .find(({ full, from }) => from > second && full - from <= 330 && said.filter((m) => m.k === "sunk" && m.own && m.t > from && m.t <= full).length === 3);
    if (!house || said.some((m) => ["wide", "crack", "burst"].includes(m.k) && m.t < house.full)) continue;
    const { from, full } = house;
    return { events, said, open, blinks: offs, down: second, from, full };
  }
  throw new Error("sender: no planned run sends a whole volley home soon enough");
}

/** A lift that sends everything still held home at once, which takes some finding: the touches up to it, and when the last goes down. */
function liftBoth(seed: number): { events: ArcadeInputEvent[]; lift: number; down: number } {
  for (let t = 0; t < 60; t++) {
    const { events } = volleyPlayFrom(volleyInit(seed, "normal"), HAND, new Human("sender-demo", t, "elite"), 1, (s) => s.tick > 1600);
    const at = new Map(events.map((e) => [e.t, e]));
    const good: { lift: number; down: number }[] = [];
    for (let s = volleyInit(seed, "normal"); s.tick < 1600 && !s.ended; ) {
      s = volleyStep(s, at.get(s.tick + 1) ?? null);
      if (s.held.length < 2 || !s.well || s.well.off || s.held.some((m) => m.swept < VOLLEY_READY)) continue;
      let q = volleyStep(s, { t: s.tick + 1, k: 2, a: SENDER_LIFT_OFF, b: 0, c: 0, d: 0 });
      while (q.tick < s.tick + 170 && q.returned < s.returned + s.held.length) q = volleyStep(q, q.tick === s.tick + 1 + SENDER_BLINK ? { t: q.tick + 1, k: 2, a: SENDER_LIFT_GONE, b: 0, c: 0, d: 0 } : null);
      if (q.returned === s.returned + s.held.length) good.push({ lift: s.tick + 1, down: q.tick });
    }
    const mid = good[good.length >> 1];
    if (mid && good.length > 2) return { events: events.filter((e) => e.t < mid.lift), ...mid };
  }
  throw new Error("sender: no lift sends everything home");
}

/** The planner's own run sends two home one at a time and then a whole volley; the thumb makes its holds. The lift and the mistake are fresh rounds. */
export default (async (d) => {
  const { seed } = d.puzzle as { seed: number };
  const plan = planned(seed);
  d.log(`open ${plan.open}, blinks ${plan.blinks.join(" ")}, down ${plan.down}, volley from ${plan.from} to ${plan.full}`);
  /** The thumb's part of a log: the sim's own "gone" is the phone's to send. */
  const fingers = (events: readonly ArcadeInputEvent[]) => {
    let down = false;
    return new Map(
      events
        .filter((e) => !(e.k === 2 && e.a === SENDER_LIFT_GONE))
        .map((e) => [
          e.t,
          async () => {
            if (e.k !== SENDER_INPUT_HOLD) {
              down = false;
              return d.release();
            }
            const to = await d.world(e.a, e.b + ABOVE);
            await (down ? d.move(to) : d.press(to));
            down = true;
          },
        ]),
    );
  };
  const thumb = fingers(plan.events.filter((e) => e.t <= plan.full));
  /** A tick at a time, each touch just before the tick it lands on (a step can run two: the one it went past is made then). */
  const play = async (touches: Map<number, () => Promise<void>>, until: number) => {
    for (let now = await d.tick(); now < until; now = await d.tick()) {
      for (const t of [...touches.keys()].filter((q) => q <= now + 1).sort((a, b) => a - b)) {
        if (t < now + 1) d.log(`tick ${t}'s touch is made on ${now + 1}`);
        await touches.get(t)!();
        touches.delete(t);
      }
      await d.step();
    }
  };
  const same = async (what: string) => {
    const s = await d.state<VolleyState>();
    d.log(`tick ${s.tick} after ${what}: ${s.returned} returned, ${s.full} full, domes ${s.domes.join("")}`);
    if (s.returned !== plan.said.filter((m) => m.k === "sunk" && m.own && m.t <= s.tick).length) throw new Error(`sender: the round left the plan at ${what}`);
  };
  await play(thumb, plan.open - 34);
  await d.clip("Hold, and the swing catches them", () => play(thumb, plan.blinks[0]! - 26), { place: 1 });
  await d.clip("Blink: the front one goes back", () => play(thumb, plan.down + 40), { place: 2 });
  await same("the first two");
  await play(thumb, plan.from - 30);
  await d.clip("All of one volley: a full house", () => play(thumb, plan.full + 78), { place: 4 });
  await same("the full house");
  // Everything at once, in a new round of its own.
  await d.open();
  const both = liftBoth(seed);
  d.log(`the lift on ${both.lift}, home by ${both.down}`);
  const all = fingers([...both.events, { t: both.lift, k: 2, a: SENDER_LIFT_OFF, b: 0, c: 0, d: 0 }]);
  await play(all, both.lift - 76);
  const before = (await d.state<VolleyState>()).returned;
  await d.clip("Lift, and the rest go at once", () => play(all, both.down + 40), { place: 3 });
  if ((await d.state<VolleyState>()).returned < before + 2) throw new Error("sender: the lift missed a ship");
  // On purpose, in another: held until the swing gives out.
  await d.open();
  const hold = plan.events.find((e) => e.t === plan.open)!;
  const long = new Map([[plan.open, async () => d.press(await d.world(hold.a, hold.b + ABOVE))]]);
  const snap = (() => {
    let s = volleyInit(seed, "normal");
    while (!s.moments.some((m) => m.k === "snap")) s = volleyStep(s, s.tick + 1 === hold.t ? hold : null);
    return s.tick;
  })();
  await play(long, snap - 84);
  await d.clip(
    "Hold too long and they all fall",
    async () => {
      await play(long, snap + 24);
      await d.release();
      await d.step(64);
    },
    { place: 5 },
  );
}) satisfies Play;
