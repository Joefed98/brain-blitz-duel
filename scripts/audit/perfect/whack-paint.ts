/** Compare Bonk's retained live field with the full replay renderer on the same
 * simulation. --time measures raster cost separately, with alternating batches. */
import { withCanvas } from "./canvas";

await withCanvas(
  ["arcade/whack", "arcade/whackFair.renderer", "arcade/arcadeFx.renderer", "levels/speedLevels"],
  async (page) => {
    const timed = process.argv.includes("--time");
    for (const reduce of timed ? [false] : [false, true]) {
      await page.emulateMedia({ reducedMotion: reduce ? "reduce" : "no-preference" });
      const data = await page.evaluate(
        async ({ timed, reduce }) => {
          const load = (name: string) => import("/" + name + ".js");
          const g: typeof import("../../../src/lib/arcade/whack") = await load("whack");
          const r: typeof import("../../../src/lib/arcade/whackFair.renderer") =
            await load("whackFair.renderer");
          const fx: typeof import("../../../src/lib/arcade/arcadeFx.renderer") =
            await load("arcadeFx.renderer");
          const levels: typeof import("../../../src/lib/levels/speedLevels") =
            await load("speedLevels");
          // Both motion settings run in one page. Continue past the last
          // pulse of the preceding round on this module's shared clock.
          let now = fx.arcadeFxMomentUntil("whack") + 1000;
          const restore = fx.setArcadeFxClock(() => now);
          const results = [];
          const surface = () =>
            document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
          const fit = (c: CanvasRenderingContext2D, w: number, h: number, d: number) => {
            c.canvas.width = Math.round(w * d);
            c.canvas.height = Math.round(h * d);
            c.setTransform(d, 0, 0, d, 0, 0);
          };
          const make = (level: "easy" | "normal" | "hard" | "expert") =>
            g.whackGameFor(
              g.WHACK_REV_AGREED,
              level === "normal" ? null : levels.BONK_LEVELS[level],
            );
          if (timed) {
            const game = make("normal");
            for (const [width, height, d] of [
              [375, 551, 1],
              [390, 728, 2],
              [632, 800, 1],
              [776, 980, 1],
            ] as const) {
              const a = surface(),
                b = surface();
              for (const c of [a, b]) fit(c, width, height, d);
              const size = { width, height };
              const batches = [[], []] as [number[], number[]];
              let state = game.init(386090016);
              const flip = state.schedule.flips[0]!;
              while (state.tick < flip - 80) state = game.step(state, null);
              const states = [];
              for (let i = 0; i < 120; i++) states.push((state = game.step(state, null)));
              for (const path of [0, 1, 1, 0, 0, 1, 1, 0, 0, 1, 1, 0] as const) {
                const c = path ? b : a;
                const t = performance.now();
                for (const s of states) {
                  now += 1000 / 60;
                  if (path) r.drawBonkLive(c, s, size, d);
                  else r.drawBonkFairWithFx(c, s, size);
                  c.getImageData(0, 0, 1, 1);
                }
                batches[path].push((performance.now() - t) / states.length);
              }
              results.push({
                width,
                height,
                d,
                ms: batches.map((xs) => xs.slice(1).sort((x, y) => x - y)[2]),
              });
            }
          } else {
            const a = surface(),
              b = surface();
            let draws = 0;
            const blit = b.drawImage.bind(b);
            // Count live ground copies, without instrumenting the timed batches.
            b.drawImage = (...args: unknown[]) => {
              if (args.length === 5 && args[1] === 0 && args[2] === 0) draws++;
              Reflect.apply(blit, b, args);
            };
            for (const [level, width, height, d] of [
              ["normal", 390, 728, 1],
              ["expert", 375, 551, 1],
              ["easy", 390, 728, 0.75],
              ["hard", 562, 704, 1],
              ["normal", 390, 728, 2],
            ] as const) {
              const game = make(level);
              let s = game.init(386090016);
              const { flips, at, from, hole } = s.schedule;
              for (const c of [a, b]) fit(c, width, height, d);
              draws = 0;
              const attempts = new Map<number, number>([[7, 0]]);
              for (let i = 0; i < at.length; i++) {
                if (i % 5 === 3) continue;
                if (i % 5 === 0 || from![i]!)
                  attempts.set((i % 5 === 0 ? at[i]! : from![i]!) + 14, hole[i]!);
              }
              let compared = 0;
              const size: { width: number; height: number } = { width, height };
              while (!game.isOver(s)) {
                const t = s.tick + 1;
                const h = attempts.get(t);
                s = game.step(
                  s,
                  h === undefined ? null : { t, k: g.WHACK_INPUT_TAP, a: h, b: 0, c: 0, d: 0 },
                );
                now += 1000 / 60;
                if (
                  t > 240 &&
                  !flips.some((f) => Math.abs(t - f) <= 50) &&
                  t < 3500 &&
                  t % 17 !== 0
                )
                  continue;
                if (t === 25 || t === 55) {
                  size.width = t === 25 ? width - 8 : width;
                  for (const c of [a, b]) fit(c, size.width, height, d);
                }
                if (t === 95) {
                  for (const c of [a, b]) {
                    fit(c, width, height, d);
                    c.canvas.dispatchEvent(new Event("contextrestored"));
                  }
                }
                r.drawBonkLive(b, s, size, d);
                r.drawBonkFairWithFx(a, s, size);
                const pixels = (c: CanvasRenderingContext2D) =>
                  new Uint32Array(
                    c.getImageData(0, 0, c.canvas.width, c.canvas.height).data.buffer,
                  );
                const x = pixels(a),
                  y = pixels(b);
                for (let i = 0; i < x.length; i++)
                  if (x[i] !== y[i])
                    throw Error(
                      "Different pixel at " +
                        [
                          level,
                          width,
                          d,
                          t,
                          i % a.canvas.width,
                          Math.floor(i / a.canvas.width),
                          reduce,
                        ].join(","),
                    );
                compared++;
              }
              results.push({
                level,
                width,
                d,
                reduce,
                compared,
                draws,
                hits: s.hits,
                wrong: s.wrong,
                bombs: s.bombs,
                empty: s.empty,
              });
            }
          }
          restore();
          return results;
        },
        { timed, reduce },
      );
      data.forEach((row) => console.log(JSON.stringify(row)));
    }
  },
);
