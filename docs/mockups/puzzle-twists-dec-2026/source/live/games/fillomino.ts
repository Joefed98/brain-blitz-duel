// Regions · linked region sizes: a brass chain joins two squares in different regions, and those two regions must be
// the same size. No adding anywhere: the chain carries a size from one region to another. Drawn on today's live board
// (the intro example, 7 × 7, grade 25).
//
// Solution (rows top to bottom):
//   1 5 5 5 3 3 3 / 3 3 5 5 4 2 2 / 7 3 7 4 4 7 7 / 7 7 7 7 4 7 7 / 7 1 4 1 5 7 7 / 3 3 4 4 5 5 7 / 3 2 2 4 5 5 1
// Chains derived from it:
//   A: square 25 (row 4, col 5: the last square of the top 4) and square 37 (row 6, col 3: in the bottom 4). Both 4s.
//      The trap: square 37 sits on the given 2 at square 44, and a 2 there closes a neat, legal-looking pair today.
//      Chained, its region must be a 4 like the top one; the 2 pairs sideways (square 43) instead.
//   B: square 15 (row 3, col 2: the 3 under the top-left 3s) and square 36 (row 6, col 2: the bottom-left 3). Both 3s.
import type { Ctx, Frame, Game } from "../lib";

const STAGE = "[data-logic-stage='fillomino']";
const SOL = [1, 5, 5, 5, 3, 3, 3, 3, 3, 5, 5, 4, 2, 2, 7, 3, 7, 4, 4, 7, 7, 7, 7, 7, 7, 4, 7, 7, 7, 1, 4, 1, 5, 7, 7, 3, 3, 4, 4, 5, 5, 7, 3, 2, 2, 4, 5, 5, 1];
const GIVEN = [1, 0, 0, 0, 0, 3, 0, 0, 3, 0, 5, 4, 2, 0, 7, 0, 7, 0, 0, 7, 0, 0, 0, 0, 7, 0, 0, 0, 7, 0, 0, 1, 5, 0, 0, 0, 0, 0, 0, 0, 5, 0, 3, 0, 2, 4, 0, 0, 1];
const BLANKS = GIVEN.flatMap((g, i) => (g ? [] : [i]));
/** A player a minute in: the top three rows, the top 4 and the left 7 done (as today's capture). */
const OPENING = BLANKS.filter((i) => i <= 25);

async function fill(ctx: Ctx, cells: number[], value?: number) {
  const by = new Map<number, number[]>();
  for (const c of cells) { const v = value ?? SOL[c]!; by.set(v, [...(by.get(v) ?? []), c]); }
  for (const [v, list] of by) {
    await ctx.page.locator(`${STAGE} [data-fillomino-tool="${v}"]`).first().click();
    await ctx.wait(120);
    for (const c of list) { await ctx.page.locator(`${STAGE} [data-cell="${c}"]`).first().click(); await ctx.wait(120); }
  }
  await ctx.wait(400);
}

const chains = (ctx: Ctx, a: { A: "" | "gold" | "red"; B: "" | "gold" | "red"; note?: { text: string; tone: "good" | "bad" }; size?: string }) =>
  ctx.draw(
    (tw, a: any) => {
      const sq = (cell: number) => tw.rect(`${a.stage} [data-cell="${cell}"]`);
      const col = (t: string) => (t === "gold" ? "#E2C07A" : t === "red" ? "#E5484D" : "#C9A25A");
      const chain = (p: number, q: number, tone: string) => {
        const s = sq(p), t = sq(q);
        const c = col(tone);
        const n = Math.max(3, Math.round(Math.hypot(t.cx - s.cx, t.cy - s.cy) / 14));
        const ang = (Math.atan2(t.cy - s.cy, t.cx - s.cx) * 180) / Math.PI;
        const links = Array.from({ length: n - 1 }, (_, i) => {
          const k = (i + 1) / n;
          const x = s.cx + (t.cx - s.cx) * k, y = s.cy + (t.cy - s.cy) * k;
          const rot = `transform="rotate(${ang + (i % 2 ? 90 : 0)} ${x} ${y})"`;
          return `<ellipse cx="${x}" cy="${y}" rx="6.5" ry="3.6" ${rot} fill="none" stroke="#2B1E06" stroke-width="4.5"/><ellipse cx="${x}" cy="${y}" rx="6.5" ry="3.6" ${rot} fill="none" stroke="${c}" stroke-width="2.4"/>`;
        }).join("");
        const ring = (b: any) => `<rect x="${b.x + 2}" y="${b.y + 2}" width="${b.w - 4}" height="${b.h - 4}" rx="9" fill="none" stroke="#2B1E06" stroke-width="5"/><rect x="${b.x + 2}" y="${b.y + 2}" width="${b.w - 4}" height="${b.h - 4}" rx="9" fill="none" stroke="${c}" stroke-width="3"/>`;
        return links + ring(s) + ring(t);
      };
      tw.svg(chain(25, 37, a.A) + chain(15, 36, a.B));
      // The chain's tag: a brass "=" chip at the middle of chain A.
      const s = sq(25), t = sq(37);
      tw.add(`<div class="tw-badge" style="left:${t.x}px;top:${t.b}px;transform:translate(-50%,-50%)">${a.size ?? "="}</div>`);
      if (a.note) {
        const b = tw.rect(`${a.stage} [data-cell="45"]`);
        tw.add(`<div class="tw-note ${a.note.tone}" style="left:${innerWidth / 2}px;top:${b.b + 6}px;transform:translateX(-50%);white-space:nowrap">${a.note.text}</div>`);
      }
    },
    { stage: STAGE, ...a },
  );

const frames: Frame[] = [
  {
    id: "twist",
    title: "The twist: a brass chain joins two squares in different regions, and those two regions must be the same size. Nothing adds up: the chain only carries a size across the board.",
    hud: { secondsLeft: 64, score: { label: "Best", value: 181 } },
    play: (ctx) => fill(ctx, OPENING),
    overlay: (ctx) => chains(ctx, { A: "", B: "" }),
  },
  {
    id: "great",
    title: "Great move: the top 4 is finished, so its chain says the square two rows down sits in a 4 too. A 4 goes in, and the 2 beside it must pair sideways.",
    hud: { secondsLeft: 55, score: { label: "Best", value: 181 }, race: { me: 0.6, rivals: [0.48] } },
    play: async (ctx) => { await fill(ctx, OPENING); await fill(ctx, [37]); },
    overlay: (ctx) => chains(ctx, { A: "gold", B: "", size: "4 = 4" }),
  },
  {
    id: "average",
    title: "Average move: a 2 on top of the given 2 closes a tidy pair, legal today. But the chain ties that square to the top 4, so its region must be 4, not 2.",
    hud: { secondsLeft: 55, score: { label: "Best", value: 181 }, race: { me: 0.6, rivals: [0.48] } },
    play: async (ctx) => { await fill(ctx, OPENING); await fill(ctx, [37], 2); },
    overlay: (ctx) => chains(ctx, { A: "red", B: "", size: "4 ≠ 2", note: { text: "Chained to a 4: this region must be 4", tone: "bad" } }),
  },
  {
    id: "win",
    title: "Win: every region the size of its number and both chains matched, 4 to 4 and 3 to 3. The board turns gold as today, and its edge lights gold.",
    hud: { secondsLeft: 33, score: { label: "Score", value: 189 }, race: { me: 1, rivals: [0.75] } },
    play: async (ctx) => { await fill(ctx, BLANKS); await ctx.wait(1500); },
    overlay: (ctx) => chains(ctx, { A: "gold", B: "gold", size: "4 = 4" }),
    finish: "win",
  },
  {
    id: "loss",
    title: "Loss: the average line. With the 2 pair closed, the bottom 4 had no room to grow; the clock ran out with squares still bare.",
    hud: { secondsLeft: 0, score: { label: "Score", value: 104 }, race: { me: 0.8, rivals: [1] } },
    play: async (ctx) => { await fill(ctx, OPENING); await fill(ctx, [37], 2); await fill(ctx, [26, 27, 33, 34, 41, 39, 46, 47, 29, 35, 36]); },
    overlay: (ctx) => chains(ctx, { A: "red", B: "gold", size: "4 ≠ 2" }),
    finish: "loss",
    toast: { text: "Time ran out · the chain wanted a 4", tone: "bad" },
  },
  {
    id: "reveal",
    title: "Answer reveal (#745 B): the solution, with both chains joining regions of the same size.",
    play: async (ctx) => { await fill(ctx, BLANKS); await ctx.wait(1500); },
    overlay: (ctx) => chains(ctx, { A: "gold", B: "gold", size: "4 = 4" }),
    reveal: {
      score: 189, tier: "Supercharged", detail: "Solved · 150 + speed 24 + clean 15", clock: "26s",
      summary: ["Yours: solved", "2 of 2 chains matched", "1 wrong number"], legend: ["Brass chain: same-size regions", "Gold: both sizes match"],
    },
  },
];

const game: Game = { id: "fillomino", name: "Regions", category: "logic", clock: 90, best: 181, twist: "linked region sizes", frames };
export default game;
