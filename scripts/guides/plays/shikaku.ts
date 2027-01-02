import type { GuidePlay } from "../record";
import { pageBox } from "../plays-lib/kit";

interface Rect { r0: number; c0: number; r1: number; c1: number }
interface Clue { cell: number; n: number }

/** Every step's position is worked out from the board by the two rules it teaches, never picked by eye. */
export default (async (d, notes) => {
  const { solution, size, height, clues } = d.puzzle as { solution: Rect[]; size: number; height: number; clues: Clue[] };
  const sq = (r: number, c: number) => d.page.locator("[data-game-region] .shikaku-sq").nth(r * size + c);
  const draw = (r: Rect, ms: number, after: number) => d.drag([sq(r.r0, r.c0), sq(r.r1, r.c1)], ms, ms > 200 ? { hold: 150, end: 250, after } : { after });
  const of = (r: number, c: number) => solution.find((s) => r >= s.r0 && r <= s.r1 && c >= s.c0 && c <= s.c1)!;
  const box = (r: Rect) => pageBox(d, [sq(r.r0, r.c0), sq(r.r1, r.c1)]);
  const cells = (r: Rect) => Array.from({ length: (r.r1 - r.r0 + 1) * (r.c1 - r.c0 + 1) }, (_, i) => (r.r0 + Math.floor(i / (r.c1 - r.c0 + 1))) * size + r.c0 + (i % (r.c1 - r.c0 + 1)));
  const filled = new Set<number>();
  const numbers = new Set(clues.map((c) => c.cell));
  /** Every rectangle a number could still make. */
  const ways = ({ cell, n }: Clue): Rect[] => {
    const out: Rect[] = [];
    const [y, x] = [Math.floor(cell / size), cell % size];
    for (let h = 1; h <= n; h++)
      if (n % h === 0)
        for (let r0 = y - h + 1; r0 <= y; r0++)
          for (let c0 = x - n / h + 1; c0 <= x; c0++) {
            const r = { r0, c0, r1: r0 + h - 1, c1: c0 + n / h - 1 };
            if (r0 < 0 || c0 < 0 || r.r1 >= height || r.c1 >= size) continue;
            if (cells(r).every((q) => !filled.has(q) && (q === cell || !numbers.has(q)))) out.push(r);
          }
    return out;
  };
  const same = (a: Rect, b: Rect) => a.r0 === b.r0 && a.c0 === b.c0 && a.r1 === b.r1 && a.c1 === b.c1;

  const five = clues.find((c) => c.n === 5 && ways(c).length === 1)!;
  const sure = ways(five)[0]!;
  if (!same(sure, of(Math.floor(five.cell / size), five.cell % size))) throw new Error("the sure one is not the answer");
  const corner = (height - 1) * size + size - 1;

  await d.wait(600);
  notes.board = await pageBox(d, [sq(0, 0), sq(height - 1, size - 1)]);
  const twelve = of(1, 8);
  notes.twelve = await box(twelve);
  notes.twelveNumber = await pageBox(d, [sq(1, 8)]);
  await d.clip("control", async () => {
    await d.wait(500);
    await draw(twelve, 1100, 1100);
  });
  for (const q of cells(twelve)) filled.add(q);
  await d.wait(50);
  notes.five = await pageBox(d, [sq(Math.floor(five.cell / size), five.cell % size)]);
  notes.sure = await box(sure);
  await d.clip("sure", async () => {
    await d.wait(350);
    await draw(sure, 800, 1000);
  });
  for (const q of cells(sure)) filled.add(q);

  const reach = clues.filter((c) => !filled.has(c.cell) && ways(c).some((r) => cells(r).includes(corner)));
  const only = reach[0]!;
  const fits = ways(only).filter((r) => cells(r).includes(corner));
  d.log(`corner reached by ${reach.map((c) => c.n).join(", ")}, in ${fits.length} way(s); near numbers ${clues.filter((c) => !filled.has(c.cell)).length}`);
  if (reach.length !== 1 || fits.length !== 1) throw new Error("the corner has more than one answer");
  notes.corner = await pageBox(d, [sq(height - 1, size - 1)]);
  notes.only = await pageBox(d, [sq(Math.floor(only.cell / size), only.cell % size)]);
  notes.onlyRect = await box(fits[0]!);
  notes.onlyNumber = only.n;
  await d.wait(50);
  await d.clip("only", async () => {
    await d.wait(350);
    await draw(fits[0]!, 800, 1100);
  });
  const shown = [twelve, sure, fits[0]!];
  const rest = solution.filter((s) => !shown.some((r) => same(r, s)));
  const last = [of(8, 4), of(10, 2)];
  for (const r of rest) {
    if (last.some((l) => same(l, r))) continue;
    if (cells(r).length === 1) await d.tap(sq(r.r0, r.c0), { hold: 40, after: 60 });
    else await draw(r, 100, 60);
  }
  await d.wait(800);
  await d.clip("goal", async () => {
    await d.wait(500);
    await draw(last[0]!, 500, 300);
    await draw(last[1]!, 500, 2300);
  });
}) satisfies GuidePlay;
