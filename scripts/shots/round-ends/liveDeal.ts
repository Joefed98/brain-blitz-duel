/**
 * For the Retro part B recipes: a mid-play picture by a real run on a level's own deal. The page's deal is read off its
 * stage, the 200 proof's recorded run on that very seed is handed to the dev audit hook, and the wait ends at the moment
 * the game's recipe names (the tool itself waits 1.5 s more before its picture).
 */
import { TICK_MS, type ArcadeInputEvent } from "../../../src/lib/arcade/engine";
import type { PuzzleType } from "../../../src/lib/duel/types";
import { practiceGameUrl } from "../../practice-side-lib";
import type { DriverCtx } from "../driver";

type Page = DriverCtx["page"];
type Level = "easy" | "expert";

/** The puzzle the stage on screen was given. */
export const dealOnScreen = (page: Page): Promise<{ seed: number }> =>
  page.evaluate(() => {
    for (const el of Array.from(document.querySelectorAll("canvas"))) {
      const key = Object.keys(el).find((k) => k.startsWith("__reactFiber$"));
      let fiber = key ? (el as unknown as Record<string, { memoizedProps?: { puzzle?: { seed?: number } }; return: unknown }>)[key] : undefined;
      for (; fiber; fiber = fiber.return as typeof fiber) if (fiber.memoizedProps?.puzzle?.seed !== undefined) return { seed: fiber.memoizedProps.puzzle.seed };
    }
    throw new Error("no stage on screen");
  });

/** The sim's tick, as the round's own clock has it. */
export const tickOnScreen = (page: Page): Promise<number> =>
  page.evaluate(async (ms) => {
    const clock = (await import(/* @vite-ignore */ "/src/lib/arcade/clock.ts" as string)) as { arcadeMsRemaining: (run: number) => number };
    return Math.round((1e7 - clock.arcadeMsRemaining(1e7)) / ms);
  }, TICK_MS);

export async function untilTick(page: Page, tick: number): Promise<void> {
  for (let i = 0; i < 900 && (await tickOnScreen(page)) < tick; i++) await page.waitForTimeout(80);
}

/** Opens the same game again, from its first tick: the tool hands a round over a second in, past a run's first inputs. */
async function reopen(page: Page, type: PuzzleType, beforeReady: (seed: number) => Promise<void>): Promise<void> {
  const replies: Promise<number | null>[] = [];
  page.on("response", (r) => {
    if (r.url().includes("_serverFn")) replies.push(r.text().then(dealtSeed, () => null));
  });
  await page.goto(practiceGameUrl(new URL(page.url()).origin, type), { waitUntil: "domcontentloaded" });
  const ready = page.getByRole("button", { name: /^Ready/ }).first();
  await ready.waitFor({ timeout: 90_000 });
  let seed: number | null = null;
  for (let i = 0; i < 100 && seed === null; i++) {
    seed = (await Promise.all(replies)).findLast((s) => s !== null) ?? null;
    if (seed === null) await page.waitForTimeout(100);
  }
  if (seed === null) throw new Error(`${type}: no deal came with the page`);
  await beforeReady(seed);
  await ready.click();
  await page.locator("[data-game-stage] canvas").first().waitFor();
  const now = (await dealOnScreen(page)).seed;
  if (now !== seed) throw new Error(`${type}: deal ${now} is on screen, not ${seed}`);
}

/** The seed in a server reply (Seroval keeps an object's keys and values side by side). */
function dealtSeed(text: string): number | null {
  let found: number | null = null;
  const look = (node: unknown): void => {
    if (typeof node !== "object" || node === null) return;
    const { k, v } = node as { k?: unknown; v?: unknown };
    if (Array.isArray(k) && Array.isArray(v)) {
      const value = v[k.indexOf("seed")] as { s?: unknown } | undefined;
      if (k.includes("seed") && typeof value?.s === "number") found = value.s;
    }
    for (const child of Object.values(node)) look(child);
  };
  try {
    look(JSON.parse(text));
  } catch {
    return null;
  }
  return found;
}

/** The game from its first tick, on whatever deal comes; `before` hears the deal before the round starts. */
export async function again(page: Page, type: PuzzleType, before: (seed: number) => Promise<void> = async () => {}): Promise<void> {
  await reopen(page, type, before);
}

/** Plays `run`'s log on a level's deal, from its first tick, until `at` (a tick of that run), less the tool's own wait. */
export function played(type: PuzzleType, level: Level, run: (seed: number, level: Level) => { events: readonly ArcadeInputEvent[]; at: number }): (ctx: DriverCtx) => Promise<void> {
  return async ({ page }) => {
    let end = 0;
    await reopen(page, type, async (seed) => {
      const { events, at } = run(seed, level);
      end = at;
      await page.evaluate((log) => void ((window as unknown as Record<string, unknown>)["__DUELZ_AUDIT_INPUT__"] = log), { events: [...events] });
    });
    await untilTick(page, end - 100);
  };
}

/** The recorded run on a dealt seed. */
export function rawOf(wins: Record<string, { seed: number; raw: string }[]>, level: string, seed: number): string {
  const win = wins[level]!.find((w) => w.seed === seed);
  if (!win) throw new Error(`no recorded run on ${level} deal ${seed}`);
  return win.raw;
}
