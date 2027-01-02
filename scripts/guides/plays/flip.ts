import { flipRaceGame } from "../../../src/lib/arcade/flipRace";
import { frLevelOf } from "../../../src/lib/arcade/flipRaceLevels";
import { frPoint, frWay } from "../../../src/lib/arcade/flipRaceView";
import { bestRun } from "../../flip-race/best";
import type { GuidePlay } from "../record";
import { SimRun } from "../plays-lib/simrun";

/** The example cave's proved best run, home, in the sim alone, with the thumb that would make it (the demo stops before the end). */
export default (async (d) => {
  const { seed, level } = d.puzzle as { seed: number; level?: string };
  const lv = frLevelOf(level);
  const o = (await d.page.locator("[data-game-region]").last().boundingBox())!;
  const box = (await d.page.locator("[data-game-region] [data-flip-cave]").boundingBox())!;
  const way = frWay(box);
  /** On the near half of a surface, as the demo's thumb. */
  const at = (lane: number): [number, number] => {
    const p = frPoint(way, lane, 1.5, lane % 3 === 1 ? 0.35 : 0.3);
    return [(box.x - o.x + Math.max(26, Math.min(box.width - 26, p.x))) / o.width, (box.y - o.y + Math.max(30, Math.min(box.height - 30, p.y))) / o.height];
  };
  await d.clip("start", () => d.step(2));
  return (log) => {
    log.clips.splice(0);
    log.runs!.splice(0, log.runs!.length, "");
    const plan = new Map(bestRun(lv, seed).map((e) => [e.t, e]));
    const game = flipRaceGame(lv, 0);
    const run = new SimRun(game.init(seed), [], game as never, 0);
    let lane = 0;
    run.start("best");
    while (!game.isOver(run.s)) {
      const e = plan.get(run.s.tick + 1) ?? null;
      run.step(e);
      if (!e) continue;
      if (e.b) lane = e.a;
      run.touch(e.b ? 0 : 2, ...at(lane));
    }
    run.end();
    if (!run.s.done || run.s.hits) throw new Error(`the run is not home and clean: ${run.s.done}, ${run.s.hits}`);
    run.into(log, seed);
  };
}) satisfies GuidePlay;
