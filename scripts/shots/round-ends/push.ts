import type { Page } from "playwright";
import type { PushPuzzleData } from "../../../src/lib/duel/types";
import { answered, dealt, end, heave } from "./_patternB";
import type { Recipes } from "./recipe";

const room = (p: PushPuzzleData) => [p.walls, p.crates, p.targets, p.pusher].join("|");
const mid = (level: "easy" | "expert") => async ({ page }: { page: Page }) => {
  const full = answered("push", level, await dealt<PushPuzzleData>(page), (a, b) => room(a) === room(b));
  await heave(page, full, Math.ceil(full.solution!.split(",").length * 0.45));
};

export default {
  easy: { level: "easy", play: mid("easy") },
  expert: { level: "expert", play: mid("expert") },
  win: end(({ page, puzzle }) => heave(page, puzzle as unknown as PushPuzzleData)),
  // Two pushes short; the clock ends it.
  "loss-clock": end(({ page, puzzle }) => heave(page, puzzle as unknown as PushPuzzleData, 2)),
} satisfies Recipes;
