import { hmCard, hmTotal, type HmState } from "../../../src/lib/arcade/hitme";
import type { Play, Pt } from "../lib";

/** Ticks a flick takes, thumb down to thumb up. */
const FLICK = 24;

/**
 * Hit Me, hitRev 2. The example's shoe opens 9, four tens, an ace, 9, 2, 9, 6, 10: held back until ships are well down every lane,
 * one hand after another shows each rule on ships you can see. The ace comes before the 2 and the 9, so the two-card 21 is
 * played first and shown after the plain one.
 */
export default (async (d) => {
  const deck: Pt = await d.world(195, 652);
  const tray = (lane: number, y: number) => d.world(97.5 * lane + 48.75, y);
  /** One card to a gun: the thumb lets go over the tray's cards, clear of its total. */
  const flick = async (lane: number, makes: number) => {
    const to = await tray(lane, 528);
    await d.press(deck);
    await d.step(4);
    for (let i = 1; i <= FLICK; i++) {
      const f = i / FLICK;
      const e = f * f * (3 - 2 * f);
      await d.move([deck[0] + (to[0] - deck[0]) * e, deck[1] + (to[1] - deck[1]) * e]);
      await d.step();
    }
    const s = await d.state<HmState>();
    const total = hmTotal([...s.hands[lane]!, hmCard(s, s.at)]);
    if (total !== makes) throw new Error(`hitme: the card makes ${total} there, not ${makes}`);
    await d.release();
  };
  await d.step(520 - (await d.tick()));

  await d.clip("Flick each card up to a gun", async () => {
    await d.step(30);
    await flick(0, 9);
    await d.step(34);
    await flick(2, 10);
    await d.step(34);
    await flick(3, 10);
    await d.step(40);
  });
  await flick(1, 10);
  await d.step(20);
  await flick(0, 19);
  await d.step(20);
  await d.clip("An ace and a ten fire all four", async () => {
    await d.step(34);
    await flick(2, 21);
    await d.step(125);
  }, { place: 2.5 });
  await flick(2, 9);
  await d.step(20);
  await d.clip("Make 21 to clear the whole lane", async () => {
    await d.step(30);
    await flick(1, 12);
    await d.step(44);
    await flick(1, 21);
    await d.step(115);
  }, { place: 2 });
  await flick(3, 16);
  await d.step(20);
  await d.clip("From 12, tap a gun to fire early", async () => {
    await d.step(44);
    await d.press(await tray(3, 528));
    await d.step(8);
    await d.release();
    await d.step(100);
  }, { place: 4 });
  // On purpose: a ten onto 19.
  await d.clip("Go over 21 and that gun jams", async () => {
    await d.step(24);
    await flick(0, 29);
    await d.step(190);
  }, { place: 5 });
}) satisfies Play;
