// Loopline · twin fences. Two pairs of fence segments carry matching tags; each pair is on the loop together or not at
// all. Drawn on today's live board (the intro example, 6 × 6, 15 numbers); the picture hides three of its numbers (the
// 0 in row 2, the right-hand 2 in row 3 and the 0 in row 6), because the twins carry that information instead.
// Proved by a full search over every inside/outside colouring of the 36 squares (one connected inside, outside open to
// the edge, no corner pinch; the counter agrees with countFencesSolutions on today's 15 numbers: exactly 1):
//   - with the 12 numbers left and no twins: 29 loops;
//   - twin B alone (15 ↔ 32) leaves exactly 1; twin A alone (12 ↔ 21) leaves exactly 1; both: exactly 1;
//   - side 15 (twin B's upper fence) is on 28 of the 29 loops that fit the twelve numbers.
// Edge ids as src/lib/duel/fences.ts: h(r, c) = r × 6 + c, v(r, c) = 42 + r × 7 + c.
import type { Ctx, Frame, Game } from "../lib";

const SVG = "[data-logic-stage='fences'] svg";
const N = 6;
const HIDDEN = [9, 17, 34];
const A: [number, number] = [12, 21];
const B: [number, number] = [15, 32];

const dots = (e: number): [number, number, number, number] => {
  if (e < N * (N + 1)) { const r = Math.floor(e / N), c = e % N; return [r, c, r, c + 1]; }
  const k = e - N * (N + 1); const r = Math.floor(k / (N + 1)), c = k % (N + 1); return [r, c, r + 1, c];
};
const cellEdges = (cell: number) => { const r = Math.floor(cell / N), c = cell % N; return [r * N + c, (r + 1) * N + c, 42 + r * 7 + c, 42 + r * 7 + c + 1]; };

/** Screen centre of a dot (row, col), read from the live board's studs. */
async function dotXY(ctx: Ctx) {
  return ctx.page.evaluate((sel) => {
    const svg = document.querySelector(sel) as SVGSVGElement;
    const pts = [...svg.querySelectorAll(".fences-dot")].map((el) => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
    const xs = [...new Set(pts.map((p) => Math.round(p.x)))].sort((a, b) => a - b);
    const ys = [...new Set(pts.map((p) => Math.round(p.y)))].sort((a, b) => a - b);
    return { xs, ys };
  }, SVG);
}

async function draw(ctx: Ctx, edges: number[]) {
  const { xs, ys } = await dotXY(ctx);
  for (const e of edges) {
    const [r1, c1, r2, c2] = dots(e);
    await ctx.page.mouse.click((xs[c1]! + xs[c2]!) / 2, (ys[r1]! + ys[r2]!) / 2);
    await ctx.wait(180);
  }
}

/**
 * The overlay: hides the three numbers the twins replace, retitles the live counter for the twelve shown, and tags the
 * twins (A brass, B teal) at their fence midpoints. `marks` rings a twin gold (right) or red (wrong).
 */
const twins = (ctx: Ctx, a: { drawn: number[]; marks?: Record<number, "ok" | "bad">; note?: string; noteTone?: string; counter?: boolean }) =>
  ctx.draw((tw, a: any) => {
    for (const c of a.hidden) { const t = document.querySelector(`[data-clue="${c}"]`); const g = t?.closest("g") as SVGGElement | null; if (g) g.style.opacity = "0"; }
    if (a.counter) for (const el of document.querySelectorAll("*")) {
      if (el.children.length === 0 && /^Numbers met \d+\/15$/.test(el.textContent!.trim())) el.textContent = `Numbers met ${a.met}/12`;
    }
    const svg = document.querySelector(a.svg) as SVGSVGElement;
    const pts = [...svg.querySelectorAll(".fences-dot")].map((el) => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
    const xs = [...new Set(pts.map((p) => Math.round(p.x)))].sort((p, q) => p - q);
    const ys = [...new Set(pts.map((p) => Math.round(p.y)))].sort((p, q) => p - q);
    let rings = "";
    for (const t of a.tags) {
      const [r1, c1, r2, c2] = t.d; const x = (xs[c1] + xs[c2]) / 2, y = (ys[r1] + ys[r2]) / 2;
      const m = a.marks?.[t.e];
      if (m) rings += `<circle cx="${x}" cy="${y}" r="19" fill="none" stroke="${m === "ok" ? "#E2C07A" : "#E5484D"}" stroke-width="3" style="filter:drop-shadow(0 0 5px ${m === "ok" ? "#E2C07A" : "#E5484D"})"/>`;
      const cls = t.k === "A" ? "tw-badge" : "tw-chip teal";
      tw.add(`<div class="${cls}" style="left:${x}px;top:${y}px;transform:translate(-50%,-50%);min-width:26px;width:26px;height:26px;padding:0;border-radius:13px;font-size:14px;font-weight:900">${t.k}</div>`);
    }
    if (rings) tw.svg(rings);
    if (a.note) { const b = tw.rect(a.svg); tw.add(`<div class="tw-note ${a.noteTone}" style="left:${b.cx}px;top:${b.b - 50}px;transform:translateX(-50%);white-space:nowrap">${a.note}</div>`); }
  }, {
    ...a, svg: SVG, hidden: HIDDEN, met: met(ctx.puzzle.clues, a.drawn),
    tags: [...A.map((e) => ({ e, k: "A", d: dots(e) })), ...B.map((e) => ({ e, k: "B", d: dots(e) }))],
  });

/** Numbers met among the twelve shown, for the drawn lines (the live counter's rule: a number met exactly). */
function met(clues: number[], drawn: number[]) {
  const on = new Set(drawn);
  return clues.filter((q, i) => q >= 0 && !HIDDEN.includes(i) && cellEdges(i).filter((e) => on.has(e)).length === q).length;
}

const frames: Frame[] = [
  {
    id: "twist",
    title: "The twist: twin fences. Each pair of tagged sides is on the loop together or not at all (A with A, B with B). The twins carry what three numbers did: 12 numbers, not 15.",
    hud: { secondsLeft: 90, score: { label: "Best", value: 178 } },
    overlay: (ctx) => twins(ctx, { drawn: [], counter: true, note: "Twins: both on the loop, or neither", noteTone: "good" }),
  },
  {
    id: "great",
    title: "Great move: the 2 under the top-left 0 must take its bottom side, twin A. So the other A, in the middle of the board with no number near it, goes in too.",
    hud: { secondsLeft: 84, score: { label: "Best", value: 178 }, race: { me: 0.1, rivals: [0.05] } },
    play: (ctx) => draw(ctx, [50, 12, 21]),
    overlay: (ctx) => twins(ctx, { drawn: [50, 12, 21], counter: true, marks: { 12: "ok", 21: "ok" }, note: "A is on, so both A sides are on", noteTone: "good" }),
  },
  {
    id: "average",
    title: "Average move: the top side of row 3, column 4. 28 of the 29 loops that fit the twelve numbers use it, but it is twin B, and the other B lies under the 0: both must stay empty.",
    hud: { secondsLeft: 84, score: { label: "Best", value: 178 }, race: { me: 0.1, rivals: [0.05] } },
    play: (ctx) => draw(ctx, [B[0]]),
    overlay: (ctx) => twins(ctx, { drawn: [B[0]], counter: true, marks: { [B[0]]: "bad", [B[1]]: "bad" }, note: "B under the 0 is empty, so this B is too", noteTone: "bad" }),
  },
  {
    id: "win",
    title: "Win: one loop, every number met, A on twice and B on neither side. The loop lights as today, and the board’s edge lights gold.",
    hud: { secondsLeft: 41, score: { label: "Score", value: 192 }, race: { me: 1, rivals: [0.7] } },
    play: async (ctx) => { await draw(ctx, ctx.puzzle.solution); await ctx.wait(1500); },
    overlay: (ctx) => twins(ctx, { drawn: ctx.puzzle.solution, counter: true, marks: { 12: "ok", 21: "ok" } }),
    finish: "win",
  },
  {
    id: "loss",
    title: "Loss: the average line. The loop closed round that B side and meets all twelve numbers, but each twin is on one side only, so it is not the answer, and the clock ran out.",
    hud: { secondsLeft: 0, score: { label: "Score", value: 74 }, race: { me: 0.6, rivals: [1] } },
    play: (ctx) => draw(ctx, LOSS),
    overlay: (ctx) => twins(ctx, { drawn: LOSS, counter: true, marks: { [A[1]]: "bad", [B[0]]: "bad", [B[1]]: "bad" } }),
    finish: "loss",
    toast: { text: "Time ran out · each twin on one side only", tone: "bad" },
  },
  {
    id: "reveal",
    title: "Answer reveal (#745 B): the loop, with twin A ringed on both sides and twin B empty on both.",
    play: async (ctx) => { await draw(ctx, ctx.puzzle.solution); await ctx.wait(1500); },
    overlay: (ctx) => twins(ctx, { drawn: ctx.puzzle.solution, counter: true, marks: { 12: "ok", 21: "ok" } }),
    reveal: {
      score: 192, tier: "Supercharged", detail: "Solved · 150 + speed 22 + clean 20", clock: "49s",
      summary: ["Yours: solved", "22 sides, 0 off the loop", "Twins kept"], legend: ["A: both sides on the loop", "B: both sides empty"],
    },
  },
];

// The loss: the closest of the 28 other loops through the B side (8 sides from the answer). It meets all twelve shown
// numbers, but each twin is on one side only.
const LOSS = [2, 3, 4, 5, 7, 12, 15, 17, 20, 25, 28, 30, 44, 48, 50, 55, 56, 59, 60, 61, 63, 65, 67, 68, 70, 71];

const game: Game = { id: "fences", name: "Loopline", category: "logic", clock: 90, best: 178, twist: "twin fences", frames };
export default game;
