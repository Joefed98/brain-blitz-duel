// Box Six (Killer, sudokuRev 2) · linked cage totals: a brass chain joins two cages whose tabs show "?"; their totals
// are equal, but neither is shown. Drawn on today's live board (the intro example: Normal, 6 × 6, 14 cages).
// The pictured pair is the top cage of column 4 (squares 3 and 9, total 6) and the three-square cage in row 4
// (squares 21 to 23, total 6). Searched in the gallery session: with both totals hidden the grid has 13 answers (12 with
// the top pair 1 + 2 and the row cage 9); with "equal totals" exactly 1, today's.
import type { Ctx, Frame, Game } from "../lib";

const ARENA = "[data-game-arena]";
const TOP = 1; // cage index (data-cage-tab) of squares 3 and 9
const ROW = 9; // cage index of squares 21, 22, 23
const SOLUTION = [2, 3, 5, 1, 6, 4, 6, 4, 1, 5, 2, 3, 1, 2, 3, 6, 4, 5, 4, 5, 6, 2, 3, 1, 3, 1, 2, 4, 5, 6, 5, 6, 4, 3, 1, 2];
const GIVEN = new Set([5, 8, 29]);

async function put(ctx: Ctx, cell: number, digit: number) {
  await ctx.page.locator(`[data-killer-cell="${cell}"]`).first().click();
  await ctx.wait(80);
  await ctx.page.locator(`[data-game-controls="numbers"] button[aria-label^="${digit}, "]`).first().click();
  await ctx.wait(120);
}
async function fill(ctx: Ctx, skip: (cell: number) => boolean = () => false) {
  for (const [cell, d] of SOLUTION.entries()) if (!GIVEN.has(cell) && !skip(cell)) await put(ctx, cell, d);
}

type Tone = "" | "gold" | "red";
/** The link: "?" brass tabs over both cages' totals, a brass chain between them, and an "=" medallion on the chain. */
const link = (ctx: Ctx, tone: Tone = "", o: { shown?: string; rings?: { cell: number; tone: "gold" | "red" }[]; note?: { text: string; tone: string } } = {}) =>
  ctx.draw(
    (tw, a: any) => {
      tw.css(`
        .ks-q{display:flex;align-items:center;justify-content:center;min-width:24px;height:20px;padding:0 4px;border-radius:5px;font-weight:900;font-size:14px;color:#2B1E06;
          background:radial-gradient(circle at 35% 30%,#FFF1C2,#E2C07A 55%,#A87F35);border:1.5px solid #6B4E1C;box-shadow:0 1px 0 #00000070}
        .ks-eq{display:flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:15px;font-weight:900;font-size:19px;color:#2B1E06;
          background:radial-gradient(circle at 35% 30%,#FFF1C2,#E2C07A 55%,#A87F35);border:2px solid #6B4E1C;box-shadow:0 2px 0 #00000080,0 0 0 3px #0B1020AA}
        .ks-eq.red,.ks-q.red{background:radial-gradient(circle at 35% 30%,#FFD0D5,#E5484D 60%,#8A1424);color:#fff;border-color:#5A0A14}
        .ks-eq.gold{box-shadow:0 0 0 2px #F7DFA0,0 0 14px #E2C07AAA}
      `);
      const t1 = tw.rect(`[data-cage-tab="${a.top}"]`), t2 = tw.rect(`[data-cage-tab="${a.row}"]`);
      const col = a.tone === "red" ? "#FF7A85" : "#E2C07A";
      // The chain runs from the top cage's tab down column 4 to the row cage's tab; the medallion sits on the box line.
      const x1 = t1.cx, y1 = t1.cy, x2 = t2.cx, y2 = t2.cy;
      tw.svg(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#3A2A0C" stroke-width="7" stroke-linecap="round"/>` +
        `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${col}" stroke-width="4" stroke-dasharray="8 5" stroke-linecap="round"/>` +
        a.rings.map((r: any) => { const b = tw.rect(`[data-killer-cell="${r.cell}"]`); return `<rect x="${b.x + 2}" y="${b.y + 2}" width="${b.w - 4}" height="${b.h - 4}" rx="7" fill="none" stroke="${r.tone === "red" ? "#E5484D" : "#E2C07A"}" stroke-width="3.5"/>`; }).join(""));
      const q = a.shown ?? "?";
      for (const t of [t1, t2]) tw.add(`<div class="ks-q ${a.tone === "red" ? "red" : ""}" style="left:${t.x - 2}px;top:${t.cy - 10}px">${q}</div>`);
      tw.add(`<div class="ks-eq ${a.tone}" style="left:${(x1 + x2) / 2 - 15}px;top:${y1 + ((y2 - y1) * 2) / 3 - 15}px">${a.tone === "red" ? "≠" : "="}</div>`);
      // Today's "This cage n of m" line would give a linked cage's total away: on the twist it reads as below.
      if (!a.shown && /cage/i.test(document.querySelector('[data-hud-pill="cage"]')?.textContent ?? "")) {
        const pill = tw.rect('[data-hud-pill="cage"]');
        tw.add(`<div class="tw-chip ${a.tone === "red" ? "red" : "gold"}" style="left:${pill.cx}px;top:${pill.cy - 14}px;transform:translateX(-50%)">Linked cage · total not given</div>`);
      }
      if (a.note) { const g = tw.rect(a.arena); tw.add(`<div class="tw-note ${a.note.tone}" style="left:${g.cx}px;top:${g.b + 6}px;transform:translateX(-50%);max-width:${g.w}px">${a.note.text}</div>`); }
    },
    { top: TOP, row: ROW, tone, shown: o.shown ?? null, rings: o.rings ?? [], note: o.note ?? null, arena: ARENA },
  );

const frames: Frame[] = [
  {
    id: "twist",
    title: "The twist: a brass chain links two cages. Both tabs show “?”: their totals are equal, but neither is given, so the sums can’t be read one cage at a time.",
    hud: { secondsLeft: 104, score: { label: "Best", value: 181 } },
    overlay: (ctx) => link(ctx),
  },
  {
    id: "great",
    title: "Great move: read the link first. The row cage has three different digits, so it makes at least 6, and so must the top pair: not the 1 and 2 the rows and boxes allow, but 1 and 5.",
    hud: { secondsLeft: 92, score: { label: "Best", value: 181 }, race: { me: 0.18, rivals: [0.12] } },
    play: async (ctx) => {
      await put(ctx, 3, 1);
      await put(ctx, 9, 5);
    },
    overlay: (ctx) => link(ctx, "gold", { rings: [{ cell: 3, tone: "gold" }, { cell: 9, tone: "gold" }] }),
  },
  {
    id: "average",
    title: "Average move: 1 and 2 in the top pair. Every row, column and box allows it, but the pair then totals 3, and three different digits can never make 3: the link is already broken.",
    hud: { secondsLeft: 92, score: { label: "Best", value: 181 }, race: { me: 0.18, rivals: [0.12] } },
    play: async (ctx) => {
      await put(ctx, 3, 1);
      await put(ctx, 9, 2);
    },
    overlay: (ctx) => link(ctx, "red", { rings: [{ cell: 3, tone: "red" }, { cell: 9, tone: "red" }] }),
  },
  {
    id: "win",
    title: "Win: every row, column, box and cage right, and both linked cages total 6. The tabs turn gold as today, and the board’s edge lights gold.",
    hud: { secondsLeft: 37, score: { label: "Score", value: 186 }, race: { me: 1, rivals: [0.7] } },
    play: async (ctx) => {
      await fill(ctx);
      await ctx.wait(1500);
    },
    overlay: (ctx) => link(ctx, "gold", { shown: "6" }),
    finish: "win",
  },
  {
    id: "loss",
    title: "Loss: the average line. The top pair stayed 1 and 2, the row cage could not match it, and the clock ran out with the row cage still empty.",
    hud: { secondsLeft: 0, score: { label: "Score", value: 104 }, race: { me: 0.83, rivals: [1] } },
    play: async (ctx) => {
      // Square 10 is left empty too, so the board shows no clash: the only fault is the link.
      await fill(ctx, (c) => c === 9 || c === 10 || c === 21 || c === 22 || c === 23);
      await put(ctx, 9, 2);
    },
    overlay: (ctx) => link(ctx, "red", { rings: [{ cell: 3, tone: "red" }, { cell: 9, tone: "red" }] }),
    finish: "loss",
    toast: { text: "Time ran out · the linked cages never matched", tone: "bad" },
  },
  {
    id: "reveal",
    title: "Answer reveal (#745 B): the solution, with the linked pair’s shared total shown on both tabs.",
    play: async (ctx) => {
      await fill(ctx);
      await ctx.wait(1500);
    },
    overlay: (ctx) => link(ctx, "gold", { shown: "6" }),
    reveal: {
      score: 186, tier: "Supercharged", detail: "Solved · 150 + speed 16 + clean 20", clock: "37s",
      summary: ["Yours: solved", "Linked pair: 6 and 6", "0 wrong digits"], legend: ["Brass chain: linked cages", "? : total not given"],
    },
  },
];

const game: Game = { id: "sudoku", name: "Box Six", category: "logic", clock: 120, best: 181, twist: "linked cage totals", frames };
export default game;
