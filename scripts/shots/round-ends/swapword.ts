/** Swapword: tiles dragged for real. The win is one swap away; the other end spends the last swap on two wrong tiles. */
import type { DriverCtx, FullPuzzle } from "../driver";
import { swapwordSwaps } from "../word-answers";
import { held } from "./cssClock";
import type { Recipes } from "./recipe";

type Swap = [number, number];
async function drag({ page, wait }: DriverCtx, [a, b]: Swap) {
  const mid = async (t: number) => {
    const r = (await page.locator(`[data-word-scene="swapword"] [data-sw-tile="${t}"]`).first().boundingBox())!;
    return [r.x + r.width / 2, r.y + r.height / 2] as const;
  };
  await page.mouse.move(...(await mid(a)));
  await page.mouse.down();
  await page.mouse.move(...(await mid(b)), { steps: 5 });
  await page.mouse.up();
  await wait(500);
}
const seeded = (swSwaps: Swap[]) => ({ swSwaps, swMarks: null, swResult: { solved: false, over: false } });
/** Four words made, then two wrong tiles traded to and fro until one swap is left. */
function spend(p: FullPuzzle): { swaps: Swap[]; last: Swap } {
  const max = p.maxSwaps as number;
  const right = swapwordSwaps(p).slice(0, -4) as Swap[];
  const board = [...(p.start as string)];
  for (const [a, b] of right) [board[a], board[b]] = [board[b]!, board[a]!];
  const sol = p.solution as string;
  const wrong = board.flatMap((ch, t) => (ch === sol[t] ? [] : [t]));
  const last = wrong.flatMap((a) => wrong.map((b): Swap => [a, b])).find(([a, b]) => a < b && board[a] !== board[b] && board[a] !== sol[b] && board[b] !== sol[a])!;
  return { swaps: [...right, ...Array.from({ length: max - 1 - right.length }, () => last)], last };
}

const mid = (n: number) => async (ctx: DriverCtx) => {
  // A real deal: the first tiles that are not gold trade places; the last pair stays in the hand.
  for (let k = 0; k < n; k++) await drag(ctx, [k, k + 8]);
};

export default {
  easy: { level: "easy", play: mid(3) },
  expert: { level: "expert", play: mid(3) },
  win: { seed: (p) => seeded(swapwordSwaps(p).slice(0, -1) as Swap[]), play: held(async (ctx) => { await ctx.wait(900); await drag(ctx, swapwordSwaps(ctx.puzzle).at(-1) as Swap); }) },
  "loss-clock": { seed: (p) => seeded(swapwordSwaps(p).slice(0, -5) as Swap[]), play: held(async (ctx) => { await ctx.wait(900); await drag(ctx, swapwordSwaps(ctx.puzzle).at(-5) as Swap); }) },
  "loss-swaps": { seed: (p) => seeded(spend(p).swaps), play: held(async (ctx) => { await ctx.wait(900); await drag(ctx, spend(ctx.puzzle).last); }) },
} satisfies Recipes;
