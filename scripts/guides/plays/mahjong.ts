import { mahjongCleared, mahjongFree, mahjongHintPair, mahjongLayoutFor, type MahjongState } from "../../../src/lib/arcade/mahjong";
import { mahjongSignedHit, mahjongSignedRect, mahjongSignedTable } from "../../../src/lib/arcade/cards/mahjongSigned.renderer";
import { signedView } from "../../../src/lib/arcade/cards/signedDeck.renderer";
import type { Pt } from "../../staged-demos/lib";
import type { GuidePlay } from "../record";

/** The example's stack cleared, a pair at a time by the game's own solver: the demo never shows the table empty. */
export default (async (d, notes) => {
  const canvas = (await d.page.locator("[data-game-region] [data-game-arena]").first().boundingBox())!;
  const { k, h, u } = signedView(canvas);
  const first = (await d.state()) as MahjongState;
  const table = mahjongSignedTable(h, u, mahjongLayoutFor(first));
  const tile = async (slot: number): Promise<Pt> => {
    const s = (await d.state()) as MahjongState;
    const b = mahjongSignedRect(slot, mahjongLayoutFor(s), table);
    let [x, y, n] = [0, 0, 0];
    for (let fx = 0.05; fx < 1; fx += 0.05)
      for (let fy = 0.05; fy < 1; fy += 0.05)
        if (mahjongSignedHit(s, b.x + b.w * fx, b.y + b.h * fy, table) === slot) [x, y, n] = [x + fx, y + fy, n + 1];
    if (!n) throw new Error(`tile ${slot} is covered`);
    return [canvas.x + (b.x + (b.w * x) / n) * k, canvas.y + (b.y + (b.h * y) / n) * k];
  };
  // What the guide says of the two bridges (the demo's slots): all three tiles seen under the lower one have a partner in the open.
  const lay = mahjongLayoutFor(first);
  const open = first.face.flatMap((f, i) => (f >= 0 && mahjongFree(first.face, i, lay) ? [i] : []));
  notes.partners = [45, 46, 47].map((slot) => open.filter((i) => first.face[i] === first.face[slot]));
  notes.faces = first.face;
  const pair = async (a: number, b: number, between: number, after: number) => {
    await d.tap(await tile(a), { hold: 50, after: between });
    await d.tap(await tile(b), { hold: 50, after });
  };
  await d.wait(400);
  await pair(41, 38, 60, 200);
  await pair(3, 25, 60, 400);
  const left = async () => ((await d.state()) as MahjongState).face.filter((f) => f >= 0).length;
  const next = async (between: number, after: number) => {
    const s = (await d.state()) as MahjongState;
    const way = mahjongHintPair(s.face, 200_000, mahjongLayoutFor(s));
    if (!way) throw new Error("no way on");
    await pair(way[0], way[1], between, after);
  };
  while ((await left()) > 10) await next(60, 200);
  await d.wait(300);
  await d.clip("goal", async () => {
    await d.wait(250);
    while ((await left()) > 0) await next(130, 210);
    await d.wait(1100);
  });
  const end = (await d.state()) as MahjongState;
  if (!mahjongCleared(end)) throw new Error("the table is not empty");
}) satisfies GuidePlay;
