/**
 * Played runs for the Cards & Board recipes (freecell, mahjong, tripeaks, fivehands, rummy). An end is an input log on the
 * intro deal, applied tick by tick as a player's own taps are (src/lib/arcade/auditInput.ts); a mid-play picture is real
 * taps and drags on a real deal at that level, by the shots drivers.
 */
import type { ArcadeInputEvent } from "../../../src/lib/arcade/engine";
import type { AuditInput, Driver, FullPuzzle } from "../driver";
import type { Recipe } from "./recipe";

export interface CardAct {
  k: number;
  a: number;
  b?: number;
  c?: number;
}
/** What a card deal carries that a line needs. */
export interface CardDeal {
  seed: number;
  level?: string | null;
}
export const dealOf = (puzzle: FullPuzzle | null): CardDeal => puzzle as unknown as CardDeal;

/** One act every `gap` ticks, the first after a second. */
export const played = (acts: readonly CardAct[], gap: number): AuditInput => ({
  events: acts.map((act, i): ArcadeInputEvent => ({ t: 60 + i * gap, b: 0, c: 0, d: 0, ...act })),
});

/** A level's mid-play picture: the driver's own first moves on the deal the page was given. */
export const midPlay = (level: "easy" | "expert", driver: Driver): Recipe => ({
  level,
  play: async (ctx) => {
    // The deal is the server's choice, so it is read off the stage that is playing it.
    const puzzle = await ctx.page.evaluate(() => {
      const canvas = document.querySelector("[data-play-area]")!;
      const key = Object.keys(canvas).find((k) => k.startsWith("__reactFiber"))!;
      type Fiber = { memoizedProps?: { puzzle?: { type?: string } }; return: Fiber | null };
      let at = (canvas as unknown as Record<string, Fiber | null>)[key] ?? null;
      while (at && !at.memoizedProps?.puzzle?.type) at = at.return;
      return at?.memoizedProps?.puzzle ?? null;
    });
    if (!puzzle) throw new Error("no deal on the stage");
    await driver.partial!({ ...ctx, puzzle: puzzle as unknown as FullPuzzle });
  },
});
