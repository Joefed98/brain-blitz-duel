import type { GuidePlay } from "../record";
import { pageBox } from "../plays-lib/kit";

/** NIGHT, LENGTHY and FETCHINGLY straight on in one round; then a second round ended by THING, the last two points. */
export default (async (d, notes) => {
  const letters = d.puzzle.letters as string[];
  const tile = (letter: string) => `[data-wordsmith-tile="${letters.indexOf(letter)}"]`;
  const enter = d.text(/^Enter$/);
  const spell = async (word: string, after: number) => {
    for (const letter of word) await d.tap(tile(letter), { hold: Math.min(80, after), after });
  };
  const worth = (word: string) => (d.puzzle.words as { word: string; points: number }[]).find((w) => w.word === word)!.points;
  d.log(["NIGHT", "LENGTHY", "FETCHINGLY", "THING"].map((w) => `${w} ${worth(w)}`).join(", "), `target ${d.puzzle.target}`);
  await d.wait(600);
  for (const l of letters) notes[`tile.${l}`] = await pageBox(d, [tile(l)]);
  await d.clip("control", async () => {
    await d.wait(500);
    await spell("NIGHT", 330);
    await d.wait(300);
    await d.tap(enter, { after: 1100 });
  });
  await d.clip("long", async () => {
    await d.wait(300);
    await spell("LENGTHY", 260);
    await d.wait(500);
    await d.tap(enter, { after: 1100 });
  });
  await d.clip("every", async () => {
    await d.wait(300);
    await spell("FETCH", 200);
    await spell("INGLY", 200);
    await d.wait(500);
    await d.tap(enter, { after: 1900 });
  });
  await d.open();
  await d.wait(500);
  await spell("FETCHINGLY", 50);
  await d.tap(enter, { hold: 40, after: 2200 });
  await d.clip("goal", async () => {
    await d.wait(400);
    await spell("THING", 260);
    await d.wait(250);
    await d.tap(enter, { after: 2100 });
  });
}) satisfies GuidePlay;
