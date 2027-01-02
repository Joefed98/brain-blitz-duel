import type { Hand } from "../hands";
/** Breaker: a drag sets the paddle under the finger (kind 2 or so), a tap launches or uses a power. */
export default async (h: Hand) => {
  const w = 390;
  await h.try("a tap launches the waiting ball", 1, () => h.tap(0.5, 0.85, 60));
  const where = async (name: string, to: number) => { const s = (await h.read()).state; h.note(`   ${name}: finger at ${Math.round(to * w)} px, paddle at ${s?.paddleX}`); };
  await h.try("a slow drag left to right", null, () => h.drag([[0.5, 0.85], [0.8, 0.85]], 400)); await where("after it", 0.8);
  await h.try("a quick flick right to left (0.1 s)", null, () => h.drag([[0.8, 0.85], [0.25, 0.85]], 100)); await where("after it", 0.25);
  await h.try("a finger put down 200 px from the paddle and held", null, () => h.tap(0.75, 0.85, 400)); await where("after it", 0.75);
  await h.try("a dab (40 ms) on the other side: a tap, so the paddle should not move", null, () => h.tap(0.2, 0.85, 40)); await where("after it", 0.2);
  await h.try("a crooked drag, up and over the bricks", null, () => h.drag([[0.5, 0.9], [0.35, 0.5], [0.6, 0.2]], 400)); await where("after it", 0.6);
  await h.try("right to the edge of the screen", null, () => h.drag([[0.5, 0.85], [0.995, 0.85]], 200)); await where("after it", 0.995);
};
