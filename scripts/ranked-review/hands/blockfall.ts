import type { Hand } from "../hands";
/** Blockzone: k1 move (a columns), k2 turn, k3 drop, k4 hold, k6 soft drop on or off. */
export default async (h: Hand) => {
  await h.try("a tap turns the piece", 1, () => h.tap(0.5, 0.5, 60));
  await h.try("drag two columns right", 2, () => h.drag([[0.4, 0.5], [0.6, 0.5]], 250));
  await h.try("a quick dab (25 ms)", 1, () => h.tap(0.3, 0.4, 25));
  await h.try("two taps in quick succession", 2, async () => { await h.tap(0.5, 0.5, 35); await h.wait(60); await h.tap(0.5, 0.5, 35); });
  await h.try("a tap that slips 11 px", 1, () => h.drag([[0.5, 0.5], [0.53, 0.5]], 60));
  await h.try("flick down to drop", null, () => h.drag([[0.5, 0.4], [0.5, 0.6]], 90), 700);
  await h.try("a crooked flick down (35 degrees off)", null, () => h.drag([[0.5, 0.4], [0.72, 0.56]], 90), 700);
  await h.try("one stroke: three columns left, then flick down 100 px", null, () => h.drag([[0.7, 0.4], [0.4, 0.4], [0.4, 0.53]], 260), 700);
  await h.try("drag slowly down: the soft drop on, then off", 2, () => h.drag([[0.5, 0.4], [0.5, 0.6]], 600), 300);
};
