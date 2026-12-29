import { whackGameFor, type WhackState } from "../../../src/lib/arcade/whack";
import { fairLayout } from "../../../src/lib/arcade/whackFair.renderer";
import type { Play } from "../lib";

/** The example's schedule is fixed; a tap lands on the pop (by its place in it) that tick, about 0.4 s after it comes up. */
export default (async (d) => {
  const { schedule } = whackGameFor(d.puzzle.whackRev, null).init(d.puzzle.seed) as WhackState;
  const box = (await d.page.locator("[data-game-region] [data-game-arena] .puzzle-board").boundingBox())!;
  const lawn = fairLayout(box.width, box.height, 3, 4);
  const taps: [tick: number, pop: number][] = [
    [117, 1], [149, 2], [195, 3], [238, 4], [284, 5], // the gold hats
    [367, 7], // gold again, between reds left alone
    [601, 13], [664, 14], [722, 16], // the last gold; the red that waited for the change at 646; the next red
    [992, 23], [1046, 24], [1098, 26], // reds, a hedgehog (1036) beside the second
  ];
  const at = new Map(
    taps.flatMap(([tick, pop]) => {
      const h = lawn.holes[schedule.hole[pop]!]!;
      return [
        [tick, () => d.press([box.x + h.x, box.y + h.top + (h.bottom - h.top) * 0.55])],
        [tick + 5, () => d.release()],
      ] as [number, () => Promise<void>][];
    }),
  );
  const to = (tick: number) => d.follow(at, tick);
  await to(87);
  await d.clip("Bonk the hat under Now", () => to(318));
  await d.clip("Leave the other hat", () => to(486));
  await to(508);
  await d.clip("Next hat? Wait for the change", () => to(752));
  await to(940);
  await d.clip("Never tap a hedgehog", () => to(1150));
}) satisfies Play;
