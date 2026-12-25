import type { Driver, Play, Pt } from "../lib";
import { moveFinger } from "./unblock";

/** One stroke along `points`, `perCell` ms a square. */
async function stroke(d: Driver, points: Pt[], perCell: number, after: number): Promise<void> {
  await d.press(points[0]!);
  if (perCell < 60) for (const p of points.slice(1)) await d.move(p);
  else {
    await d.wait(180);
    await moveFinger(d, points, perCell * (points.length - 1));
    await d.wait(120);
  }
  await d.release();
  await d.wait(after);
}

export default (async (d) => {
  const { pairs, solution } = d.puzzle as { pairs: { colour: string; a: number }[]; solution: number[][] };
  const centre: Pt[] = [];
  for (let c = 0; c < 81; c++) centre.push(await d.pt(`[data-chroma-cell="${c}"]`));
  const line = (colour: string) => {
    const i = pairs.findIndex((p) => p.colour === colour);
    const cells = solution[i]!;
    return (cells[0] === pairs[i]!.a ? cells : [...cells].reverse()).map((c) => centre[c]!);
  };
  const draw = (colour: string, perCell: number, after: number) => stroke(d, line(colour), perCell, after);
  await d.clip("Join marbles of one colour", async () => {
    await d.wait(600);
    await draw("ORANGE", 260, 600);
    await draw("BLUE", 300, 700);
  });
  await d.clip("Lines cross only on a bridge", async () => {
    await d.wait(300);
    await draw("TEAL", 170, 450);
    await draw("PINK", 180, 800);
  });
  await d.clip("Follow the arrow to the ring", async () => {
    await d.wait(400);
    await draw("YELLOW", 230, 800);
  });
  // The finger leaves the finished line inside its quarter second, so nothing is cut.
  await d.clip("Breaking a line costs points", async () => {
    await d.wait(500);
    const [home, line59] = [centre[60]!, centre[59]!];
    const on: Pt = [home[0] + (line59[0] - home[0]) * 0.62, home[1]];
    await d.press(home);
    await d.wait(350);
    for (let k = 0; k < 2; k++) {
      await moveFinger(d, [home, [home[0] + (line59[0] - home[0]) * 0.4, home[1]]], 160);
      await d.move(on);
      await d.wait(110);
      await d.move(home);
      await d.wait(450);
    }
    await d.release();
    await d.wait(700);
  });
  if ((await d.state()).flowBreaks) throw new Error("the warning came too late: a line was cut");
  for (const colour of ["PURPLE", "RED", "BROWN", "SILVER", "LIME"]) await draw(colour, 40, 60);
  await d.wait(600);
  await d.clip("Fill every square", async () => {
    await d.wait(600);
    await draw("GREEN", 190, 1900);
  });
}) satisfies Play;
