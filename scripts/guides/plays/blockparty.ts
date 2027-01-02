import { blockGeometry, orientationOffsets, orientationsFor } from "../../../src/lib/duel/blockParty";
import type { Pt } from "../../staged-demos/lib";
import { slideFinger } from "../../staged-demos/games/unblock";
import { pageBox } from "../plays-lib/kit";
import type { GuidePlay } from "../record";

/** The piece with the fewest places it can lie on the bare board, counted here, and put in its own. */
export default (async (d, notes) => {
  const geo = blockGeometry(d.puzzle);
  const answer = new Map((d.puzzle.solution as { pose: number; piece: number; cells: number[] }[]).map((p) => [p.piece, p]));
  const pegs = new Set(d.puzzle.blockers as number[]);
  const homes = orientationsFor(geo).map((ways) => {
    const out = new Map<string, number[]>();
    for (const o of ways)
      for (let r = 0; r < 7; r++)
        for (let c = 0; c < 7; c++) {
          const cells = o.map(([y, x]) => [r + y, c + x] as const);
          if (cells.every(([y, x]) => y < 7 && x < 7 && !pegs.has(y * 7 + x))) out.set(cells.map(([y, x]) => y * 7 + x).sort((a, b) => a - b).join(), cells.map(([y, x]) => y * 7 + x).sort((a, b) => a - b));
        }
    return [...out.values()];
  });
  d.log(homes.map((h, i) => `${geo.pieces[i]!.name} ${h.length}`).join(", "));
  const big = 0;
  if (homes.some((h, i) => i !== big && h.length <= homes[big]!.length) || homes[big]!.length !== 3) throw new Error("the plus is not the piece with the fewest homes");

  const frame = (await d.page.locator("[data-game-region] [data-bp-frame]").boundingBox())!;
  const region = (await d.page.locator("[data-game-region]").last().boundingBox())!;
  const square = frame.width / 7;
  const board = (c: number): Pt => [frame.x + ((c % 7) + 0.5) * square, frame.y + (Math.floor(c / 7) + 0.5) * square];
  const loose = (piece: number) => d.page.locator(`[data-game-region] [data-bp-tray-piece="${piece}"] [data-bp-move]`).first();
  const raised = d.page.locator("[data-game-region] .tess-holder");
  const at = async (piece: number): Promise<Pt> => {
    const b = (await loose(piece).boundingBox())!;
    return [b.x + b.width / 2, b.y + b.height / 2];
  };
  // Turned out of sight, and back in the tray.
  await d.wait(300);
  await d.press(await at(big));
  await d.release();
  await raised.waitFor({ timeout: 4000 });
  await d.press(board(Math.min(...pegs)));
  await d.release();
  await raised.waitFor({ state: "detached", timeout: 4000 });
  await d.wait(600);
  if (answer.get(big)!.pose !== 1) throw new Error("the plus wants more than one turn");
  notes.big = await pageBox(d, [loose(big)], 6);
  homes[big]!.forEach((cells, i) => {
    const middle = cells.find((c) => [c - 7, c - 1, c + 1, c + 7].every((n) => cells.includes(n)))!;
    const [x, y] = board(middle);
    notes[`home.${i}`] = [x - region.x - square / 2 + 3, y - region.y - square / 2 + 3, square - 6, square - 6].map((v) => Math.round(v * 10) / 10);
  });
  await d.clip("first", async () => {
    await d.wait(400);
    const o = orientationOffsets(big, 1, false, geo.pieces);
    const k = 2;
    const b = (await loose(big).boundingBox())!;
    const cells = answer.get(big)!.cells;
    const [top, left] = [Math.min(...cells.map((x) => Math.floor(x / 7))), Math.min(...cells.map((x) => x % 7))];
    const from: Pt = [b.x + ((o[k]![1] + 0.5) * b.width) / 3, b.y + ((o[k]![0] + 0.5) * b.height) / 3];
    await slideFinger(d, from, board((top + o[k]![0]) * 7 + left + o[k]![1]), 900, { hold: 200, end: 250, after: 1200 });
  });
  const placed = (await d.page.locator("[data-game-region]").innerText()).match(/Pieces\s*(\d+)\s*\/\s*9/)?.[1];
  if (placed !== "1") throw new Error(`${placed} placed`);
}) satisfies GuidePlay;
