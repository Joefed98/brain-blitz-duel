// Shikaku · connected pairs: a brass chain joins a few pairs of numbers; the two rectangles of a chained pair must share
// an edge (a corner is not enough). Drawn on today's live board (the intro example, 10 wide × 11 tall, 19 numbers).
//
// Chains derived from the example's solution (both pairs touch there):
//   A: the 3 at row 6, col 5 (cell 54; solution rows 5–7 of col 4, 0-based) and the 1 at row 9, col 5 (cell 84):
//      the 3 must reach down to the 1. Today the 3 also fits upward (rows 3–5), a shape the board accepts; it misses
//      the 1, and it takes two squares the 8 at cell 37 needs.
//   B: the 5 at cell 72 (rows 6–10 of col 2) and the 4 at cell 101 (rows 9–10, cols 0–1): side by side at the foot.
import type { Ctx, Frame, Game } from "../lib";

const BOARD = "[data-logic2='shikaku']";
const COLS = 10;
type Rect = { r0: number; c0: number; r1: number; c1: number };
const R = (r0: number, c0: number, r1: number, c1: number): Rect => ({ r0, c0, r1, c1 });

// Solution rectangles by their number's cell.
const SOL: Record<number, Rect> = {
  14: R(0, 4, 2, 7), 18: R(0, 8, 5, 8), 19: R(0, 9, 10, 9), 21: R(0, 1, 4, 1), 30: R(0, 0, 4, 0), 37: R(3, 4, 4, 7),
  50: R(5, 0, 8, 1), 53: R(0, 2, 5, 3), 54: R(5, 4, 7, 4), 55: R(5, 5, 9, 5), 63: R(6, 3, 8, 3), 67: R(5, 6, 6, 7),
  68: R(6, 8, 9, 8), 72: R(6, 2, 10, 2), 76: R(7, 6, 9, 7), 84: R(8, 4, 8, 4), 101: R(9, 0, 10, 1), 104: R(9, 3, 10, 4),
  107: R(10, 5, 10, 8),
};
/** Already on the board in frames 1 to 3 (the top and the left, as a player a minute in). */
const OPENING = [30, 21, 53, 14, 18, 19, 50, 67];
const UP_THREE = R(3, 4, 5, 4); // the average move: the 3 drawn upward

async function square(ctx: Ctx, cell: number) {
  const box = await ctx.page.locator(`[data-game-stage] ${BOARD} > :nth-child(${cell + 1})`).first().boundingBox();
  if (!box) throw new Error("no square " + cell);
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}
async function draw(ctx: Ctx, r: Rect) {
  const a = await square(ctx, r.r0 * COLS + r.c0), b = await square(ctx, r.r1 * COLS + r.c1);
  await ctx.page.mouse.move(a.x, a.y);
  await ctx.page.mouse.down();
  await ctx.page.mouse.move((a.x + b.x) / 2, (a.y + b.y) / 2, { steps: 3 });
  await ctx.page.mouse.move(b.x, b.y, { steps: 3 });
  await ctx.page.mouse.up();
  await ctx.wait(450);
}
const drawAll = async (ctx: Ctx, cells: number[]) => { for (const c of cells) await draw(ctx, SOL[c]!); };

/** The brass chains: links between the two numbers, a ring round each, and a state chip on chain A. */
const chains = (ctx: Ctx, a: { A: "" | "gold" | "red"; B: "" | "gold" | "red"; note?: { text: string; tone: "good" | "bad" } }) =>
  ctx.draw(
    (tw, a: any) => {
      const sq = (cell: number) => tw.rect(`[data-game-stage] ${a.board} > :nth-child(${cell + 1})`);
      const col = (t: string) => (t === "gold" ? "#E2C07A" : t === "red" ? "#E5484D" : "#C9A25A");
      const chain = (p: number, q: number, tone: string) => {
        const s = sq(p), t = sq(q);
        const c = col(tone);
        const n = Math.max(3, Math.round(Math.hypot(t.cx - s.cx, t.cy - s.cy) / 14));
        const ang = (Math.atan2(t.cy - s.cy, t.cx - s.cx) * 180) / Math.PI;
        const links = Array.from({ length: n - 1 }, (_, i) => {
          const k = (i + 1) / n;
          const x = s.cx + (t.cx - s.cx) * k, y = s.cy + (t.cy - s.cy) * k;
          return `<ellipse cx="${x}" cy="${y}" rx="6.5" ry="3.6" transform="rotate(${ang + (i % 2 ? 90 : 0)} ${x} ${y})" fill="none" stroke="#2B1E06" stroke-width="4.5"/><ellipse cx="${x}" cy="${y}" rx="6.5" ry="3.6" transform="rotate(${ang + (i % 2 ? 90 : 0)} ${x} ${y})" fill="none" stroke="${c}" stroke-width="2.4"/>`;
        }).join("");
        const ring = (b: any) => `<circle cx="${b.cx}" cy="${b.cy}" r="${Math.min(b.w, b.h) * 0.42}" fill="none" stroke="#2B1E06" stroke-width="5"/><circle cx="${b.cx}" cy="${b.cy}" r="${Math.min(b.w, b.h) * 0.42}" fill="none" stroke="${c}" stroke-width="3"/>`;
        return links + ring(s) + ring(t);
      };
      tw.svg(chain(54, 84, a.A) + chain(72, 101, a.B));
      if (a.note) {
        const b = tw.rect(`[data-game-stage] ${a.board}`);
        tw.add(`<div class="tw-note ${a.note.tone}" style="left:${b.cx}px;top:${b.y + 6}px;transform:translateX(-50%);white-space:nowrap">${a.note.text}</div>`);
      }
    },
    { board: BOARD, ...a },
  );

/** A red frame on a rectangle (the chained rectangle that misses its partner). */
const miss = (ctx: Ctx, r: Rect) =>
  ctx.draw(
    (tw, a: any) => {
      const p = tw.rect(`[data-game-stage] ${a.board} > :nth-child(${a.r.r0 * 10 + a.r.c0 + 1})`);
      const q = tw.rect(`[data-game-stage] ${a.board} > :nth-child(${a.r.r1 * 10 + a.r.c1 + 1})`);
      tw.add(`<div style="left:${p.x - 3}px;top:${p.y - 3}px;width:${q.r - p.x + 6}px;height:${q.b - p.y + 6}px;border:3px dashed #E5484D;border-radius:10px"></div>`);
    },
    { board: BOARD, r },
  );

const frames: Frame[] = [
  {
    id: "twist",
    title: "The twist: brass chains join a few pairs of numbers, and the two rectangles of a chained pair must share an edge. Here the 3 is chained to the 1, and the 5 to the 4.",
    hud: { secondsLeft: 70, score: { label: "Best", value: 176 } },
    play: (ctx) => drawAll(ctx, OPENING),
    overlay: (ctx) => chains(ctx, { A: "", B: "" }),
  },
  {
    id: "great",
    title: "Great move: the 3 runs down its column until it meets the 1, and the 1 fills the square below. The chain lights gold: the two rectangles share an edge.",
    hud: { secondsLeft: 61, score: { label: "Best", value: 176 }, race: { me: 0.62, rivals: [0.5] } },
    play: async (ctx) => { await drawAll(ctx, OPENING); await draw(ctx, SOL[54]!); await draw(ctx, SOL[84]!); },
    overlay: (ctx) => chains(ctx, { A: "gold", B: "" }),
  },
  {
    id: "average",
    title: "Average move: the 3 drawn upward. Today the board takes it, a perfect 3 with one number. Chained, it can never touch the 1, and it steals two squares the 8 needs.",
    hud: { secondsLeft: 61, score: { label: "Best", value: 176 }, race: { me: 0.58, rivals: [0.5] } },
    play: async (ctx) => { await drawAll(ctx, OPENING); await draw(ctx, UP_THREE); },
    overlay: async (ctx) => { await miss(ctx, UP_THREE); await chains(ctx, { A: "red", B: "", note: { text: "The 3 can’t reach the 1", tone: "bad" } }); },
  },
  {
    id: "win",
    title: "Win: every square covered, one number to a rectangle, and both chains joined. The cards turn gold as today, and the board’s edge lights gold.",
    hud: { secondsLeft: 38, score: { label: "Score", value: 188 }, race: { me: 1, rivals: [0.8] } },
    play: async (ctx) => { await drawAll(ctx, Object.keys(SOL).map(Number)); await ctx.wait(1500); },
    overlay: (ctx) => chains(ctx, { A: "gold", B: "gold" }),
    finish: "win",
  },
  {
    id: "loss",
    title: "Loss: the average line. With the 3 drawn upward the 8 had no room left and the 3 never met the 1; the clock ran out with squares bare.",
    hud: { secondsLeft: 0, score: { label: "Score", value: 98 }, race: { me: 0.8, rivals: [1] } },
    play: async (ctx) => { await drawAll(ctx, OPENING); await draw(ctx, UP_THREE); await drawAll(ctx, [55, 63, 68, 72, 76, 101, 104, 107]); },
    overlay: async (ctx) => { await miss(ctx, UP_THREE); await chains(ctx, { A: "red", B: "gold" }); },
    finish: "loss",
    toast: { text: "Time ran out · the 3 never met the 1", tone: "bad" },
  },
  {
    id: "reveal",
    title: "Answer reveal (#745 B): the solution, with both chains drawn where the rectangles meet.",
    play: async (ctx) => { await drawAll(ctx, Object.keys(SOL).map(Number)); await ctx.wait(1500); },
    overlay: (ctx) => chains(ctx, { A: "gold", B: "gold" }),
    reveal: {
      score: 188, tier: "Supercharged", detail: "Solved · 150 + speed 23 + clean 15", clock: "32s",
      summary: ["Yours: solved", "2 of 2 chains joined", "1 wrong rectangle"], legend: ["Brass chain: rectangles must touch", "Gold: the pair shares an edge"],
    },
  },
];

const game: Game = { id: "shikaku", name: "Shikaku", category: "logic", clock: 90, best: 176, twist: "connected rectangle pairs", frames };
export default game;
