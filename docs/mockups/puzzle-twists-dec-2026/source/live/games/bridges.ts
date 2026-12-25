// Island Link · shared bridge capacity: a reef line of buoys crosses the water; the badge says how many bridge planks
// cross it in all (a double counts 2). Drawn on today's live board (the intro example, 7 × 7, 10 islands).
import type { Ctx, Frame, Game } from "../lib";

const BOARD = "[data-logic-stage='bridges'] svg";
// Island cells (col,row) of the example and its pair list (bridgePairs order), with the solution beside each.
// 0 (4,0)-(4,2) 2 · 1 (0,2)-(2,2) 1 · 4 (2,2)-(2,6) 1 · 5 (4,2)-(6,2) 2 · 6 (4,2)-(4,4) 1 · 7 (6,2)-(6,6) 2
// 9 (0,4)-(0,6) 1 · 10 (0,6)-(2,6) 1 · 11 (2,6)-(6,6) 2.  The reef runs between rows 4 and 6 (y = 5.0 cells):
// it is crossed by pairs 4, 7 and 9 → 1 + 2 + 1 = 4 planks.
const SOLUTION: [number, number, number, number, number][] = [
  [4, 0, 4, 2, 2], [0, 2, 2, 2, 1], [2, 2, 2, 6, 1], [4, 2, 6, 2, 2], [4, 2, 4, 4, 1], [6, 2, 6, 6, 2], [0, 4, 0, 6, 1], [0, 6, 2, 6, 1], [2, 6, 6, 6, 2],
];

async function bridge(ctx: Ctx, c1: number, r1: number, c2: number, r2: number, times = 1) {
  const box = await ctx.page.locator(BOARD).first().boundingBox();
  if (!box) throw new Error("no bridges board");
  const at = (c: number, r: number) => ({ x: box.x + ((c + 0.5) / 7) * box.width, y: box.y + ((r + 0.5) / 7) * box.height });
  const a = at(c1, r1), b = at(c2, r2);
  for (let i = 0; i < times; i++) {
    await ctx.page.mouse.move(a.x, a.y);
    await ctx.page.mouse.down();
    await ctx.page.mouse.move((a.x + b.x) / 2, (a.y + b.y) / 2, { steps: 4 });
    await ctx.page.mouse.move(b.x, b.y, { steps: 4 });
    await ctx.page.mouse.up();
    await ctx.wait(250);
  }
}

/** The reef: a buoy line between rows 4 and 6, with the badge "used / needed" on its right end. */
const reef = (ctx: Ctx, used: number, tone: "" | "gold" | "red" = "", marks: { col: number; kind: "ok" | "bad" | "need" }[] = []) =>
  ctx.draw(
    (tw, a: any) => {
      const b = tw.rect(a.board);
      const y = b.y + (5 / 7) * b.h;
      const buoys = Array.from({ length: 13 }, (_, i) => {
        const x = b.x + 14 + (i * (b.w - 28)) / 12;
        return `<circle cx="${x}" cy="${y}" r="5.5" fill="${i % 2 ? "#F2F5FF" : "#E5484D"}" stroke="#0B1020" stroke-width="1.5"/>`;
      }).join("");
      const marks = a.marks
        .map((m: any) => {
          const x = b.x + ((m.col + 0.5) / 7) * b.w;
          const col = m.kind === "ok" ? "#E2C07A" : m.kind === "bad" ? "#E5484D" : "#F2F5FF";
          return `<circle cx="${x}" cy="${y}" r="13" fill="none" stroke="${col}" stroke-width="3" ${m.kind === "need" ? 'stroke-dasharray="5 4"' : ""}/>`;
        })
        .join("");
      tw.svg(`<line x1="${b.x + 8}" y1="${y}" x2="${b.r - 8}" y2="${y}" stroke="#F2F5FF" stroke-opacity=".75" stroke-width="2.5" stroke-dasharray="2 7" stroke-linecap="round"/>${buoys}${marks}`);
      tw.add(`<div class="tw-chip ${a.tone}" style="left:${b.r - 104}px;top:${y - 38}px;height:30px">⚓ Reef <b style="font-size:16px;margin-left:2px">${a.used}/4</b></div>`);
    },
    { board: BOARD, used, tone, marks },
  );

const frames: Frame[] = [
  {
    id: "twist",
    title: "The twist: a reef of buoys crosses the water. Its badge says how many bridge planks cross it in all (a double counts 2): here exactly 4.",
    hud: { secondsLeft: 84, score: { label: "Best", value: 174 } },
    overlay: (ctx) => reef(ctx, 0),
  },
  {
    id: "great",
    title: "Great move: the lone bridge from the 1 on the left goes across first. Three crossings must share the reef’s 4: 1 here, 2 on the right, 1 in the middle.",
    hud: { secondsLeft: 77, score: { label: "Best", value: 174 }, race: { me: 0.12, rivals: [0.08] } },
    play: (ctx) => bridge(ctx, 0, 4, 0, 6),
    overlay: (ctx) => reef(ctx, 1, "gold", [{ col: 0, kind: "ok" }, { col: 6, kind: "need" }, { col: 2, kind: "need" }]),
  },
  {
    id: "average",
    title: "Average move: a double down from the 2 in the middle. Legal today, but with the right side’s double the reef is full (4/4), and the 1 on the left can never cross.",
    hud: { secondsLeft: 77, score: { label: "Best", value: 174 }, race: { me: 0.12, rivals: [0.08] } },
    play: (ctx) => bridge(ctx, 2, 2, 2, 6, 2),
    overlay: (ctx) => reef(ctx, 2, "red", [{ col: 2, kind: "bad" }, { col: 6, kind: "need" }, { col: 0, kind: "bad" }]),
  },
  {
    id: "win",
    title: "Win: every island full and the reef carries exactly 4. The cars drive the bridges as today, and the board’s edge lights gold.",
    hud: { secondsLeft: 41, score: { label: "Score", value: 191 }, race: { me: 1, rivals: [0.7] } },
    play: async (ctx) => {
      for (const [c1, r1, c2, r2, k] of SOLUTION) await bridge(ctx, c1, r1, c2, r2, k);
      await ctx.wait(1500);
    },
    overlay: (ctx) => reef(ctx, 4, "gold", [{ col: 0, kind: "ok" }, { col: 2, kind: "ok" }, { col: 6, kind: "ok" }]),
    finish: "win",
  },
  {
    id: "loss",
    title: "Loss: the average line. The reef filled with the 1 still stranded; time ran out with two islands short.",
    hud: { secondsLeft: 0, score: { label: "Score", value: 96 }, race: { me: 0.7, rivals: [1] } },
    play: async (ctx) => {
      for (const [c1, r1, c2, r2, k] of [[4, 0, 4, 2, 2], [4, 2, 6, 2, 2], [4, 2, 4, 4, 1], [6, 2, 6, 6, 2], [2, 6, 6, 6, 2], [2, 2, 2, 6, 2]] as const) await bridge(ctx, c1, r1, c2, r2, k);
    },
    overlay: (ctx) => reef(ctx, 4, "red", [{ col: 2, kind: "bad" }, { col: 0, kind: "bad" }]),
    finish: "loss",
    toast: { text: "Time ran out · the 1 on the left never crossed", tone: "bad" },
  },
  {
    id: "reveal",
    title: "Answer reveal (#745 B): the solution with the reef and its three crossings marked.",
    play: async (ctx) => {
      for (const [c1, r1, c2, r2, k] of SOLUTION) await bridge(ctx, c1, r1, c2, r2, k);
      await ctx.wait(1500);
    },
    overlay: (ctx) => reef(ctx, 4, "gold", [{ col: 0, kind: "ok" }, { col: 2, kind: "ok" }, { col: 6, kind: "ok" }]),
    reveal: {
      score: 191, tier: "Supercharged", detail: "Solved · 150 + speed 26 + clean 15", clock: "7s",
      summary: ["Yours: solved", "Reef 4 of 4", "1 wrong bridge"], legend: ["⚓ reef crossings ringed gold", "Cars: every island linked"],
    },
  },
];

const game: Game = { id: "bridges", name: "Island Link", category: "logic", clock: 120, best: 174, twist: "shared bridge capacity (the reef)", frames };
export default game;
