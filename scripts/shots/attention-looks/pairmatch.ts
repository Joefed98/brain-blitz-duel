/** Matchmaker's scenes (scripts/shots/attention-looks.ts): played with real taps on a real deal. */
import { encodePairFlips } from "../../../src/lib/duel/pairmatch";
import type { PairPuzzleData } from "../../../src/lib/duel/types";
import type { Level } from "../../../src/lib/levels/levels";
import type { Scene } from "../attention-looks";
import { dealOf, openLooks, type BoxFigures, type Looks } from "./lib";

const SEED = 41;

const partners = (d: PairPuzzleData) => {
  const at = new Map<string, number[]>();
  d.cards.forEach((c, i) => at.set(`${c.shape}-${c.colour}`, [...(at.get(`${c.shape}-${c.colour}`) ?? []), i]));
  return [...at.values()] as [number, number][];
};
const tap = async (l: Looks, i: number, run = 60) => {
  await l.page.evaluate((n) => document.querySelectorAll("[data-pair-card]")[n]!.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true })), i);
  await l.run(run);
};

const scene = (level: Level, body: (l: Looks, d: PairPuzzleData) => Promise<void>): Scene => async ({ size, out, dpr }) => {
  const puzzle = await dealOf("pairmatch", level, SEED);
  const l = await openLooks({ puzzle, size, agoMs: 0, out, dpr });
  await body(l, puzzle as unknown as PairPuzzleData);
  await l.close();
};
const past = (d: PairPuzzleData) => (d.play?.previewMs ?? 0) + 400;

const show = (level: Level) => scene(level, async (l) => {
  await l.run(400);
  await l.shot(`${level}-start`);
});
const mid = (level: Level) => scene(level, async (l, d) => {
  await l.jump(past(d));
  const pairs = partners(d);
  for (const [a, b] of pairs.slice(0, Math.round(pairs.length * 0.3))) {
    await tap(l, a);
    await tap(l, b);
  }
  await tap(l, pairs[pairs.length - 1]![0], 700);
  await l.settle();
  await l.shot(`${level}-mid`);
});

async function finish(l: Looks, d: PairPuzzleData, win: boolean) {
  await l.jump(past(d));
  const pairs = partners(d);
  for (const [a, b] of win ? pairs : pairs.slice(0, -1)) {
    await tap(l, a, 30);
    await tap(l, b, 30);
  }
  await l.run(500);
  await l.settle();
}
const WIN = { result: "win" } as const;
const LOSS = { result: "loss", cause: "clock" } as const;
const WIN_BOX: BoxFigures = { score: 200, parts: [["All pairs", 150, 150], ["Speed", 30, 30], ["Memory", 20, 20]], line: "All 8 pairs matched" };
const LOSS_BOX: BoxFigures = { score: 58, parts: [["Matched pairs", 56, 130], ["Early matches", 2, 20]], line: "7 of 8 pairs matched" };

const ending = (name: string, level: Level, win: boolean, intoMs: number, box = false): Scene => scene(level, async (l, d) => {
  await finish(l, d, win);
  await l.moment(box ? "box" : "finish", win ? WIN : LOSS, box ? 5_000 : win ? 3_800 : 3_200, intoMs);
  await l.settle();
  if (box) await l.box(win ? WIN : LOSS, win ? WIN_BOX : LOSS_BOX);
  await l.shot(name);
});

export const SCENES: Record<string, Scene> = {
  ...Object.fromEntries((["easy", "normal", "hard", "expert"] as const).flatMap((v) => [[`${v}-start`, show(v)], [`${v}-mid`, mid(v)]])),
  "win-peak": ending("win-peak", "easy", true, 1_250),
  "win-wave2": ending("win-wave2", "expert", true, 2_250),
  "win-settle": ending("win-settle", "easy", true, 3_800),
  "loss-peak": ending("loss-peak", "easy", false, 1_550),
  "loss-settle": ending("loss-settle", "easy", false, 3_200),
  "expert-loss": ending("expert-loss", "expert", false, 3_200),
  "win-box": ending("win-box", "easy", true, 0, true),
  "loss-box": ending("loss-box", "easy", false, 0, true),
  reveal: async ({ size, out, dpr }) => {
    const puzzle = await dealOf("pairmatch", "normal", SEED);
    const flips = partners(puzzle as unknown as PairPuzzleData).slice(0, -4).flat();
    const l = await openLooks({ puzzle, size, agoMs: 0, out, dpr, view: "reveal", answer: encodePairFlips(flips) });
    await l.run(500);
    await l.shot("reveal");
    await l.close();
  },
  intro: async ({ size, out, dpr }) => {
    const l = await openLooks({ puzzle: await dealOf("pairmatch", "easy", SEED), size, agoMs: 0, out, dpr, view: "intro" });
    await l.run(300);
    await l.shot("intro");
    await l.close();
  },
};
