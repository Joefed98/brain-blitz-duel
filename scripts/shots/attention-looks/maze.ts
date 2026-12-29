/** Labyrinth's scenes (scripts/shots/attention-looks.ts): walked with real drags on a real deal, gates waited out. */
import { mazeFastest } from "../../../src/lib/duel/attentionPlay/labyrinth";
import { encodeMazeTrail } from "../../../src/lib/duel/depth/labyrinth";
import { gateNextOpen, joinGateTimes } from "../../../src/lib/duel/mazeGates";
import type { MazePuzzleData } from "../../../src/lib/duel/types";
import type { Level } from "../../../src/lib/levels/levels";
import type { Scene } from "../attention-looks";
import { dealOf, openLooks, type BoxFigures, type Looks } from "./lib";

const SEED = 3;
const routeOf = (d: MazePuzzleData) => mazeFastest(d, 125)!.route;

/** Drags on to the route's cell `upTo`: every cell planned at once, then the marble walks them. */
async function walk(l: Looks, d: MazePuzzleData, from: number, upTo: number): Promise<void> {
  const route = routeOf(d).slice(from, upTo + 1);
  const cols = d.cols ?? 19;
  await l.page.evaluate(([cells, n, rows]) => {
    const board = document.querySelector("[data-game-stage] [data-maze-garden]")!;
    const r = board.querySelector("[data-maze-board]")!.getBoundingClientRect();
    cells.forEach((c, i) => {
      const at = { clientX: r.left + (((c % n) + 0.5) * r.width) / n, clientY: r.top + ((Math.floor(c / n) + 0.5) * r.height) / rows };
      board.dispatchEvent(new PointerEvent(i ? "pointermove" : "pointerdown", { bubbles: true, cancelable: true, buttons: 1, pointerId: 1, ...at }));
    });
  }, [route, cols, d.cells.length / cols] as const);
  const goal = String(route[route.length - 1]);
  for (let i = 0; i < 200; i++) {
    await l.run(250);
    if ((await l.page.getAttribute("[data-game-stage] [data-maze-garden]", "data-maze-head")) === goal) return;
  }
  throw new Error("the marble never arrived");
}

const scene = (level: Level, body: (l: Looks, d: MazePuzzleData) => Promise<void>): Scene => async ({ size, out, dpr }) => {
  const puzzle = await dealOf("maze", level, SEED);
  const l = await openLooks({ puzzle, size, agoMs: 0, out, dpr });
  await body(l, puzzle as unknown as MazePuzzleData);
  await l.close();
};
const START: Record<string, number> = { easy: 13, normal: 24, hard: 60, expert: 70 };
const mid = (level: Level, name = `${level}-mid`, ms = 40): Scene => scene(level, async (l, d) => {
  await walk(l, d, 0, START[level]!);
  await l.run(ms);
  await l.shot(name);
});

const WIN = { result: "win" } as const;
const LOSS = { result: "loss", cause: "clock" } as const;
const WIN_BOX: BoxFigures = { score: 200, parts: [["Escape", 150, 150], ["Speed", 30, 30], ["Step efficiency", 20, 20]], line: "Flag reached in 58 steps" };
const LOSS_BOX: BoxFigures = { score: 119, parts: [["Route covered", 119, 130], ["Early progress", 0, 20]], line: "91% of the way" };
const ending = (name: string, level: Level, win: boolean, intoMs: number, box = false): Scene => scene(level, async (l, d) => {
  const last = routeOf(d).length - 1;
  await walk(l, d, 0, win ? last : level === "easy" ? last - 5 : START[level]!);
  await l.moment(box ? "box" : "finish", win ? WIN : LOSS, box ? 5_000 : win ? 3_700 : 3_500, intoMs);
  if (box) await l.box(win ? WIN : LOSS, win ? WIN_BOX : LOSS_BOX);
  await l.shot(name);
});

export const SCENES: Record<string, Scene> = {
  ...Object.fromEntries((["easy", "normal", "hard", "expert"] as const).map((v) => [`${v}-mid`, mid(v)])),
  "gates-later": mid("expert", "gates-later", 1_900),
  "win-start": ending("win-start", "easy", true, 900),
  "win-peak": ending("win-peak", "easy", true, 2_100),
  "win-settle": ending("win-settle", "easy", true, 3_700),
  "loss-start": ending("loss-start", "easy", false, 650),
  "loss-peak": ending("loss-peak", "easy", false, 1_700),
  "loss-settle": ending("loss-settle", "easy", false, 3_500),
  "expert-loss": ending("expert-loss", "expert", false, 3_500),
  "win-box": ending("win-box", "easy", true, 0, true),
  "loss-box": ending("loss-box", "easy", false, 0, true),
  reveal: async ({ size, out, dpr }) => {
    const puzzle = await dealOf("maze", "hard", SEED);
    const d = puzzle as unknown as MazePuzzleData & { gates: { cell: number; phase: number }[] };
    const trail = routeOf(d).slice(0, 90);
    const times: number[] = [];
    let t = 1_000;
    for (const c of trail.slice(1)) {
      t += 125;
      const gate = d.gates.find((g) => g.cell === c);
      if (gate) times.push((t = gateNextOpen(gate as never, t)));
    }
    const l = await openLooks({ puzzle, size, agoMs: 0, out, dpr, view: "reveal", answer: joinGateTimes(encodeMazeTrail(trail, d.cols ?? 19), times) });
    await l.run(600);
    await l.shot("reveal");
    await l.close();
  },
  intro: async ({ size, out, dpr }) => {
    const l = await openLooks({ puzzle: await dealOf("maze", "easy", SEED), size, agoMs: 0, out, dpr, view: "intro" });
    await l.run(600);
    await l.shot("intro");
    await l.close();
  },
};
