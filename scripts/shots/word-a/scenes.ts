/** The boards and mid-play states Word part A's review tool captures (compare.ts): the signed pictures' own boards. */
import type { Page } from "playwright";

import type { PuzzleData, WordSlidePuzzleData } from "../../../src/lib/duel/types";

export interface Crop { file: string; x: number; y: number; w: number; h: number }
export interface Scene {
  name: string;
  puzzle: PuzzleData;
  play?: (page: Page) => Promise<void>;
  settle?: number;
  reduced?: boolean;
  sizes?: readonly string[];
  signed?: Record<string, Crop>;
  /** The round's end, stopped `at` ms into its finish (or settled, with the box up `boxAt` ms in). */
  end?: { win: boolean; cause?: string; at?: number; box?: BoxShot };
  /** The answer reveal instead of the play screen; `yours` presses the Yours side of the switch. */
  reveal?: RevealShot;
}
export interface RevealShot { answer: string; correct: boolean; score: number; extra?: Record<string, unknown>; yours?: boolean }
export interface BoxShot { score: number; parts: readonly [string, number, number][]; line: string; at?: number }

/** The round 8 look sheets: Easy left, Expert right; 390×844 above 375×667, at real size. */
const LOOK = (side: "easy" | "expert"): Record<string, Crop> => ({
  "390x844": { file: "look/sheet.png", x: side === "easy" ? 24 : 436, y: 110, w: 390, h: 844 },
  "375x667": { file: "look/sheet.png", x: side === "easy" ? 31 : 443, y: 1020, w: 375, h: 667 },
});

/** The finish and box sheets (2508 px wide): rows of six 390×844 phones drawn 390 px wide, Normal's board. */
const PHONES = [32, 438, 844, 1274, 1680, 2086] as const;
const END = (file: string, row: 0 | 1, col: number, tops: readonly [number, number] = [153, 1132]): Record<string, Crop> => ({ "390x844": { file, x: PHONES[col]!, y: tops[row], w: 390, h: 844 } });

/** The final-3 finish sheets (3320 px wide): eight 390×844 phones a row, the box's phones under them. */
const END13 = (col: number, row: 0 | 1): Record<string, Crop> => ({ "390x844": { file: "finish/sheet.png", x: FINAL_X[col]!, y: row ? 1132 : 153, w: 390, h: 844 } });
const FINAL_X = [32, 438, 844, 1250, 1656, 2086, 2492, 2898] as const;

/* ------------------------------------------------------------------ Slider */

const slider = (rows: string[], par: number, extra: Partial<WordSlidePuzzleData> = {}): WordSlidePuzzleData =>
  ({ type: "wordslide", grid: [...rows.join("")], par, words: rows, wordSlideRev: 8, size: rows.length, timeLimitMs: 100_000, fullByMs: 33_000, ...extra }) as WordSlidePuzzleData;

/** Swipes the row (dx) or column (dy) through a tile. */
async function swipe(page: Page, cell: number, dx: number, dy: number): Promise<void> {
  const b = (await page.locator(`[data-game-stage] [data-cell="${cell}"]`).first().boundingBox())!;
  const x = b.x + b.width / 2, y = b.y + b.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + dx, y + dy, { steps: 3 });
  await page.mouse.up();
  await page.waitForTimeout(170);
}
const there = async (page: Page, cell: number) => { await swipe(page, cell, 40, 0); await swipe(page, cell, -40, 0); };
/** Round and back to where it stood: `n` swipes of one row. */
const loop = async (page: Page, cell: number, n: number) => { for (let i = 0; i < n; i++) await swipe(page, cell, 40, 0); };
const lock = (page: Page, row: number) => page.locator(`[data-slide-lock="${row}"]`).click();

const SLIDER: Scene[] = [
  { name: "wordslide-easy", puzzle: slider(["MIST", "SAGE", "ERNF", "EAFL"], 6, { level: "easy" } as never), signed: LOOK("easy"), play: async (p) => { await there(p, 8); await there(p, 12); await lock(p, 1); } },
  { name: "wordslide-normal", puzzle: slider(["DALLY", "CRANE", "ROVEG", "LOOMB", "LANTP"], 8, { padlocks: 2 }), play: async (p) => { await there(p, 10); await there(p, 15); await swipe(p, 20, 40, 0); await lock(p, 1); } },
  { name: "wordslide-hard", puzzle: slider(["GARDEN", "PLANET", "ILVERS", "RIDGEB", "ORESTF", "ARKETM"], 7, { padlocks: 1, level: "hard" } as never), play: async (p) => { await there(p, 12); await lock(p, 0); } },
  {
    name: "wordslide-expert",
    puzzle: slider(["THUNDER", "LANTERN", "MYSTERY", "ARVESTH", "RCHARDO", "OURNEYJ", "APTAINC"], 12, { padlocks: 1, links: [[0, 2], [3, 6]], level: "expert" } as never),
    signed: LOOK("expert"),
    play: async (p) => { await swipe(p, 14, -40, 0); await there(p, 21); await there(p, 28); await there(p, 35); await lock(p, 1); },
  },
];

{
  const won = slider(["DALLY", "CRANE", "GROVE", "BLOOM", "LANTP"], 8, { padlocks: 2 });
  const lost = SLIDER[1]!.puzzle;
  const winPlay = async (p: Page) => { await loop(p, 10, 5); await there(p, 15); await lock(p, 1); };
  const lossPlay = async (p: Page) => { await loop(p, 10, 5); await lock(p, 1); };
  const box = { score: 185, parts: [["Completion", 150, 150], ["Speed", 15, 30], ["Move efficiency", 20, 20]], line: "5 words in 8 moves · On par" } as const;
  const lossBox = { score: 75, parts: [["Progress", 75, 100], ["Speed", 0, 30], ["Move efficiency", 0, 20]], line: "2 of 5 words · 3 slides short" } as const;
  const solve = async (p: Page) => { await winPlay(p); await swipe(p, 20, 40, 0); };
  SLIDER.push(
    { name: "wordslide-win-peak", puzzle: won, play: solve, end: { win: true, at: 900 }, signed: END("finish/sheet.png", 0, 1) },
    { name: "wordslide-win-settle", puzzle: won, play: solve, end: { win: true }, signed: END("finish/sheet.png", 0, 2) },
    { name: "wordslide-loss-peak", puzzle: lost, play: lossPlay, end: { win: false, cause: "clock", at: 1900 }, signed: END("finish/sheet.png", 0, 4) },
    { name: "wordslide-loss-settle", puzzle: lost, play: lossPlay, end: { win: false, cause: "clock" }, signed: END("finish/sheet.png", 0, 5) },
    { name: "wordslide-box-win-turning", puzzle: won, play: solve, end: { win: true, box: { ...box, at: 480 } }, signed: END("box/sheet.png", 1, 1) },
    { name: "wordslide-box-win", puzzle: won, play: solve, end: { win: true, box }, signed: END("box/sheet.png", 1, 2) },
    { name: "wordslide-box-loss", puzzle: lost, play: lossPlay, end: { win: false, cause: "clock", box: lossBox }, signed: END("box/sheet.png", 1, 5) },
    { name: "wordslide-reveal-solution", puzzle: { ...won, words: ["DALLY", "CRANE", "GROVE", "BLOOM", "PLANT"] } as PuzzleData, reveal: { answer: "R4>", correct: true, score: 185 } },
    { name: "wordslide-reveal-yours", puzzle: { ...lost, words: ["DALLY", "CRANE", "GROVE", "BLOOM", "PLANT"] } as PuzzleData, reveal: { answer: "", correct: false, score: 75, extra: { validRows: [0, 1] }, yours: true } },
  );
}

/* ------------------------------------------------------------------ Strikeout */

const strikeout = (words: string[], givens: string[], maxStrikes: number, maxVowels: number, level: string) =>
  ({ type: "strikeout", strikeoutRev: 10, words, givens, maxStrikes, maxVowels, level, timeLimitMs: 120_000, fullByMs: 45_000 }) as unknown as PuzzleData;
/** Keys on the pad, a digit a word to tap ("0Y 1E"): each guess waits for the board. */
async function strikes(page: Page, moves: string): Promise<void> {
  for (const move of moves.split(" ")) {
    const row = page.locator(`[data-so-row="${move[0]}"]`);
    if ((await row.getAttribute("aria-current")) !== "true") await row.click();
    await page.locator(`[data-key="${move[1]}"]`).click();
    await page.waitForTimeout(260);
  }
}
const shareT = async (p: Page) => { await p.locator("[data-so-share]").click(); await p.locator('[data-key="T"]').click(); };
const EASY5 = ["JOURNEY", "LANTERN", "CHAPTER", "STATION", "PAINTER"];
const HARD5 = ["TOGETHER", "BASEMENT", "DISTANCE", "STERLING", "MOUNTAIN"];
const NORMAL_GIVENS = ["JOURNE_", "LANT_RN", "CH_P__R", "S_A_IO_", "P_IN_E_"];
const midNormal = strikeout(EASY5, NORMAL_GIVENS, 12, 3, "normal");
const winNormal = strikeout(EASY5, ["JOURNE_", "LANTERN", "CHAPTER", "STATION", "PAINTE_"], 12, 3, "normal");
const soWon = async (p: Page) => { await strikes(p, "0B 0C 0D 0Y 4R"); };
const soLost = async (p: Page) => { await strikes(p, "0B 0Y 1E 2E 3E 3U"); await p.locator('[data-so-row="2"]').click(); };
const soBox = { score: 179, parts: [["Words", 150, 150], ["Speed", 15, 30], ["Accuracy", 14, 20]], line: "5 words · 9 strikes left" } as const;
const soLossBox = { score: 88, parts: [["Words", 52, 90], ["Letters", 36, 60], ["Speed", 0, 30]], line: "2 words · 9 strikes left" } as const;

const STRIKEOUT: Scene[] = [
  { name: "strikeout-easy", puzzle: strikeout(EASY5, NORMAL_GIVENS, 14, 4, "easy"), signed: LOOK("easy"), play: async (p) => { await strikes(p, "0Y 1E 2E 3E 3U"); await p.locator('[data-so-row="2"]').click(); await shareT(p); } },
  { name: "strikeout-expert", puzzle: strikeout(HARD5, ["TOGETHE_", "BASEMEN_", "D_S_____", "S__R____", "M__N____"], 12, 2, "expert"), signed: LOOK("expert"), play: async (p) => { await strikes(p, "0R 1T 2A 2B 3I 3O"); await p.locator('[data-so-row="2"]').click(); await shareT(p); } },
  { name: "strikeout-start", puzzle: strikeout(EASY5, ["J_U__EY", "L_N_E_N", "C_A_T_R", "S__T_ON", "P_I_T_R"], 12, 3, "normal") },
  { name: "strikeout-solving", puzzle: midNormal, play: async (p) => { await strikes(p, "0Y 1E 2A 2Q"); await p.locator('[data-key-action]').last().click(); await p.locator('[data-key="T"]').click(); } },
  { name: "strikeout-win-start", puzzle: winNormal, play: soWon, end: { win: true, at: 480 }, signed: END13(1, 0) },
  { name: "strikeout-win-peak", puzzle: winNormal, play: soWon, end: { win: true, at: 1330 }, signed: END13(2, 0) },
  { name: "strikeout-win-settle", puzzle: winNormal, play: soWon, end: { win: true }, signed: END13(4, 0) },
  { name: "strikeout-loss-peak", puzzle: midNormal, play: soLost, end: { win: false, cause: "clock", at: 1500 }, signed: END13(6, 0) },
  { name: "strikeout-loss-settle", puzzle: midNormal, play: soLost, end: { win: false, cause: "strikes" }, signed: END13(7, 0) },
  { name: "strikeout-box-win", puzzle: winNormal, play: soWon, end: { win: true, box: soBox }, signed: END13(3, 1) },
  { name: "strikeout-box-loss", puzzle: midNormal, play: soLost, end: { win: false, cause: "clock", box: soLossBox }, signed: END13(6, 1) },
  { name: "strikeout-reveal", puzzle: midNormal, reveal: { answer: "0Y,1E,2E,3E,3U,2B", correct: false, score: 88 } },
];

export const SCENES: Scene[] = [...SLIDER, ...STRIKEOUT];
