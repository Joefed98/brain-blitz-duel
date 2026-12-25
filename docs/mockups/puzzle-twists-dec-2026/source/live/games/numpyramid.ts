// Integer Pyramid · linked pyramids: the round's pyramids come in pairs. A marked brick in one must hold the same
// number as its marked twin brick in the other (one stone fills both). Drawn on today's live board (the intro example's
// first pyramid, A) with its twin, B, drawn compact in today's stone in the board's empty top-right corner.
//
// A (live) solution, top down: 94 / 50 44 / 24 26 18 / 9 15 11 7 / 1 8 7 4 3. Its bottom-right brick (cell 14) is
// forced: 4 + ? = 7, so 3. The link joins it to B's bottom-left brick.
// B (the twin, 4 rows): 32 / 17 15 / 8 9 6 / 3 5 4 2, givens 32, 4 and 2. Alone, its bottom row is [x, y, 4, 2] with
// x + 3y = 18: five answers (3,5) (6,4) (9,3) (12,2) (15,1). The link's 3 leaves one. The tempting one is 6 and 4: every
// twin sum holds, but the same stone sits in A's corner, and 4 + 6 cracks A's 7.
import type { Ctx, Frame, Game } from "../lib";

const SOL_A = [94, 50, 44, 24, 26, 18, 9, 15, 11, 7, 1, 8, 7, 4, 3];
const GIVENS_A: (number | null)[] = [null, null, 44, null, null, 18, null, 15, 11, 7, 1, 8, 7, 4, null];
const SOL_B = [32, 17, 15, 8, 9, 6, 3, 5, 4, 2];
const GIVENS_B: (number | null)[] = [32, null, null, null, null, null, null, null, 4, 2];
/** The linked bricks: A's cell 14 (bottom right) and B's cell 6 (bottom left). */
const LINK_A = 14;
const LINK_B = 6;
/** The whole play column (status line, pyramid and tray): the finish edge and the reveal's board. */
const PLAY = '[data-polish="numpyramid"]';

/** Tap a tray tile by value, then an empty cell (as scripts/shots/drivers/numpyramid.ts). */
async function place(ctx: Ctx, value: number, cell: number, settle = 260) {
  const stage = ctx.page.locator("[data-game-stage]");
  await stage.locator("[data-np-tray] .pyramid-tray-tile").filter({ hasText: new RegExp(`^\\s*${value}\\s*$`) }).first().click();
  await stage.locator(`[data-np-cell="${cell}"]`).last().click();
  if (settle) await ctx.wait(settle);
}

/** Fill A's empties with the solution, except the ones listed (value overrides for the loss). */
async function fillA(ctx: Ctx, over: Record<number, number> = {}, skip: number[] = []) {
  // The last stone settles under 1 s (the frame is taken inside today's 1 s CORRECT hold, before the next pyramid).
  // Page time otherwise flows in real time between taps, so pause the page clock: only ctx.wait moves it.
  const now = await ctx.page.evaluate(() => Date.now());
  await ctx.page.clock.pauseAt(now + 1000);
  const cells = GIVENS_A.flatMap((g, cell) => (g == null && !skip.includes(cell) ? [cell] : []));
  for (const [k, cell] of cells.entries()) await place(ctx, over[cell] ?? SOL_A[cell]!, cell, k === cells.length - 1 ? 0 : 260);
}

type Tone = "link" | "gold" | "red";
interface TwinState {
  /** B's shown values (null = empty socket). */
  b: (number | null)[];
  /** Ring tone on the linked pair. */
  link: Tone;
  /** Extra marks on B's cells. */
  marks?: Record<number, "gold" | "red">;
  /** A's own extra rings. */
  marksA?: Record<number, "gold" | "red">;
  /** All of B gold (the win). */
  gold?: boolean;
  /** Small caption under the twin. */
  caption?: string;
  captionTone?: "" | "gold" | "red";
}

/** The twin pyramid B, compact, in the top-right corner beside A's top bricks, plus the chain rings on the link. */
const twin = (ctx: Ctx, s: TwinState) =>
  ctx.draw(
    (tw, a: any) => {
      const art = document.querySelector("[data-game-arena] .np-art") as HTMLElement;
      const rows = [...art.querySelectorAll(":scope > .np-row")] as HTMLElement[];
      const stone = (r: number, c: number) => (rows[r]!.children[c] as HTMLElement).getBoundingClientRect();
      const top = stone(0, 0), r1 = stone(1, 1), r2 = stone(2, 0);
      const artR = art.getBoundingClientRect().right;
      // Live stone materials, read from today's board so the twin is the same stone.
      const given = getComputedStyle(art.querySelector(".np-given") as HTMLElement);
      const sock = getComputedStyle(art.querySelector(".np-socket") as HTMLElement);
      const blockEl = document.querySelector("[data-np-tray] .pyramid-tray-tile") as HTMLElement;
      const block = getComputedStyle(blockEl);
      const left = r1.right + 6, avail = artR - left;
      const gap = 3;
      const w = Math.min(34, Math.floor((avail - 3 * gap) / 4));
      const h = Math.min(Math.round(w * 0.8), Math.floor((r2.top - top.top - 34 - 3 * gap) / 4));
      const fs = Math.max(11, Math.round(h * 0.56));
      const bw = 4 * w + 3 * gap;
      const x0 = artR - bw, y0 = top.top + 16;
      const plateH = 16 + 4 * h + 3 * gap + 16;
      const cells: string[] = [];
      let k = 0;
      for (let r = 0; r < 4; r++) {
        const rowL = x0 + ((3 - r) * (w + gap)) / 2;
        for (let c = 0; c <= r; c++, k++) {
          const isGiven = a.givens[k] != null;
          const v = a.b[k];
          const st = isGiven ? given : v != null ? block : sock;
          const mark = a.gold ? "gold" : a.marks?.[k] ?? (k === a.linkB ? a.link : null);
          const ring = mark === "gold" ? "box-shadow:0 0 0 2px #E2C07A,0 0 8px #E2C07Aaa;" : mark === "red" ? "box-shadow:0 0 0 2px #E5484D,0 0 8px #E5484Daa;" : mark === "link" ? "box-shadow:0 0 0 2px #E2C07A;" : `box-shadow:${st.boxShadow};`;
          const wrong = mark === "red" && v != null;
          cells.push(`<div style="position:absolute;left:${rowL + c * (w + gap)}px;top:${y0 + r * (h + gap)}px;width:${w}px;height:${h}px;border-radius:3px;display:flex;align-items:center;justify-content:center;
            background:${wrong ? "linear-gradient(165deg,#f5d3c9,#dfa797)" : st.backgroundImage === "none" ? st.backgroundColor : st.backgroundImage};background-color:${st.backgroundColor};${ring}
            color:${wrong ? "#560c0c" : isGiven ? given.color : block.color};font-family:${given.fontFamily};font-weight:800;font-size:${fs}px;line-height:1;font-variant-numeric:tabular-nums">${v ?? ""}</div>`);
        }
      }
      // The twin's plate: a dark quarry bed with its name.
      tw.add(`<div style="left:${x0 - 5}px;top:${top.top - 2}px;width:${bw + 10}px;height:${plateH}px;border-radius:8px;background:#0b0a08d9;box-shadow:inset 0 0 0 1px rgba(222,196,150,.3),0 4px 10px #00000080"></div>`);
      tw.add(`<div style="left:${x0}px;top:${top.top}px;width:${bw}px;font-size:11px;font-weight:800;color:#E9D9B4;letter-spacing:.02em;text-align:center;white-space:nowrap">Twin B</div>`);
      // The tap target: the whole twin plate (tapping it swaps which pyramid is big).
      tw.add(`<div data-hit style="left:${x0 - 5}px;top:${top.top - 2}px;width:${bw + 10}px;height:${Math.max(44, plateH)}px"></div>`);
      for (const c of cells) tw.add(c);
      // The chain tag on both linked bricks: a brass chain link.
      const chain = (x: number, y: number, tone: string) =>
        tw.add(`<div class="tw-badge" style="left:${x}px;top:${y}px;min-width:24px;height:22px;padding:0 4px;${tone === "red" ? "background:radial-gradient(circle at 35% 30%,#FFD0D4,#E5484D 60%,#8C1C22);border-color:#5C1015;color:#fff" : ""}">
          <svg width="16" height="12" viewBox="0 0 16 12"><rect x="1" y="3" width="8" height="6" rx="3" fill="none" stroke="currentColor" stroke-width="1.8"/><rect x="7" y="3" width="8" height="6" rx="3" fill="none" stroke="currentColor" stroke-width="1.8"/></svg></div>`);
      // B's chain tag sits under its linked brick (the bottom-left), on the plate's lower edge.
      chain(x0 + w / 2 - 12, y0 + 4 * h + 3 * gap + 1, a.link);
      // A's linked brick: ring and tag.
      const aEl = rows[4]!.children[4] as HTMLElement;
      const ab = aEl.getBoundingClientRect();
      const ringA = a.link === "red" ? "#E5484D" : "#E2C07A";
      tw.add(`<div style="left:${ab.left - 3}px;top:${ab.top - 3}px;width:${ab.width + 6}px;height:${ab.height + 6}px;border-radius:7px;border:3px ${a.link === "link" ? "dashed" : "solid"} ${ringA};box-shadow:0 0 12px ${ringA}88"></div>`);
      chain(ab.right - 22, ab.top - 13, a.link);
      for (const [cell, tone] of Object.entries(a.marksA ?? {})) {
        const n = Number(cell);
        let rr = 0;
        while (((rr + 1) * (rr + 2)) / 2 <= n) rr++;
        const e = (rows[rr]!.children[n - (rr * (rr + 1)) / 2] as HTMLElement).getBoundingClientRect();
        const col = tone === "red" ? "#E5484D" : "#E2C07A";
        tw.add(`<div style="left:${e.left - 3}px;top:${e.top - 3}px;width:${e.width + 6}px;height:${e.height + 6}px;border-radius:7px;border:3px solid ${col};box-shadow:0 0 12px ${col}88"></div>`);
      }
      if (a.caption) {
        const tone = a.captionTone === "red" ? "bad" : a.captionTone === "gold" ? "good" : "";
        // In the empty top-left corner, beside A's top brick.
        const artL = art.getBoundingClientRect().left;
        const l1 = stone(1, 0);
        tw.add(`<div class="tw-note ${tone}" style="left:${artL}px;top:${top.top + 4}px;width:${Math.min(130, l1.left - artL - 6)}px;font-size:12px;padding:5px 6px;min-height:0;line-height:1.25">${a.caption}</div>`);
      }
    },
    { ...s, givens: GIVENS_B, linkB: LINK_B },
  );

const B_EMPTY = GIVENS_B.map((g) => g);
const withB = (over: Record<number, number>) => B_EMPTY.map((g, i) => (i in over ? over[i]! : g));

const frames: Frame[] = [
  {
    id: "twist",
    title: "The twist: pyramids come in linked pairs. The chained brick at A’s bottom right and the one at the twin’s bottom left are one stone: the same number fills both.",
    hud: { secondsLeft: 116, score: { label: "Best", value: 168 } },
    overlay: (ctx) => twin(ctx, { b: B_EMPTY, link: "link", caption: "Twin alone: 5 answers" }),
  },
  {
    id: "great",
    title: "Great move: the 3 at A’s bottom right first (4 + 3 makes the 7). The chain carries it into the twin, whose sums had five answers; now they have one.",
    hud: { secondsLeft: 108, score: { label: "Best", value: 168 }, race: { me: 0.1, rivals: [0.06] } },
    play: (ctx) => place(ctx, 3, LINK_A),
    overlay: (ctx) => twin(ctx, { b: withB({ [LINK_B]: 3 }), link: "gold", caption: "Twin now: 1 answer", captionTone: "gold" }),
  },
  {
    id: "average",
    title: "Average move: starting in the open twin, 6 and 4 make every twin sum, a legal fill today. But the chained stone is A’s corner too, and 4 + 6 cracks A’s 7.",
    hud: { secondsLeft: 104, score: { label: "Best", value: 168 }, race: { me: 0.1, rivals: [0.12] } },
    play: (ctx) => place(ctx, 6, LINK_A),
    overlay: (ctx) => twin(ctx, { b: withB({ [LINK_B]: 6, 7: 4 }), link: "red", marksA: { 9: "red" }, caption: "Twin fits, A breaks", captionTone: "red" }),
  },
  {
    id: "win",
    title: "Win: A and its twin both complete with the chained 3 in each. The stones turn gold as today, and the board’s edge lights gold.",
    hud: { secondsLeft: 38, score: { label: "Score", value: 188 }, race: { me: 1, rivals: [0.75] } },
    play: (ctx) => fillA(ctx),
    overlay: (ctx) => twin(ctx, { b: SOL_B, link: "gold", gold: true }),
    finish: "win",
    edge: PLAY,
  },
  {
    id: "loss",
    title: "Loss: the average line. The twin was filled with 6 and 4 first, A’s 7 stayed cracked, and the clock ran out on the pair.",
    hud: { secondsLeft: 0, score: { label: "Score", value: 71 }, race: { me: 0.45, rivals: [1] } },
    play: (ctx) => fillA(ctx, { [LINK_A]: 6 }),
    overlay: async (ctx) => {
      await twin(ctx, { b: withB({ 1: 18, 2: 14, 3: 10, 4: 8, 5: 6, [LINK_B]: 6, 7: 4 }), link: "red", marksA: { 9: "red" } });
      // The toast sits between the tray's last stones and Undo / Skip, clear of both.
      await ctx.draw((tw) => {
        const tiles = tw.all("[data-np-tray] .pyramid-tray-tile");
        const below = Math.max(...tiles.map((t: any) => t.b));
        const ctl = tw.rect("[data-game-controls='actions']");
        const art = tw.rect("[data-np-tray]");
        const top = below + (ctl.y - below - 30) / 2;
        tw.add(`<div class="tw-note bad" style="left:${art.cx}px;top:${top}px;height:30px;min-height:0;padding:0 12px;transform:translateX(-50%);white-space:nowrap">Time ran out · the chained stone needed 3, not 6</div>`);
      });
    },
    finish: "loss",
    edge: PLAY,
  },
  {
    id: "reveal",
    title: "Answer reveal (#745 B): the solution, with the chained pair ringed in both pyramids.",
    play: (ctx) => fillA(ctx),
    overlay: (ctx) => twin(ctx, { b: SOL_B, link: "gold" }),
    reveal: {
      board: PLAY,
      score: 188, tier: "Supercharged", detail: "Solved · 150 + speed 18 + clean 20", clock: "82s",
      summary: ["Yours: 2 pairs solved", "Chained: 2 of 2", "0 wrong stones"], legend: ["Chain: one stone in both", "Gold ring: the linked pair"],
    },
  },
];

const game: Game = { id: "numpyramid", name: "Integer Pyramid", category: "number", clock: 120, best: 168, twist: "linked pyramids", frames };
export default game;
