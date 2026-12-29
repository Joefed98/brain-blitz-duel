import type { Driver, Play, Pt } from "../lib";

/** One even drag: `hold` ms before it moves, `end` ms before it lifts. */
export async function slideFinger(d: Driver, from: Pt, to: Pt, ms: number, opts: { hold?: number; end?: number; after?: number } = {}): Promise<void> {
  await d.press(from);
  if (opts.hold) await d.wait(opts.hold);
  await moveFinger(d, [from, to], ms);
  if (opts.end) await d.wait(opts.end);
  await d.release();
  await d.wait(opts.after ?? 400);
}

/**
 * The finger that is down, along `points` in `ms`, eased in and out over the whole of it. A board that runs on time is
 * recorded on the real clock, so its drag is kept to the clock; any other is recorded at the waits asked for.
 */
export async function moveFinger(d: Driver, points: Pt[], ms: number): Promise<void> {
  const real = ["blockparty", "gravity"].includes(d.game);
  const step = 24;
  const lengths = points.slice(1).map((p, i) => Math.hypot(p[0] - points[i]![0], p[1] - points[i]![1]));
  const whole = lengths.reduce((a, b) => a + b, 0);
  const at = (f: number): Pt => {
    let left = f * whole;
    for (const [i, n] of lengths.entries()) {
      if (left <= n || i === lengths.length - 1) {
        const k = n ? Math.min(1, left / n) : 1;
        const [a, b] = [points[i]!, points[i + 1]!];
        return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
      }
      left -= n;
    }
    return points[points.length - 1]!;
  };
  const t0 = Date.now();
  for (let f = 0; f < 1; ) {
    f = Math.min(1, real ? (Date.now() - t0) / ms : f + step / ms);
    // Even through the middle, soft at both ends.
    const soft = 0.18;
    const e = f < soft ? (f * f) / (2 * soft * (1 - soft)) : f > 1 - soft ? 1 - ((1 - f) * (1 - f)) / (2 * soft * (1 - soft)) : (f - soft / 2) / (1 - soft);
    await d.move(at(e));
    await d.wait(real ? 8 : step);
  }
}

/** A car's cell is the grid's seventh; `slide` drags it by whole cells along its line. */
export default (async (d) => {
  const cars = d.puzzle.vehicles as { id: number; axis: "h" | "v"; row: number; col: number }[];
  const box = (await d.page.locator("[data-game-region] [data-unblock-grid]").boundingBox())!;
  const [cw, ch] = [box.width / 7, box.height / 7];
  const at = new Map(cars.map((c) => [c.id, c.axis === "h" ? c.col : c.row]));
  const car = (id: number) => `[data-unblock-car="${id}"]`;
  const slide = async (id: number, to: number, ms: number, after: number, stays = false) => {
    const by = to - at.get(id)!;
    const from = await d.pt(car(id));
    const across = cars.find((c) => c.id === id)!.axis === "h";
    await slideFinger(d, from, across ? [from[0] + by * cw, from[1]] : [from[0], from[1] + by * ch], ms, { hold: ms > 200 ? 200 : 0, end: ms > 200 ? 150 : 20, after });
    if (!stays) at.set(id, to);
  };
  await d.clip("Drag a car along its line", async () => {
    await d.wait(600);
    await slide(2, 0, 800, 700);
    await slide(0, 0, 700, 900);
  });
  d.log("count after clip 1:", (await d.page.locator("[data-game-region]").first().innerText()).split("\n").slice(0, 3).join(" | "));
  await d.clip("Each colour has its own gate", async () => {
    await d.wait(200);
    await d.light("pulse", [car(0), `[data-unblock-gate="0"]`], 1500, { pad: 5 });
    await d.wait(1700);
    await d.light("pulse", [car(1), `[data-unblock-gate="1"]`], 1500, { pad: 5 });
    await d.wait(1700);
  });
  for (const [id, to] of [[3, 0], [6, 3], [8, 0], [7, 3], [9, 2], [5, 0], [4, 3], [9, 3]] as const) await slide(id, to, 140, 260);
  await d.wait(600);
  await d.clip("Home first can block the next", async () => {
    await d.wait(600);
    await slide(0, 5, 900, 700);
    await slide(1, 2, 800, 600, true);
    await slide(0, 2, 700, 700);
  });
  await d.clip("Finish with all of them home", async () => {
    await d.wait(400);
    await slide(1, 5, 900, 600);
    await slide(0, 5, 800, 2000);
  });
}) satisfies Play;
