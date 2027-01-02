import type { Hand } from "../hands";
export default async (h: Hand) => {
  const acts = (r: any, k: number) => r.events.filter((e: any) => e.k === k).map((e: any) => e.a).join(",");
  const lean = (r: any) => h.note(`   leans sent: ${acts(r, 7) || "none"}; downs (2) and ups (3): ${acts(r, 10) || "none"}`);
  await h.wait(400);
  lean(await h.try("a push: down 60 px and lift, 0.18 s", null, () => h.drag([[0.5, 0.6], [0.5, 0.68]], 180), 250));
  await h.wait(500);
  lean(await h.try("a crooked push: 60 px down, 30 px across", null, () => h.drag([[0.5, 0.6], [0.577, 0.68]], 180), 250));
  await h.wait(500);
  lean(await h.try("slide right 44 px (half a lean) and hold", null, () => h.drag([[0.5, 0.6], [0.613, 0.6], [0.613, 0.6]], 300), 250));
  lean(await h.try("slide right 100 px, then straight back left 50 px", null, () => h.drag([[0.4, 0.6], [0.656, 0.6], [0.528, 0.6]], 500), 250));
  lean(await h.try("drop slowly to tuck, hold, steer 40 px while down", null, () => h.drag([[0.5, 0.55], [0.5, 0.62], [0.6, 0.62]], 700), 250));
  lean(await h.try("two pushes in quick succession", null, async () => { await h.drag([[0.5, 0.6], [0.5, 0.68]], 120); await h.drag([[0.5, 0.6], [0.5, 0.68]], 120); }, 250));
  lean(await h.try("a tap with no slide", null, () => h.tap(0.3, 0.6, 50), 250));
  lean(await h.try("a slide starting 8 px from the left edge", null, () => h.drag([[0.02, 0.6], [0.2, 0.6]], 250), 250));
};
