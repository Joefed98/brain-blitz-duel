/** Common Ground's scenes (scripts/shots/attention-looks.ts): played with real taps on a real deal. */
import { commonSymbol, encodeCommonGroundTaps, type CommonGroundPuzzleData } from "../../../src/lib/duel/commonGround";
import type { Level } from "../../../src/lib/levels/levels";
import type { Scene } from "../attention-looks";
import { dealOf, openLooks, type BoxFigures, type Looks } from "./lib";

const SEED = 41;

const sharedOf = (d: CommonGroundPuzzleData, i: number) => commonSymbol(d.cards[i]!, d.cards[i + 1]!);
const tap = async (l: Looks, card: number, s: number, run = 40) => {
  await l.page.evaluate(([c, n]) => document.querySelector(`[data-card="${c}"] [data-symbol="${n}"]`)!.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true })), [card, s] as const);
  await l.run(run);
};
const pairs = async (l: Looks, d: CommonGroundPuzzleData, n: number) => {
  for (let i = 0; i < n; i++) {
    await l.jump(260);
    await tap(l, i, sharedOf(d, i));
  }
  await l.jump(500);
};

const scene = (level: Level, body: (l: Looks, d: CommonGroundPuzzleData) => Promise<void>): Scene => async ({ size, out, dpr }) => {
  const puzzle = await dealOf("commonground", level, SEED);
  const l = await openLooks({ puzzle, size, agoMs: 0, out, dpr });
  await body(l, puzzle as unknown as CommonGroundPuzzleData);
  await l.close();
};
const start = (level: Level) => scene(level, async (l) => {
  await l.run(300);
  await l.shot(`${level}-start`);
});
const mid = (level: Level) => scene(level, async (l, d) => {
  await pairs(l, d, 8);
  await tap(l, 8, d.cards[8]!.find((s) => s !== sharedOf(d, 8))!, 300);
  await l.shot(`${level}-mid`);
});

const WIN = { result: "win" } as const;
const LOSS = { result: "loss", cause: "clock" } as const;
const WIN_BOX: BoxFigures = { score: 200, parts: [["All pairs", 150, 150], ["Speed", 30, 30], ["Accuracy", 20, 20]], line: "All 24 pairs found, no wrong taps" };
const LOSS_BOX: BoxFigures = { score: 119, parts: [["Pairs", 124, 130], ["Wrong taps", -5, 0]], line: "23 of 24 pairs found" };
const ending = (name: string, level: Level, win: boolean, intoMs: number, box = false): Scene => scene(level, async (l, d) => {
  await pairs(l, d, win ? d.fullAt : d.fullAt - 1);
  await l.moment(box ? "box" : "finish", win ? WIN : LOSS, box ? 5_000 : win ? 3_600 : 3_400, intoMs);
  if (box) await l.box(win ? WIN : LOSS, win ? WIN_BOX : LOSS_BOX);
  await l.shot(name);
});

export const SCENES: Record<string, Scene> = {
  ...Object.fromEntries((["easy", "normal", "hard", "expert"] as const).flatMap((v) => [[`${v}-start`, start(v)], [`${v}-mid`, mid(v)]])),
  "win-start": ending("win-start", "easy", true, 800),
  "win-peak": ending("win-peak", "easy", true, 1_750),
  "win-settle": ending("win-settle", "easy", true, 3_600),
  "expert-win": ending("expert-win", "expert", true, 3_600),
  "loss-start": ending("loss-start", "easy", false, 650),
  "loss-peak": ending("loss-peak", "easy", false, 1_500),
  "loss-settle": ending("loss-settle", "easy", false, 3_400),
  "win-box": ending("win-box", "easy", true, 0, true),
  "loss-box": ending("loss-box", "easy", false, 0, true),
  reveal: async ({ size, out, dpr }) => {
    const puzzle = await dealOf("commonground", "normal", SEED);
    const d = puzzle as unknown as CommonGroundPuzzleData;
    const taps = Array.from({ length: 15 }, (_, i) => ({ s: sharedOf(d, i), t: 1_000 + i * 1_400 + (i > 6 ? 2_100 : 0) }));
    const l = await openLooks({ puzzle, size, agoMs: 0, out, dpr, view: "reveal", answer: encodeCommonGroundTaps(taps) });
    await l.run(600);
    await l.shot("reveal");
    await l.close();
  },
  intro: async ({ size, out, dpr }) => {
    const l = await openLooks({ puzzle: await dealOf("commonground", "easy", SEED), size, agoMs: 0, out, dpr, view: "intro" });
    await l.run(600);
    await l.shot("intro");
    await l.close();
  },
};
