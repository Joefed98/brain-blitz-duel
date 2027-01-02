import type { Hand } from "../hands";
/** Page px (390x844): the waiting stone at about 195,700; the house at 195,312; the sweep is anywhere while the stone runs. */
export default async (h: Hand) => {
  const at = (x: number, y: number): [number, number] => [(x - h.box.x) / h.box.w, (y - h.box.y) / h.box.h];
  const ready = async () => { for (let i = 0; i < 90; i++) { const s = (await h.read()).state; if (s?.over || s?.phase === 0) break; await h.wait(200); } await h.wait(400); };
  const say = (r: any) => { const e = r.events.find((x: any) => x.k === 1); if (e) h.note(`   broom ${e.a} cm, weight ${e.c >> 1}, start ${e.d} cm`); };
  const k = h.box.w / 390;
  await h.wait(1200);
  await h.try("a short push let go at 20 px (meant: think again, no throw)", 0, () => h.drag([at(195, 700), at(195, 700 - 20 * k)], 200), 300);
  await h.try("drag the aim 30 px across the ice and back", 0, () => h.drag([at(195, 320), at(225, 320), at(195, 320)], 500), 300);
  say(await h.try("push up to the mark (150 px) and hold, let go", 1, () => h.drag([at(195, 700), at(195, 700 - 150 * k), at(195, 700 - 150 * k)], 700), 400));
  await h.wait(1500);
  await h.try("hold to sweep 0.5 s", 2, async () => { await h.tap(...at(195, 500), 500); }, 250);
  await h.try("two quick dabs of the broom", 4, async () => { await h.tap(...at(195, 500), 60); await h.wait(60); await h.tap(...at(195, 500), 60); }, 250);
  await ready();
  say(await h.try("a quick flick up, 0.15 s, 150 px", 1, () => h.drag([at(195, 700), at(195, 700 - 150 * k)], 150), 400));
  await ready();
  say(await h.try("a crooked push, 40 px across over 150 up", 1, () => h.drag([at(195, 700), at(235, 700 - 150 * k), at(235, 700 - 150 * k)], 600), 400));
  await ready();
  say(await h.try("a push that starts well off the stone, 90 px to the right", 1, () => h.drag([at(285, 700), at(285, 700 - 150 * k), at(285, 700 - 150 * k)], 600), 400));
};
