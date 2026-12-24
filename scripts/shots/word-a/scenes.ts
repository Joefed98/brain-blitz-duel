/** The boards and mid-play states Word part A's review tool captures (compare.ts): the signed pictures' own boards. */
import type { Page } from "playwright";

import { SW_EXPERT_LATTICE, SW_HARD_LATTICE } from "../../../src/lib/duel/swapword";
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

/* ------------------------------------------------------------------ Swapword */

const SW_X = [26, 432, 838, 1244] as const;
/** The round 4 sheet's four phones a row: 390×844 at `tall`, 375×667 (8 px in) at `short`. */
const SW_LOOK = (col: number, tall: number, short: number): Record<string, Crop> => ({
  "390x844": { file: "look/sheet.png", x: SW_X[col]!, y: tall, w: 390, h: 844 },
  "375x667": { file: "look/sheet.png", x: SW_X[col]! + 8, y: short, w: 375, h: 667 },
});
const SW_WIN = (col: number): Record<string, Crop> => ({ "390x844": { file: "finish/sheet.png", x: 26 + col * 406, y: 1080, w: 390, h: 844 } });
const SW_LOSS = (col: number): Record<string, Crop> => ({ "390x844": { file: "finish/loss-from-final/sheet.png", x: SW_X[col]!, y: 1076, w: 390, h: 844 } });
const SW_BOX = (row: 0 | 1, col: number): Record<string, Crop> => ({ "390x844": { file: "box/sheet.png", x: SW_X[col]!, y: row ? 1054 : 145, w: 390, h: 844 } });
const swapword = (start: string, solution: string, minSwaps: number, maxSwaps: number, extra: object = {}) =>
  ({ type: "swapword", swapwordRev: 9, start, solution, minSwaps, maxSwaps, timeLimitMs: 120_000, fullByMs: 60_000, ...extra }) as unknown as PuzzleData;
const SW_TALL = "STARAAGCRENGINENAAGED";
const tileMid = async (p: Page, t: number) => { const b = (await p.locator(`[data-sw-tile="${t}"]`).first().boundingBox())!; return [b.x + b.width / 2, b.y + b.height / 2] as const; };
/** Drags one tile onto another; `hold` leaves it in hand over the target. */
async function trade(p: Page, a: number, b: number, hold = false): Promise<void> {
  const [ax, ay] = await tileMid(p, a), [bx, by] = await tileMid(p, b);
  if (hold) { await p.locator(`[data-sw-tile="${a}"]`).click(); await p.mouse.move(bx, by); await p.mouse.down(); await p.waitForTimeout(120); return; }
  await p.mouse.move(ax, ay); await p.mouse.down(); await p.mouse.move(bx, by, { steps: 4 }); await p.mouse.up(); await p.waitForTimeout(420);
}
const swStart = swapword("RESIAAGGRDCNTNENAAGEA", SW_TALL, 8, 20);
const swMid = swapword("STARAAGGRECNINENAAGED", SW_TALL, 8, 14);
const swWin = swapword("STARAAGGRENCINENAAGED", SW_TALL, 8, 13);
const swHard = swapword("OPENAEREALLOTSAOEDSRSTACTSSALT", "OPENAEREALLOTSAOEDSRSTACTSSALT", 9, 17, { lattice: SW_HARD_LATTICE });
const swExpert = swapword("WSRIUERREEORNGOITOPREHICETSTONTAE", "PRINTERREEOIWCONTOUREHISETSTORAGE", 12, 18, { lattice: SW_EXPERT_LATTICE });
const swExpertMid = swapword("PRINTERREEORWCOITOUREHISETSTONAGE", "PRINTERREEOIWCONTOUREHISETSTORAGE", 12, 8, { lattice: SW_EXPERT_LATTICE });
const swWon = async (p: Page) => { await trade(p, 11, 7); };
const swBox = { score: 190, parts: [["Six words", 150, 150], ["Speed", 20, 30], ["Efficiency", 20, 20]], line: "6 words in 8 swaps" } as const;
const swLossBox = { score: 91, parts: [["Restored", 91, 130], ["Speed", 0, 30], ["Efficiency", 0, 20]], line: "7 of 10 letters restored" } as const;

const SWAPWORD: Scene[] = [
  { name: "swapword-start", puzzle: swStart, signed: SW_LOOK(0, 130, 1071) },
  { name: "swapword-mid", puzzle: swMid, signed: SW_LOOK(1, 130, 1071), play: (p) => trade(p, 10, 7, true) },
  { name: "swapword-expert", puzzle: swExpert, signed: SW_LOOK(0, 3540, 4481) },
  { name: "swapword-expert-mid", puzzle: swExpertMid, signed: SW_LOOK(1, 3540, 4481), play: (p) => trade(p, 15, 11, true) },
  { name: "swapword-hard", puzzle: swHard },
  { name: "swapword-win-start", puzzle: swWin, play: swWon, end: { win: true, at: 280 }, signed: SW_WIN(1) },
  { name: "swapword-win-peak", puzzle: swWin, play: swWon, end: { win: true, at: 1050 }, signed: SW_WIN(2) },
  { name: "swapword-win-follow", puzzle: swWin, play: swWon, end: { win: true, at: 1400 }, signed: SW_WIN(3) },
  { name: "swapword-win-settle", puzzle: swWin, play: swWon, end: { win: true }, signed: SW_WIN(4) },
  { name: "swapword-loss-peak", puzzle: swMid, end: { win: false, cause: "clock", at: 760 }, signed: SW_LOSS(1) },
  { name: "swapword-loss-settle", puzzle: swMid, end: { win: false, cause: "swaps" }, signed: SW_LOSS(2) },
  { name: "swapword-box-win", puzzle: swWin, play: swWon, end: { win: true, box: swBox }, signed: SW_BOX(0, 2) },
  { name: "swapword-box-loss", puzzle: swMid, end: { win: false, cause: "clock", box: swLossBox }, signed: SW_BOX(1, 2) },
  { name: "swapword-reveal", puzzle: { ...swMid, repair: "10-11,11-7" } as PuzzleData, reveal: { answer: "", correct: false, score: 91, yours: true } },
];

/* ------------------------------------------------------------------ Interlock */

const interlock = (size: number, tray: string, solution: string[], crossings: { cell: number; letter?: string }[], extra: object = {}) =>
  ({ type: "tilegrid", tileGridRev: 6, size, tiles: tray.length, tray: [...tray], solution: solution.flatMap((row) => [...row].map((c) => (c === "." ? "" : c))), crossings, timeLimitMs: 100_000, fullByMs: 60_000, ...extra }) as unknown as PuzzleData;
/** Lays tray tiles by letter on squares, in the order given; then picks one up over a square. */
const lay = (rows: string[], hold?: [string, number]) => async (p: Page) => {
  const letters = rows.flatMap((row) => [...row]);
  for (const [cell, letter] of letters.entries()) {
    if (letter === ".") continue;
    await p.locator("[data-tg-loose]", { hasText: new RegExp(`^${letter}$`) }).first().click();
    await p.locator(`[data-tg-cell="${cell}"]`).click({ position: { x: 12, y: 24 } });
  }
  await p.waitForTimeout(500);
  if (hold) {
    await p.locator("[data-tg-loose]", { hasText: new RegExp(`^${hold[0]}$`) }).first().click();
    await p.locator(`[data-tg-cell="${hold[1]}"]`).hover();
  } else await p.mouse.move(2, 2);
  await p.waitForTimeout(500);
};
const TG_E = ["......", "..M...", ".CAT..", "..P...", "..L...", "..EAST"];
const TG_N = [".......", "..M..P.", ".CAT.I.", "..P..R.", "..L..A.", "..EAST.", ".....E."];
const TG_X = ["........", "..M.P...", "KHAKI...", "..P.R...", "..L.A...", "..EAT...", "....E...", "TREASURE"];
const tgEasy = interlock(6, "MAPLEASTCT", TG_E, [{ cell: 14 }], { level: "easy" });
const tgNormal = interlock(7, "MAPLECTASTPIRAE", TG_N, [{ cell: 16 }, { cell: 40 }]);
const tgHard = interlock(8, "TREASUREMAPLEKHKIPI", TG_X, [{ cell: 18, letter: "A" }, { cell: 60, letter: "S" }]);
const tgExpert = interlock(8, "KHAKIMPLEATPIRESTREAURE", TG_X, [{ cell: 18 }, { cell: 42 }, { cell: 44 }, { cell: 60 }], { lightsOnDone: true });
const tgLost = lay([".......", "..M....", ".CAT...", "..P....", "..L....", "..EAST."]);
const tgBox = { score: 185, parts: [["Linked grid", 150, 150], ["Speed", 15, 30], ["First try", 20, 20]], line: "15 tiles · Both crossings" } as const;
const tgLossBox = { score: 82, parts: [["Linked tiles", 69, 120], ["Crossings", 13, 30], ["Speed", 0, 30]], line: "10 tiles · 1 of 2 crossings" } as const;

const INTERLOCK: Scene[] = [
  { name: "tilegrid-easy", puzzle: tgEasy, signed: LOOK("easy"), play: lay(["......", "..M...", "..A...", "..P...", "..L...", "..EAST"], ["C", 13]) },
  { name: "tilegrid-expert", puzzle: tgExpert, signed: LOOK("expert"), play: lay(["........", "..M.P...", "KHAKI...", "..P.R...", "..L.A...", "..EAT...", "....E...", "....S..."], ["T", 56]) },
  { name: "tilegrid-normal-start", puzzle: tgNormal },
  { name: "tilegrid-hard", puzzle: tgHard, play: lay(["........", "..M.....", "........", "..PI....", "..L.....", "..E.....", "........", "........"]) },
  { name: "tilegrid-win-start", puzzle: tgNormal, play: lay(TG_N), end: { win: true, at: 500 }, signed: END13(1, 0) },
  { name: "tilegrid-win-peak", puzzle: tgNormal, play: lay(TG_N), end: { win: true, at: 1400 }, signed: END13(2, 0) },
  { name: "tilegrid-win-follow", puzzle: tgNormal, play: lay(TG_N), end: { win: true, at: 2300 }, signed: END13(3, 0) },
  { name: "tilegrid-win-settle", puzzle: tgNormal, play: lay(TG_N), end: { win: true }, signed: END13(4, 0) },
  { name: "tilegrid-loss-peak", puzzle: tgNormal, play: tgLost, end: { win: false, cause: "clock", at: 1000 }, signed: END13(6, 0) },
  { name: "tilegrid-loss-settle", puzzle: tgNormal, play: tgLost, end: { win: false, cause: "clock" }, signed: END13(7, 0) },
  { name: "tilegrid-box-win", puzzle: tgNormal, play: lay(TG_N), end: { win: true, box: tgBox }, signed: END13(3, 1) },
  { name: "tilegrid-box-loss", puzzle: tgNormal, play: tgLost, end: { win: false, cause: "clock", box: tgLossBox }, signed: END13(6, 1) },
  { name: "tilegrid-reveal-solution", puzzle: tgNormal, reveal: { answer: ".........M....CAT....P....L....EAST.......", correct: false, score: 82 } },
];

/* ------------------------------------------------------------------ Forage */

const wh = (rows: string, target: number, extra: Record<string, unknown> = {}): PuzzleData =>
  ({ type: "wordhunt", grid: [...rows.replaceAll(" ", "")], golden: 15, wordHuntRev: 7, minLength: 4, target, lightFor: 27, timeLimitMs: 100_000, fullByMs: 45_000, ...extra }) as unknown as PuzzleData;
const WH_EASY = "STAEEP FLONAL ISOWNT BRREUD ICAROA TKCLSE", WH_EXPERT = "STXZEP FLONAL HQOWNT BRMEUD ICAROY JKCLSV";
/** Traces words tile by tile, then sends them; the last one can stay in the hand. */
const forage = (words: number[][], hand: number[] = []) => async (p: Page) => {
  const tap = (cell: number) => p.locator(`[data-game-stage] [data-cell="${cell}"]`).click();
  for (const word of words) {
    for (const cell of word) await tap(cell);
    await p.locator("[data-fg-submit]").click();
    await p.waitForTimeout(120);
  }
  for (const cell of hand) await tap(cell);
  await p.waitForTimeout(500);
};
const FLOWER = [6, 7, 14, 15, 21, 27];
/** FLOWER sent, then a finger dragging S, T, O and on towards N. */
const dragged = async (p: Page) => {
  await forage([FLOWER])(p);
  const mid = async (cell: number) => { const b = (await p.locator(`[data-game-stage] [data-cell="${cell}"]`).boundingBox())!; return [b.x + b.width / 2, b.y + b.height / 2] as const; };
  await p.mouse.move(...(await mid(0)));
  await p.mouse.down();
  for (const cell of [1, 8]) await p.mouse.move(...(await mid(cell)), { steps: 6 });
  const [x, y] = await mid(9);
  await p.mouse.move(x - 22, y + 8, { steps: 3 });
  await p.waitForTimeout(300);
};
const PLANT = [5, 11, 10, 16, 17], STONE = [0, 1, 8, 9, 4], BRICK = [18, 19, 24, 25, 31], CLOUD = [32, 33, 28, 22, 23], LOUD = [33, 28, 22, 23], SOUR = [34, 28, 22, 27];
const WH_LIT = [PLANT, STONE, BRICK, CLOUD];
const WH_WIN = [PLANT, STONE, BRICK, LOUD, SOUR, CLOUD, FLOWER];
const WH_LOSS = [PLANT, STONE, BRICK, LOUD];
const whWinBox = { score: 185, parts: [["Target", 150, 150], ["Speed", 15, 30], ["Coverage", 20, 20]], line: "27 of 36 tiles lit" } as const;
const whLossBox = { score: 71, parts: [["Value", 71, 149], ["Speed", 0, 30], ["Coverage", 0, 20]], line: "19 tiles · 4 words banked" } as const;
const whNormal = wh(WH_EXPERT, 55, { lightFor: 30 });

const FORAGE: Scene[] = [
  { name: "wordhunt-easy", puzzle: wh(WH_EASY, 45, { level: "easy", minLength: 3 }), signed: LOOK("easy"), play: forage(WH_LIT, FLOWER) },
  { name: "wordhunt-expert", puzzle: wh(WH_EXPERT, 80, { level: "expert", minLength: 3 }), signed: LOOK("expert"), play: forage(WH_LIT, FLOWER) },
  { name: "wordhunt-normal-start", puzzle: whNormal },
  { name: "wordhunt-hard", puzzle: wh(WH_EXPERT, 70, { level: "hard" }), play: dragged },
  { name: "wordhunt-win-start", puzzle: whNormal, play: forage(WH_WIN), end: { win: true, at: 700 }, signed: END13(1, 0) },
  { name: "wordhunt-win-peak", puzzle: whNormal, play: forage(WH_WIN), end: { win: true, at: 1700 }, signed: END13(2, 0) },
  { name: "wordhunt-win-follow", puzzle: whNormal, play: forage(WH_WIN), end: { win: true, at: 2600 }, signed: END13(3, 0) },
  { name: "wordhunt-win-settle", puzzle: whNormal, play: forage(WH_WIN), end: { win: true }, signed: END13(4, 0) },
  { name: "wordhunt-loss-peak", puzzle: whNormal, play: forage(WH_LOSS, FLOWER), end: { win: false, cause: "clock", at: 1000 }, signed: END13(6, 0) },
  { name: "wordhunt-loss-settle", puzzle: whNormal, play: forage(WH_LOSS, FLOWER), end: { win: false, cause: "clock" }, signed: END13(7, 0) },
  { name: "wordhunt-box-win", puzzle: whNormal, play: forage(WH_WIN), end: { win: true, box: whWinBox }, signed: END13(3, 1) },
  { name: "wordhunt-box-loss", puzzle: whNormal, play: forage(WH_LOSS, FLOWER), end: { win: false, cause: "clock", box: whLossBox }, signed: END13(6, 1) },
  { name: "wordhunt-reveal", puzzle: whNormal, reveal: { answer: "FLOWER,STONE,PLANT", correct: true, score: 185, extra: { value: 88, lit: 27, goldWords: ["FLOWER"], words: ["FLOWER", "STONE", "PLANT"], paths: [FLOWER, STONE, PLANT] } } },
];

export const SCENES: Scene[] = [...SLIDER, ...STRIKEOUT, ...SWAPWORD, ...INTERLOCK, ...FORAGE];
