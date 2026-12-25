// Minefield · scanners: two scanners a round. A scanner dropped on any square lights its 3 × 3 with the number of mines
// inside, without opening anything. Drawn on today's live board (the intro example: Normal, minesRev 3, 10 × 16,
// 16 mines). Every scan count drawn is the real count of the example's mines. Today's deal needs no scanner (logic
// clears it from the opening); the twist deals boards with a pocket only a scan settles (see the README).
import { minesBoard, minesGeoFor, minesSolve, MINES_CELL } from "../../../../../../src/lib/arcade/minesweeper";
import type { Ctx, Frame, Game } from "../lib";

const SEED = 2107625504;
const REV = 3;
const G = minesGeoFor(REV);
const BOARD = minesBoard(SEED, REV);
const CANVAS = "[data-game-arena] canvas.puzzle-board";
const at = (row: number, col: number) => row * G.cols + col;

/** Mines in the 3 × 3 round (row, col). */
function scanCount(row: number, col: number): number {
  let n = 0;
  for (let r = row - 1; r <= row + 1; r++) for (let c = col - 1; c <= col + 1; c++) if (r >= 0 && r < G.rows && c >= 0 && c < G.cols && BOARD.mines[at(r, c)]) n++;
  return n;
}

/** A square's box in the page: world units → the canvas's box. */
async function cellBox(ctx: Ctx, row: number, col: number) {
  const box = await ctx.page.locator(CANVAS).first().boundingBox();
  if (!box) throw new Error("no Minefield canvas");
  const k = box.width / G.worldW;
  return { x: box.x + (G.boardX + col * MINES_CELL) * k, y: box.y + (G.boardY + row * MINES_CELL) * k, s: MINES_CELL * k };
}
async function tap(ctx: Ctx, cell: number) {
  const b = await cellBox(ctx, Math.floor(cell / G.cols), cell % G.cols);
  await ctx.page.mouse.click(b.x + b.s / 2, b.y + b.s / 2);
  await ctx.wait(100);
}
/** The logical order (minesSolve's steps, the opening skipped): each step's first square is the tap. */
const ORDER = minesSolve(BOARD.mines, BOARD.start, G.count, G).steps.slice(1).map((s) => s[0]!);
async function solveUpTo(ctx: Ctx, n = ORDER.length) {
  for (const cell of ORDER.slice(0, n)) await tap(ctx, cell);
}

type Scan = { row: number; col: number; tone?: "" | "gold" | "red"; ghost?: boolean };
/**
 * Scans: a brass frame round the 3 × 3 with the count in a brass dial on its corner, the squares tinted like a lens.
 * The control bar gains a third segment, Scan, with the scanners left. `marks`: squares ringed (gold safe, red mine).
 */
async function scans(ctx: Ctx, list: Scan[], left: number, o: { mode?: "reveal" | "scan"; marks?: { row: number; col: number; tone: "gold" | "red" }[]; note?: { text: string; tone: string } } = {}) {
  const boxes = await Promise.all(list.map(async (s) => ({ ...s, b: await cellBox(ctx, s.row - 1, s.col - 1), n: scanCount(s.row, s.col) })));
  const marks = await Promise.all((o.marks ?? []).map(async (m) => ({ ...m, b: await cellBox(ctx, m.row, m.col) })));
  await ctx.draw(
    (tw, a: any) => {
      // run.ts reads the category colour from [data-puzzle-screen], which the Minefield page lacks: mark its stage.
      if (!document.querySelector("[data-puzzle-screen]")) document.querySelector("[data-game-stage]")?.setAttribute("data-puzzle-screen", "");
      tw.css(`
        .ms-dial{display:flex;align-items:center;justify-content:center;width:34px;height:34px;border-radius:17px;font-weight:900;font-size:19px;color:#2B1E06;
          background:radial-gradient(circle at 35% 30%,#FFF1C2,#E2C07A 55%,#A87F35);border:2px solid #6B4E1C;box-shadow:0 2px 0 #00000080,0 0 0 3px #0B1020CC}
        .ms-dial.red{background:radial-gradient(circle at 35% 30%,#FFD0D5,#E5484D 60%,#8A1424);color:#fff;border-color:#5A0A14}
        .ms-bar{display:flex;gap:6px;padding:6px;border-radius:22px;background:#151C33;border:1px solid #ffffff1c;box-shadow:inset 0 1px 0 #ffffff14}
        .ms-seg{display:flex;align-items:center;justify-content:center;gap:7px;height:44px;border-radius:16px;font-weight:800;font-size:19px;color:#C9D2EE}
        .ms-seg.on{color:#2B1E06;background:linear-gradient(#F3D99A,#D9B46A);box-shadow:inset 0 -3px 0 #A8823A,0 2px 4px #00000060}
        .ms-seg small{font-size:13px;font-weight:900;padding:2px 7px;border-radius:9px;background:#0B1020;color:#F7DFA0;border:1px solid #E2C07A}
        .ms-seg.on small{background:#2B1E06}
      `);
      let s = "";
      for (const k of a.boxes) {
        const x = k.b.x, y = k.b.y, w = k.b.s * 3;
        const col = k.tone === "red" ? "#E5484D" : "#E2C07A";
        s += `<rect x="${x}" y="${y}" width="${w}" height="${w}" rx="8" fill="${k.ghost ? "none" : "#2ED3B7"}" fill-opacity=".14" stroke="#3A2A0C" stroke-width="7"/>`;
        s += `<rect x="${x}" y="${y}" width="${w}" height="${w}" rx="8" fill="none" stroke="${col}" stroke-width="3.5" ${k.ghost ? 'stroke-dasharray="7 5"' : ""}/>`;
        for (const [cx, cy] of [[x, y], [x + w, y], [x, y + w], [x + w, y + w]]) s += `<circle cx="${cx}" cy="${cy}" r="3.2" fill="#FFF1C2" stroke="#6B4E1C" stroke-width="1.2"/>`;
      }
      for (const m of a.marks) s += `<rect x="${m.b.x + 2}" y="${m.b.y + 2}" width="${m.b.s - 4}" height="${m.b.s - 4}" rx="6" fill="none" stroke="${m.tone === "red" ? "#E5484D" : "#E2C07A"}" stroke-width="3.5"/>`;
      tw.svg(s);
      for (const k of a.boxes) if (!k.ghost) tw.add(`<div class="ms-dial ${k.tone === "red" ? "red" : ""}" style="left:${Math.min(k.b.x + k.b.s * 3 - 22, innerWidth - 38)}px;top:${k.b.y - 12}px">${k.n}</div>`);
      // The control bar: Reveal · Flag · Scan (scanners left), drawn over today's two-way switch in its own materials.
      const bar = tw.rect("[data-game-controls='mode']");
      const seg = (label: string, on: boolean, extra = "") => `<div class="ms-seg ${on ? "on" : ""}" data-hit style="flex:1">${label}${extra}</div>`;
      tw.add(`<div class="ms-bar" style="left:${bar.x}px;top:${bar.y + bar.h / 2 - 28}px;width:${bar.w}px;height:56px">${seg("Reveal", a.mode === "reveal")}${seg("Flag", false)}${seg("Scan", a.mode === "scan", `<small>${a.left}</small>`)}</div>`);
      if (a.note) { const c = tw.rect(a.canvas); tw.add(`<div class="tw-note ${a.note.tone}" style="left:${c.cx}px;top:${bar.y - 44}px;transform:translateX(-50%);max-width:${c.w - 16}px">${a.note.text}</div>`); }
    },
    { boxes, marks, left, mode: o.mode ?? "reveal", note: o.note ?? null, canvas: CANVAS },
  );
}

// The pictured scans: the far top-right corner reads 0 (a second opening); beside the opening, squares its 1s already
// settle read 1 (a scanner spent for nothing); the top-left pocket reads 1 (its mine is square row 2, column 1).
const GREAT = { row: 1, col: 8 };
const WASTE = { row: 6, col: 8 };
const POCKET = { row: 1, col: 1 };

const frames: Frame[] = [
  {
    id: "twist",
    title: "The twist: two scanners a round. Drop one on a square and its 3 × 3 lights up with how many mines it holds, without opening anything. Where you spend them is the decision.",
    hud: { secondsLeft: 84, score: { label: "Best", value: 176 } },
    overlay: (ctx) => scans(ctx, [{ ...GREAT, ghost: true }, { ...POCKET, ghost: true }], 2, { mode: "scan" }),
  },
  {
    id: "great",
    title: "Great move: a scan on the far corner the numbers won’t reach for a while. It reads 0, so all nine squares are safe: one tap there is a second opening.",
    hud: { secondsLeft: 78, score: { label: "Best", value: 176 }, race: { me: 0.34, rivals: [0.22] } },
    play: (ctx) => tap(ctx, at(GREAT.row, GREAT.col)),
    overlay: (ctx) => scans(ctx, [{ ...GREAT, tone: "gold" }], 1),
  },
  {
    id: "average",
    title: "Average move: a scan next to the opening. It is legal and reads true (1), but the 1s beside it already settle those squares, so a scanner is spent for nothing and the pocket in the top-left corner will need a guess.",
    hud: { secondsLeft: 78, score: { label: "Best", value: 176 }, race: { me: 0.3, rivals: [0.22] } },
    overlay: (ctx) => scans(ctx, [{ ...WASTE, tone: "red" }, { ...POCKET, ghost: true }], 1),
  },
  {
    id: "win",
    title: "Win: every safe square open, the corner scanned and the pocket settled with the second scanner. The board clears as today, and the board’s edge lights gold.",
    hud: { secondsLeft: 31, score: { label: "Score", value: 188 }, race: { me: 1, rivals: [0.76] } },
    play: async (ctx) => {
      await solveUpTo(ctx);
      await ctx.wait(1500);
    },
    overlay: (ctx) => scans(ctx, [{ ...GREAT, tone: "gold" }, { ...POCKET, tone: "gold" }], 0),
    finish: "win",
    edge: CANVAS,
  },
  {
    id: "loss",
    title: "Loss: the average line. With no scanner left the top-left pocket was a guess; the guess hit a mine and the clock ran out before the board cleared.",
    hud: { secondsLeft: 0, score: { label: "Score", value: 118 }, race: { me: 0.8, rivals: [1] } },
    play: async (ctx) => {
      await solveUpTo(ctx, Math.floor(ORDER.length * 0.8));
      await tap(ctx, at(2, 1)); // the guess: a mine
    },
    overlay: (ctx) => scans(ctx, [{ ...WASTE, tone: "red" }], 0, { marks: [{ row: 2, col: 1, tone: "red" }] }),
    finish: "loss",
    edge: CANVAS,
    toast: { text: "Time ran out · the pocket was a guess", tone: "bad" },
  },
  {
    id: "reveal",
    title: "Answer reveal (#745 B): the cleared board with both scans drawn where they were dropped.",
    play: async (ctx) => {
      await solveUpTo(ctx);
      await ctx.wait(1500);
    },
    overlay: (ctx) => scans(ctx, [{ ...GREAT, tone: "gold" }, { ...POCKET, tone: "gold" }], 0),
    reveal: {
      score: 188, tier: "Supercharged", detail: "Solved · 150 + speed 18 + clean 20", clock: "59s",
      summary: ["Yours: cleared", "2 scans used", "0 mines hit"], legend: ["Brass frame: a scan", "Dial: mines in its 3 × 3"],
      board: CANVAS,
    },
  },
];

const game: Game = { id: "minesweeper", name: "Minefield", category: "logic", clock: 90, best: 176, twist: "scanner placements", frames };
export default game;
