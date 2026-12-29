import type { Play } from "../lib";

/** Played straight through on the example's own letters (O U L N D O R E A…): a letter lands every 2.4 s. */
export default (async (d) => {
  const pool = (letter: string) => d.page.locator("[data-game-region] [data-thief-pool] button:not([data-used])").filter({ hasText: new RegExp(`^${letter}$`) }).first();
  const mine = (pos: number) => `[data-thief-tile="word-0-${pos}"]`;
  const bank = '[data-thief-word][role="button"]';
  const enter = "[data-thief-enter]";
  /** The round's own clock, ms. */
  const now = () => d.page.evaluate(() => Date.now() - (window as never as { __sd: { props(): { phaseStartedAt: number } } }).__sd.props().phaseStartedAt);
  const until = async (ms: number) => {
    const left = ms - (await now());
    if (left > 0) await d.wait(left);
  };
  const BEAT = 2400;
  const HOLD = 90;
  /**
   * Waits until a tap falls clear of the letters' beats (13.5, 15.9, 18.3 s…): `since` ms after the last one, at least 330 ms
   * before the next. A tap on a loose letter, and Enter, also wait until the last letter to land is really on the board:
   * each landing may wrap the row or centre it again, and Enter's reply must not cross a letter's.
   */
  const clear = async (since: number, landed: boolean) => {
    for (let i = 0; i < 200; i++) {
      const t = await now();
      const past = (t - 13_500) % BEAT;
      const newest = Math.floor((t - 13_500) / BEAT) + 5;
      if (past < since) await d.wait(since - past);
      else if (past + HOLD + 330 > BEAT) await d.wait(BEAT - past + since);
      else if (landed && !(await d.page.locator(`[data-game-region] [data-thief-pool] [data-thief-tile="pool-${newest}"]`).count())) await d.wait(250);
      else return;
    }
    throw new Error("the letters stopped");
  };
  /** A word's tile, the word itself, Clear. */
  const tap = async (target: Parameters<typeof d.tap>[0], after: number) => {
    await clear(380, false);
    await d.tap(target, { hold: HOLD, after });
  };
  const take = async (letter: string, after: number) => {
    await clear(750, true);
    await d.tap(pool(letter), { hold: HOLD, after });
  };
  const send = async (after: number) => {
    await clear(900, true);
    await d.tap(enter, { hold: HOLD, after });
  };
  // The first six letters are O U L N D O: O, L and D are all taken before the seventh, at 15.9 s.
  await until(13_750);
  await clear(250, true);
  await d.clip("Tap letters, then Enter", async () => {
    // The demo's stage asks for the letters so far as it opens: the last reply it had in play stands first.
    const heard = (d as unknown as { moves: unknown[] }).moves;
    heard.push(heard[heard.length - 1]);
    await d.wait(550);
    await take("O", 290);
    await take("L", 290);
    await take("D", 400);
    await send(1500);
  });
  await d.clip("Tap a word to grow it", async () => {
    await d.wait(300);
    await tap(bank, 420);
    await tap(mine(1), 300);
    await tap(mine(0), 300);
    await until(20_710); // the A lands
    await take("A", 350);
    await tap(mine(2), 450);
    await send(1100);
  });
  await d.clip("Adding only at the end fails", async () => {
    await tap(bank, 450);
    for (const pos of [0, 1, 2, 3]) await tap(mine(pos), 170);
    await take("E", 300);
    await take("R", 1500);
    await tap(d.text(/^Clear$/), 400);
  });
  await d.clip("Mix the letters for more points", async () => {
    await tap(bank, 450);
    await take("R", 300);
    await take("E", 300);
    for (const pos of [0, 1, 2, 3]) await tap(mine(pos), 260);
    await d.wait(250);
    await send(1600);
  });
}) satisfies Play;
