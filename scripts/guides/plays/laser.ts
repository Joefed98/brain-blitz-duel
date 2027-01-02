import { slideFinger } from "../../staged-demos/games/unblock";
import type { GuidePlay } from "../record";
import { pageBox } from "../plays-lib/kit";

/** A gem with an arrow, followed back: it lights only for a beam coming down, so the beam must turn down somewhere in its column. */
export default (async (d, notes) => {
  const { directionalGems, blocks, solution } = d.puzzle as { directionalGems: { cell: number; from: string }[]; blocks: number[]; solution: { cell: number; kind: string }[] };
  const board = (await d.page.locator("[data-game-region] [data-light-board]").boundingBox())!;
  const o = (await d.page.locator("[data-game-region]").last().boundingBox())!;
  const k = board.width / 10;
  const t = board.height / 10;
  const cell = (c: number): [number, number] => [board.x + ((c % 10) + 0.5) * k, board.y + (Math.floor(c / 10) + 0.5) * t];
  const box = (a: number, b: number) => [board.x - o.x + (a % 10) * k, board.y - o.y + Math.floor(a / 10) * t, ((b % 10) - (a % 10) + 1) * k, (Math.floor(b / 10) - Math.floor(a / 10) + 1) * t].map((v) => Math.round(v * 10) / 10);
  const mirror = `[data-light-tool="mirror"]`;
  const splitter = `[data-light-tool="splitter"]`;
  const carry = async (from: string, to: number, ms: number, after: number) => slideFinger(d, await d.pt(from), cell(to), ms, { hold: ms > 300 ? 150 : 0, end: ms > 300 ? 150 : 20, after });
  const gem = directionalGems.find((g) => g.from === "D")!.cell;
  const top = gem % 10;
  for (let c = top; c < gem; c += 10) if (blocks.includes(c)) throw new Error(`a block at ${c} is in the gem's column`);
  if (solution.find((s) => s.cell === top)?.kind !== "GR") throw new Error("the splitter's place is not the top of the gem's column");
  notes.gem = box(gem, gem);
  notes.line = box(top, gem - 10);
  notes.top = box(top, top);
  notes.board = await pageBox(d, ["[data-light-board]"]);
  await d.wait(500);
  await carry(mirror, 3, 150, 200);
  await carry(mirror, 83, 150, 200);
  await d.tap(cell(83), { after: 600 });
  await d.clip("arrow", async () => {
    await d.wait(300);
    await carry(splitter, top, 800, 400);
    await d.tap(cell(top), { hold: 100, after: 600 });
    await d.tap(`[data-light-dock="fire"]`, { hold: 110, after: 3400 });
  });
}) satisfies GuidePlay;
