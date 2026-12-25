// Mosaic · linked lines: a brass chain links two lines; the second shows no clue of its own, only the link.
//   Row 4 is row 1 mirrored (⇄), and column 5 is column 4 copied (=). Drawn on today's live board (the intro example,
//   8 × 8). With those two clues hidden the clues left allow 4 pictures; with the two links exactly 1 (searched with
//   a line-by-line solver in the gallery session: the 4 are listed in ../../nonogram/README.md).
import type { Ctx, Frame, Game } from "../lib";

const BOARD = "[data-mz-grid]";
const ARENA = "[data-game-arena]";
// The answer, row by row (1 = filled), from the example's pattern.
const ANSWER = ["00111110", "00000111", "11111100", "01111100", "11111000", "00011110", "00111000", "00011100"];

/** Taps one square (row and column counted from 1, as the board's labels). */
async function tap(ctx: Ctx, row: number, col: number) {
  const box = await ctx.page.locator(`button[aria-label^="Row ${row} column ${col},"]`).first().boundingBox();
  if (!box) throw new Error(`no square ${row},${col}`);
  await ctx.page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await ctx.page.mouse.down();
  await ctx.page.mouse.up();
  await ctx.wait(160);
}
async function fillRow(ctx: Ctx, row: number, cols: number[]) {
  for (const c of cols) await tap(ctx, row, c);
}
async function fillAnswer(ctx: Ctx, skip: (r: number, c: number) => boolean = () => false) {
  for (const [r, line] of ANSWER.entries()) for (let c = 0; c < 8; c++) if (line[c] === "1" && !skip(r + 1, c + 1)) await tap(ctx, r + 1, c + 1);
}

type Tone = "" | "gold" | "red";
/**
 * The links: brass chips cover the hidden clues (row 4 shows "⇄ 1", column 5 "= 4"), and a brass chain joins each
 * pair along the clue gutters. `bad`: squares ringed red; `good`: squares ringed gold.
 */
const links = (ctx: Ctx, o: { row?: Tone; col?: Tone; bad?: [number, number][]; good?: [number, number][]; note?: { text: string; tone: string } } = {}) =>
  ctx.draw(
    (tw, a: any) => {
      tw.css(`
        .mz-link{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;border-radius:9px;
          font-weight:900;color:#2B1E06;background:radial-gradient(circle at 35% 30%,#FFF1C2,#E2C07A 55%,#A87F35);
          border:1.5px solid #6B4E1C;box-shadow:0 2px 0 #00000070,inset 0 1px 0 #ffffff80;line-height:1}
        .mz-link b{font-size:17px}.mz-link i{font-style:normal;font-size:10px;font-weight:800;letter-spacing:.02em}
        .mz-link.gold{box-shadow:0 0 0 2px #F7DFA0,0 0 14px #E2C07AAA}.mz-link.red{border-color:#7A1020;box-shadow:0 0 0 2px #E5484D,0 0 12px #E5484D88}
      `);
      const r1 = tw.rect('[data-clue="r0"]'), r4 = tw.rect('[data-clue="r3"]');
      const c4 = tw.rect('[data-clue="c3"]'), c5 = tw.rect('[data-clue="c4"]');
      const g = tw.rect(a.board);
      // Row link: a chip over row 4's clue, and a chain down the left gutter from row 1's clue.
      const rw = Math.min(r4.w - 2, 40), rh = Math.min(r4.h - 6, 44);
      tw.add(`<div class="mz-link ${a.row}" style="left:${r4.cx - rw / 2}px;top:${r4.cy - rh / 2}px;width:${rw}px;height:${rh}px"><b>⇄</b><i style="font-size:13px">1</i></div>`);
      // Column link: a chip over column 5's clue, the chain across the top from column 4's clue.
      const cw = Math.min(c5.w - 4, 40), ch = Math.min(c5.h - 4, 62);
      tw.add(`<div class="mz-link ${a.col}" style="left:${c5.cx - cw / 2}px;top:${c5.b - ch - 2}px;width:${cw}px;height:${ch}px"><b>=</b><i>col 4</i></div>`);
      const chain = (x1: number, y1: number, x2: number, y2: number, col: string) =>
        `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#6B4E1C" stroke-width="6" stroke-linecap="round"/>` +
        `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${col}" stroke-width="3.5" stroke-dasharray="7 5" stroke-linecap="round"/>`;
      const rowCol = a.row === "red" ? "#FF7A85" : "#E2C07A", colCol = a.col === "red" ? "#FF7A85" : "#E2C07A";
      const gx = Math.max(r1.x + 3, 3);
      const ty = c4.y + 4;
      let s = chain(gx, r1.cy, gx, r4.cy - rh / 2 + 6, rowCol) + `<circle cx="${gx}" cy="${r1.cy}" r="4.5" fill="${rowCol}" stroke="#6B4E1C" stroke-width="1.5"/>`;
      s += chain(c4.cx, ty, c5.cx - cw / 2 + 4, ty, colCol) + `<circle cx="${c4.cx}" cy="${ty}" r="4.5" fill="${colCol}" stroke="#6B4E1C" stroke-width="1.5"/>`;
      const sq = (rc: [number, number], col: string) => {
        const cell = document.querySelector(`button[aria-label^="Row ${rc[0]} column ${rc[1]},"]`)!.getBoundingClientRect();
        return `<rect x="${cell.left + 1.5}" y="${cell.top + 1.5}" width="${cell.width - 3}" height="${cell.height - 3}" rx="7" fill="none" stroke="${col}" stroke-width="3.5"/>`;
      };
      for (const rc of a.bad) s += sq(rc, "#E5484D");
      for (const rc of a.good) s += sq(rc, "#E2C07A");
      tw.svg(s);
      if (a.note) tw.add(`<div class="tw-note ${a.note.tone}" style="left:${g.cx}px;top:${g.b + 8}px;transform:translateX(-50%);max-width:${g.w}px">${a.note.text}</div>`);
    },
    { board: BOARD, row: o.row ?? "", col: o.col ?? "", bad: o.bad ?? [], good: o.good ?? [], note: o.note ?? null },
  );

const frames: Frame[] = [
  {
    id: "twist",
    title: "The twist: brass chains link two lines, and the linked line shows the chain instead of its clue. Row 4 is row 1 mirrored (its chip reads ⇄ 1); column 5 is a copy of column 4 (= col 4).",
    hud: { secondsLeft: 84, score: { label: "Best", value: 178 } },
    overlay: (ctx) => links(ctx),
  },
  {
    id: "great",
    title: "Great move: row 1’s 5 is fixed at columns 3 to 7, so its mirror goes straight into row 4 at columns 2 to 6. One clue, two lines filled.",
    hud: { secondsLeft: 71, score: { label: "Best", value: 178 }, race: { me: 0.25, rivals: [0.16] } },
    play: async (ctx) => {
      await fillRow(ctx, 1, [3, 4, 5, 6, 7]);
      await fillRow(ctx, 4, [2, 3, 4, 5, 6]);
    },
    overlay: (ctx) => links(ctx, { row: "gold", good: [2, 3, 4, 5, 6].map((c) => [4, c] as [number, number]) }),
  },
  {
    id: "average",
    title: "Average move: row 2’s 3 at columns 5 to 7. It fits every clue on show, but it puts a square in column 5 where column 4 has its gap, so the copy can’t hold.",
    hud: { secondsLeft: 71, score: { label: "Best", value: 178 }, race: { me: 0.25, rivals: [0.16] } },
    play: async (ctx) => {
      await fillRow(ctx, 1, [3, 4, 5, 6, 7]);
      await fillRow(ctx, 2, [5, 6, 7]);
    },
    overlay: (ctx) => links(ctx, { col: "red", bad: [[2, 5]], good: [[2, 4]] }),
  },
  {
    id: "win",
    title: "Win: every line matched, row 4 the mirror of row 1 and column 5 the copy of column 4. Lines matched reads 16/16 as today, and the board’s edge lights gold.",
    hud: { secondsLeft: 38, score: { label: "Score", value: 189 }, race: { me: 1, rivals: [0.72] } },
    play: async (ctx) => {
      await fillAnswer(ctx);
      await ctx.wait(1800);
    },
    overlay: (ctx) => links(ctx, { row: "gold", col: "gold" }),
    finish: "win",
  },
  {
    id: "loss",
    title: "Loss: the average line. Row 2 sat one square left of the copy, column 5 never matched column 4, and the clock ran out.",
    hud: { secondsLeft: 0, score: { label: "Score", value: 112 }, race: { me: 0.81, rivals: [1] } },
    play: async (ctx) => {
      // The answer with row 2 played one square left (columns 5 to 7): column 8 loses its square too.
      await fillAnswer(ctx, (r) => r === 2);
      await fillRow(ctx, 2, [5, 6, 7]);
    },
    overlay: (ctx) => links(ctx, { col: "red", bad: [[2, 5]] }),
    finish: "loss",
    toast: { text: "Time ran out · column 5 never matched column 4", tone: "bad" },
  },
  {
    id: "reveal",
    title: "Answer reveal (#745 B): the solution with both links shown, so the player sees how the hidden clues followed their partners.",
    play: async (ctx) => {
      await fillAnswer(ctx);
      await ctx.wait(1800);
    },
    overlay: (ctx) => links(ctx, { row: "gold", col: "gold" }),
    reveal: {
      score: 189, tier: "Supercharged", detail: "Solved · 150 + speed 19 + clean 20", clock: "38s",
      summary: ["Yours: solved", "Both links held", "0 wrong squares"], legend: ["⇄ mirrored row", "= copied column"],
      board: ARENA,
    },
  },
];

const game: Game = { id: "nonogram", name: "Mosaic", category: "logic", clock: 120, best: 178, twist: "linked lines (mirror and copy)", frames };
export default game;
