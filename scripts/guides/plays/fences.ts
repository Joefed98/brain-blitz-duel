import { readFileSync } from "node:fs";
import type { Pt } from "../../staged-demos/lib";
import type { GuidePlay } from "../record";
import { dotEdges, cellEdges, edgeDots } from "../../../src/lib/duel/fences";

/** No dead ends: the 0s close every way on from one side of a 2, so the loop can't use it, and the 2's others are sure. */
export default (async (d, notes) => {
  const { solution, clues, size } = d.puzzle as { solution: number[]; clues: number[]; size: number };
  const o = (await d.page.locator("[data-game-region]").last().boundingBox())!;
  const dot = (i: number) => d.pt(`[data-dot="${i}"]`);
  const mid = async (e: number): Promise<Pt> => {
    const [a, b] = await Promise.all(edgeDots(size, e).map(dot));
    return [(a![0] + b![0]) / 2, (a![1] + b![1]) / 2];
  };
  const boxOf = async (e: number, pad: number) => {
    const [a, b] = await Promise.all(edgeDots(size, e).map(dot));
    return [Math.min(a![0], b![0]) - o.x - pad, Math.min(a![1], b![1]) - o.y - pad, Math.abs(a![0] - b![0]) + pad * 2, Math.abs(a![1] - b![1]) + pad * 2].map((v) => Math.round(v * 10) / 10);
  };
  const cellBox = async (c: number, pad = 0) => {
    const r = Math.floor(c / size);
    const [a, b] = [await dot(r * (size + 1) + (c % size)), await dot((r + 1) * (size + 1) + (c % size) + 1)];
    return [a[0] - o.x - pad, a[1] - o.y - pad, b[0] - a[0] + pad * 2, b[1] - a[1] + pad * 2].map((v) => Math.round(v * 10) / 10);
  };
  const two = 20;
  const off = new Set(clues.flatMap((n, c) => (n === 0 ? cellEdges(size, c) : [])));
  const sides = cellEdges(size, two).filter((e) => !off.has(e));
  // A side is a dead end where every other edge at one of its dots is shut by a 0.
  const dead = sides.filter((e) => edgeDots(size, e).some((p) => dotEdges(size, p).every((x) => x === e || off.has(x))));
  const sure = sides.filter((e) => !dead.includes(e));
  d.log(`the 2's open sides ${sides}, dead ${dead}, sure ${sure}`);
  if (clues[two] !== 2 || dead.length !== 1 || sure.length !== 2 || !sure.every((e) => solution.includes(e)) || solution.includes(dead[0]!)) throw new Error("the 2 is not settled by a dead end");
  const end = edgeDots(size, dead[0]!).find((p) => dotEdges(size, p).every((x) => x === dead[0] || off.has(x)))!;
  const at = await dot(end);
  notes.end = [at[0] - o.x - 13, at[1] - o.y - 13, 26, 26].map((v) => Math.round(v * 10) / 10);
  notes.dead = await boxOf(dead[0]!, 9);
  notes.two = await cellBox(two);
  const zeros = [13, 19];
  for (const [i, z] of zeros.entries()) {
    if (clues[z] !== 0) throw new Error(`no 0 at ${z}`);
    notes[`zero.${i}`] = await cellBox(z, -6);
  }
  notes.around = [Math.round(at[0] - o.x - 130), Math.round(at[1] - o.y - 130), 300, 330];
  const [first, last] = [await dot(0), await dot((size + 1) * (size + 1) - 1)];
  notes.board = [first[0] - o.x - 16, first[1] - o.y - 16, last[0] - first[0] + 32, last[1] - first[1] + 32].map((v) => Math.round(v * 10) / 10);
  await d.wait(600);
  await d.clip("dead end", async () => {
    await d.wait(300);
    // A line drawn round a 0 would be a wrong stroke, so its own edges are left alone; this one breaks nothing yet, and turns to a ✕.
    await d.tap(await mid(dead[0]!), { hold: 50, after: 90 });
    await d.tap(await mid(dead[0]!), { hold: 50, after: 500 });
    for (const e of sure) await d.tap(await mid(e), { after: 550 });
    await d.wait(900);
  });
  // The demo's play region was 2 px taller than today's. Touches are kept as shares of it, so they land on the same squares.
  return (log) => {
    const { h } = (JSON.parse(readFileSync("scripts/fixtures/staged-demos/fences.json", "utf8")) as { log: { h: number } }).log;
    if (Math.abs(h - log.h) > 2) throw new Error(`the play region is ${log.h} px tall, the demo's ${h}`);
    log.h = h;
  };
}) satisfies GuidePlay;
