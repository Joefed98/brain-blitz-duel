import { BUB_LAGOON_H, BUB_SHOOTER_LIFT, BUB_SHOOTER_X, BUB_V16_NEXT, type BubState } from "../../../src/lib/arcade/bubble";
import { reefLayout } from "../../../src/lib/arcade/bubbleReef.renderer";
import type { Play, Pt } from "../lib";

/**
 * The example's shots, found by a search over the reef (as coral-roots-oracle.ts looks at it): whether the two bubbles are
 * swapped first, and the aim in half degrees from straight up. The last two cut a root's section and drop three chests.
 */
const SHOTS: [swap: 0 | 1, aim: number][] = [[1, 2], [1, -52], [1, 27], [1, -5], [0, -64], [1, -24], [0, -20], [0, -67], [0, -17], [0, -12], [0, -77], [1, -10], [0, -89]];
/** Where the thumb starts its drag: on the open sand by the gun, clear of the line it aims. */
const FROM = { x: BUB_SHOOTER_X + 10, y: BUB_LAGOON_H - BUB_SHOOTER_LIFT + 14 };

export default (async (d) => {
  const box = (await d.page.locator("[data-game-region] [data-game-arena]").boundingBox())!;
  const at = reefLayout(box);
  const pt = (x: number, y: number): Pt => [box.x + at.x + x * at.k, box.y + at.y + y * at.k];
  const aimed = (half: number, reach: number): Pt => {
    const r = (half * Math.PI) / 360;
    return pt(FROM.x + Math.sin(r) * reach, FROM.y - Math.cos(r) * reach);
  };
  const landed = () => d.skipTo((s: BubState) => !s.flightColour, 200);
  const swap = async (after: number) => {
    await d.tap(pt(BUB_V16_NEXT.x, BUB_V16_NEXT.y), { hold: 130, after });
  };
  /** A drag up the line, swung on to it, held there so its dotted line can be read, and let go. */
  const shoot = async (half: number, read: number) => {
    const swing = half > 0 ? half - 34 : half + 34;
    await d.press(pt(FROM.x, FROM.y));
    await d.wait(200);
    await d.glide(aimed(swing, 90), 550);
    await d.glide(aimed(half, 100), 650);
    await d.wait(read);
    await d.release();
    await d.step(2);
    await landed();
  };
  const quick = async (from: number, to: number) => {
    for (const [first, half] of SHOTS.slice(from, to)) {
      if (first) await swap(30);
      await d.press(pt(FROM.x, FROM.y));
      await d.move(aimed(half, 200));
      await d.step(1);
      await d.release();
      await d.step(2);
      await landed();
    }
    await d.wait(900);
  };
  await swap(600);
  await d.clip("Drag to aim, let go to shoot", async () => {
    await d.wait(400);
    await shoot(SHOTS[0]![1], 500);
    await d.wait(1100);
  });
  await d.clip("Tap the next one to swap", async () => {
    await d.wait(500);
    await swap(900);
    await shoot(SHOTS[1]![1], 200);
    await d.wait(700);
  });
  await quick(2, 11);
  await swap(600);
  await d.clip("Pop a root and its section falls", async () => {
    await d.wait(400);
    await shoot(SHOTS[11]![1], 900);
    await d.wait(1500);
  });
  await d.clip("Drop the chests to win them", async () => {
    await d.wait(300);
    await shoot(SHOTS[12]![1], 700);
    await d.wait(1500);
  });
}) satisfies Play;
