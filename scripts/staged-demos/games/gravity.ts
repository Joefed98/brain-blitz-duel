import type { Play, Pt } from "../lib";
import { squareAt, topsyGeo, topsyPoint } from "../../../src/components/puzzles/pattern/looks/topsyPaint";
import { topsyMove, topsyStart, type TopsyBoard } from "../../../src/lib/duel/topsy";
import type { GravityDir, GravityPuzzleData } from "../../../src/lib/duel/types";
import { slideFinger } from "./unblock";

/** The first board on its own route (D R U L R U D): two tilts home nobody, two home one each, the fifth turns the wall. */
export default (async (d) => {
  const by = { U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0] } as const;
  const space = (await d.page.locator("[data-game-region] [data-topsy-swipe]").boundingBox())!;
  const mid: Pt = [space.x + space.width / 2, space.y + space.height / 2];
  const swipe = async (dir: keyof typeof by, ms: number, after: number) => {
    const [x, y] = by[dir];
    await slideFinger(d, [mid[0] - x * 60, mid[1] - y * 60], [mid[0] + x * 60, mid[1] + y * 60], ms, { hold: ms > 200 ? 100 : 0, end: ms > 200 ? 120 : 0, after });
  };
  const route = [...(d.puzzle.boardSolutions as string[])[0]!] as GravityDir[];
  const board = (d.puzzle as unknown as GravityPuzzleData & { boards: TopsyBoard[] }).boards[0]!;
  const { starts, holes, bar } = board;
  let state = topsyStart(board);
  const turner = bar!.ball;
  const turns = route.findIndex((dir) => {
    const before = state;
    state = topsyMove(board, state, dir).state;
    return before.bar !== state.bar;
  });
  const from = route.slice(0, turns).reduce((s, dir) => topsyMove(board, s, dir).state, topsyStart(board)).balls[turner] ?? starts[turner]!;
  await d.clip("Swipe to roll every marble", async () => {
    await d.wait(600);
    await swipe(route[0]!, 350, 1000);
    await swipe(route[1]!, 350, 1100);
  });
  await d.clip("Same colour, it drops in", async () => {
    await d.wait(600);
    await swipe(route[2]!, 350, 1000);
    await swipe(route[3]!, 350, 1300);
  });
  await d.clip("This marble turns the wall", async () => {
    // The marble, ringed with its hole: dropping in sets the wall off.
    const tray = (await d.page.locator("[data-game-region] [data-topsy-canvas]").boundingBox())!;
    const g = topsyGeo(tray.width);
    const mark = (cell: number) => {
      const [x, y] = topsyPoint(g, ...(squareAt(cell) as [number, number]), 0.3);
      return { box: [tray.x + x - g.cell * 0.55, tray.y + y - g.cell * 0.55, g.cell * 1.1, g.cell * 1.1] as [number, number, number, number] };
    };
    await d.light("pulse", [mark(from), mark(holes[turner]!)], 1300, { round: true, delay: 100 });
    await d.wait(1300);
    await swipe(route[turns]!, 350, 2000);
  });
  await d.clip("Get them all home", async () => {
    await d.wait(500);
    await swipe(route[5]!, 350, 1100);
    await swipe(route[6]!, 350, 2300);
  });
}) satisfies Play;
