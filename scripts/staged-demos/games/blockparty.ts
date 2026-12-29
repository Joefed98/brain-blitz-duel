import { blockGeometry, orientationOffsets } from "../../../src/lib/duel/blockParty";
import type { Play, Pt } from "../lib";
import { moveFinger, slideFinger } from "./unblock";

/** The stage keeps its board, poses and count, so its clips are cut like any other puzzle's. */
export default (async (d) => {
  const geo = blockGeometry(d.puzzle);
  const answer = new Map((d.puzzle.solution as { pose: number; piece: number; cells: number[] }[]).map((p) => [p.piece, p]));
  const frame = (await d.page.locator("[data-game-region] [data-bp-frame]").boundingBox())!;
  const square = frame.width / 7;
  const board = (c: number): Pt => [frame.x + ((c % 7) + 0.5) * square, frame.y + (Math.floor(c / 7) + 0.5) * square];
  const loose = (piece: number) => d.page.locator(`[data-game-region] [data-bp-tray-piece="${piece}"] [data-bp-move]`).first();
  /** A piece's own square `k` where it lies, and where that square goes. */
  const grab = async (piece: number, k: number, pose = answer.get(piece)!.pose): Promise<[Pt, Pt]> => {
    const at = orientationOffsets(piece, pose & 3, pose > 3, geo.pieces);
    const [r, c] = at[k]!;
    const b = (await loose(piece).boundingBox())!;
    const cells = answer.get(piece)!.cells;
    const top = Math.min(...cells.map((x) => Math.floor(x / 7))), left = Math.min(...cells.map((x) => x % 7));
    return [
      [b.x + ((c + 0.5) * b.width) / (Math.max(...at.map((o) => o[1])) + 1), b.y + ((r + 0.5) * b.height) / (Math.max(...at.map((o) => o[0])) + 1)],
      board((top + r) * 7 + left + c),
    ];
  };
  const middle = async (piece: number): Promise<Pt> => {
    const b = (await loose(piece).boundingBox())!;
    return [b.x + b.width / 2, b.y + b.height / 2];
  };
  const raised = d.page.locator("[data-game-region] .tess-holder");
  /** Out of sight: the piece in its solution's pose, back in the tray (a turned piece rises on to the board; a touch on a peg puts it back). */
  const peg = board(Math.min(...(d.puzzle.blockers as number[])));
  const pose = async (piece: number) => {
    const want = answer.get(piece)!.pose;
    // Two taps at once flip it as it lies, then a tap for each quarter turn.
    for (const taps of [...(want > 3 ? [2] : []), ...Array<number>(want & 3).fill(1)]) {
      const at = await middle(piece);
      for (let i = 0; i < taps; i++) {
        await d.press(at);
        await d.release();
      }
      await raised.waitFor({ timeout: 4000 });
      await d.press(peg);
      await d.release();
      await raised.waitFor({ state: "detached", timeout: 4000 });
      await d.wait(320);
    }
  };
  const placed = async () => (await d.page.locator("[data-game-region]").innerText()).match(/Pieces\s*(\d+)\s*\/\s*9/)?.[1] ?? "?";
  const place = async (piece: number, k: number, ms: number, after: number, pose?: number) => {
    const [from, to] = await grab(piece, k, pose);
    await slideFinger(d, from, to, ms, { hold: ms > 200 ? 200 : 0, end: ms > 200 ? 250 : 20, after });
  };
  await d.clip("Drag pieces onto the board", async () => {
    await d.wait(600);
    await place(5, 1, 900, 1100);
  });
  await d.clip("Tap to turn, double-tap to flip", async () => {
    await d.wait(400);
    await d.tap(await middle(8), { hold: 100, after: 1500 });
    await place(8, 1, 1000, 1000);
  });
  for (const piece of [7, 6, 1, 2, 4]) {
    await pose(piece);
    await place(piece, 0, 60, 450);
  }
  await d.wait(500);
  await d.clip("A clash shows before you drop", async () => {
    await d.wait(400);
    const [from, to] = await grab(0, 2, 0);
    await d.press(from);
    await d.wait(200);
    await moveFinger(d, [from, to], 900);
    await d.wait(1400);
    await moveFinger(d, [to, [from[0], from[1] + 10]], 700);
    await d.release();
    await d.wait(700);
  });
  await d.clip("Match stud to socket", async () => {
    await d.wait(200);
    await d.tap(await middle(0), { hold: 100, after: 1100 });
    await place(0, 2, 900, 1300);
  });
  // The cut to the board one piece short.
  await d.wait(500);
  if ((await placed()) !== "8") throw new Error(`the last piece is not the only one left: ${await placed()} of 9 placed`);
  await d.clip("Fill every square", async () => {
    await d.wait(400);
    await place(3, 1, 900, 2200);
  });
  if ((await placed()) !== "9") throw new Error(`the board is not full: ${await placed()} of 9`);
}) satisfies Play;
