/**
 * Local renderer measurement. Run at the revision you want to measure.
 * Draw the same three glass globes across 150 ticks, read one pixel to include raster work and
 * report the median of five batches after one warm-up. This isn't an fps
 * check. See arcade-play-check for the full application.
 */
import { chromium } from "playwright";

const built = await Bun.build({
  entrypoints: [
    "src/lib/arcade/fragile.renderer.ts",
    "src/lib/arcade/fragile.ts",
    "src/lib/arcade/actionArt.ts",
  ],
  target: "browser",
  splitting: true,
  tsconfig: "tsconfig.json",
  define: { "import.meta.env.DEV": "false", "process.env.NODE_ENV": '"production"' },
});
if (!built.success) throw Error(built.logs.join("\n"));
const files = new Map(built.outputs.map((file) => [file.path.split("/").at(-1), file]));
const server = Bun.serve({
  hostname: "127.0.0.1",
  port: 0,
  fetch(req) {
    const path = new URL(req.url).pathname;
    if (/^\/action\/fragile\/[\w-]+\.webp$/.test(path))
      return new Response(Bun.file("public" + path));
    if (path === "/")
      return new Response("<canvas></canvas>", { headers: { "content-type": "text/html" } });
    const file = files.get(path.slice(1));
    return file
      ? new Response(file, { headers: { "content-type": "application/javascript" } })
      : new Response(null, { status: 404 });
  },
});
const browser = await chromium.launch({
  executablePath: process.env["PLAYWRIGHT_CHROMIUM"] ?? "/usr/bin/chromium",
});
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 1100 } });
  await page.goto("http://127.0.0.1:" + server.port);
  const result = await page.evaluate(
    async (mode) => {
      const load = (name: string) => import("/" + name + ".js");
      const a: typeof import("../../../src/lib/arcade/actionArt") = await load("actionArt");
      const r: typeof import("../../../src/lib/arcade/fragile.renderer") =
        await load("fragile.renderer");
      const g: typeof import("../../../src/lib/arcade/fragile") = await load("fragile");
      a.preloadActionArt("fragile");
      for (let i = 0; i < 100 && a.actionArtVersion() < 7; i++)
        await new Promise(requestAnimationFrame);
      if (!a.actionImage("fragile/hall")) throw Error("Missing art");
      const results = [];
      const pixels = async (ctx: CanvasRenderingContext2D) => {
        const { width, height } = ctx.canvas;
        const rgba = ctx.getImageData(0, 0, width, height).data;
        return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", rgba.buffer)))
          .map((b) => b.toString(16).padStart(2, "0"))
          .join("");
      };
      if (mode === "live") {
        const make = () =>
          document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
        const live = make();
        const whole = make();
        for (const [width, height, ratio] of [
          [375, 599, 1],
          [390, 776, 2],
          [480, 864, 1],
          [580, 1048, 1],
          [375, 599, 0.75],
          [390, 776, 0.75],
          [375, 599, 1.5],
          [390, 776, 1.25],
        ] as const) {
          const size = { width, height };
          for (const c of [live, whole]) {
            c.canvas.width = Math.round(width * ratio);
            c.canvas.height = Math.round(height * ratio);
            c.setTransform(ratio, 0, 0, ratio, 0, 0);
          }
          const states = [];
          for (const level of ["easy", "normal", "hard", "expert"] as const) {
            let s = g.fragileInit(7, level, g.FRAGILE_REV_TOUCH);
            const compare = async () => {
              r.drawFragileLive(live, s, size);
              r.drawFragile(whole, s, size);
              if ((await pixels(live)) !== (await pixels(whole))) {
                const w = live.canvas.width;
                const read = (c: CanvasRenderingContext2D) =>
                  c.getImageData(0, 0, w, c.canvas.height).data;
                const after = read(live),
                  before = read(whole);
                const rows = new Set<number>(),
                  cols = new Set<number>();
                for (let i = 0; i < before.length; i++) {
                  if (before[i] === after[i]) continue;
                  rows.add(Math.floor(i / 4 / w));
                  cols.add(Math.floor(i / 4) % w);
                }
                throw Error(
                  `Different frame ${width} at ${ratio}×, ${level}, tick ${s.tick}, rows ${rows.size} from ${Math.min(...rows)}, cols ${cols.size} from ${Math.min(...cols)}`,
                );
              }
              states.push(s.tick);
            };
            await compare();
            // The moving ring on a waiting field, a contact low down, its
            // release, an interrupted canvas, then a real launch and refill.
            for (const tick of [3, 52, 170, 272]) {
              s.tick = tick;
              await compare();
            }
            const drag = (a: number, b: number, c: number) =>
              g.fragileStep(s, { t: s.tick + 1, k: g.FR_INPUT, a, b, c, d: 0 });
            s = drag(99, 400, 1);
            await compare();
            s = drag(99, 400, 0);
            await compare();
            s = g.fragileStep(s, null);
            await compare();
            // A restored context has lost *all* prior pixels, including
            // partially covered outer pixels on fractional backing sizes.
            for (const c of [live, whole]) {
              c.canvas.width = Math.round(width * ratio);
              c.setTransform(ratio, 0, 0, ratio, 0, 0);
              c.canvas.dispatchEvent(new Event("contextrestored"));
            }
            await compare();
            s = drag(g.FR_RACK_X, g.FR_RACK_Y, 1);
            await compare();
            s = drag(g.FR_RACK_X, g.FR_RACK_Y - 34, 1);
            if (s.next !== 1) throw Error("Launch failed");
            await compare();
            s = drag(g.FR_RACK_X, g.FR_RACK_Y - 36, 0);
            await compare();
            for (let i = 0; i < g.FR_LOAD_TICKS; i++) s = g.fragileStep(s, null);
            await compare();
          }
          results.push({ width, height, ratio, compared: states.length });
        }
        return results;
      }
      if (mode === "rack") {
        const live = document
          .querySelector("canvas")!
          .getContext("2d", { willReadFrequently: true })!;
        const s = g.fragileInit(7, "normal", g.FRAGILE_REV_TOUCH);
        // Alternate both draw paths at the same 24 ticks. A separate pass
        // above compares pixels across contacts and backing-store changes.
        for (const [width, height, ratio] of [
          [480, 864, 1],
          [580, 1048, 1],
          [390, 776, 2],
        ] as const) {
          const size = { width, height };
          live.canvas.width = width * ratio;
          live.canvas.height = height * ratio;
          live.setTransform(ratio, 0, 0, ratio, 0, 0);
          const rounds: [number[], number[]] = [[], []];
          let last = "";
          for (const path of [0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 0, 1] as const) {
            const draw = path ? r.drawFragileLive : r.drawFragile;
            const from = performance.now();
            for (let i = 0; i < 24; i++) {
              s.tick = 432 + i;
              draw(live, s, size);
              live.getImageData(0, 0, 1, 1);
            }
            rounds[path].push((performance.now() - from) / 24);
            const latest = await pixels(live);
            if (last && latest !== last) throw Error("Rack pixels changed");
            last = latest;
          }
          results.push({
            width,
            height,
            ratio,
            median: rounds.map((a) => a.slice(1).sort((a, b) => a - b)[2]),
            rounds,
          });
        }
        return results;
      }
      if (mode === "frames") {
        // Reuse a single context across changes in size, density and outcome.
        const canvas = document.querySelector("canvas")!;
        const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
        const s = g.fragileInit(7, "normal", g.FRAGILE_REV_TOUCH);
        for (const [width, height, ratio] of [
          [375, 599, 1],
          [390, 776, 2],
          [480, 864, 1],
          [375, 599, 0.75],
          [390, 776, 0.75],
          [375, 599, 1.5],
          [390, 776, 1.25],
          [375, 599, 1],
        ] as const) {
          canvas.width = width * ratio;
          canvas.height = height * ratio;
          ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
          for (const end of [
            null,
            { result: "loss", t: 0.72, still: false },
            { result: "win", t: 1.7, still: false },
            { result: "win", t: 3.2, still: true },
          ] as const) {
            r.drawFragile(ctx, s, { width, height }, end, width < 400);
            results.push({ width, height, ratio, end, pixels: await pixels(ctx) });
          }
        }
        return results;
      }
      for (const [w, h, d] of [
        [580, 1048, 1],
        [390, 698, 2],
        [580, 1048, 2],
      ] as const) {
        const s = g.fragileInit(7, "expert", g.FRAGILE_REV_TOUCH);
        const up = (id: number, x: number, y: number, f: number, gold = 0) => ({
          id,
          x: x * 256,
          y: y * 256,
          vx: 0,
          vy: -420,
          f,
          gold,
          cd: 0,
          cracks: 0,
          hold: 0,
          str: 0,
          saved: 1,
          kept: 0,
        });
        const full = g.fragileFull(s);
        Object.assign(s, {
          tick: 420,
          next: 3,
          most: 3,
          up: [up(0, 96, 330, full / 2), up(1, 145, 190, full, 1), up(2, 300, 470, full * 0.75)],
        });
        const canvas = document.querySelector("canvas")!;
        canvas.width = w * d;
        canvas.height = h * d;
        const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
        ctx.setTransform(d, 0, 0, d, 0, 0);
        const rounds = [];
        for (let j = 0; j < 6; j++) {
          const t = performance.now();
          for (let i = 0; i < 25; i++) {
            s.tick++;
            r.drawFragile(ctx, s, { width: w, height: h }, null, w < 400);
            ctx.getImageData(0, 0, 1, 1);
          }
          rounds.push((performance.now() - t) / 25);
        }
        results.push({
          w,
          h,
          d,
          mid: rounds.slice(1).sort((a, b) => a - b)[2],
          rounds,
          art: a.actionArtVersion(),
          // Compare all RGBA bytes of the last frame. Outside the timed batches.
          pixels: await pixels(ctx),
        });
      }
      return results;
    },
    process.argv.includes("--live")
      ? "live"
      : process.argv.includes("--frames")
        ? "frames"
        : process.argv.includes("--rack")
          ? "rack"
          : "bench",
  );
  console.log(JSON.stringify(result));
} finally {
  await browser.close();
  server.stop(true);
}
