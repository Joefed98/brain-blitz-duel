import { chromium } from "playwright";
import { toJSON } from "seroval";
import { exampleFor } from "../../../../../../scripts/shots/examples";
import { splitPuzzle } from "../../../../../../src/lib/duel/secrets";
import { applyMove, decodeMoves, position } from "../../../../../../src/lib/duel/unblock";
import type { UnblockVehicle } from "../../../../../../src/lib/duel/types";
import type { Ctx, Frame, Game } from "../lib";

// The dev server can't deal Gridlock in practice without the Supabase service key (practiceGenerateFn reads the bank's
// first row through adminDb, which throws). The page is given the same intro example scripts/shots/examples.ts builds
// (the built-in bank's board, as practice does when Supabase is unreachable): this module wraps Page.route once so the
// practiceGenerate call for Gridlock is answered with that board. Only for these screenshots.
{
  const b = await chromium.launch(process.env.PLAYWRIGHT_CHROMIUM ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM } : { executablePath: "/opt/pw-browsers/chromium" });
  const proto = Object.getPrototypeOf(await b.newPage());
  await b.close();
  if (!proto.__unblockPatched) {
    proto.__unblockPatched = true;
    const route = proto.route;
    const pub = splitPuzzle(exampleFor("unblock") as never).pub;
    const ctxObj = Object.create(null);
    const body = JSON.stringify(toJSON({ result: { puzzle: pub, sealed: "example" }, error: undefined, context: ctxObj }).t);
    proto.route = function (url: unknown, handler: any, ...rest: unknown[]) {
      return route.call(this, url, async (r: any, req: any) => {
        const id = r.request().url().split("/_serverFn/")[1]?.split("?")[0] ?? "";
        const name = Buffer.from(decodeURIComponent(id), "base64").toString("utf8");
        if (/practiceGenerate/.test(name) && /"unblock"/.test(r.request().postData() ?? ""))
          return r.fulfill({ status: 200, headers: { "content-type": "application/json", "x-tss-serialized": "true" }, body });
        return handler(r, req);
      }, ...rest);
    };
  }
}


// Gridlock · two cars to release. The second marked car is the blue car standing in the exit column (id 1, column 7,
// rows 3–4 of the intro example). Its gate is in the bottom wall under column 7: it must finish on rows 6–7. The
// gold car's exit opens only when both cars stand at their gates at once.
// Proved on this board by breadth-first search over its whole lot (17,720 positions, both goals at once):
//   the joint minimum is 21, the same as today's par. Today's stored line opens 1:0 (blue up), which leaves the joint
//   distance at 21 (a wasted slide) and ends with the gold car at the exit and the blue car boxed in above it, 3 moves
//   short. A joint shortest line opens 1:5 (blue down to its gate) and then follows today's line with one change
//   (JOINT below).
const BOARD = ".unblock-grid";
const TODAY = "1:0,3:2,7:3,8:4,10:3,5:4,11:2,9:3,13:3,2:0,6:3,10:0,6:4,8:5,3:3,0:3,2:2,9:2,13:2,11:0,0:5";
const JOINT = "1:5,3:2,7:3,8:4,10:3,5:4,11:2,9:3,13:3,2:0,6:2,10:0,6:4,8:5,3:3,0:3,2:2,9:0,13:2,11:0,0:5";

/** Plays "id:to" moves with real drags, as scripts/shots/drivers/unblock.ts does. */
async function play(ctx: Ctx, line: string, count = Infinity) {
  let vehicles = (ctx.puzzle.vehicles as UnblockVehicle[]).map((v) => ({ ...v }));
  for (const move of decodeMoves(line).slice(0, count)) {
    const v = vehicles.find((x) => x.id === move.id)!;
    const box = (await ctx.page.locator(BOARD).first().boundingBox())!;
    // The lot's bays are not square (the grid is taller than wide), so columns and rows have their own size.
    const cw = box.width / 7, ch = box.height / 7;
    const c = { x: box.x + (v.col + (v.axis === "h" ? v.len : 1) / 2) * cw, y: box.y + (v.row + (v.axis === "v" ? v.len : 1) / 2) * ch };
    const d = (move.to - position(v)) * (v.axis === "h" ? cw : ch);
    const e = v.axis === "h" ? { x: c.x + d, y: c.y } : { x: c.x, y: c.y + d };
    await ctx.page.mouse.move(c.x, c.y);
    await ctx.page.mouse.down();
    for (let k = 1; k <= 6; k++) { await ctx.page.mouse.move(c.x + ((e.x - c.x) * k) / 6, c.y + ((e.y - c.y) * k) / 6); await ctx.wait(16); }
    await ctx.page.mouse.up();
    await ctx.wait(300);
    vehicles = applyMove(vehicles, move) ?? vehicles;
  }
}

type Tone = "" | "gold" | "red";
/**
 * The overlay: the blue car's ring (where it stands, rows from `row`), its gate in the bottom wall under column 7 (a
 * gap in the lot's frame with two posts, like today's exit on the right), the gold exit's state, and an optional
 * dashed route for the blue car.
 */
const twin = (ctx: Ctx, a: { row: number; ring: Tone; gate: Tone; exit?: "shut" | "open"; route?: boolean; rule?: boolean; note?: string; noteTone?: string }) =>
  ctx.draw((tw, a: any) => {
    const g = tw.rect(a.board);
    const lot = tw.rect(".unblock-lot");
    const cw = g.w / 7, ch = g.h / 7;
    const x = g.x + 6 * cw, y = g.y + a.row * ch;
    const ringCol = a.ring === "red" ? "#E5484D" : a.ring === "gold" ? "#E2C07A" : "#9FF3E2";
    const gateCol = a.gate === "red" ? "#E5484D" : a.gate === "gold" ? "#E2C07A" : "#9FF3E2";
    // the gate: a gap in the bottom wall under column 7 with two posts, like today's exit on the right
    const gy = g.b + (lot.b - g.b) / 2;
    const gx0 = x + 5, gx1 = x + cw - 5;
    let svg = `<rect x="${gx0}" y="${g.b + 1}" width="${gx1 - gx0}" height="${lot.b - g.b + 1}" fill="#1B1E26"/>`;
    svg += `<circle cx="${gx0}" cy="${gy}" r="3.6" fill="#2A2E38" stroke="${gateCol}" stroke-width="1.8"/><circle cx="${gx1}" cy="${gy}" r="3.6" fill="#2A2E38" stroke="${gateCol}" stroke-width="1.8"/>`;
    // the blue car's ring
    svg += `<rect x="${x + 2}" y="${y + 2}" width="${cw - 4}" height="${2 * ch - 4}" rx="10" fill="none" stroke="${ringCol}" stroke-width="3" ${a.ring === "" ? 'stroke-dasharray="7 5"' : ""} style="filter:drop-shadow(0 0 5px ${ringCol})"/>`;
    if (a.route) {
      const y0 = y + 2 * ch + 6, y1 = g.b - 8;
      svg += `<line x1="${x + cw / 2}" y1="${y0}" x2="${x + cw / 2}" y2="${y1 - 8}" stroke="${ringCol}" stroke-width="3" stroke-dasharray="2 7" stroke-linecap="round"/>`;
      svg += `<path d="M ${x + cw / 2 - 7} ${y1 - 10} l 7 7 l 7 -7" fill="none" stroke="${ringCol}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`;
    }
    // the gold exit: a red bar across it while it is shut, gold when it opens
    if (a.exit) {
      const ex = g.r + (lot.r - g.r) / 2, ey = g.y + 2.5 * ch;
      const col = a.exit === "shut" ? "#E5484D" : "#E2C07A";
      svg += `<rect x="${ex - 3.5}" y="${ey - ch / 2 + 4}" width="7" height="${ch - 8}" rx="3" fill="${col}" style="filter:drop-shadow(0 0 4px ${col})"/>`;
    }
    tw.svg(svg);
    const tone = (t: string) => (t === "red" ? "red" : t === "gold" ? "gold" : "teal");
    const tagY = a.row === 0 ? lot.y - 27 : y - 14;
    tw.add(`<div class="tw-chip ${tone(a.ring)}" style="left:${x + cw / 2 - 2}px;top:${tagY}px;transform:translateX(-50%);height:24px;font-size:12px;padding:0 8px">2nd car</div>`);
    tw.add(`<div class="tw-chip ${tone(a.gate)}" style="left:${lot.r}px;top:${lot.b + 6}px;transform:translateX(-100%)">2nd car’s gate</div>`);
    if (a.rule) tw.add(`<div class="tw-note good" style="left:${lot.cx}px;top:${lot.y - 40}px;transform:translateX(-50%);white-space:nowrap">The gold exit opens when both cars are at their gates</div>`);
    if (a.note) tw.add(`<div class="tw-note ${a.noteTone}" style="left:${lot.cx}px;top:${lot.y - 40}px;transform:translateX(-50%);white-space:nowrap">${a.note}</div>`);
  }, { board: BOARD, ...a });

const frames: Frame[] = [
  {
    id: "twist",
    title: "The twist: a second marked car, the blue car in the exit column, has its own gate in the bottom wall. The gold car’s exit opens only when both cars stand at their gates.",
    hud: { secondsLeft: 60, score: { label: "Best", value: 186 } },
    overlay: (ctx) => twin(ctx, { row: 2, ring: "", gate: "", exit: "shut", route: true, rule: true }),
  },
  {
    id: "great",
    title: "Great move: the blue car drops straight to its gate. One slide clears the gold car’s row and parks the blue car where it must finish. Par stays 21.",
    hud: { secondsLeft: 57, score: { label: "Best", value: 186 }, race: { me: 0.05, rivals: [0.05] } },
    play: (ctx) => play(ctx, JOINT, 1),
    overlay: (ctx) => twin(ctx, { row: 5, ring: "gold", gate: "gold", note: "Blue at its gate · 20 to go", noteTone: "good" }),
  },
  {
    id: "average",
    title: "Average move: the blue car slides up, today’s opening move. It clears the gold car’s row too, but parks on the wrong side: when the gold car reaches its exit it blocks the blue car’s way down, 3 moves over par.",
    hud: { secondsLeft: 57, score: { label: "Best", value: 186 }, race: { me: 0.05, rivals: [0.05] } },
    play: (ctx) => play(ctx, TODAY, 1),
    overlay: (ctx) => twin(ctx, { row: 0, ring: "red", gate: "red", exit: "shut", note: "Still 21 to go · the slide was wasted", noteTone: "bad" }),
  },
  {
    id: "win",
    title: "Win: the blue car waits at its gate and the gold car reaches its exit in 21 moves, par. Both gates open together, and the board’s edge lights gold.",
    hud: { secondsLeft: 31, score: { label: "Score", value: 194 }, race: { me: 1, rivals: [0.8] } },
    play: async (ctx) => { await play(ctx, JOINT); await ctx.wait(1200); },
    overlay: (ctx) => twin(ctx, { row: 5, ring: "gold", gate: "gold", exit: "open" }),
    finish: "win",
  },
  {
    id: "loss",
    title: "Loss: the average line. The player followed today’s route; the gold car reached its exit with the blue car boxed in above it, the gate stayed shut, and the clock ran out.",
    hud: { secondsLeft: 0, score: { label: "Score", value: 118 }, race: { me: 0.85, rivals: [1] } },
    play: (ctx) => play(ctx, TODAY),
    overlay: (ctx) => twin(ctx, { row: 0, ring: "red", gate: "red", exit: "shut" }),
    finish: "loss",
    edge: ".unblock-lot",
    toast: { text: "Time ran out · the blue car never reached its gate", tone: "bad" },
  },
  {
    id: "reveal",
    title: "Answer reveal (#745 B): the shortest line for both cars, with the blue car ringed at its gate and the gold car at its exit.",
    play: async (ctx) => { await play(ctx, JOINT); await ctx.wait(1200); },
    overlay: (ctx) => twin(ctx, { row: 5, ring: "gold", gate: "gold", exit: "open" }),
    reveal: {
      score: 194, tier: "Supercharged", detail: "Solved · 150 + speed 24 + par 20", clock: "29s",
      summary: ["Yours: solved", "21 moves (par 21)", "Both cars at their gates"], legend: ["Blue car ringed at its gate", "Gold car at its exit"],
      board: ".unblock-lot",
    },
  },
];

const game: Game = { id: "unblock", name: "Gridlock", category: "pattern", clock: 60, best: 186, twist: "two cars to release", frames };
export default game;
