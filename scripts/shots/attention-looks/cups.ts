/** Three Cups' scenes (scripts/shots/attention-looks.ts): played with real taps on a real deal. */
import { CUPS_INTRO_MS, CUPS_LOWER_MS, CUPS_RESULT_MS, CUPS_SHOW_MS, cupsAnswerOf, cupsOpenMs, type CupsPuzzleData } from "../../../src/lib/duel/cups";
import type { Level } from "../../../src/lib/levels/levels";
import type { Scene } from "../attention-looks";
import { dealOf, openLooks, type BoxFigures, type Looks } from "./lib";

const SEED = 77;
/** The signed sheets' record: the fourth shuffle missed. */
const PICK_MS = 600;

/** Plays the first `n` shuffles, missing those in `wrong`; leaves the clock at the last pick. */
async function play(l: Looks, n: number, wrong: readonly number[]): Promise<number> {
  const deal = l.puzzle as unknown as CupsPuzzleData;
  let start = CUPS_INTRO_MS;
  let at = 120;
  for (let i = 0; i < n; i++) {
    const r = deal.rounds[i]!;
    const pick = cupsOpenMs(start, r) + PICK_MS;
    await l.jump(pick - at - 50);
    at = pick;
    const right = cupsAnswerOf(r);
    const slot = wrong.includes(i) ? (right + r.cups - 1) % r.cups : right;
    await l.page.evaluate((s) => document.querySelector(`[data-cups-cup="${s}"]`)!.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true })), slot);
    start = pick + CUPS_RESULT_MS;
  }
  await l.run(34);
  return start;
}

const scene = (level: Level, body: (l: Looks, deal: CupsPuzzleData) => Promise<void>): Scene => async ({ size, out, dpr }) => {
  const puzzle = await dealOf("cups", level, SEED);
  const l = await openLooks({ puzzle, size, agoMs: 0, out, dpr });
  await body(l, puzzle as unknown as CupsPuzzleData);
  await l.close();
};

const show = (level: Level, rounds: number, wrong: number[]) => scene(level, async (l, deal) => {
  const start = rounds ? await play(l, rounds, wrong) : CUPS_INTRO_MS;
  await l.jump(rounds ? CUPS_RESULT_MS + 600 : start + 480);
  await l.shot(`${level}-start`);
  void deal;
});
const mid = (level: Level, rounds: number, wrong: number[]) => scene(level, async (l, deal) => {
  if (rounds) await play(l, rounds, wrong);
  await l.jump((rounds ? CUPS_RESULT_MS : CUPS_INTRO_MS) + cupsOpenMs(0, deal.rounds[rounds]!) + 900);
  await l.shot(`${level}-mid`);
});
const swap = (part: number, name: string) => scene("expert", async (l, deal) => {
  await play(l, 6, [3]);
  const r = deal.rounds[6]!;
  await l.jump(CUPS_RESULT_MS + CUPS_SHOW_MS + CUPS_LOWER_MS + r.swapMs * part - 70);
  await l.shot(`expert-swap-${name}`);
});
const wrong = scene("normal", async (l) => {
  await play(l, 2, [1]);
  await l.run(500);
  await l.shot("normal-wrong");
});
const right = scene("normal", async (l) => {
  await play(l, 1, []);
  await l.run(500);
  await l.shot("normal-right");
});

const WIN: BoxFigures = { score: 192, parts: [["Finish", 150, 150], ["Speed", 30, 30], ["Accuracy", 12, 20]], line: "11 of 12 rounds right" };
const LOSS: BoxFigures = { score: 65, parts: [["Correct picks", 98, null], ["Missed picks", -33, null]], line: "9 of 12 rounds right" };
const end = (result: "win" | "loss", atMs: number | "box" | "count", name: string) => scene("expert", async (l) => {
  await play(l, 12, result === "win" ? [3] : [3, 7, 11]);
  await l.run(100);
  const outcome = result === "win" ? ({ result } as const) : ({ result, cause: "answer" } as const);
  const ms = result === "win" ? 3_900 : 3_500;
  if (typeof atMs === "number") await l.moment("finish", outcome, ms, atMs);
  else {
    await l.moment("box", outcome, Infinity, 0);
    await l.box(outcome, result === "win" ? WIN : LOSS, atMs === "box" ? 1 : 0.5);
  }
  await l.shot(`${result}-${name}`);
});

export const SCENES: Record<string, Scene> = {
  "easy-start": show("easy", 0, []),
  "easy-mid": mid("easy", 0, []),
  "normal-start": show("normal", 4, [1]),
  "normal-mid": mid("normal", 4, [1]),
  "hard-start": show("hard", 5, [2]),
  "hard-mid": mid("hard", 5, [2]),
  "expert-start": show("expert", 6, [3]),
  "expert-mid": mid("expert", 6, [3]),
  "swap-separating": swap(0.38, "separating"),
  "swap-passing": swap(0.5, "passing"),
  "swap-returning": swap(0.62, "returning"),
  wrong,
  right,
  "win-lift": end("win", 700, "lift"),
  "win-peak": end("win", 1_900, "peak"),
  "win-settle": end("win", 3_900, "settle"),
  "loss-lift": end("loss", 600, "lift"),
  "loss-peak": end("loss", 1_500, "peak"),
  "loss-settle": end("loss", 3_500, "settle"),
  "win-count": end("win", "count", "count"),
  "win-box": end("win", "box", "box"),
  "loss-box": end("loss", "box", "box"),
};

/** The answer reveal of a run with one miss, its slow replay open. */
SCENES["reveal"] = async ({ size, out, dpr }) => {
  const puzzle = await dealOf("cups", "expert", SEED);
  const deal = puzzle as unknown as CupsPuzzleData;
  const { encodeCupsLog } = await import("../../../src/lib/duel/cups");
  const picks: { slot: number; t: number }[] = [];
  let start = CUPS_INTRO_MS;
  deal.rounds.forEach((r, i) => {
    const ms = cupsOpenMs(start, r) + PICK_MS;
    const right = cupsAnswerOf(r);
    picks.push({ slot: i === 3 ? (right + 1) % r.cups : right, t: ms });
    start = ms + CUPS_RESULT_MS;
  });
  const l = await openLooks({ puzzle, size, agoMs: 0, out, dpr, view: "reveal", answer: encodeCupsLog(picks) });
  await l.page.evaluate(() => (document.querySelector("[data-cups-watch]") as HTMLElement | null)?.click());
  await l.run(900);
  await l.shot("reveal");
  await l.close();
};

/** The intro's picture, on its own. */
SCENES["intro"] = async ({ size, out, dpr }) => {
  const l = await openLooks({ puzzle: await dealOf("cups", "easy", SEED), size, agoMs: 0, out, dpr, view: "intro" });
  await l.shot("intro");
  await l.close();
};
