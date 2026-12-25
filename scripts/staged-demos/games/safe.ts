import type { Play } from "../lib";

export default (async (d) => {
  const { combination } = d.puzzle as { combination: number[] };
  const slip = (i: number) => `[data-sc-slip="${i}"]`;
  const known = (i: number) => d.page.locator(`[data-game-region] [data-sc-slip="${i}"][data-known]`).waitFor({ timeout: 15_000 });
  const open = async (i: number, after: number) => {
    await d.tap(`${slip(i)} .sf-key`, { after: 100 });
    await known(i);
    await d.wait(after);
  };
  const arrow = (dial: number) => d.page.locator('[data-game-region] [data-sc-arrow="up"]').nth(dial);
  // ② + ④ = 4, ② − ④ = 4 apart, ① + ③ = 4: with the two printed clues, one code.
  const [sum, gap, third] = [3, 1, 4];
  await d.clip("Tap a key to open a clue", async () => {
    await d.wait(700);
    await open(sum, 1700);
  });
  await d.clip("Open clues until one code is left", async () => {
    await d.wait(500);
    await open(gap, 1500);
    await open(third, 1900);
  });
  await d.clip("Turn the dials to the code", async () => {
    await d.wait(500);
    for (let i = 0; i < combination.length; i++) {
      // Every dial starts at 0. Short taps: an arrow held 160 ms turns again.
      for (let n = combination[i]!; n > 0; n--) await d.tap(arrow(i), { hold: 50, after: n === 1 ? 480 : 330 });
    }
    const dials = ((await d.state()) as { safeDials: number[] }).safeDials;
    if (dials.join() !== combination.join()) throw new Error(`the dials stand at ${dials.join()}, not ${combination.join()}`);
    await d.wait(500);
  });
  await d.clip("Press Try to crack it", async () => {
    await d.wait(600);
    await d.tap(d.text(/^Try$/), { after: 150 });
    // The door swinging open belongs to the round's end, which a demo has none of: the right dials light instead.
    await d.light("glow", combination.map((_, i) => `[data-sc-dial="${i}"]`), 2000);
    await d.wait(2750);
  });
}) satisfies Play;
