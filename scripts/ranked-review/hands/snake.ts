import type { Hand } from "../hands";
/** Meteor: a turn is k4, a = 0 up, 1 right, 2 down, 3 left. */
export default async (h: Hand) => {
  const turnable = async () => { const s = (await h.read()).state; return (s?.dir ?? 0) % 2 === 0 ? "across" : "up"; };
  const swipe = async (name: string, want: number, len: number, ms: number, lean = 0) => {
    const way = await turnable(), d = len / (way === "across" ? h.box.w : h.box.h), off = (len * lean) / (way === "across" ? h.box.h : h.box.w);
    await h.try(`${name} (${way})`, want, () => h.drag(way === "across" ? [[0.5, 0.6], [0.5 + d, 0.6 + off]] : [[0.5, 0.6], [0.5 + off, 0.6 - d]], ms));
  };
  await swipe("a plain swipe of 60 px", 1, 60, 120);
  await swipe("a very quick one, 40 px in 30 ms", 1, 40, 30);
  await swipe("a crooked one, 35 degrees off", 1, 60, 120, 0.7);
  await swipe("a short one, 20 px", 1, 20, 60);
  await swipe("a long one, 200 px", 1, 200, 200);
  await h.try("a U turn in one stroke, finger kept down", 2, () => h.drag([[0.4, 0.6], [0.6, 0.6], [0.6, 0.5]], 240));
};
