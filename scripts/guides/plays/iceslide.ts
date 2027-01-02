import type { GuidePlay } from "../record";
import { slideFinger } from "../../staged-demos/games/unblock";
import { slideBoard, slideOutcome } from "../../../src/lib/duel/slide";

const COLS = 12;
/** The best route's first slides, and its last three, found from the exit back: where you must stop for one slide to end in it. */
export default (async (d, notes) => {
  const p = d.puzzle as { solution: string; exit: number; start: number; walls: number[]; holes: number[]; portals: [number, number][] };
  const by = { U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0] } as const;
  const board = slideBoard(p as never);
  const swipe = async (dir: keyof typeof by, at: [number, number], ms: number, after: number) => {
    const [x, y] = by[dir];
    await slideFinger(d, [at[0] - x * 50, at[1] - y * 50], [at[0] + x * 50, at[1] + y * 50], ms, { hold: ms > 200 ? 60 : 0, end: ms > 200 ? 60 : 0, after });
  };
  const path = [...p.solution] as (keyof typeof by)[];
  /** Every stop one slide from the exit, on fresh ice. */
  const near = Array.from({ length: COLS * 12 }, (_, c) => c).filter((c) => !p.walls.includes(c) && !p.holes.includes(c) && c !== p.exit && (Object.keys(by) as (keyof typeof by)[]).some((w) => slideOutcome(board, c, 0, w as never).cell === p.exit));
  const door = p.portals[0]!.find((c) => c > COLS)!;
  const row = near.filter((c) => Math.floor(c / COLS) === Math.floor(door / COLS));
  d.log(`one slide from the exit: ${near}; the portal ${door}, its row ${row}`);
  let at = p.start;
  let mask = 0;
  const stops = path.map((w) => {
    const o = slideOutcome(board, at, mask, w as never);
    at = o.cell;
    mask = o.mask;
    return at;
  });
  if (!row.includes(stops.at(-2)!) || at !== p.exit) throw new Error("the last stop is not on the portal's row");
  await d.wait(700);
  await d.clip("first", async () => {
    await d.wait(400);
    for (const [i, w] of path.slice(0, 4).entries()) await swipe(w, [290, 340], 260, [600, 550, 500, 1100][i]!);
  });
  for (const w of path.slice(4, 12)) await swipe(w, [195, 450], 60, 1250);
  await d.wait(500);
  await d.clip("back", async () => {
    await d.wait(400);
    await swipe(path[12]!, [290, 380], 260, 750);
    await swipe(path[13]!, [290, 380], 260, 800);
    await swipe(path[14]!, [215, 380], 260, 2200);
  });
  notes.stops = stops;
}) satisfies GuidePlay;
