/**
 * Nine Logic games (from the Logic polish captures, #47): each solution becomes one
 * input step per entry; mid-play plays the first half, the solve plays the rest. Shikaku and
 * Lamplighter moved to grid.ts (seeded near the solve, stage 12).
 */
import type { Page } from "playwright";

import type { PuzzleType } from "../../../src/lib/duel/types";
import { click, press, STAGE, type Driver, type FullPuzzle } from "../driver";

type Step = (page: Page) => Promise<void>;

const LIFTED = `${STAGE} .hanoi-lifted`;
const post = (n: number) => `${STAGE} button[aria-label="Post ${n + 1}"]`;
/** Rings standing on a post (the lifted ring hovers in its own row, so it is not counted). */
const ringsOn = (page: Page, n: number) =>
  page.locator(`${post(n)} .hanoi-disc:not(.hanoi-lifted)`).count();

/** One Hanoi move, confirmed on the board at each tap (a tap the stage missed is tried again, up to three times). */
async function towerMove(page: Page, from: number, to: number, last = false) {
  await page.locator(`${STAGE} [data-logic-stage="tower"]`).first().waitFor({ timeout: 10_000 });
  if (await page.locator(LIFTED).count()) throw new Error(`tower: a ring is still lifted before ${from}>${to}`);
  const before = await ringsOn(page, to);
  for (let attempt = 0; attempt < 3 && !(await page.locator(LIFTED).count()); attempt++) {
    await page.locator(post(from)).first().click();
    await page.locator(LIFTED).first().waitFor({ timeout: 1_000 }).catch(() => undefined);
  }
  if (!(await page.locator(LIFTED).count())) throw new Error(`tower: post ${from + 1} would not lift`);
  // The solving move: one tap, and the driver resolves on it (the shots are timed from here).
  if (last) return page.locator(post(to)).first().click();
  for (let attempt = 0; attempt < 3 && (await ringsOn(page, to)) === before; attempt++) {
    await page.locator(post(to)).first().click();
    await page
      .waitForFunction(
        ({ sel, n }) => document.querySelectorAll(sel).length > n,
        { sel: `${post(to)} .hanoi-disc:not(.hanoi-lifted)`, n: before },
        { timeout: 1_000, polling: 16 },
      )
      .catch(() => undefined);
  }
  if ((await ringsOn(page, to)) === before) throw new Error(`tower: ${from}>${to} did not land`);
  // The landing arc (logicMotion.ts) settles before the next lift.
  await page.waitForTimeout(120);
}

/** A flask's button: named with its contents ("Flask 3: red, blue on top"), so a pour that lands changes the name. */
const flask = (n: number) => `${STAGE} button[aria-label^="Flask ${n + 1}:"]`;
/** The lifted flask is the one drawn with the full primary border (a corked one has border-primary/60). */
const liftedFlask = `${STAGE} [data-flask].border-primary`;

/**
 * One Polypotions pour, confirmed on the board: the source lifts, then the destination's contents change. A tap the
 * stage missed while a pour animated is tried again (up to three times), and a lift left over is put down first, so
 * one missed tap can't send every later pour to the wrong flask.
 */
async function tubesPour(page: Page, from: number, to: number, last = false) {
  const label = () => page.locator(flask(to)).first().getAttribute("aria-label");
  const before = await label();
  for (let attempt = 0; attempt < 3; attempt++) {
    if (await page.locator(liftedFlask).count()) {
      await page.locator(liftedFlask).first().click();
      await page.waitForTimeout(150);
    }
    await page.locator(flask(from)).first().click();
    const lifted = await page
      .locator(`${STAGE} [data-flask="${from}"].border-primary`)
      .first()
      .waitFor({ timeout: 1_000 })
      .then(() => true, () => false);
    if (!lifted) continue;
    await page.locator(flask(to)).first().click();
    // The solving pour: the driver resolves on the tap (the shots are timed from here).
    if (last) return;
    const landed = await page
      .waitForFunction(
        ({ sel, was }) => document.querySelector(sel)?.getAttribute("aria-label") !== was,
        { sel: flask(to), was: before },
        { timeout: 2_000, polling: 16 },
      )
      .then(() => true, () => false);
    if (landed) {
      // The pour's flight settles before the next lift.
      await page.waitForTimeout(150);
      return;
    }
  }
  throw new Error(`tubes: ${from}>${to} did not pour`);
}

/** One input step per entry; the last step solves the puzzle. */
function steps(type: PuzzleType, p: FullPuzzle): Step[] {
  const tap =
    (selector: string, nth = 0): Step =>
    (page) =>
      click(page, `${STAGE} ${selector}`, nth);
  const hold =
    (selector: string, nth = 0): Step =>
    (page) =>
      press(page, `${STAGE} ${selector}`, nth);
  switch (type) {
    case "lightsout":
      return (p.solution as number[]).map((cell) => tap(".lightsout-bulb", cell));
    case "sudoku":
      return (p.givens as number[]).flatMap((given, cell) =>
        given
          ? []
          : [
              async (page: Page) => {
                await tap(".sudoku-grid > button", cell)(page);
                await page
                  .locator(`${STAGE} [data-game-controls="numbers"] .grid-cols-6 > button`)
                  .nth(((p.solution as number[])[cell] ?? 1) - 1)
                  .click();
                await page.waitForTimeout(80);
              },
            ],
      );
    case "tower":
      // One move = lift, then drop. Each tap is checked on the board (the lifted ring shows, then lands), so a tap the
      // stage missed while it settled is tapped again instead of throwing every later lift and drop out of step.
      return String(p.solution)
        .split(",")
        .map((move, i, all) => async (page: Page) => {
          const [from, to] = move.split(">").map(Number);
          await towerMove(page, from!, to!, i === all.length - 1);
        });
    case "tubes":
      return String(p.solution)
        .split(",")
        .map((move, i, all) => async (page: Page) => {
          const [from, to] = move.split(">").map(Number);
          await tubesPour(page, from!, to!, i === all.length - 1);
        });
    case "safe":
      return [
        ...(p.combination as number[]).flatMap((digit, dial) =>
          Array.from({ length: digit }, () => hold('button[aria-label="Up"]', dial)),
        ),
        tap("button:has-text('Try')"),
      ];
    case "bomb":
      return [
        ...String(p.sequence ?? p.required)
          .split(",")
          .map((action) =>
            action.startsWith("w")
              ? tap(`button[aria-label^="Wire ${Number(action.slice(1)) + 1},"]`)
              : tap(`button[aria-label^="Button ${action.slice(1)},"]`),
          ),
        tap("button:has-text('Defuse')"),
      ];
    case "nonogram": {
      const pattern = p.pattern as boolean[];
      const size = Math.round(Math.sqrt(pattern.length));
      return pattern.flatMap((on, cell) =>
        on
          ? [
              hold(
                `button[aria-label^="Row ${Math.floor(cell / size) + 1} column ${(cell % size) + 1},"]`,
              ),
            ]
          : [],
      );
    }
    case "flood": {
      const names = ["Magenta", "Blue", "Mint", "Yellow", "Orange"];
      return (p.solution as number[]).map((colour) =>
        hold(`button[aria-label="${names[colour]}"]`),
      );
    }
    case "tents":
      // Buttons follow the cell order (trees are disabled buttons in place).
      return (p.solution as number[]).map((cell) => tap("[data-game-arena] button", cell));
    default:
      return [];
  }
}

const half = (n: number) => Math.max(1, Math.floor(n / 2));

function logicDriver(type: PuzzleType): Driver {
  return {
    partial: async ({ page, puzzle }) => {
      for (const step of steps(type, puzzle).slice(0, half(steps(type, puzzle).length)))
        await step(page);
    },
    solve: async ({ page, puzzle, wait }) => {
      const plan = steps(type, puzzle);
      for (const step of plan.slice(half(plan.length), -1)) await step(page);
      await wait(300);
      await plan.at(-1)?.(page);
    },
    solveShotsMs: [120, 450, 850],
  };
}

export const LOGIC_DRIVERS = Object.fromEntries(
  (
    [
      "lightsout",
      "sudoku",
      "tower",
      "tubes",
      "safe",
      "bomb",
      "nonogram",
      "flood",
      "tents",
    ] as const
  ).map((type) => [type, logicDriver(type)]),
) as Record<string, Driver>;
