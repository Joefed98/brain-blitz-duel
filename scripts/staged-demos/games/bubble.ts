import { BUB_LAGOON_H, BUB_SHOOTER_LIFT, BUB_SHOOTER_X, BUB_V16_NEXT, type BubState } from "../../../src/lib/arcade/bubble";
import { reefLayout, reefSeatAt } from "../../../src/lib/arcade/bubbleReef.renderer";
import type { Play, Pt } from "../lib";

/**
 * The example's shots, found by a search over the reef (as coral-shots-oracle.ts looks at it): the aim in half degrees from
 * straight up, the seat whose earned shot is fired (0 none), and whether the two bubbles are swapped first. The second drops 15 and two chests, so it fills the Mine's
 * seat and the Torpedo's; the last cuts a root and the cluster swings into its neighbour, where three more meet and pop.
 */
const SHOTS: [aim: number, seat: 0 | 2 | 3, swap?: true][] = [[13, 0], [16, 0], [70, 0], [-25, 3], [1, 0, true], [-104, 0, true], [34, 2]];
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
  // Down, and any cluster it swung at rest again.
  const landed = () => d.skipTo((s: BubState) => !s.flightColour && !s.busy, 300);
  const load = async (seat: 2 | 3, after: number) => {
    const at = reefSeatAt(seat);
    await d.tap(pt(at.x, at.y), { hold: 130, after });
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
    for (const [half, , swap] of SHOTS.slice(from, to)) {
      if (swap) await d.tap(pt(BUB_V16_NEXT.x, BUB_V16_NEXT.y), { hold: 130, after: 30 });
      await d.press(pt(FROM.x, FROM.y));
      await d.move(aimed(half, 200));
      await d.step(1);
      await d.release();
      await d.step(2);
      await landed();
    }
    await d.wait(900);
  };
  await d.clip("Drag to aim, let go to shoot", async () => {
    await d.wait(400);
    await shoot(SHOTS[0]![0], 500);
    await d.wait(900);
  });
  await d.clip("Big drops and chests fill a seat", async () => {
    await d.wait(300);
    await shoot(SHOTS[1]![0], 800);
    await d.wait(1600);
  });
  await quick(2, 3);
  await d.clip("Tap a full seat to load its shot", async () => {
    await d.wait(500);
    await load(3, 800);
    await shoot(SHOTS[3]![0], 600);
    await d.wait(1100);
  });
  await quick(4, 6);
  await load(2, 700);
  await d.clip("Cut one root and the rest swings", async () => {
    await d.wait(300);
    await shoot(SHOTS[6]![0], 1000);
    await d.wait(1500);
  });
}) satisfies Play;
