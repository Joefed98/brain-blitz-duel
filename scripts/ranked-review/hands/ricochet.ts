import type { Hand } from "../hands";
export default async (h: Hand) => {
  await h.try("a plain tap off the first wall", 2, () => h.tap(0.5, 0.7, 60), 900);
  await h.try("a very quick tap (25 ms)", 2, () => h.tap(0.5, 0.7, 25), 900);
  await h.try("a double tap, 130 ms apart (leap and second jump)", 4, async () => { await h.tap(0.5, 0.7, 40); await h.wait(130); await h.tap(0.5, 0.7, 40); }, 900);
  await h.try("a tap low in the left corner", 2, () => h.tap(0.02, 0.98, 50), 900);
  await h.try("a tap that slides 40 px", 2, () => h.drag([[0.5, 0.7], [0.6, 0.72]], 120), 900);
  await h.try("two thumbs, left then right 60 ms later", null, async () => {
    const a = { x: h.box.x + 60, y: h.box.y + 600, id: 1 }, b = { x: h.box.x + 320, y: h.box.y + 600, id: 2 };
    await h.fingers("touchStart", [a]); await h.wait(60); await h.fingers("touchStart", [a, b]); await h.wait(60); await h.fingers("touchEnd", [b]); await h.wait(60); await h.fingers("touchEnd", []);
  }, 900);
};
