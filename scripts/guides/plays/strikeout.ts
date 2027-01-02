import type { GuidePlay } from "../record";
import { pageBox } from "../plays-lib/kit";

/** G in DAMAGING, R shared, then DAMAGING named with four gaps left (D_M_G__G fits no other word of the app's list). */
export default (async (d, notes) => {
  const words = d.puzzle.words as string[];
  const givens = d.puzzle.givens as string[];
  const key = (letter: string) => `[data-key="${letter}"]`;
  const row = (i: number) => `[data-so-row="${i}"]`;
  const share = "[data-so-share]";
  const solve = '[data-key-action][aria-label="Solve"]';
  const shown = givens.map((g) => new Set([...g].filter((c) => c !== "_")));
  const gaps = (i: number) => [...words[i]!].filter((c) => !shown[i]!.has(c));
  const say = async (i: number, between: number, after: number) => {
    await d.tap(solve, { after: between * 1.3 });
    for (const c of gaps(i)) await d.tap(key(c), { hold: Math.min(90, between / 2), after: between });
    await d.tap(solve, { after });
  };
  const dam = words.indexOf("DAMAGING");
  const last = words.indexOf("PROMISED");
  await d.wait(600);
  for (let i = 0; i < words.length; i++) notes[`row.${i}`] = await pageBox(d, [row(i)]);
  await d.clip("control", async () => {
    await d.wait(500);
    await d.tap(row(dam), { after: 800 });
    await d.tap(key("G"), { after: 1500 });
  });
  shown[dam]!.add("G");
  await d.clip("share", async () => {
    await d.wait(400);
    await d.tap(share, { after: 750 });
    await d.tap(key("R"), { after: 950 });
    await d.tap(share, { after: 1900 });
  });
  for (const s of shown) s.add("R");
  d.log(`gaps: ${words.map((_, i) => gaps(i).join("")).join(" ")}`);
  await d.clip("solve", async () => {
    await d.wait(400);
    await say(dam, 430, 1900);
  });
  for (const i of words.keys())
    if (i !== dam && i !== last) {
      await d.tap(row(i), { after: 200 });
      await say(i, 90, 700);
    }
  // The one word left is already picked: a tap on it would open Solve.
  for (const c of ["E", "I", "O"]) {
    await d.tap(key(c), { after: 250 });
    shown[last]!.add(c);
  }
  await d.wait(900);
  await d.clip("goal", async () => {
    await d.wait(400);
    await say(last, 380, 2300);
  });
}) satisfies GuidePlay;
