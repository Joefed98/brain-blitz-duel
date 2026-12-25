import type { Play, Pt } from "../lib";
import { slideFinger } from "./unblock";

/** The dealt five-crate room, one swipe a step. Between clips the worker walks and pushes by the same swipes. */
export default (async (d) => {
  const by = { U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0] } as const;
  const play = (await d.page.locator("[data-game-region] .hv-play").boundingBox())!;
  const mid: Pt = [play.x + play.width / 2, play.y + play.height * 0.8];
  const go = async (moves: string, after = 0) => {
    for (const m of moves as Iterable<keyof typeof by>) {
      const [x, y] = by[m], to: Pt = [mid[0] + x * 32, mid[1] + y * 32], from: Pt = [mid[0] - x * 32, mid[1] - y * 32];
      if (after) await slideFinger(d, from, to, 240, { hold: 90, end: 90, after });
      else await slideFinger(d, from, to, 48, { after: 170 });
    }
  };
  await go("LULLDD");
  await d.clip("Swipe to walk and push", async () => {
    await d.wait(700);
    await go("L", 500);
    await go("L", 900);
  });
  await go("RRULDLURULRRRRD");
  await d.clip("Gold holds the shutter open", async () => {
    await d.wait(700);
    await go("L", 1600);
  });
  await go("ULLDLLDRR");
  await d.clip("Gold holds the shutter open", async () => {
    await d.wait(500);
    await go("R", 450);
    await go("U", 1500);
  });
  await go("LLL");
  await d.clip("Send crates through first", async () => {
    await d.wait(600);
    await go("DD", 450);
    await go("D", 1300);
  });
  await go("URRDLDRRRURULDDLLUULLUUR");
  await d.clip("Then bring the gold crate home", async () => {
    await d.wait(600);
    await go("RR", 420);
    await go("U", 2400);
  });
}) satisfies Play;
