import type { Hand } from "../hands";
/** Pinball: the plunger's pull (a) and let go (c 1), then the flippers held (a 1 left, 2 right, 3 both). */
export default async (h: Hand) => {
  const at = (fx: number, id: number) => ({ x: h.box.x + fx * h.box.w, y: h.box.y + 0.85 * h.box.h, id });
  await h.try("a tap on the waiting ball (most people's first try)", null, () => h.tap(0.5, 0.8, 80));
  await h.try("pull down 80 px and let go", null, () => h.drag([[0.7, 0.7], [0.7, 0.803]], 300), 900);
  await h.try("left flipper, 0.15 s", 2, () => h.tap(0.2, 0.85, 150));
  await h.try("right flipper, a quick dab (30 ms)", 2, () => h.tap(0.8, 0.85, 30));
  await h.try("both at once", 2, async () => { await h.fingers("touchStart", [at(0.2, 1), at(0.8, 2)]); await h.wait(150); await h.fingers("touchEnd", []); });
  await h.try("left, then right while left is held", null, async () => { await h.fingers("touchStart", [at(0.2, 1)]); await h.wait(80); await h.fingers("touchStart", [at(0.2, 1), at(0.8, 2)]); await h.wait(100); await h.fingers("touchEnd", []); });
  await h.try("a dab 3 px right of the middle", 2, () => h.tap(0.51, 0.85, 100));
};
