import type { Play } from "../lib";

type Box = [number, number, number, number];

/** Revision 3. Cards at indices 1 and 2 match, 4 and 7 require exclusion, 8 is lost. A card stays 2.4 s, so every wait is on its face. */
export default (async (d) => {
  const { cards, answers } = d.puzzle as { cards: { items: { o: number; c: number }[] }[]; answers: number[] };
  const boxes: Box[] = [];
  for (let i = 0; i < 5; i++) {
    const b = (await d.page.locator(`[data-game-region] [data-tc-token="${i}"]`).boundingBox())!;
    // The disc itself: its button is a thumb's area, taller than it.
    const side = Math.min(b.width, b.height);
    boxes.push([b.x + (b.width - side) / 2, b.y + (b.height - side) / 2, side, side]);
  }
  const box = (i: number) => ({ box: boxes[i]! });
  const face = async (k: number) => {
    // Advance on the same clock as the recorder, including a stepped page.
    const card = d.page.locator(`[data-tc-card="${k}"][data-tc-face="up"]`);
    for (let ms = 0; ms < 8_000; ms += 50) {
      if (await card.isVisible()) return;
      await d.wait(50);
    }
    throw new Error(`No face on card ${k + 1}`);
  };
  const tap = async (o: number, after: number) => {
    const [x, y, w, h] = boxes[o]!;
    await d.tap([x + w / 2, y + h / 2], { hold: 90, after });
  };
  /** Off the demo: right answers until card `k` has just been dealt. */
  let card = 0;
  const skipTo = async (k: number) => {
    for (; card < k; card++) {
      await face(card);
      await d.wait(330);
      await tap(answers[card]!, 0);
    }
  };
  const lit = { round: true } as const;
  await d.clip("Each object has a true colour", async () => {
    for (let i = 0; i < 5; i++) await d.light("glow", [box(i)], 700, { ...lit, delay: 100 + i * 540 });
    await d.wait(3_000);
  });
  // The first card may have run out meanwhile (it is not part of the demo): then the second is on its way.
  if (await d.page.$(`[data-tc-card="0"][data-tc-face="up"]`)) await tap(answers[0]!, 0);
  card = 1;
  await d.clip("Shape and colour match? Tap it", async () => {
    for (; card < 3; card++) {
      await face(card);
      await d.light("glow", [box(answers[card]!)], 1_250, { ...lit, delay: 450 });
      await d.wait(1_250);
      await tap(answers[card]!, 0);
    }
    await d.wait(170);
  });
  for (const k of [4, 7]) {
    await skipTo(k);
    await d.clip("No match? Both must be missing", async () => {
      await face(k);
      // Dimmed: all but the one the card shows neither by shape nor by colour.
      await d.light("dim", [box(answers[k]!), { box: await cardBox() }], 1_250, { delay: 550 });
      await d.wait(1_450);
      await tap(answers[k]!, 0);
      card++;
      await d.wait(200);
    });
  }
  await skipTo(8);
  await d.clip("A wrong tap loses the card", async () => {
    await face(8);
    await d.wait(1_300);
    await tap(cards[8]!.items.find((x) => x.o !== answers[8])!.o, 0);
    await d.wait(2_400);
  });
  async function cardBox(): Promise<Box> {
    const b = (await d.page.locator("[data-game-region] .tcl-play").boundingBox())!;
    return [b.x, b.y, b.width, Math.max(10, Math.min(...boxes.map((x) => x[1])) - b.y - 14)];
  }
}) satisfies Play;
