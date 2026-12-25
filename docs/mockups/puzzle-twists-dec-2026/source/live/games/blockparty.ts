// Tessellate · connecting pieces: some pieces carry a brass stud on one face and their partner a socket; a stud must
// press into its partner's socket. Drawn on today's live board (the intro example, 7 × 7, sixteen gold pegs).
//
// Found by search (every tiling of the example's 33 free cells, the solver below in the README): today the board has
// 8 answers. They come in four pairs that swap the Three and the L in the left-hand gap, so "these two pieces must
// touch" can never pick one. Two face connectors do:
//   A · the Three's stud is on the long side of its middle cell; the L's socket is on the outer face of its corner.
//       Met in answers 0, 2, 4, 5 (Three across row 4, stud down into the L's corner below).
//   B · the Plus's stud is on the side of its lower arm; the Four's socket is on its top cell's side.
//       Met in answers 0, 1 (the Four standing in column 5 beside the Plus).
//   A and B together: answer 0 only (the live example's stored solution).
import type { Ctx, Frame, Game } from "../lib";

const BOARD = '[data-game-arena="fixed"] > div';
type P = { piece: number; cells: number[] };

/** Answer 0 (the stored solution) and the pieces of answer 1 that differ (the Three and L swapped). */
const SOL0: P[] = [
  { piece: 8, cells: [1, 2, 7, 8] }, { piece: 0, cells: [3, 9, 10, 11, 17] }, { piece: 1, cells: [12, 13] }, { piece: 3, cells: [18, 25, 32, 39] },
  { piece: 7, cells: [20, 26, 27, 34] }, { piece: 2, cells: [21, 22, 23] }, { piece: 6, cells: [29, 30, 36, 43] }, { piece: 5, cells: [38, 45, 46] }, { piece: 4, cells: [40, 41, 47, 48] },
];
const FIRST4 = SOL0.slice(0, 4);
const L0 = SOL0[6]!;
const THREE0 = SOL0[5]!;
const THREE1: P = { piece: 2, cells: [29, 36, 43] };
const L1: P = { piece: 6, cells: [21, 22, 23, 30] };

const key = (cells: [number, number][]) => [...cells].sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(([r, c]) => `${r},${c}`).join(" ");

/** Centre of glyph cell `index` of a tray piece (its leaf squares in DOM order, whatever wrappers the tray adds). */
async function trayCell(ctx: Ctx, piece: number, index: number) {
  for (let attempt = 0; attempt < 20; attempt++) {
    const at = await ctx.page.evaluate(
      ([p, i]) => {
        const lift = document.querySelector(`[aria-label="Piece ${p + 1}"] [data-bp-lift]`);
        if (!lift) return null;
        const leaves = [...lift.querySelectorAll("div")].filter((d) => !d.querySelector("div") && d.getBoundingClientRect().width > 4);
        const r = leaves[i]?.getBoundingClientRect();
        return r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null;
      },
      [piece, index] as const,
    );
    if (at) return at;
    await ctx.page.waitForTimeout(100);
  }
  throw new Error(`no tray cell ${piece}/${index}`);
}

async function tapPiece(ctx: Ctx, piece: number, at0?: { x: number; y: number }) {
  const at = at0 ?? (await trayCell(ctx, piece, 0));
  await ctx.page.mouse.move(at.x, at.y);
  await ctx.page.mouse.down();
  await ctx.page.mouse.up();
}

/** The tray piece's squares as seen: centres in DOM order, and the shape they make (rows and columns from the top left). */
async function seen(ctx: Ctx, piece: number) {
  return ctx.page.evaluate((p) => {
    const lift = document.querySelector(`[aria-label="Piece ${p + 1}"] [data-bp-lift]`);
    if (!lift) return null;
    const leaves = [...lift.querySelectorAll("div")].filter((d) => !d.querySelector("div") && d.getBoundingClientRect().width > 4);
    const c = leaves.map((d) => { const r = d.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, s: r.width }; });
    if (!c.length) return null;
    const step = Math.min(...c.map((q) => q.s)) * 1.08;
    const x0 = Math.min(...c.map((q) => q.x)), y0 = Math.min(...c.map((q) => q.y));
    return c.map((q) => ({ x: q.x, y: q.y, r: Math.round((q.y - y0) / step), c: Math.round((q.x - x0) / step) }));
  }, piece);
}

/**
 * Real taps and a drag, as a player places a piece: turn it (tap) and, if no turn matches, flip it (double tap) until
 * the tray shows the placement's shape, then drag one of its squares to where that square belongs.
 */
async function place(ctx: Ctx, list: P[]) {
  for (const pl of list) {
    const minR = Math.min(...pl.cells.map((c) => Math.floor(c / 7))), minC = Math.min(...pl.cells.map((c) => c % 7));
    const wanted = key(pl.cells.map((c) => [Math.floor(c / 7) - minR, (c % 7) - minC]));
    let shape: Awaited<ReturnType<typeof seen>> = null;
    for (let attempt = 0; attempt < 12; attempt++) {
      // the tray re-lays out and turns pieces on real time (not the page clock): let it settle before looking
      await ctx.page.waitForTimeout(450);
      shape = await seen(ctx, pl.piece);
      if (!shape) throw new Error(`piece ${pl.piece} not in the tray`);
      if (key(shape.map((q) => [q.r, q.c])) === wanted) break;
      const at = { x: shape[0]!.x, y: shape[0]!.y };
      await tapPiece(ctx, pl.piece, at);
      if (attempt % 4 === 3) {
        // four turns tried: the double tap flips (its first tap's turn is taken back)
        await ctx.wait(90);
        await tapPiece(ctx, pl.piece, at);
      }
      await ctx.wait(380);
      shape = null;
    }
    if (!shape) throw new Error(`piece ${pl.piece}: no pose`);
    const grab = shape[0]!;
    const box = (await ctx.page.locator(BOARD).first().boundingBox())!;
    const cell = box.width / 7;
    const to = { x: box.x + (minC + grab.c + 0.5) * cell, y: box.y + (minR + grab.r + 0.5) * cell };
    await ctx.page.mouse.move(grab.x, grab.y);
    await ctx.page.mouse.down();
    await ctx.wait(30);
    for (let k = 1; k <= 12; k++) {
      await ctx.page.mouse.move(grab.x + ((to.x - grab.x) * k) / 12, grab.y + ((to.y - grab.y) * k) / 12);
      await ctx.wait(16);
    }
    await ctx.page.mouse.up();
    await ctx.wait(400);
    await ctx.page.waitForTimeout(250);
    if (await ctx.page.locator(`[aria-label="Piece ${pl.piece + 1}"]`).count()) throw new Error(`piece ${pl.piece} did not land`);
  }
  await ctx.wait(600);
}

type Side = "N" | "E" | "S" | "W";
interface Mark {
  /** Board cell and face; or a tray piece's glyph cell (index) and face. */
  cell?: number;
  tray?: { piece: number; index: number };
  side: Side;
  kind: "stud" | "socket" | "joined" | "loose";
}
interface Look {
  marks: Mark[];
  ring?: { cells: number[]; tone: "gold" | "red" | "next" };
  note?: { text: string; tone: "good" | "bad" };
}

const draw = (ctx: Ctx, look: Look) =>
  ctx.draw(
    (tw, a: any) => {
      const b = tw.rect(a.board);
      const cw = b.w / 7;
      const cellBox = (c: number) => ({ x: b.x + (c % 7) * cw, y: b.y + Math.floor(c / 7) * cw, w: cw, h: cw });
      const trayBox = (piece: number, index: number) => {
        const el = document.querySelector(`[aria-label="Piece ${piece + 1}"] [data-bp-lift] > div > div:nth-child(${index + 1})`)!;
        const r = el.getBoundingClientRect();
        return { x: r.left, y: r.top, w: r.width, h: r.height };
      };
      const face: any = { N: [0.5, 0], E: [1, 0.5], S: [0.5, 1], W: [0, 0.5] };
      let svg = "";
      for (const m of a.marks) {
        const r = m.tray ? trayBox(m.tray.piece, m.tray.index) : cellBox(m.cell);
        const [fx, fy] = face[m.side];
        const x = r.x + fx * r.w, y = r.y + fy * r.h;
        const s = r.w * 0.2;
        const horiz = m.side === "N" || m.side === "S";
        if (m.kind === "stud" || m.kind === "loose") {
          // A brass stud standing out of the face (today's peg brass); loose: ringed red.
          svg += `<rect x="${x - (horiz ? s : s * 0.75)}" y="${y - (horiz ? s * 0.75 : s)}" width="${horiz ? 2 * s : 1.5 * s}" height="${horiz ? 1.5 * s : 2 * s}" rx="${s * 0.6}" fill="url(#brass)" stroke="#6B4E1C" stroke-width="1.4"/>`;
          if (m.kind === "loose") svg += `<circle cx="${x}" cy="${y}" r="${s * 1.9}" fill="none" stroke="#E5484D" stroke-width="3"/>`;
        } else if (m.kind === "socket") {
          // A socket cut into the face: dark slot with a brass lip.
          const dx = m.side === "E" ? -s * 0.5 : m.side === "W" ? s * 0.5 : 0, dy = m.side === "S" ? -s * 0.5 : m.side === "N" ? s * 0.5 : 0;
          svg += `<rect x="${x + dx - (horiz ? s : s * 0.55)}" y="${y + dy - (horiz ? s * 0.55 : s)}" width="${horiz ? 2 * s : 1.1 * s}" height="${horiz ? 1.1 * s : 2 * s}" rx="${s * 0.5}" fill="#2A1F10" stroke="#E2C07A" stroke-width="2"/>`;
        } else {
          // Joined: the stud seated in its socket, lit gold across the seam.
          svg += `<rect x="${x - (horiz ? s : s * 0.8)}" y="${y - (horiz ? s * 0.8 : s)}" width="${horiz ? 2 * s : 1.6 * s}" height="${horiz ? 1.6 * s : 2 * s}" rx="${s * 0.6}" fill="url(#brass)" stroke="#FFF1C2" stroke-width="1.6"/>
            <circle cx="${x}" cy="${y}" r="${s * 1.7}" fill="none" stroke="#E2C07A" stroke-width="2.5" opacity=".9"/>`;
        }
      }
      if (a.ring) {
        const col = a.ring.tone === "red" ? "#E5484D" : a.ring.tone === "gold" ? "#E2C07A" : "#B26BFF";
        for (const c of a.ring.cells) {
          const r = cellBox(c);
          svg += `<rect x="${r.x + 2}" y="${r.y + 2}" width="${r.w - 4}" height="${r.h - 4}" rx="9" fill="none" stroke="${col}" stroke-width="${a.ring.tone === "next" ? 2.5 : 3}" ${a.ring.tone === "next" ? 'stroke-dasharray="6 5"' : ""}/>`;
        }
      }
      tw.svg(`<defs><radialGradient id="brass" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#FFF1C2"/><stop offset=".55" stop-color="#E2C07A"/><stop offset="1" stop-color="#A87F35"/></radialGradient></defs>${svg}`);
      if (a.note) tw.add(`<div class="tw-note ${a.note.tone}" style="left:${b.cx}px;top:${b.b + 10}px;transform:translateX(-50%);width:${b.w - 20}px">${a.note.text}</div>`);
    },
    { board: BOARD, ...look },
  );

/** Connector B, met: the Plus's lower arm (cell 17) against the Four's top cell (18). */
const B_JOINED: Mark = { cell: 17, side: "E", kind: "joined" };
/** Connector A on the tray: the Three's stud on its middle cell, the L's socket on its corner's outer face. */
const A_TRAY: Mark[] = [
  { tray: { piece: 2, index: 1 }, side: "N", kind: "stud" },
  { tray: { piece: 6, index: 2 }, side: "S", kind: "socket" },
];

const frames: Frame[] = [
  {
    id: "twist",
    title: "The twist: two pairs of pieces carry a brass stud and a socket. A stud must seat in its partner’s socket. Here the Plus and the Four are already joined; the Three’s stud needs the L’s socket.",
    hud: { secondsLeft: 46, score: { label: "Best", value: 184 } },
    play: (ctx) => place(ctx, FIRST4),
    overlay: (ctx) => draw(ctx, { marks: [B_JOINED, ...A_TRAY] }),
  },
  {
    id: "great",
    title: "Great move: the L goes in the left-hand gap with its socket facing up. Now the Three can only lie across the row above, stud down into it.",
    hud: { secondsLeft: 40, score: { label: "Best", value: 184 }, race: { me: 0.55, rivals: [0.45] } },
    play: (ctx) => place(ctx, [...FIRST4, L0]),
    overlay: (ctx) =>
      draw(ctx, {
        marks: [B_JOINED, { cell: 29, side: "N", kind: "socket" }, A_TRAY[0]!],
        ring: { cells: THREE0.cells, tone: "next" },
      }),
  },
  {
    id: "average",
    title: "Average move: the Three stood upright in the left-hand gap. It fills the space and is one of today’s eight answers, but its stud faces a peg, so no socket can ever reach it.",
    hud: { secondsLeft: 40, score: { label: "Best", value: 184 }, race: { me: 0.45, rivals: [0.55] } },
    play: (ctx) => place(ctx, [...FIRST4, THREE1]),
    overlay: (ctx) =>
      draw(ctx, {
        marks: [B_JOINED, { cell: 36, side: "E", kind: "loose" }, A_TRAY[1]!],
        note: { text: "Fits the space, stud against a peg", tone: "bad" },
      }),
  },
  {
    id: "win",
    title: "Win: every cell filled and both studs seated. The board finishes as today, and its edge lights gold.",
    hud: { secondsLeft: 26, score: { label: "Score", value: 196 }, race: { me: 1, rivals: [0.7] } },
    play: async (ctx) => {
      await place(ctx, SOL0);
      await ctx.wait(1500);
    },
    overlay: (ctx) => draw(ctx, { marks: [B_JOINED, { cell: 22, side: "S", kind: "joined" }] }),
    finish: "win",
    edge: BOARD,
  },
  {
    id: "loss",
    title: "Loss: the average line. The board filled, a finish today, but the Three’s stud stayed against a peg and the L’s socket faced another; lifting and turning the pieces ran the clock out.",
    hud: { secondsLeft: 0, score: { label: "Score", value: 96 }, race: { me: 0.8, rivals: [1] } },
    play: (ctx) => place(ctx, [...FIRST4, THREE1, L1, SOL0[4]!, SOL0[7]!, SOL0[8]!]),
    overlay: (ctx) => draw(ctx, { marks: [B_JOINED, { cell: 36, side: "E", kind: "loose" }, { cell: 23, side: "E", kind: "socket" }], ring: { cells: [23], tone: "red" } }),
    finish: "loss",
    edge: BOARD,
    toast: { text: "Time ran out · the Three’s stud never met the L", tone: "bad" },
  },
  {
    id: "reveal",
    title: "Answer reveal (#745 B): the one answer the connectors allow, with both joins lit gold.",
    play: async (ctx) => {
      await place(ctx, SOL0);
      await ctx.wait(1500);
    },
    overlay: (ctx) => draw(ctx, { marks: [B_JOINED, { cell: 22, side: "S", kind: "joined" }] }),
    reveal: {
      score: 196, tier: "Supercharged", detail: "Solved · 150 + speed 26 + clean joins 20", clock: "7s", board: BOARD,
      summary: ["Yours: solved", "2 of 2 joined", "No loose stud"], legend: ["Gold: a stud seated in its socket", "Gold studs: today’s pegs"],
    },
  },
];

const game: Game = { id: "blockparty", name: "Tessellate", category: "pattern", clock: 60, best: 184, twist: "connecting pieces (studs and sockets)", frames };
export default game;
