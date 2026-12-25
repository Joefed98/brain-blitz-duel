import { blockzoneLayout } from "../../../src/lib/arcade/blockzoneNeon.renderer";
import type { Driver, Play, Pt } from "../lib";

/** The example's first eleven pieces: turns, then columns. The fifth clears one row; the eleventh starts a cascade. */
const PLAN: [turns: number, columns: number][] = [[1, 4], [0, -1], [2, -3], [0, -1], [0, 2], [1, -3], [2, 3], [1, -4], [0, 4], [0, -1], [3, 2]];

export default (async (d: Driver) => {
  const box = (await d.page.locator("[data-game-region] canvas").first().boundingBox())!;
  const at = (x: number, y: number): Pt => [box.x + x, box.y + y];
  const L = blockzoneLayout(box.width, box.height);
  const col = (x: number) => L.x + (x + 0.5) * L.s;
  /** Where the thumb rests: a little under the falling piece, and never so low that a flick leaves the screen. */
  const under = async (): Promise<Pt> => {
    const p = (await d.state()).piece;
    return at(col(p.x + 1), Math.min(560, L.y + (p.y + 3) * L.s));
  };
  const slide = async (from: Pt, columns: number, ms: number) => {
    const to: Pt = [from[0] + (columns + Math.sign(columns) * 0.3) * L.s, from[1]];
    await d.press(from);
    if (ms > 100) await d.wait(250);
    await d.glide(to, ms);
    await d.wait(50);
    return to;
  };
  /** A flick from where the finger is: fast, straight down. */
  const flick = async (from: Pt) => {
    await d.press(from);
    await d.wait(120);
    for (let i = 1; i <= 7; i++) {
      await d.move([from[0], from[1] + i * 26]);
      await d.step();
    }
    await d.release();
  };
  /** Brings the falling piece to `x`, `turn`, whatever a swipe or tap left short. */
  const settle = async (x: number, turn: number) => {
    for (let i = 0; i < 6; i++) {
      const p = (await d.state()).piece;
      if (p.x === x && p.turn === turn) return;
      d.log(`tick ${await d.tick()}: piece at ${p.x},${p.y} turn ${p.turn}, wanted ${x} turn ${turn}, soft ${(await d.state()).soft}`);
      if (p.turn !== turn) await d.tap(await under(), { hold: 30, after: 60 });
      else {
        await slide(await under(), x - p.x, 60);
        await d.release();
        await d.wait(60);
      }
    }
  };
  const quick = async (turns: number, columns: number, drop = true) => {
    const p = (await d.state()).piece;
    if (columns) {
      await slide(await under(), columns, 60);
      await d.release();
      await d.wait(40);
    }
    for (let i = 0; i < turns; i++) await d.tap(await under(), { hold: 30, after: 60 });
    await settle(p.x + columns, (p.turn + turns) % 4);
    if (drop) await flick(await under());
    await d.wait(120);
  };
  /** The landed pieces' count, checked against the plan. */
  const landed = async (n: number, lines: number) => {
    const s = await d.state();
    d.log(`${s.pieces} pieces, ${s.lines} rows\n${Array.from({ length: 10 }, (_, y) => s.board.slice((y + 12) * 10, (y + 13) * 10).map((v: number) => v || ".").join("")).join("\n")}`);
    if (s.pieces !== n || s.lines !== lines) throw new Error(`off the plan: ${s.pieces} pieces, ${s.lines} rows, planned ${n} and ${lines}`);
  };
  d.log(box, L);

  await d.clip("Drag, tap, flick down", async () => {
    await d.wait(500);
    await slide(await under(), 4, 900);
    await d.wait(150);
    await d.release();
    await d.wait(450);
    await d.tap(await under(), { after: 700 });
    await flick(await under());
    await d.wait(900);
  });
  await landed(1, 0);
  for (const [t, c] of PLAN.slice(1, 4)) await quick(t, c);
  await landed(4, 0);
  await d.wait(200);
  await d.clip("Fill a row to clear it", async () => {
    await d.wait(500);
    await slide(await under(), 2, 600);
    await d.wait(100);
    await d.release();
    await d.wait(400);
    await flick(await under());
    await d.wait(1300);
  });
  await landed(5, 1);
  for (const [t, c] of PLAN.slice(5, 10)) await quick(t, c);
  await landed(10, 1);
  await quick(PLAN[10]![0], 0, false);
  await d.wait(200);
  await d.clip("Loose blocks fall into new rows", async () => {
    await d.wait(700);
    await slide(await under(), 2, 600);
    await d.wait(100);
    await d.release();
    await d.wait(500);
    await flick(await under());
    await d.wait(2300);
  });
  await landed(11, 4);
  await d.clip("Tap the box to save a piece", async () => {
    await d.wait(600);
    await d.tap(at(L.hold.x + L.hold.w / 2, L.hold.y + L.hold.h / 2), { hold: 150, after: 2200 });
  });
}) satisfies Play;
