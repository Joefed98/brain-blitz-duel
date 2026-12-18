// Slider · limited row locks: the padlocks beside the rows are scarce (Normal: two for the whole round). A padlock
// that shuts is spent, even if the row is opened again. Drawn on today's live board (the intro example, 5 × 5, par 8).
//
// The example's words, top to bottom: WOMBS CAROL SHAVE HALED FITLY. Its fewest-slides line (8, = par), found by a
// two-way search over free slides: r4- c0- c3+ c3+ r2- r1- r0- c4+. It spends no padlock: the last roll of column 4
// makes all five rows at once. The trap: one roll of column 3 down (c3+) makes row 4 read DALLY, a word, so today's
// padlock lights up beside it. DALLY is not in the answer, and columns 0, 3 and 4 (every column the par line rolls)
// cross that row: held, they skip it. (Search: with DALLY held, no finish within six more slides.)
import type { Ctx, Frame, Game } from "../lib";

const BOARD = "[data-cryptex]";
const PAR_LINE = ["r4-", "c0-", "c3+", "c3+", "r2-", "r1-", "r0-", "c4+"];

/** One real slide: a drag from a tile of the row (sideways) or the column (up/down). */
async function slide(ctx: Ctx, token: string) {
  const axis = token[0], index = Number(token[1]), dir = token[2] === "+" ? 1 : -1;
  const cell = axis === "r" ? index * 5 + 2 : 2 * 5 + index;
  const box = await ctx.page.locator(`[data-cell="${cell}"]`).first().boundingBox();
  if (!box) throw new Error("no tile " + cell);
  const x = box.x + box.width / 2, y = box.y + box.height / 2;
  await ctx.page.mouse.move(x, y);
  await ctx.page.mouse.down();
  await ctx.page.mouse.move(x + (axis === "r" ? 60 * dir : 0), y + (axis === "c" ? 60 * dir : 0), { steps: 4 });
  await ctx.page.mouse.up();
  await ctx.wait(400);
}

/** Lets the server's word verdicts come back (real time), then the page settle. */
async function settle(ctx: Ctx) {
  await ctx.page.waitForTimeout(1500);
  await ctx.wait(600);
  await ctx.page.waitForTimeout(500);
  await ctx.wait(600);
}

async function lockRow(ctx: Ctx, row: number) {
  await settle(ctx);
  await ctx.page.locator(`[data-slide-lock="${row}"]`).first().click();
  await ctx.wait(700);
}

/**
 * The padlock tray: a brass bar over the board with the padlocks still to spend (gold) and the spent ones (dark, red
 * line), plus an optional note pinned to a row's padlock.
 */
const tray = (ctx: Ctx, a: { left: number; spent: number; tone?: "" | "gold" | "red"; mark?: { row: number; text: string; tone: "good" | "bad"; above?: boolean }; toast?: string; roll?: number; spentRow?: number }) =>
  ctx.draw(
    (tw, a: any) => {
      tw.css(`.pl{width:26px;height:30px;position:relative}.pl i{position:absolute;left:5px;top:0;width:16px;height:16px;border:3.5px solid #C9A25A;border-bottom:0;border-radius:9px 9px 0 0}
        .pl b{position:absolute;left:0;bottom:0;width:26px;height:18px;border-radius:5px;background:radial-gradient(circle at 35% 30%,#FFF1C2,#E2C07A 55%,#A87F35);border:1.5px solid #6B4E1C;box-shadow:0 2px 0 #00000070}
        .pl.off i{border-color:#4A5068}.pl.off b{background:#2A3048;border-color:#14182A}
        .pl.off::after{content:"";position:absolute;left:-3px;top:15px;width:32px;height:3px;background:#E5484D;transform:rotate(-30deg);border-radius:2px}
        .tray{display:flex;align-items:center;gap:8px;height:44px;padding:0 12px 0 10px;border-radius:12px;
          background:linear-gradient(180deg,#22305A,#0E1530);border:2px solid #A87F35;box-shadow:0 3px 0 #00000080,inset 0 1px 0 #ffffff30}
        .tray .t{font-weight:900;font-size:14px;color:#F7DFA0;white-space:nowrap}`);
      const b = tw.rect(a.board);
      const pls = Array.from({ length: 2 }, (_, i) => `<div class="pl ${i < a.spent ? "off" : ""}"><i></i><b></b></div>`).join("");
      const label = a.left === 0 ? "No padlocks left" : a.left === 1 ? "1 padlock left" : "2 padlocks left";
      tw.add(`<div class="tray" style="left:${b.cx}px;top:${b.y - 54}px;transform:translateX(-50%)">${pls}<span class="t">${label}</span></div>`);
      if (a.mark) {
        const lk = tw.rect(`[data-slide-lock="${a.mark.row}"]`);
        tw.add(`<div class="tw-note ${a.mark.tone}" style="left:${Math.max(8, lk.x - 140)}px;top:${a.mark.above ? lk.y - 34 : lk.b + 2}px;max-width:${Math.min(200, innerWidth - 16)}px;white-space:normal">${a.mark.text}</div>`);
      }
      if (a.toast) {
        const bb = tw.rect(a.board);
        tw.add(`<div class="tw-note bad" style="left:${bb.cx}px;top:${bb.b + 10}px;transform:translateX(-50%);white-space:nowrap">${a.toast}</div>`);
      }
      if (a.spentRow !== undefined) {
        const lk = tw.rect(`[data-slide-lock="${a.spentRow}"]`);
        tw.add(`<div class="tw-chip red" style="left:${lk.cx}px;top:${lk.y - 14}px;transform:translateX(-50%);height:22px;font-size:11px;padding:0 7px">Spent</div>`);
      }
      if (a.roll !== undefined) {
        const top = tw.rect(`[data-cell="${a.roll}"]`), bot = tw.rect(`[data-cell="${20 + a.roll}"]`);
        const x = top.cx;
        tw.svg(`<defs><marker id="ah" markerWidth="8" markerHeight="8" refX="4" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="#E2C07A"/></marker></defs>
          <rect x="${top.x - 3}" y="${top.y - 3}" width="${top.w + 6}" height="${bot.b - top.y + 6}" rx="10" fill="none" stroke="#E2C07A" stroke-width="3" stroke-dasharray="7 5"/>
          <line x1="${x}" y1="${top.y + 8}" x2="${x}" y2="${bot.b - 8}" stroke="#E2C07A" stroke-width="4" stroke-opacity=".9" marker-end="url(#ah)"/>`);
      }
    },
    { board: BOARD, ...a },
  );

const frames: Frame[] = [
  {
    id: "twist",
    title: "The twist: padlocks are scarce. On Normal two padlocks wait in the brass tray for the whole round, and a padlock that shuts is spent, even if the row opens again.",
    hud: { secondsLeft: 96, score: { label: "Best", value: 168 } },
    overlay: (ctx) => tray(ctx, { left: 2, spent: 0 }),
  },
  {
    id: "great",
    title: "Great move: seven slides in, no row reads a word yet and both padlocks are still in the tray. One roll of the last column down makes all five words at once.",
    hud: { secondsLeft: 71, score: { label: "Best", value: 168 }, race: { me: 0.55, rivals: [0.4] } },
    play: async (ctx) => { for (const t of PAR_LINE.slice(0, 7)) await slide(ctx, t); await settle(ctx); },
    overlay: (ctx) => tray(ctx, { left: 2, spent: 0, roll: 4 }),
  },
  {
    id: "average",
    title: "Average move: column 3 down makes DALLY, and today’s free padlock shuts on it. Here that spends one of two on a word the answer drops, and columns 0, 3 and 4 must now skip row 4.",
    hud: { secondsLeft: 88, score: { label: "Best", value: 168 }, race: { me: 0.2, rivals: [0.15] } },
    play: async (ctx) => { await slide(ctx, "c3+"); await lockRow(ctx, 3); },
    overlay: (ctx) => tray(ctx, { left: 1, spent: 1, mark: { row: 3, text: "DALLY holds a padlock", tone: "bad" } }),
  },
  {
    id: "win",
    title: "Win: eight slides, on par, and both padlocks never left the tray. The drums click shut as today, and the board’s edge lights gold.",
    hud: { secondsLeft: 64, score: { label: "Score", value: 193 }, race: { me: 1, rivals: [0.6] } },
    play: async (ctx) => { for (const t of PAR_LINE) await slide(ctx, t); await settle(ctx); await ctx.wait(1500); },
    overlay: (ctx) => tray(ctx, { left: 2, spent: 0, tone: "gold" }),
    finish: "win",
  },
  {
    id: "loss",
    title: "Loss: the average line. DALLY was held, then let go, but its padlock stayed spent; the last one shut on FILMS, another word the answer drops, and the clock ran out.",
    hud: { secondsLeft: 0, score: { label: "Score", value: 72 }, race: { me: 0.6, rivals: [1] } },
    play: async (ctx) => {
      await slide(ctx, "c3+");
      await lockRow(ctx, 3);
      await lockRow(ctx, 3); // let go again: the padlock does not come back
      for (const t of ["c3-", "r4-", "c0-", "c3+", "c2+"]) await slide(ctx, t);
      await lockRow(ctx, 4); // FILMS: a word, but not the answer's
      await settle(ctx);
    },
    overlay: (ctx) => tray(ctx, { left: 0, spent: 2, spentRow: 3, mark: { row: 4, text: "FILMS: not the answer’s", tone: "bad", above: true }, toast: "Time ran out · both padlocks spent" }),
    finish: "loss",
  },
  {
    id: "reveal",
    title: "Answer reveal (#745 B): the solution, solved on par with both padlocks unspent.",
    play: async (ctx) => { for (const t of PAR_LINE) await slide(ctx, t); await settle(ctx); await ctx.wait(1500); },
    overlay: (ctx) => tray(ctx, { left: 2, spent: 0 }),
    reveal: {
      score: 193, tier: "Supercharged", detail: "Solved · 150 + speed 23 + par 20", clock: "36s",
      summary: ["Yours: solved", "8 slides, par 8", "0 padlocks spent"], legend: ["Gold drums: rows that read a word", "Brass tray: padlocks left"],
    },
  },
];

const game: Game = { id: "wordslide", name: "Slider", category: "word", clock: 100, best: 168, twist: "limited row locks", frames };
export default game;
