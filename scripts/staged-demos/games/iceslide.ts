import type { Play } from "../lib";
import { slideFinger } from "./unblock";

/** Swipes on open ice, clear of the ball; the ball runs 100 ms a square. */
export default (async (d) => {
  const by = { U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0] } as const;
  const swipe = async (dir: keyof typeof by, at: [number, number], ms: number, after: number) => {
    const [x, y] = by[dir];
    await slideFinger(d, [at[0] - x * 55, at[1] - y * 55], [at[0] + x * 55, at[1] + y * 55], ms, { hold: ms > 200 ? 80 : 0, end: ms > 200 ? 120 : 0, after });
  };
  const quick = async (route: string) => {
    for (const m of route) {
      await swipe(m as keyof typeof by, [195, 450], 60, 1250);
    }
  };
  const undo = `[data-skid-dock="undo"]`;
  await quick("LURDLU");
  await d.wait(500);
  await d.clip("Swipe to slide till you stop", async () => {
    await d.wait(600);
    await swipe("R", [195, 560], 350, 1100);
    await swipe("D", [130, 540], 350, 1000);
  });
  await quick("L");
  await d.wait(500);
  await d.clip("Arrows turn you, portals carry you", async () => {
    await d.wait(600);
    await swipe("U", [120, 520], 350, 3300);
  });
  await d.tap(undo, { after: 300 });
  await d.tap(undo, { after: 300 });
  await quick("RDLUL");
  await d.wait(500);
  await d.clip("Cracked ice breaks once", async () => {
    await d.wait(700);
    await swipe("D", [280, 500], 350, 1900);
  });
  await d.clip("A hole sends you to the start", async () => {
    await d.wait(400);
    await swipe("U", [280, 500], 350, 2200);
  });
  await d.tap(undo, { after: 900 });
  await d.clip("Reach the gold exit", async () => {
    await d.wait(700);
    await swipe("R", [195, 420], 350, 2200);
  });
}) satisfies Play;
