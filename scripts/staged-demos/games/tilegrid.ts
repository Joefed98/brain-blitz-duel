import type { Driver, Play } from "../lib";

/**
 * After a cut the stage asks about every word on the board again: the replies it had in play stand first in the clip's
 * list, so its own come in their turn.
 */
async function askedAgain(d: Driver, runs: string[]): Promise<void> {
  const heard = (d as unknown as { words: { word: string }[] }).words;
  const reply = (word: string) => heard.findLast((r) => r?.word?.toUpperCase() === word);
  // The server's own replies: a busy machine may still be waiting for the last of them.
  for (let i = 0; runs.some((word) => !reply(word)); i++) {
    if (i > 100) throw new Error(`no reply yet for ${runs.filter((word) => !reply(word)).join(", ")}`);
    await d.page.waitForTimeout(200);
  }
  heard.push(...runs.map((word) => ({ ...reply(word)! })));
}

export default (async (d) => {
  const tray = d.puzzle.tray as string[];
  const loose = (tile: number) => `[data-tg-loose="${tile}"]`;
  const cell = (i: number) => `[data-tg-cell="${i}"]`;
  const tile = (letter: string, nth = 0) => tray.flatMap((l, i) => (l === letter ? [i] : []))[nth]!;
  await d.wait(600);
  await d.clip("Tap a tile, then a square", async () => {
    await d.wait(700);
    for (const [letter, at] of [["A", 16], ["R", 17], ["C", 18]] as const) {
      await d.tap(loose(tile(letter)), { after: 480 });
      await d.tap(cell(at), { after: 600 });
    }
    await d.wait(900);
  });
  await d.clip("Two words meet on each cross", async () => {
    await d.wait(300);
    await d.drag([loose(tile("A", 1)), cell(10)], 800, { hold: 120, end: 120, after: 450 });
    await d.drag([loose(tile("E")), cell(24)], 800, { hold: 120, end: 120, after: 1700 });
  });
  await d.clip("Coral is not a word. Move it", async () => {
    await d.wait(200);
    await d.drag([loose(tile("V")), cell(15)], 800, { hold: 120, end: 120, after: 1400 });
    await d.tap(cell(15), { hold: 70, after: 110 });
    await d.tap(cell(15), { hold: 70, after: 1300 });
  });
  // The dealt crossword but for its first S.
  await d.tap(d.text(/^Clear$/), { after: 300 });
  const grid = d.puzzle.solution as string[];
  const used = new Map<string, number>();
  for (const [at, letter] of grid.entries()) {
    if (!letter || at === 14) continue;
    const nth = used.get(letter) ?? 0;
    used.set(letter, nth + 1);
    await d.tap(loose(tile(letter, nth)), { hold: 30, after: 50 });
    await d.tap(cell(at), { hold: 30, after: 50 });
  }
  await d.wait(1200);
  await d.clip("All down and joined? Tap Done", async () => {
    await askedAgain(d, ["EARCH", "LARVAE", "SHOOT"]);
    await d.wait(1000);
    await d.tap(loose(tile("S", used.get("S"))), { after: 600 });
    await d.tap(cell(14), { after: 1400 });
    await d.tap(d.text(/^Done$/), { after: 1500 });
  });
}) satisfies Play;
