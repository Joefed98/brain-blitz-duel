import type { Play } from "../lib";
import { slideFinger } from "./unblock";

export default (async (d) => {
  const board = (await d.page.locator("[data-game-region] [data-light-board]").boundingBox())!;
  const cell = (c: number): [number, number] => [board.x + ((c % 10) + 0.5) * (board.width / 10), board.y + (Math.floor(c / 10) + 0.5) * (board.height / 10)];
  const mirror = `[data-light-tool="mirror"]`;
  const splitter = `[data-light-tool="splitter"]`;
  const fire = `[data-light-dock="fire"]`;
  const carry = async (from: string | number, to: number, ms: number, after: number) =>
    slideFinger(d, typeof from === "string" ? await d.pt(from) : cell(from), cell(to), ms, { hold: ms > 300 ? 200 : 0, end: ms > 300 ? 200 : 20, after });
  await d.clip("Drag a mirror, tap to turn it", async () => {
    await d.wait(600);
    await carry(mirror, 94, 800, 700);
    await d.tap(cell(94), { hold: 110, after: 1000 });
  });
  await d.clip("The splitter makes two beams", async () => {
    await d.wait(400);
    await carry(splitter, 84, 1000, 1500);
  });
  // Straight on into the bomb, the copy down and along to two gems.
  await d.clip("A bomb spoils the shot", async () => {
    await d.wait(500);
    await d.tap(fire, { hold: 110, after: 3700 });
  });
  await carry(84, 4, 150, 200);
  await d.tap(cell(4), { after: 200 });
  await carry(mirror, 3, 150, 200);
  await carry(mirror, 83, 150, 200);
  await d.tap(cell(83), { after: 600 });
  await d.clip("Light all six in one shot", async () => {
    await d.wait(600);
    await carry(mirror, 99, 800, 700);
    await d.tap(fire, { hold: 110, after: 4000 });
  });
}) satisfies Play;
