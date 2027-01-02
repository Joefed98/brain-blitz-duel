import type { Hand } from "../hands";
export default async (h: Hand) => {
  await h.try("press and hold on the left platform, let go after 0.5 s", 2, () => h.tap(0.7, 0.8, 500));
  await h.try("a very quick tap (40 ms)", 2, () => h.tap(0.5, 0.5, 40));
  await h.try("two quick taps, 90 ms apart", 4, async () => { await h.tap(0.5, 0.5, 40); await h.wait(90); await h.tap(0.5, 0.5, 40); });
  await h.try("hold with the thumb drifting 15 px while it waits", 2, () => h.drag([[0.5, 0.6], [0.53, 0.617]], 700));
  await h.try("hold with the thumb drifting 30 px down while it waits", 2, () => h.drag([[0.5, 0.6], [0.5, 0.636]], 700));
  await h.try("hold and swipe up 60 px to shorten the vine", 3, () => h.drag([[0.5, 0.7], [0.5, 0.63]], 250));
  await h.try("a slightly crooked swipe up (20 px sideways)", 3, () => h.drag([[0.5, 0.7], [0.55, 0.63]], 250));
  await h.try("press at the very edge of the screen", 2, () => h.tap(0.01, 0.95, 120));
  await h.try("second finger down while the first holds", null, async () => {
    const a = { x: h.box.x + 100, y: h.box.y + 500, id: 1 }, b = { x: h.box.x + 300, y: h.box.y + 500, id: 2 };
    await h.fingers("touchStart", [a]); await h.wait(200); await h.fingers("touchStart", [a, b]); await h.wait(200); await h.fingers("touchEnd", [a]); await h.wait(200); await h.fingers("touchEnd", []);
  });
};
