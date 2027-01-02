import type { GuidePlay } from "../record";

type Box = [number, number, number, number];

/** Two cards in a row with nothing in its own colour (13 and 14): a tap late enough in each to follow the crossing out. */
export default (async (d, notes) => {
  const { cards, answers } = d.puzzle as { cards: { items: { o: number; c: number }[] }[]; answers: number[] };
  const o = (await d.page.locator("[data-game-region]").last().boundingBox())!;
  const boxes: Box[] = [];
  for (let i = 0; i < 5; i++) {
    const b = (await d.page.locator(`[data-game-region] [data-tc-token="${i}"]`).boundingBox())!;
    const side = Math.min(b.width, b.height);
    boxes.push([b.x + (b.width - side) / 2, b.y + (b.height - side) / 2, side, side]);
  }
  boxes.forEach(([x, y, w, h], i) => void (notes[`token${i}`] = [x - o.x, y - o.y, w, h].map(Math.round)));
  const face = (k: number) => d.page.waitForSelector(`[data-tc-card="${k}"][data-tc-face="up"]`, { timeout: 8_000 });
  const tap = async (i: number, after: number) => {
    const [x, y, w, h] = boxes[i]!;
    await d.tap([x + w / 2, y + h / 2], { hold: 90, after });
  };
  const [one, two] = [13, 14];
  for (let k = 0; k < one; k++) {
    await face(k);
    await d.wait(330);
    await tap(answers[k]!, 0);
  }
  for (const k of [one, two]) {
    // Each picture's shape and its colour are two objects; the four are four different ones, and the answer is the fifth.
    const out = cards[k]!.items.flatMap((x) => [x.o, x.c]);
    if (new Set(out).size !== 4 || out.includes(answers[k]!)) throw new Error(`card ${k} does not leave one`);
    notes[`card${k}`] = cards[k]!.items;
  }
  await d.clip("left", async () => {
    const from = Date.now();
    const at: number[] = [];
    for (const k of [one, two]) {
      await face(k);
      at.push(Date.now() - from);
      await d.wait(1_850);
      await tap(answers[k]!, 0);
    }
    if (at[0]! > 900) throw new Error(`card ${one} came ${at[0]} ms late: record it again`);
    notes.faces = at;
    await d.wait(500);
  });
}) satisfies GuidePlay;
