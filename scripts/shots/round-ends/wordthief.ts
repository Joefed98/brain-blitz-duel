/** Word Thief: the example's own solver line tapped out as its letters arrive. The server deals
 * them on its own clock, so the win is waited for in real time (about a minute). */
import type { DriverCtx } from "../driver";
import type { Recipes } from "./recipe";
import type { WordThiefPuzzleData } from "../../../src/lib/duel/wordThief";
import { thiefDealProof } from "../../../src/lib/duel/wordThief.server";

export async function play({ page, puzzle, wait }: DriverCtx, count?: number) {
  const moves = thiefDealProof(puzzle as WordThiefPuzzleData).moves;
  const bank: string[] = [];
  for (const move of moves.slice(0, count)) {
    const from = move.slot === null ? "" : bank[move.slot]!;
    const held = [...from];
    const need = [...move.word].filter((ch) => (held.includes(ch) ? (held.splice(held.indexOf(ch), 1), false) : true));
    const pool = page.locator("[data-thief-pool] [data-thief-tile]:not([disabled])");
    for (let i = 0; i < 300; i++) {
      const have = (await pool.allInnerTexts()).map((t) => t.trim()[0]!);
      if (need.every((ch) => (have.includes(ch) ? (have.splice(have.indexOf(ch), 1), true) : false))) break;
      await wait(300);
    }
    if (move.slot !== null) await page.locator("[data-thief-bank] [data-thief-word]").nth(move.slot).click();
    const left = [...from];
    for (const ch of move.word) {
      const at = left.indexOf(ch);
      if (at >= 0) left[at] = "";
      await (at >= 0 ? page.locator(`[data-thief-tile="word-${move.slot}-${at}"]`) : pool.filter({ hasText: ch }).first()).click();
    }
    await page.locator("[data-thief-enter]").click();
    await wait(900);
    if (move.slot === null) bank.push(move.word);
    else bank[move.slot] = move.word;
  }
}

export default {
  // The round banks itself once nothing more can be made of the letters; Done is only there while something can.
  win: {
    play: async (ctx) => {
      await play(ctx);
      const done = ctx.page.locator("[data-thief-done]");
      if (await done.count()) await done.click({ timeout: 1500 }).catch(() => {});
    },
  },
  "loss-clock": { play: (ctx) => play(ctx, 2) },
} satisfies Recipes;
