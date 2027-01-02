import {
  ST_FAN,
  ST_GATE,
  ST_WALL,
  stBest,
  stCuts,
  stRoad,
  type StState,
} from "../../../src/lib/arcade/stampede";
import { STAMPEDE_LEVELS } from "../../../src/lib/arcade/stampedeLevels";
import { ST_DRAG_GAIN } from "../../../src/puzzles/stampede";
import type { Play, Pt } from "../lib";

/** The thumb steers from here (the arena's own units), clear under the men and their number. */
const THUMB_Y = 715;
const MIDDLE = 195;

/** The first stretch of road of the example, steered by hand; each split is asked of the sim's own best (stBest). */
export default (async (d) => {
  const road = stRoad(d.puzzle.seed as number, "normal");
  const speed = STAMPEDE_LEVELS.normal.speed;
  let at = 0;
  const thumb = (a: number): Promise<Pt> => d.world(MIDDLE + a / ST_DRAG_GAIN, THUMB_Y);
  const till = async (tick: number) => {
    for (let t = await d.tick(); t < tick; t = await d.tick()) await d.step();
  };
  const press = async () => d.press(await thumb(at));
  /** Slides the squad to `a`, starting on tick `from`, over `ticks`. */
  const slide = async (from: number, a: number, ticks: number) => {
    await till(from);
    await d.glide(await thumb(a), (ticks * 1000) / 60);
    at = a;
  };
  /** Where the next row of gates splits this squad best. */
  const best = async (): Promise<number> => {
    const s = await d.state<StState>();
    const row = road.rows.slice(s.ri).find((r) => r.t === ST_GATE)!;
    const spot = stBest(s.n, row.gates!, stCuts(row, Math.ceil(row.z / speed)));
    d.log(`tick ${s.tick}: ${s.n} men, ${JSON.stringify(row.gates)} best ${spot.v} at ${spot.x}`);
    return spot.x;
  };
  const say = async () => {
    const s = await d.state<StState>();
    d.log(
      `tick ${s.tick}: ${s.n} men, x ${Math.round(s.x / 256)}, fan ${s.f}/${ST_FAN}, split ${s.gate?.split.join("/")} left ${s.gate?.out} of ${s.gate?.best}`,
    );
  };

  // Out to the wrong side first, then over to the split: the numbers on the gates change as the thumb goes.
  await till(24);
  await d.clip("Drag to split them at the gates", async () => {
    await till(42);
    await press();
    await slide(50, -42, 26);
    await slide(98, await best(), 34);
    await till(206);
    await say();
  });
  await slide(208, -40, 20);
  await till(244);
  await d.clip("Fill the max, split off the rest", async () => {
    await slide(246, await best(), 20);
    await slide(286, -66, 26);
    await slide(362, await best(), 28);
    await till(424);
    await say();
  });
  await d.clip("Lift to gather men, hold to dodge", async () => {
    await till(432);
    await d.release();
    await till(481);
    await say();
    await press();
    await slide(483, 50, 20);
    await till(556);
    await say();
  });
  const wall = Math.round(road.rows.find((r) => r.t === ST_WALL)!.z / speed);
  await slide(556, await best(), 9);
  await till(572);
  await d.release();
  await till(648);
  await press();
  await slide(650, 24, 16);
  await slide(684, await best(), 26);
  await slide(731, -72, 14);
  await till(wall - 112);
  await say();
  await d.clip("Bring enough men to clear the wall", async () => {
    await till(wall + 112);
    await say();
  });
  await d.release();

  // On purpose, in a round of its own: the whole crowd at the gate that only takes a few.
  await d.open();
  at = 0;
  await till(34);
  await press();
  await slide(98, await best(), 34);
  await slide(208, -40, 20);
  await slide(246, await best(), 20);
  await slide(286, 4, 20);
  await slide(312, await best(), 10);
  await till(336);
  await d.clip("Men over the max are lost", async () => {
    await slide(356, -54, 28);
    await till(488);
    await say();
  });
  await d.release();
}) satisfies Play;
