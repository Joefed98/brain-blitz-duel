import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";

import { PIN_PULL_MAX } from "../../../src/lib/arcade/pinball";
import type { Pin4State } from "../../../src/lib/arcade/pinball4";
import { PLUNGER_CANCEL_PX, PLUNGER_PULL_PX } from "../../../src/lib/arcade/pinballPlungerTuning";
import type { Play } from "../lib";

/** The proof's run of the example, started this much later so the first pull can be made slowly. */
const LATER = 160;
const FLIP = 11;
const PULL = 12;
/** Where the thumbs rest: clear of the flippers, one on each half. */
const LEFT = 62;
const RIGHT = 312;
const REST_Y = 640;

export default (async (d) => {
  const wins = JSON.parse(gunzipSync(readFileSync("scripts/fixtures/pinball13-wins.json.gz")).toString()) as { normal: { seed: number; raw: string }[] };
  const raw = wins.normal.find((r) => r.seed === d.puzzle.seed)!.raw;
  const run = raw.split("|")[2]!.split(",").map((e) => {
    const [t, k, a, b, c] = e.split(":").map(Number) as [number, number, number, number, number];
    return { t: t + LATER, k, a, b, c };
  });
  const goes = run.filter((e) => e.k === PULL && e.c);
  const flips = run.filter((e) => e.k === FLIP);
  const travel = (pull: number) => PLUNGER_CANCEL_PX + ((pull - 0.5) * PLUNGER_PULL_PX) / PIN_PULL_MAX;

  /** Runs the round to exactly `tick`: the last ticks in half steps, since one long step can land a tick past. */
  const step = async (tick: number) => {
    for (let now = await d.tick(); now < tick; now = await d.tick()) await d.step(tick - now > 3 ? tick - now - 2 : 0.5);
  };
  let at = 0;
  const to = async (until: number) => {
    for (; at < flips.length && flips[at]!.t <= until; at++) {
      const e = flips[at]!;
      await step(e.t - 1);
      if (e.a) await d.press(await d.world(e.a === 1 ? LEFT : RIGHT, REST_Y));
      else await d.release();
      await step(e.t);
    }
    await step(until);
  };
  const launch = async (go: { t: number; a: number; b: number }, down: number, pull: number, settle: number) => {
    const x = go.b === 1 ? 110 : 280;
    const y = 520;
    await to(go.t - 1 - settle - pull - down);
    await d.press(await d.world(x, y));
    await d.step(down);
    for (let k = 1; k <= pull; k++) {
      await d.move(await d.world(x, y + (travel(go.a) * k) / pull));
      await d.step();
    }
    await step(go.t - 1);
    await d.release();
    await step(go.t);
  };
  const check = async (what: string, ok: (s: Pin4State) => boolean) => {
    const s = await d.state<Pin4State>();
    d.log(what, `tick ${s.tick} skills ${s.skills} lit ${s.call!.lit} called ${s.call!.called} combos ${s.call!.lr + s.call!.rl}`);
    if (!ok(s)) throw new Error(`off the plan: ${what}`);
  };

  await step(56);
  await d.clip("Pull down, then let go", async () => {
    await launch(goes[0]!, 20, 80, 30);
    await to(goes[0]!.t + 26);
  });
  await d.clip("Match the flashing letter", () => to(goes[0]!.t + 175));
  await check("the letter", (s) => s.skills === 1);
  await to(330 + LATER);
  await d.clip("Hold a side to flip", () => to(492 + LATER));
  await d.clip("Make the ramp with a green lamp", () => to(676 + LATER));
  await check("the first ramp", (s) => s.call!.called === 1);
  await to(goes[1]!.t - 40);
  await launch(goes[1]!, 2, 12, 2);
  await to(1120 + LATER);
  await d.clip("Then make the other in time", () => to(1310 + LATER));
  await check("the other ramp", (s) => s.call!.called === 2 && s.call!.rl === 1);
}) satisfies Play;
