import { readFileSync } from "node:fs";
import type { GuidePlay } from "../record";
import { pageBox } from "../plays-lib/kit";
import { bridgePairs, crossesReef, type BridgePair } from "../../../src/lib/duel/bridges";

/** A reef that needs every plank that could ever cross it: the most each pair can take, counted, comes to its number. */
export default (async (d, notes) => {
  const { islands, size, solution, reefs } = d.puzzle as { islands: { cell: number; n: number }[]; size: number; solution: number[]; reefs: { across: boolean; line: number; from: number; to: number; need: number }[] };
  const pairs = bridgePairs(islands, size);
  const isle = (cell: number) => `[data-island="${islands.findIndex((i) => i.cell === cell)}"]`;
  const ends = (p: BridgePair) => [islands[p.a]!.cell, islands[p.b]!.cell] as const;
  const lay = async (p: BridgePair, ms: number, after: number) => {
    const [a, b] = ends(p);
    await d.drag([await d.pt(isle(a)), await d.pt(isle(b))], ms, { hold: ms > 150 ? 70 : 0, end: ms > 150 ? 50 : 0, after });
  };
  const reef = reefs[0]!;
  const over = pairs.filter((p) => crossesReef(p, islands, size, reef));
  const most = over.map((p) => Math.min(2, islands[p.a]!.n, islands[p.b]!.n));
  d.log(`reef needs ${reef.need}; at most ${over.map((p, i) => `${ends(p).join("-")}: ${most[i]}`).join(", ")}`);
  if (most.reduce((a, b) => a + b, 0) !== reef.need || over.some((p, i) => solution[pairs.indexOf(p)] !== most[i])) throw new Error("the reef has planks to spare");
  for (const [i, p] of over.entries()) {
    const [a, b] = ends(p);
    const [x, y, w, h] = await pageBox(d, [isle(a), isle(b)]);
    notes[`over.${i}`] = [x, y, w, h];
  }
  notes.board = await pageBox(d, islands.map((i) => isle(i.cell)), 6);
  await d.wait(700);
  await d.clip("reef", async () => {
    await d.wait(400);
    for (const [i, p] of over.entries()) for (let n = 0; n < most[i]!; n++) await lay(p, 300, 170);
    await d.wait(1200);
  });
  await d.wait(300);
  // The demo's play region was 2 px taller than today's. Touches are kept as shares of it, so they land on the same squares.
  return (log) => {
    const { h } = (JSON.parse(readFileSync("scripts/fixtures/staged-demos/bridges.json", "utf8")) as { log: { h: number } }).log;
    if (Math.abs(h - log.h) > 2) throw new Error(`the play region is ${log.h} px tall, the demo's ${h}`);
    log.h = h;
  };
}) satisfies GuidePlay;
