/** Bomb Defusal's scenes (scripts/shots/attention-looks.ts): the right steps taken with real taps on a real deal. */
import type { BombAction } from "../../../src/lib/duel/bomb";
import { decodeBombActions } from "../../../src/lib/duel/bomb";
import type { BombPuzzleData } from "../../../src/lib/duel/types";
import type { Level } from "../../../src/lib/levels/levels";
import type { Scene } from "../attention-looks";
import { dealOf, openLooks, type BoxFigures, type Looks } from "./lib";

const SEED = Number(process.env["LOOKS_SEED"] ?? 5);
const orderOf = (d: BombPuzzleData) => decodeBombActions(d.sequence ?? "");

const tapSteps = async (l: Looks, steps: readonly BombAction[]) => {
  for (const a of steps) {
    await l.page.evaluate((s) => (document.querySelector(s) as HTMLElement).click(), a[0] === "w" ? `[data-bomb-wire-row="${Number(a.slice(1)) + 1}"]` : `[data-bomb-key="${a.slice(1)}"]`);
    await l.run(320);
  }
};
const scene = (level: Level, body: (l: Looks, d: BombPuzzleData) => Promise<void>, agoMs = 0): Scene => async ({ size, out, dpr }) => {
  const puzzle = await dealOf("bomb", level, SEED);
  const l = await openLooks({ puzzle, size, agoMs, out, dpr });
  await body(l, puzzle as unknown as BombPuzzleData);
  await l.close();
};
const start = (level: Level) => scene(level, async (l) => {
  await l.run(500);
  await l.shot(`${level}-start`);
});
const mid = (level: Level) => scene(level, async (l, d) => {
  await tapSteps(l, orderOf(d).slice(0, 3));
  await l.page.evaluate(() => (document.querySelector("[data-bomb-card]") as HTMLElement | null)?.click());
  await l.run(500);
  await l.shot(`${level}-mid`);
}, 30_000);

const WIN = { result: "win" } as const;
const LOSS = { result: "loss", cause: "clock" } as const;
const WIN_BOX: BoxFigures = { score: 177, parts: [["Defusal", 150, 150], ["Speed", 7, 30], ["Clean sequence", 20, 20]], line: "Defused with 14.3 seconds left" };
const LOSS_BOX: BoxFigures = { score: 93, parts: [["Correct steps", 90, 130], ["Early actions", 3, 20]], line: "3 of 4 steps right" };
const ending = (name: string, level: Level, win: boolean, intoMs: number, box = false): Scene => scene(level, async (l, d) => {
  const order = orderOf(d);
  await tapSteps(l, win ? order : order.slice(0, -1));
  await l.moment(box ? "box" : "finish", win ? WIN : LOSS, box ? 5_000 : win ? 3_900 : 3_300, intoMs);
  if (box) await l.box(win ? WIN : LOSS, win ? WIN_BOX : LOSS_BOX);
  await l.shot(name);
}, 30_000);

export const SCENES: Record<string, Scene> = {
  ...Object.fromEntries((["easy", "normal", "hard", "expert"] as const).flatMap((v) => [[`${v}-start`, start(v)], [`${v}-mid`, mid(v)]])),
  // A failed attempt: the last two steps swapped, then Defuse.
  broken: scene("easy", async (l, d) => {
    const o = orderOf(d);
    await tapSteps(l, [o[0]!, o[1]!, o[3]!, o[2]!]);
    await l.page.evaluate(() => (document.querySelector(".bomb-go") as HTMLElement).click());
    await l.run(400);
    await l.shot("broken");
  }, 30_000),
  "win-start": ending("win-start", "easy", true, 1_000),
  "win-peak": ending("win-peak", "easy", true, 1_800),
  "win-follow": ending("win-follow", "easy", true, 2_800),
  "win-settle": ending("win-settle", "easy", true, 3_900),
  "loss-start": ending("loss-start", "easy", false, 800),
  "loss-peak": ending("loss-peak", "easy", false, 1_600),
  "loss-settle": ending("loss-settle", "easy", false, 3_300),
  "expert-win": ending("expert-win", "expert", true, 3_900),
  "win-box": ending("win-box", "easy", true, 0, true),
  "loss-box": ending("loss-box", "easy", false, 0, true),
  reveal: async ({ size, out, dpr }) => {
    const puzzle = await dealOf("bomb", "normal", SEED);
    const l = await openLooks({ puzzle, size, agoMs: 0, out, dpr, view: "reveal", answer: (puzzle as unknown as BombPuzzleData).sequence ?? "" });
    await l.run(6_000);
    await l.shot("reveal");
    await l.close();
  },
  intro: async ({ size, out, dpr }) => {
    const l = await openLooks({ puzzle: await dealOf("bomb", "easy", SEED), size, agoMs: 0, out, dpr, view: "intro" });
    await l.run(600);
    await l.shot("intro");
    await l.close();
  },
};
