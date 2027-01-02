import type { Hand } from "../hands";
export default async (h: Hand) => {
  const first = (await h.read()).state;
  h.note(`   board ${first.cells.length} cells`);
  await h.try("swipe a gem one place right", 1, () => h.drag([[0.3, 0.5], [0.45, 0.5]], 120), 900);
  await h.try("a very quick swipe down (50 ms)", 1, () => h.drag([[0.5, 0.45], [0.5, 0.55]], 50), 900);
  await h.try("tap a gem, then tap its neighbour", 1, async () => { await h.tap(0.3, 0.6, 50); await h.wait(150); await h.tap(0.45, 0.6, 50); }, 900);
  await h.try("two swipes 150 ms apart", 2, async () => { await h.drag([[0.2, 0.4], [0.35, 0.4]], 70); await h.wait(150); await h.drag([[0.7, 0.7], [0.55, 0.7]], 70); }, 900);
  await h.try("a crooked swipe (30 degrees)", 1, () => h.drag([[0.4, 0.5], [0.55, 0.54]], 120), 900);
  await h.try("a long swipe across three gems", 1, () => h.drag([[0.2, 0.6], [0.7, 0.6]], 200), 900);
};
