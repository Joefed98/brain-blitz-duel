import type { Play, Pt } from "../lib";
import {
  replaySprint,
  SPRINT_AIR_MS,
  SPRINT_STUMBLE_MS,
  SPRINT_TICK_MS,
  type SprintInput,
  type SprintPuzzleData,
} from "../../../src/lib/duel/sprint";

/**
 * A whole race on the round clock. One same-foot stumble, then the
 * runner recovers, takes a step and jumps without lifting that thumb.
 * No reading React internals or measuring a particular machine's lag.
 */
export default (async (d) => {
  const p = d.puzzle as unknown as SprintPuzzleData;
  const pads = (await d.page.locator("[data-game-region] .sprint-pads").boundingBox())!;
  const now = async () =>
    Math.round(await d.page.evaluate<number>("Date.now() - window.__sd.props().phaseStartedAt"));
  const until = async (t: number) => {
    const ms = t - (await now());
    if (ms > 0) await d.wait(ms);
  };
  const beat = 215;
  const log: SprintInput[] = [];
  const aim = (to: number, t: number) => {
    const tick = p.goMs + Math.floor((t - p.goMs) / SPRINT_TICK_MS) * SPRINT_TICK_MS;
    const r = replaySprint(p, log, tick);
    return r.end.v ? tick + Math.round(((to - r.distanceMm) * 1000) / r.end.v) : Infinity;
  };
  let time = Math.max(p.goMs + 185, (await now()) + 100);
  let foot: "L" | "R" = "L";
  const step = (trip = false) => {
    if (trip) foot = foot === "L" ? "R" : "L";
    log.push({ k: foot, t: time });
    foot = foot === "L" ? "R" : "L";
    time += trip ? SPRINT_STUMBLE_MS + 55 : beat;
  };
  const off: number[] = [];
  for (const [k, h] of p.hurdles.entries()) {
    if (k === 3) {
      step();
      step(true);
    }
    const to = h - (p.zoneNearMm + p.zoneFarMm) / 2;
    for (let n = 0; n < 25; n++) {
      const t = aim(to, time);
      if (t - time <= beat) {
        log.push({ k: "J", t: Math.max(time, t) });
        off.push(log.length);
        time = log.at(-1)!.t + SPRINT_AIR_MS + 45;
        break;
      }
      step();
    }
  }
  while (aim(99400, time) > time + beat && time < 20000) step();
  log.push({ k: "D", t: Math.max(time, aim(99400, time)) });
  const expected = replaySprint(p, log);
  if (expected.stumbles !== 1 || expected.knocks || expected.dip?.savedMs !== 500)
    throw Error("No demonstration line through this course");
  let i = 0,
    plants = 0;
  const run = async (end: number, combine = false) => {
    while (i < end) {
      const input = log[i++]!;
      const next = log[i];
      const x = pads.x + pads.width * (input.k === "R" ? 0.76 : 0.24),
        y = pads.y + pads.height * 0.69;
      const start: Pt = [x, y];
      await until(input.t);
      await d.press(start);
      if (combine && next?.k === "J" && next.t - input.t > 130) {
        await until(next.t);
        plants++;
        i++;
      } else if (input.k !== "J" && input.k !== "D") {
        await d.wait(45);
        await d.release();
        continue;
      } else await d.wait(16);
      for (const px of [35, 68, 102, 120]) {
        await d.move([x, y + (input.k === "D" ? px : -px)]);
        await d.wait(18);
      }
      await d.release();
    }
  };
  await d.clip("Tap left, right, left", () => run(off[0]! - 1));
  await d.clip("Swipe up on gold", () => run(off[2]!));
  await d.clip("Same side twice? You stumble", () => run(off[4]!));
  await d.clip("Hold a step, then swipe up", () => run(off[7]!, true));
  await d.clip("Land on either foot", () => run(off.at(-1)!));
  await d.clip("Dip in the last metre", async () => {
    await run(log.length);
    await d.wait(2100);
  });
  const saved = await d.page.evaluate<string>(
    'window.__stagedModules["/src/lib/duel/stageState.ts"].captureStageState(window.__sd.props().stateKey)',
  );
  const actual = JSON.parse(saved).sprintSteps as SprintInput[];
  const r = replaySprint(p, actual);
  d.log(
    `race ${r.raceMs} ms, ${r.cleared} clean, ${plants} plants, ${r.stumbles} stumbles, dip ${r.dip?.savedMs} ms`,
  );
  if (
    !plants ||
    r.stumbles !== 1 ||
    r.mistimed ||
    r.knocks ||
    r.badDips ||
    r.dip?.savedMs !== 500 ||
    r.raceMs === null
  )
    throw Error("The recorded race left the planned line");
}) satisfies Play;
