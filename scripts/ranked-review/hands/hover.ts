import type { Hand } from "../hands";
/** Hover: the left half held is the left engine (1), the right half the right (2), both 3. */
export default async (h: Hand) => {
  const at = (fx: number, fy: number, id: number) => ({ x: h.box.x + fx * h.box.w, y: h.box.y + fy * h.box.h, id });
  for (let i = 0; i < 200 && ((await h.read()).state?.tick ?? 0) < 190; i++) await h.wait(50);
  const both = async (ms: number) => { await h.fingers("touchStart", [at(0.2, 0.8, 1), at(0.8, 0.8, 2)]); await h.wait(ms); await h.fingers("touchEnd", []); };
  await h.try("both thumbs down together, held 0.25 s, both up", 2, () => both(250));
  await h.try("left thumb held 0.2 s", 2, () => h.tap(0.2, 0.8, 200));
  await h.try("right thumb held 0.2 s", 2, () => h.tap(0.8, 0.8, 200));
  await h.try("a very quick dab, left (20 ms)", 2, () => h.tap(0.3, 0.8, 20));
  await h.try("both thumbs, the second 60 ms late", 3, async () => { await h.fingers("touchStart", [at(0.2, 0.8, 1)]); await h.wait(60); await h.fingers("touchStart", [at(0.2, 0.8, 1), at(0.8, 0.8, 2)]); await h.wait(200); await h.fingers("touchEnd", []); });
  await h.try("two quick dabs, left then right", 4, async () => { await h.tap(0.2, 0.8, 40); await h.wait(60); await h.tap(0.8, 0.8, 40); });
  await h.try("one thumb 2 px left of the middle line", 2, () => h.tap(0.495, 0.8, 120));
  await h.try("a thumb down on the left that slides over to the right half", 2, () => h.drag([[0.3, 0.8], [0.8, 0.8]], 250));
  await h.try("one thumb at the top, under the progress bar", 2, () => h.tap(0.2, 0.06, 120));
};
