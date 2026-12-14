/**
 * The ten Word games (from the Word polish captures, #45): a few honest inputs for
 * mid-play, the completion effect through the dev `duelz-dev-word-finish` event on the
 * board as it stands, and a full answer for the "full" reveal.
 *
 * Stage 12 (4 Dec 2026): every game but Letterfall also gets a real solve. The finish games are seeded one move short
 * through their stage state (Interlock, Slider, Lookout, Roundabout, Cryptogrid, Swapword) and finished with one real
 * input, or (Strikeout) solved word by word from the start; the open games (Nucleus, Forage) enter real words worth
 * 120+ and wait for the clock, when the finish plays. Each solve resolves when the stage hands its answer to practice's
 * grade call, the moment the finish starts.
 */
import type { Page } from "playwright";

// The dictionary is already loaded by the examples (generate.server), so a static import costs nothing.
import { isWord, wordsFrom } from "../../../src/lib/duel/dictionary.server";
import { lwJarDrops } from "../../../src/lib/duel/letterWheel";
import { swapwordSwaps, wordAnswer, wordSlideLine } from "../word-answers";
import { isPracticeGrade, STAGE, type Driver, type FullPuzzle } from "../driver";

/** The drawn play area of each game (union of matches). */
const BOARD: Record<string, string> = {
  wordsmith: "[data-game-stage] .wordsmith-ring",
  wordhunt: "[data-game-stage] .puzzle-board",
  tilegrid: '[data-game-stage] [aria-label="Interlock board"]',
  wordslide: '[data-game-stage] [data-game-arena="fixed"]',
  wordsearch: "[data-game-stage] [data-play-area]",
  letterwheel:
    '[data-game-stage] [data-arena-part="letterwheel-board"] > div, [data-game-stage] [data-play-area]',
  strikeout: '[data-game-stage] [data-game-arena="strikeout"] > div',
  codeword: '[data-game-stage] [data-game-arena="codeword"] > div',
  swapword: '[data-game-stage] [aria-label="Swapword board"]',
  wordfall: "[data-game-stage] canvas",
};

async function centre(page: Page, selector: string, index = 0): Promise<[number, number] | null> {
  const box = await page.locator(selector).nth(index).boundingBox();
  return box ? [box.x + box.width / 2, box.y + box.height / 2] : null;
}
async function tap(page: Page, selector: string, index = 0) {
  const c = await centre(page, selector, index);
  if (c) await page.mouse.click(c[0], c[1]);
  await page.waitForTimeout(160);
}

/** A few honest inputs so mid-play shows a board in use. */
async function midPlay(page: Page, game: string, puzzle: FullPuzzle) {
  switch (game) {
    case "wordsmith": {
      // Word depth (wordsmithRev 3): enter the word that uses every tile, so the gold pangram badge shows;
      // then three tiles of the next word.
      const p = puzzle as FullPuzzle & { letters?: string[]; source?: string; words?: { word: string }[] };
      const letters = p.letters ?? [];
      const pangram = p.source ?? p.words?.find((w) => w.word.length >= letters.length)?.word;
      if (pangram) {
        const used: number[] = [];
        for (const ch of pangram) {
          const i = letters.findIndex((l, k) => l === ch && !used.includes(k));
          if (i < 0) break;
          used.push(i);
          await tap(page, `[data-wordsmith-tile="${i}"]`);
        }
        await page.getByRole("button", { name: "Enter" }).click();
        await page.waitForTimeout(900);
      }
      for (const i of [4, 0, 2]) await tap(page, `[data-wordsmith-tile="${i}"]`);
      break;
    }
    case "wordhunt": {
      // Word depth (wordHuntRev 3): trace a long word through the golden tile and submit it, so the counter, the
      // "×2 ★" chip and the best-word line show the multipliers; then start a second trace on the 6×6 board.
      const p = puzzle as FullPuzzle & { golden?: number; words?: { word: string; path: number[] }[] };
      const golden = p.golden;
      const long = (p.words ?? []).find((w) => w.word.length >= 6 && typeof golden === "number" && w.path.includes(golden));
      if (long) {
        for (const cell of long.path) await tap(page, "[data-cell]", cell);
        await page.getByRole("button", { name: "Submit" }).click();
        await page.waitForTimeout(500);
      }
      const next = (p.words ?? []).find((w) => w !== long && w.word.length >= 5);
      for (const cell of (next?.path ?? [0, 1]).slice(0, 3)) await tap(page, "[data-cell]", cell);
      break;
    }
    case "tilegrid": {
      // Place the example solution's first across word (a real word, so it can light up).
      const grid = wordAnswer(puzzle) ?? "";
      const rows = grid.match(/.{7}/g) ?? [];
      const row = rows.findIndex((r) => /[A-Z]{3,}/.test(r));
      const m = row >= 0 ? /[A-Z]{3,}/.exec(rows[row]!.replace(/\./g, " ")) : null;
      if (m)
        for (let i = 0; i < m[0].length; i++) {
          await page
            .locator('[data-game-controls="tray"] .word-letter-tile', {
              hasText: new RegExp(`^${m[0][i]}$`),
            })
            .first()
            .click();
          await page.waitForTimeout(120);
          await tap(page, ".interlock-cell", row * 7 + m.index + i);
        }
      await page.waitForTimeout(800);
      break;
    }
    case "wordslide": {
      const c = await centre(page, "[data-cell]", 7);
      if (c) {
        await page.mouse.move(c[0], c[1]);
        await page.mouse.down();
        await page.mouse.move(c[0] + 60, c[1], { steps: 4 });
        await page.mouse.up();
      }
      break;
    }
    case "wordsearch": {
      // Drag out the example's first hidden word, then (word depth, wordSearchRev 3) the hidden bonus word, so the
      // gold star chip shows it.
      const drag = async (a: number, b: number) => {
        const from = await centre(page, "[data-game-stage] [data-play-area] > div", a);
        const to = await centre(page, "[data-game-stage] [data-play-area] > div", b);
        if (from && to) {
          await page.mouse.move(from[0], from[1]);
          await page.mouse.down();
          await page.mouse.move(to[0], to[1], { steps: 8 });
          await page.mouse.up();
        }
        await page.waitForTimeout(800);
      };
      const [a, b] = (wordAnswer(puzzle) ?? "").split(",")[0]!.split(".").map(Number);
      await drag(a!, b!);
      const bonus = (puzzle as FullPuzzle & { bonus?: { cells: number[] } }).bonus;
      if (bonus) await drag(bonus.cells[0]!, bonus.cells.at(-1)!);
      break;
    }
    case "letterwheel": {
      // Word depth (wheelRev 2): a bonus word drops into the jar, then the shortest crossword word fills its slot.
      const p = puzzle as FullPuzzle & { letters?: string; words?: string[] };
      const letters = p.letters ?? "";
      const words = p.words ?? [];
      const spell = async (word: string) => {
        const used: number[] = [];
        for (const ch of word) {
          const i = [...letters].findIndex((l, k) => l === ch && !used.includes(k));
          if (i < 0) return;
          used.push(i);
          // The redesign: the wheel docks as a puck and grows once touched, so it is measured before every tap.
          await page.waitForTimeout(200);
          const box = await page.locator("[data-lw-wheel]").first().boundingBox();
          if (!box) return;
          const a = -Math.PI / 2 + (2 * Math.PI * i) / letters.length;
          await page.mouse.click(box.x + (box.width * (50 + 36 * Math.cos(a))) / 100, box.y + (box.height * (50 + 36 * Math.sin(a))) / 100);
          await page.waitForTimeout(120);
        }
        await page.getByRole("button", { name: "Submit" }).click();
        await page.waitForTimeout(700);
      };
      const { wordsFrom, isWord } = await import("../../../src/lib/duel/dictionary.server");
      const slots = new Set(words);
      const bonus = wordsFrom(letters, 4, true).map((w) => w.toUpperCase()).filter((w) => !slots.has(w) && isWord(w));
      for (const w of bonus.slice(0, 2)) await spell(w);
      const short = [...words].sort((x, y) => x.length - y.length)[0];
      if (short) await spell(short);
      break;
    }
    case "strikeout": {
      // Word depth (strikeoutRev 5): solve the first word early (Solve with its hidden letters typed), so the gold
      // early-solve pill shows; then a few guesses on the second word.
      const p = puzzle as FullPuzzle & { words?: string[]; givens?: string[] };
      const word = p.words?.[0];
      const given = p.givens?.[0];
      if (word && given) {
        await page.getByRole("button", { name: "Solve" }).click();
        await page.waitForTimeout(160);
        for (let i = 0; i < word.length; i++) if (given[i] === "_") await tap(page, `[data-key="${word[i]}"]`);
        await page.getByRole("button", { name: "Solve" }).click();
        await page.waitForTimeout(900);
      }
      for (const k of ["E", "R"]) await tap(page, `[data-key="${k}"]`);
      await page.waitForTimeout(600);
      break;
    }
    case "codeword":
      await tap(page, "[data-cw-cell]", 3);
      break;
    case "swapword":
      // Word depth (swapwordRev 4): one swap so the par pill counts it ("1 used · par N"), then a tile picked up.
      await tap(page, "[data-sw-tile]", 1);
      await tap(page, "[data-sw-tile]", 2);
      await page.waitForTimeout(500);
      await tap(page, "[data-sw-tile]", 1);
      break;
    case "wordfall":
      for (const [x, y] of [
        [0.3, 0.85],
        [0.45, 0.85],
        [0.45, 0.75],
      ] as const) {
        const box = await page.locator("[data-game-stage] canvas").boundingBox();
        if (box) await page.mouse.click(box.x + box.width * x, box.y + box.height * y);
        await page.waitForTimeout(200);
      }
      break;
  }
  await page.waitForTimeout(500);
}


/** Runs `input`, then waits for the stage's answer to reach practice's grade call (the moment its finish starts). */
async function untilGraded(page: Page, input: () => Promise<void>, timeout = 60_000) {
  const graded = page.waitForRequest((r) => isPracticeGrade(r.url()), { timeout });
  await input();
  await graded;
}

/** The pointer down at a point, moved to another in small steps, and up. */
async function swipe(page: Page, from: [number, number], to: [number, number]) {
  await page.mouse.move(from[0], from[1]);
  await page.mouse.down();
  await page.mouse.move(to[0], to[1], { steps: 8 });
  await page.mouse.up();
}

/** Spells a word on Roundabout's wheel (the letters in their dealt order round the circle) and submits it. */
async function spellOnWheel(page: Page, letters: string, word: string) {
  const used: number[] = [];
  for (const ch of word) {
    const i = [...letters].findIndex((l, k) => l === ch && !used.includes(k));
    if (i < 0) throw new Error(`letterwheel: no ${ch} left for ${word}`);
    used.push(i);
    // The redesign: the wheel docks as a puck and grows once touched, so it is measured before every tap.
    await page.waitForTimeout(200);
    const box = await page.locator("[data-lw-wheel]").first().boundingBox();
    if (!box) throw new Error("letterwheel: no wheel");
    const a = -Math.PI / 2 + (2 * Math.PI * i) / letters.length;
    await page.mouse.click(box.x + (box.width * (50 + 36 * Math.cos(a))) / 100, box.y + (box.height * (50 + 36 * Math.sin(a))) / 100);
    await page.waitForTimeout(120);
  }
  await page.getByRole("button", { name: "Submit" }).click();
}

/** Stage-state values one move short of the solve (the games whose stage restores its board from them). */
function nearSolved(game: string, puzzle: FullPuzzle): Record<string, unknown> | undefined {
  const p = puzzle as FullPuzzle & Record<string, never>;
  switch (game) {
    case "tilegrid": {
      // Every tray tile on its square of the dealt crossword; Done is the solving input.
      const tray = [...(p.tray as string[])];
      const taken = new Set<number>();
      const placed = (p.solution as string[]).map((letter) => {
        if (!letter) return null;
        const tile = tray.findIndex((l, k) => l === letter && !taken.has(k));
        taken.add(tile);
        return tile;
      });
      return { placed };
    }
    case "wordslide":
      return { slideTokens: wordSlideLine(puzzle).slice(0, -1) };
    case "wordsearch": {
      // Every word but the last and the bonus found; dragging out the last one ends the round.
      const placements = (p.placements as { word: string; cells: number[] }[]).slice(0, -1);
      const bonus = p.bonus as { word: string; cells: number[] } | undefined;
      return {
        wsSelections: [...placements.map((pl) => [...pl.cells]), ...(bonus ? [[...bonus.cells]] : [])],
        wsFound: placements.map((pl) => ({ word: pl.word, cells: [...pl.cells] })),
        wsBonus: bonus ? { word: bonus.word, cells: [...bonus.cells] } : null,
      };
    }
    case "letterwheel": {
      // Every crossword word in its slot but the last one (traced on the wheel in the solve).
      // The bonus jar filled with real words not in the crossword (its points are part of a perfect run).
      const words = p.words as string[];
      const last = LETTERWHEEL_LAST(words);
      const bonus = letterwheelBonus(p.letters as string, words, (p.jarSize as number | undefined) ?? 30);
      return {
        lwFilled: words.map((w, i) => (i === last ? null : w)),
        lwLog: [...bonus, ...words.filter((_, i) => i !== last)],
        lwMisses: 0,
        lwBonus: bonus,
      };
    }
    case "codeword": {
      // Every number decoded but the last one, which is selected; its letter is the solving input.
      const given = new Set((p.givens as { n: number }[]).map((g) => g.n));
      const sol = p.solution as string;
      const open = [...sol].flatMap((letter, i) => (given.has(i + 1) ? [] : [{ n: i + 1, letter }]));
      const last = open.at(-1)!;
      return { cwActions: open.slice(0, -1), cwSelected: last.n, cwSolved: false };
    }
    case "swapword":
      return { swSwaps: swapwordSwaps(puzzle).slice(0, -1), swMarks: null, swResult: { solved: false, over: false } };
    default:
      return undefined;
  }
}

/** Real words from Roundabout's wheel that are not crossword words, enough to fill a jar of `size` drops. */
function letterwheelBonus(letters: string, words: readonly string[], size: number): string[] {
  const slots = new Set(words);
  const out: string[] = [];
  let drops = 0;
  for (const w of wordsFrom(letters, 3, true).map((x) => x.toUpperCase())) {
    if (drops >= size) break;
    if (slots.has(w) || out.includes(w) || !isWord(w)) continue;
    out.push(w);
    drops += lwJarDrops(w);
  }
  return out;
}

/** Roundabout's word left for the solve: its shortest (fewest taps). */
function LETTERWHEEL_LAST(words: readonly string[]): number {
  let at = 0;
  words.forEach((w, i) => {
    if (w.length < words[at]!.length) at = i;
  });
  return at;
}

/** Real inputs that finish the example (after nearSolved's seed, or from the start where the game has none). */
async function solve(page: Page, game: string, puzzle: FullPuzzle) {
  const p = puzzle as FullPuzzle & Record<string, never>;
  switch (game) {
    case "tilegrid":
      await untilGraded(page, () => page.getByRole("button", { name: "Done", exact: true }).click());
      return;
    case "wordslide": {
      const last = wordSlideLine(puzzle).at(-1)!;
      const m = /^([rc])(\d)([+-])$/.exec(last)!;
      const size = Math.round(Math.sqrt((p.grid as string[]).length));
      const index = Number(m[2]);
      const mid = Math.floor(size / 2);
      const cell = m[1] === "r" ? index * size + mid : mid * size + index;
      const c = await centre(page, `[data-game-stage] [data-cell="${cell}"]`);
      if (!c) throw new Error("wordslide: no cell");
      const d = m[3] === "+" ? 60 : -60;
      await untilGraded(page, () => swipe(page, c, m[1] === "r" ? [c[0] + d, c[1]] : [c[0], c[1] + d]));
      return;
    }
    case "wordsearch": {
      const cells = (p.placements as { cells: number[] }[]).at(-1)!.cells;
      const from = await centre(page, "[data-game-stage] [data-play-area] > div", cells[0]!);
      const to = await centre(page, "[data-game-stage] [data-play-area] > div", cells.at(-1)!);
      if (!from || !to) throw new Error("wordsearch: no cells");
      await untilGraded(page, () => swipe(page, from, to));
      return;
    }
    case "letterwheel": {
      const words = p.words as string[];
      await untilGraded(page, () => spellOnWheel(page, p.letters as string, words[LETTERWHEEL_LAST(words)]!));
      return;
    }
    case "codeword": {
      const sol = p.solution as string;
      const given = new Set((p.givens as { n: number }[]).map((g) => g.n));
      const lastN = [...sol].map((_, i) => i + 1).filter((n) => !given.has(n)).at(-1)!;
      await untilGraded(page, () => page.locator(`[data-game-stage] [data-key="${sol[lastN - 1]}"]`).first().click());
      return;
    }
    case "swapword": {
      const [a, b] = swapwordSwaps(puzzle).at(-1)!;
      // The starting marks arrive from the server first (a tile marked home can't be picked up).
      await page.waitForTimeout(1200);
      await tap(page, `[data-game-stage] [data-sw-tile="${a}"]`);
      await untilGraded(page, () => tap(page, `[data-game-stage] [data-sw-tile="${b}"]`));
      return;
    }
    case "strikeout": {
      // Every word solved early with Solve (its hidden letters typed), from the start; the last Solve finishes.
      const words = p.words as string[];
      const givens = p.givens as string[];
      for (let w = 0; w < words.length; w++) {
        const word = words[w]!.toUpperCase();
        const given = givens[w]!;
        await page.getByRole("button", { name: "Solve" }).click();
        await page.waitForTimeout(160);
        for (let i = 0; i < word.length; i++) if (given[i] === "_") await tap(page, `[data-game-stage] [data-key="${word[i]}"]`);
        const submit = () => page.getByRole("button", { name: "Solve" }).click();
        if (w < words.length - 1) {
          await submit();
          // The server's view moves on to the next word before the next Solve.
          await page.waitForFunction(
            (next) => document.querySelectorAll(`[data-so-solved="${next}"], [data-so-row="${next}"][data-so-row-state="solved"]`).length > 0,
            w,
            { timeout: 30_000 },
          );
          await page.waitForTimeout(400);
        } else await untilGraded(page, submit);
      }
      return;
    }
    case "wordsmith": {
      // Every word of the example (the counted and the bonus ones, far past 120), then the run ends with the clock.
      const letters = p.letters as string[];
      const stage = page.locator(STAGE);
      const enter = stage.getByRole("button", { name: "Enter", exact: true });
      const shuffle = stage.getByRole("button", { name: "Shuffle letters" });
      const clear = stage.getByRole("button", { name: "Clear", exact: true });
      for (const { word } of p.words as { word: string }[]) {
        // Up to two tries a word: a tap that lands as the ring turns (the pangram's spin) spells something else.
        for (let attempt = 0; attempt < 2; attempt++) {
          const used: number[] = [];
          for (const ch of word) {
            const i = letters.findIndex((l, k) => l === ch && !used.includes(k));
            if (i < 0) break;
            used.push(i);
            await tap(page, `${STAGE} [data-wordsmith-tile="${i}"]`);
          }
          await enter.click();
          // The check comes back (Shuffle enabled again) before the next word.
          await page.waitForFunction((el) => !(el as HTMLButtonElement).disabled, await shuffle.elementHandle(), { timeout: 30_000 });
          await page.waitForTimeout(150);
          if (await enter.isDisabled()) break;
          // Refused (the tiles stay): clear them and spell it again once the ring is still.
          await clear.click();
          await page.waitForTimeout(1000);
        }
        // The pangram spins the ring for 0.9 s: wait for it to stop before the next taps.
        await page.waitForTimeout(word.length >= letters.length ? 1100 : 0);
      }
      await page.waitForRequest((r) => isPracticeGrade(r.url()), { timeout: 150_000 });
      return;
    }
    case "wordhunt": {
      // The longest words, traced and submitted, then the run ends with the clock.
      const words = (p.words as { word: string; path: number[] }[]).slice(0, WORDHUNT_WORDS);
      for (const { path } of words) {
        for (const cell of path) {
          const c = await centre(page, "[data-game-stage] [data-cell]", cell);
          if (c) await page.mouse.click(c[0], c[1]);
          await page.waitForTimeout(70);
        }
        await page.getByRole("button", { name: "Submit" }).click();
        await page.waitForTimeout(350);
      }
      await page.waitForRequest((r) => isPracticeGrade(r.url()), { timeout: 150_000 });
      return;
    }
  }
}

/** Forage words traced in the solve (the board's longest; well past a 120 run). */
const WORDHUNT_WORDS = 14;

/** Games solved by real inputs from the deal (no stage state to seed, or a run that is all inputs). */
const FROM_START = new Set(["strikeout", "wordsmith", "wordhunt"]);
const SOLVED = new Set(["wordsmith", "wordhunt", "tilegrid", "wordslide", "wordsearch", "letterwheel", "strikeout", "codeword", "swapword"]);

function wordDriver(game: string): Driver {
  const driver: Driver = {
    board: BOARD[game]!,
    partial: ({ page, puzzle }) => midPlay(page, game, puzzle),
    fx: async ({ page }) => {
      await page.evaluate(() => window.dispatchEvent(new CustomEvent("duelz-dev-word-finish")));
    },
    answer: (puzzle) => wordAnswer(puzzle),
  };
  if (!SOLVED.has(game)) return driver;
  if (FROM_START.has(game)) driver.solveFromStart = true;
  else driver.seedNearSolved = (puzzle) => nearSolved(game, puzzle) ?? {};
  driver.solve = ({ page, puzzle }) => solve(page, game, puzzle);
  driver.solveShotsMs = [150, 500, 900];
  return driver;
}

export const WORD_DRIVERS = Object.fromEntries(
  Object.keys(BOARD).map((game) => [game, wordDriver(game)]),
) as Record<string, Driver>;
