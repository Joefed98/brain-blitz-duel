import type { Hand } from "../hands";
export default async (h: Hand) => {
  await h.try("a plain tap", 1, () => h.tap(0.5, 0.8, 60), 1800);
  await h.try("a very quick tap (25 ms)", 1, () => h.tap(0.5, 0.5, 25), 1800);
  await h.try("a long press (600 ms)", 1, () => h.tap(0.5, 0.8, 600), 1800);
  await h.try("two taps 120 ms apart (the second is in the air)", null, async () => { await h.tap(0.5, 0.8, 40); await h.wait(120); await h.tap(0.5, 0.8, 40); }, 1800);
  await h.try("a tap that slides 40 px", 1, () => h.drag([[0.5, 0.8], [0.6, 0.82]], 120), 1800);
  await h.try("a tap at the edge", 1, () => h.tap(0.01, 0.97, 50), 1800);
};
