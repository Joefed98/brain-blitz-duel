import type { Play } from "../lib";
import { chainBoardIndex, chainRequiredAt } from "../../../src/lib/duel/chain";
import type { ChainPuzzleData } from "../../../src/lib/duel/types";

/** A real Normal round. Make a pair, recover a row and read the direction change. */
export default (async (d) => {
  const deal = d.puzzle as unknown as ChainPuzzleData;
  let made = 0;
  const charm = (at: number, wrong = false) => {
    const need = chainRequiredAt(deal, at)!;
    const i = deal.boards[chainBoardIndex(at, deal)]!.findIndex(
      (n) => n.shape === need.shape && (n.colour === need.colour) !== wrong,
    );
    if (i < 0) throw Error("No suitable charm on this board");
    return `[data-pointer-index="${i}"]`;
  };
  const link = async (after: number) => {
    await d.tap(charm(made), { hold: 90, after });
    made++;
  };
  const verify = async () => {
    const count = await d.page
      .locator("[data-chain-count]")
      .first()
      .getAttribute("data-chain-count");
    if (Number(count) !== made) throw Error("Expected " + made + " links, got " + count);
  };
  await d.clip("Match shape and colour", async () => {
    await d.wait(990);
    await link(850);
    await link(850);
  });
  await d.clip("Press one, lift on the next", async () => {
    await d.drag([charm(made), charm(made + 1)], 760, { hold: 260, end: 200, after: 800 });
    made += 2;
    await verify();
    await link(820);
  });
  await link(460);
  await link(460);
  await d.clip("A break restarts this row", async () => {
    await d.wait(340);
    await d.tap(charm(made, true), { hold: 90, after: 720 });
    made = 5;
    await verify();
    await link(850);
    await link(640);
  });
  while (made < 18) await link(365);
  await d.clip("Next shows the turn", async () => {
    await d.wait(660);
    await link(910);
    await link(840);
  });
  await d.clip("Read this row from the right", async () => {
    await link(1050);
    await link(810);
    await link(1090);
    await verify();
  });
}) satisfies Play;
