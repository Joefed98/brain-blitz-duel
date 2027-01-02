import type { Pt } from "../../staged-demos/lib";
import { squareAt, topsyGeo, topsyPoint } from "../../../src/components/puzzles/pattern/looks/topsyPaint";
import { topsyMove, topsyStart, type TopsyBoard } from "../../../src/lib/duel/topsy";
import { slideFinger } from "../../staged-demos/games/unblock";
import type { GuidePlay } from "../record";

/** The first board's fewest tilts: on the first, one marble stops against another, in the one column that runs clear to its cup's row. */
export default (async (d, notes) => {
  const board = (d.puzzle as { boards: TopsyBoard[] }).boards[0]!;
  const by = { U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0] } as const;
  const space = (await d.page.locator("[data-game-region] [data-topsy-swipe]").boundingBox())!;
  const mid: Pt = [space.x + space.width / 2, space.y + space.height / 2];
  const swipe = async (dir: keyof typeof by, after: number) => {
    const [x, y] = by[dir];
    await slideFinger(d, [mid[0] - x * 60, mid[1] - y * 60], [mid[0] + x * 60, mid[1] + y * 60], 280, { hold: 60, end: 60, after });
  };
  // Worked out on the board: with the first marble gone, the second rolls a square further and can't get up.
  const [front, back] = [3, 4];
  const left = topsyMove(board, topsyStart(board), "L").state;
  const up = topsyMove(board, left, "U").state;
  const alone = { ...topsyStart(board), balls: topsyStart(board).balls.map((c, i) => (i === front ? -1 : c)) };
  const without = topsyMove(board, topsyMove(board, alone, "L").state, "U").state;
  const row = (c: number) => Math.floor(c / 10);
  d.log(`left: ${left.balls[front]} then ${left.balls[back]}; up: ${up.balls[back]}, its cup ${board.holes[back]}; without the first: ${without.balls[back]}`);
  if (left.balls[back] !== left.balls[front]! + 1 || row(up.balls[back]!) !== row(board.holes[back]!) || row(without.balls[back]!) === row(board.holes[back]!)) throw new Error("the stop is not what gets it there");
  const o = (await d.page.locator("[data-game-region]").last().boundingBox())!;
  const tray = (await d.page.locator("[data-game-region] [data-topsy-canvas]").boundingBox())!;
  const g = topsyGeo(tray.width);
  const box = (cell: number) => {
    const [x, y] = topsyPoint(g, ...(squareAt(cell) as [number, number]), 0.3);
    return [tray.x - o.x + x - g.cell * 0.55, tray.y - o.y + y - g.cell * 0.55, g.cell * 1.1, g.cell * 1.1].map((v) => Math.round(v * 10) / 10);
  };
  notes.front = box(left.balls[front]!);
  notes.back = box(left.balls[back]!);
  notes.up = box(up.balls[back]!);
  notes.cup = box(board.holes[back]!);
  notes.tray = [tray.x - o.x, tray.y - o.y, tray.width, tray.height].map((v) => Math.round(v * 10) / 10);
  await d.wait(700);
  await d.clip("stop", async () => {
    await d.wait(300);
    await swipe("L", 900);
    await swipe("U", 1000);
    await swipe("R", 1500);
    await swipe("U", 700);
    await swipe("R", 1000);
  });
}) satisfies GuidePlay;
