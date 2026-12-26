/** Opens one Pattern part A game's live practice round on a seeded deal (pattern-a-looks.ts, pattern-a-probe.ts). */
import type { Browser } from "playwright";

import { generatePuzzle } from "../../src/lib/duel/generate.server";
import { withSeededRandom } from "../../src/lib/duel/random";
import { splitPuzzle } from "../../src/lib/duel/secrets";
import { fixThemeClock, openThemeScreen } from "../theme-screens";

fixThemeClock();

export async function openLook(browser: Browser, origin: string, game: string, level: string, w: number, h: number, opts: { seed?: number; dpr?: number; reduced?: boolean; desktop?: boolean } = {}) {
  const full = withSeededRandom(opts.seed ?? 41, () => generatePuzzle(game as never, { level, bankSeed: opts.seed ?? 41 } as never));
  const { pub } = splitPuzzle(full) as { pub: unknown };
  const errors: string[] = [];
  const { context, page } = await openThemeScreen(
    browser,
    origin,
    {
      name: game,
      mode: "practice",
      search: { page: game },
      plain: true,
      go: async (p) => {
        p.on("pageerror", (e) => errors.push(String(e.message).split("\n")[0]!));
        await p.locator("[data-game-page-play]").first().click({ timeout: 30_000 });
        await p.locator("[data-game-stage]").waitFor({ timeout: 30_000 });
        await p.waitForTimeout(700);
      },
    },
    { name: `${w}x${h}`, w, h, scale: opts.dpr ?? 1, ...(opts.reduced ? { reducedMotion: true } : {}), ...(opts.desktop ? { desktop: true } : {}) } as never,
    async (ctx) => {
      await ctx.addInitScript(
        ([g, p]) => {
          let held: { puzzles?: Record<string, unknown> } | undefined;
          Object.defineProperty(window, "__harness", {
            configurable: true,
            get: () => held,
            set: (v) => {
              held = v;
              if (held?.puzzles) held.puzzles[g as string] = p;
            },
          });
        },
        [game, pub] as const,
      );
    },
  );
  /** Sets the board through the stage's dev hook: "mid" for play, "near" one step short, "solved", "kept" (Blueprint: a match with cubes to spare). */
  const look = async (scene: "mid" | "near" | "solved" | "kept") => {
    const ok = await page.evaluate(
      ([s, f]) => {
        const hook = (window as unknown as { __joulzLook?: (scene: string, full: unknown) => void }).__joulzLook;
        if (!hook) return false;
        hook(s as string, f);
        return true;
      },
      [scene, full] as const,
    );
    await page.waitForTimeout(500);
    return ok;
  };
  return { page, full, errors, look, close: () => context.close() };
}
