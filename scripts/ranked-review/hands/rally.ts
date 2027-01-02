import type { Hand } from "../hands";
/** Rally: the paddle goes to the finger. */
export default async (h: Hand) => {
  const where = async (to: number) => { const s = (await h.read()).state; h.note(`   finger at ${Math.round(to * 420)} of 420, paddle at ${s?.paddleX}`); };
  await h.try("drag the paddle left to right over 0.4 s", null, () => h.drag([[0.5, 0.85], [0.8, 0.85]], 400)); await where(0.8);
  await h.try("a quick dab on the left", null, () => h.tap(0.2, 0.85, 40)); await where(0.2);
  await h.try("a flick right (0.1 s)", null, () => h.drag([[0.2, 0.85], [0.75, 0.85]], 100)); await where(0.75);
  await h.try("two dabs, left then right", null, async () => { await h.tap(0.3, 0.85, 40); await h.wait(60); await h.tap(0.6, 0.85, 40); }); await where(0.6);
  await h.try("a crooked drag up the court", null, () => h.drag([[0.5, 0.9], [0.4, 0.5], [0.55, 0.3]], 300)); await where(0.55);
  await h.try("to the very edge", null, () => h.drag([[0.5, 0.85], [0.99, 0.85]], 200)); await where(0.99);
};
