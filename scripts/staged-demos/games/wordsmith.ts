import type { Play } from "../lib";

/** The example's ring: E F G Y T H C L I round the N. */
export default (async (d) => {
  const letters = d.puzzle.letters as string[];
  const enter = d.text(/^Enter$/);
  const spell = async (word: string, after: number) => {
    for (const letter of word) await d.tap(`[data-wordsmith-tile="${letters.indexOf(letter)}"]`, { hold: Math.min(80, after), after });
  };
  const bank = async (word: string) => {
    await spell(word, 60);
    await d.tap(enter, { hold: 40, after: 1100 });
  };
  await d.wait(500);
  await d.clip("Use the centre letter, then Enter", async () => {
    await d.wait(800);
    await spell("NIGHT", 430);
    await d.wait(400);
    await d.tap(enter, { after: 1400 });
  });
  await d.clip("No centre letter, no word", async () => {
    await d.wait(200);
    await spell("GIFT", 300);
    await d.wait(200);
    await d.tap(enter, { after: 1300 });
  });
  await d.wait(1200);
  // A refused word stays in the box. LINT is the T's second use; THEN takes its last.
  await d.tap(d.text(/^Clear$/), { after: 400 });
  await bank("LINT");
  await d.clip("Three uses, then it goes dark", async () => {
    await d.wait(700);
    await spell("THEN", 430);
    await d.wait(600);
    await d.tap(enter, { after: 1500 });
  });
  await d.open();
  await d.wait(500);
  await bank("TINY");
  await d.clip("Use every tile to refill them all", async () => {
    await d.wait(700);
    await spell("FETCHINGLY", 270);
    await d.wait(400);
    await d.tap(enter, { after: 1900 });
  });
}) satisfies Play;
