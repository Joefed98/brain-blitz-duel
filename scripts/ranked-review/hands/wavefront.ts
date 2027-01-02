import type { Hand } from "../hands";
/** Wavefront: a is the ship's place, c 1 a hold begun, c 2 let go. */
export default async (h: Hand) => {
  const where = async (to: number) => { const s = (await h.read()).state; h.note(`   finger at ${Math.round(to * 390)} of 390, ship at ${s?.shipX}`); };
  await h.try("drag right over 0.4 s", null, () => h.drag([[0.5, 0.85], [0.8, 0.85]], 400)); await where(0.8);
  await h.try("a finger put down far from the ship (200 px left)", null, () => h.tap(0.25, 0.85, 300)); await where(0.25);
  await h.try("a flick right (0.1 s)", null, () => h.drag([[0.3, 0.85], [0.7, 0.85]], 100)); await where(0.7);
  await h.try("hold 1.1 s and lift: the heavy blast", null, () => h.tap(0.7, 0.85, 1100));
  await h.try("lift and touch again at once (60 ms)", null, async () => { await h.tap(0.5, 0.85, 200); await h.wait(60); await h.tap(0.5, 0.85, 200); });
  await h.try("to the edge", null, () => h.drag([[0.5, 0.85], [0.99, 0.85]], 200)); await where(0.99);
  await h.try("a drag begun in the middle of the screen (60% down)", null, () => h.drag([[0.3, 0.6], [0.6, 0.6]], 300)); await where(0.6);
  await h.try("a drag begun 72% down", null, () => h.drag([[0.3, 0.72], [0.2, 0.72]], 300)); await where(0.2);
};
