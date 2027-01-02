import type { Hand } from "../hands";
export default async (h: Hand) => {
  const say = (r: any) => h.note(`   ${r.events.map((e: any) => (e.k === 11 ? ["", "swipe left", "swipe right", "swipe up", "swipe down"][e.a] : `sprint ${e.a} lane ${e.b}`)).join(" | ") || "nothing"}`);
  await h.wait(600);
  say(await h.try("hold the lower half 0.6 s (sprint on, then off)", 2, () => h.tap(0.5, 0.8, 600), 300));
  say(await h.try("hold the UPPER half 0.6 s (the hint does not say where to hold)", null, () => h.tap(0.5, 0.35, 600), 300));
  say(await h.try("swipe right 70 px, 0.12 s", 1, () => h.drag([[0.4, 0.75], [0.58, 0.75]], 120), 400));
  say(await h.try("swipe left 45 px, 0.1 s", 1, () => h.drag([[0.5, 0.75], [0.385, 0.75]], 100), 400));
  say(await h.try("a slanting swipe, 60 across and 40 down", null, () => h.drag([[0.4, 0.75], [0.554, 0.805]], 130), 400));
  say(await h.try("sprinting, then swipe right without lifting", null, async () => { await h.drag([[0.4, 0.8], [0.4, 0.8]], 450, true); await h.up(); await h.drag([[0.4, 0.8], [0.58, 0.8]], 120); }, 400));
  say(await h.try("one finger: hold 0.4 s, then slide right", null, () => h.drag([[0.4, 0.8], [0.4, 0.8], [0.4, 0.8], [0.58, 0.8]], 520), 400));
  say(await h.try("two quick swipes, right then left", 2, async () => { await h.drag([[0.4, 0.75], [0.58, 0.75]], 90); await h.drag([[0.58, 0.75], [0.4, 0.75]], 90); }, 400));
};
