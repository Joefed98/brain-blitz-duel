import type { Pt } from "../../staged-demos/lib";
import { squareAt, topsyGeo, topsyPoint } from "../../../src/components/puzzles/pattern/looks/topsyPaint";
import { topsyMove, topsyStart, type TopsyBoard } from "../../../src/lib/duel/topsy";
import { slideFinger } from "../../staged-demos/games/unblock";
import type { GuidePlay } from "../record";

/** The first board's fewest tilts: on the second, one marble stops against another in its own cup's column, and the third drops it in. */
export default (async (d, notes) => {
  const board = (d.puzzle as { boards: TopsyBoard[] }).boards[0]!;
  const by = { U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0] } as const;
  const space = (await d.page.locator("[data-game-region] [data-topsy-swipe]").boundingBox())!;
  const mid: Pt = [space.x + space.width / 2, space.y + space.height / 2];
  const swipe = async (dir: keyof typeof by, after: number) => {
    const [x, y] = by[dir];
    await slideFinger(d, [mid[0] - x * 60, mid[1] - y * 60], [mid[0] + x * 60, mid[1] + y * 60], 280, { hold: 60, end: 60, after });
  };
  // Worked out on the board: with the first marble gone, the second rolls a square further, past its cup's column.
  const [front, back] = [5, 1];
  const down = topsyMove(board, topsyStart(board), "D").state;
  const right = topsyMove(board, down, "R").state;
  const up = topsyMove(board, right, "U").state;
  const alone = { ...down, balls: down.balls.map((c, i) => (i === front ? -1 : c)) };
  const without = topsyMove(board, alone, "R").state;
  const gone = topsyMove(board, without, "U").state;
  const col = (c: number) => c % 10;
  d.log(`right: ${right.balls[front]} then ${right.balls[back]}, its cup ${board.holes[back]}; up: ${up.balls[back]}; without the first: ${without.balls[back]}, then ${gone.balls[back]}`);
  if (right.balls[back] !== right.balls[front]! - 1 || col(right.balls[back]!) !== col(board.holes[back]!) || up.balls[back] !== -1) throw new Error("the stop does not line it up for its cup");
  if (col(without.balls[back]!) === col(board.holes[back]!) || gone.balls[back] === -1) throw new Error("the stop is not what gets it there");
  const o = (await d.page.locator("[data-game-region]").last().boundingBox())!;
  const tray = (await d.page.locator("[data-game-region] [data-topsy-canvas]").boundingBox())!;
  const g = topsyGeo(tray.width);
  const box = (cell: number) => {
    const [x, y] = topsyPoint(g, ...(squareAt(cell) as [number, number]), 0.3);
    return [tray.x - o.x + x - g.cell * 0.55, tray.y - o.y + y - g.cell * 0.55, g.cell * 1.1, g.cell * 1.1].map((v) => Math.round(v * 10) / 10);
  };
  notes.front = box(right.balls[front]!);
  notes.back = box(right.balls[back]!);
  notes.cup = box(board.holes[back]!);
  notes.tray = [tray.x - o.x, tray.y - o.y, tray.width, tray.height].map((v) => Math.round(v * 10) / 10);
  await d.wait(700);
  await swipe("D", 1000);
  await d.clip("stop", async () => {
    await d.wait(300);
    await swipe("R", 1300);
    await swipe("U", 2000);
  });
}) satisfies GuidePlay;
