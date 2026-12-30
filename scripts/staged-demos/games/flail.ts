import { ARCADE_INPUT_DRAG, type ArcadeInputEvent } from "../../../src/lib/arcade/engine";
import { FLAIL_START, flailGameFor, type FlailEventKind, type FlailState } from "../../../src/lib/arcade/flail";
import { FLAIL_DRAG_GAIN } from "../../../src/puzzles/flail";
import { fly, mindOf, rndOf, type Pilot } from "../../flail-bots";
import type { Play, Pt } from "../lib";

/** One of the skill table's pilots (flail-bots.ts), picked from a few thousand for a round that shows every rule early. */
const PILOT: Pilot = {
  c: 49.319020211696625, lead: 1.6996025323867798, go: 3.014914572238922, want: 80.92741817235947, keep: 83.89234125614166,
  push: 2.560088849067688, dir: 1, crowd: 0.161668860912323, look: 12, noise: 0, mines: 0, turn: 1.3426452398300173, slide: 1,
};
/** The thumb goes down here, and carries the ship no faster than this (world px a tick) nor lower than this. */
const DOWN = 226;
const PACE = 8.958904802799225;
const LOWEST = 600;
/** Where the thumb rests: well under the ship, and it moves less than the ship does, so it never covers it. */
const THUMB = { x: 195, y: 620 };

/** The pilot flies the example at a thumb's pace; the thumb makes the drags that fly the same path. */
export default (async (d) => {
  const game = flailGameFor("normal", d.puzzle.flailRev as number);
  let s: FlailState = game.init(d.puzzle.seed as number);
  while (s.tick < DOWN) s = game.step(s, null);
  const mind = mindOf(s);
  const still = rndOf(1);
  let { x, y } = FLAIL_START as { x: number; y: number };
  const path = new Map<number, [number, number]>();
  const plan: FlailState[] = [];
  const seen: { t: number; k: FlailEventKind }[] = [];
  while (!s.ended && s.tick < 1100) {
    fly(s, mind, PILOT, still);
    let to = [mind.lastX, Math.min(mind.lastY, LOWEST)] as const;
    const far = Math.hypot(to[0] - x, to[1] - y);
    if (far > PACE) to = [Math.round(x + ((to[0] - x) / far) * PACE), Math.round(y + ((to[1] - y) / far) * PACE)];
    let input: ArcadeInputEvent | null = null;
    if (to[0] !== x || to[1] !== y) {
      [x, y] = to;
      path.set(s.tick + 1, [x, y]);
      input = { t: s.tick + 1, k: ARCADE_INPUT_DRAG, a: x, b: y, c: 0, d: 0 };
    }
    s = game.step(s, input);
    plan.push(s);
    for (const e of s.events) if (e.t === s.tick) seen.push({ t: e.t, k: e.k });
  }
  const at = (k: FlailEventKind, from: number) => {
    const e = seen.find((q) => q.k === k && q.t >= from);
    if (!e) throw new Error(`flail: no ${k} after tick ${from}`);
    return e.t;
  };
  // A world px is a page px at this width, up and down as well as across.
  const rest = await d.world(THUMB.x, THUMB.y);
  const thumb = (tx: number, ty: number): Pt => [rest[0] + (tx - FLAIL_START.x) / FLAIL_DRAG_GAIN, rest[1] + (ty - FLAIL_START.y) / FLAIL_DRAG_GAIN];
  /**
   * Flies on to a tick. The ball swings another way for one drag a tick late, so the clock goes on half a frame at a time
   * (a whole one can hold two of the sim's ticks) and every drag lands on its own.
   */
  let done = 0;
  const to = async (tick: number) => {
    for (let now = await d.tick(); now < tick; now = await d.tick()) {
      if (now + 1 > done) {
        done = now + 1;
        if (done === DOWN) await d.press(thumb(FLAIL_START.x, FLAIL_START.y));
        const at = path.get(done);
        if (at) await d.move(thumb(...at));
      }
      await d.page.clock.runFor(8);
    }
  };

  const big = at("big", DOWN);
  const lit = at("relit", big);
  const cold = at("cold", lit);
  const back = at("relit", cold);
  const wreck = at("kill", back);
  d.log({ big, lit, cold, back, wreck });
  await to(DOWN - 26);
  await d.clip("Drag in circles to swing the ball", () => to(big - 48));
  await d.clip("Wreck four in one big swing", () => to(big + 100));
  await to(lit - 62);
  await d.clip("A burning ball breaks armour", () => to(lit + 80), { place: 4 });
  await to(cold - 54);
  await d.clip("Ball gone cold? Swing it back", () => to(wreck + 27), { place: 3 });
  const real = await d.state<FlailState>();
  const meant = plan.find((q) => q.tick === real.tick);
  if (!meant || meant.bx !== real.bx || meant.by !== real.by || meant.shields !== real.shields) throw new Error("flail: the round went another way than planned");
  // On purpose: the thumb stops, and so does the ball. Two shields go.
  await d.step();
  await d.clip("Stop swinging and they ram you", async () => {
    await d.skipTo((q: FlailState) => q.shields < real.shields - 1, 260);
    await d.step(30);
  }, { place: 5 });
  await d.release();
}) satisfies Play;
