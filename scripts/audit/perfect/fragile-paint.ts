/**
 * Local renderer measurement. Run at the revision you want to measure.
 * Draw three moving glass globes, read one pixel to include raster work and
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
  const result = await page.evaluate(async () => {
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
    for (const [w, h, d] of [
      [580, 1048, 1],
      [390, 698, 2],
      [580, 1048, 2],
    ] as const) {
      const s = g.fragileInit(7, "expert");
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
      });
    }
    return results;
  });
  console.log(JSON.stringify(result));
} finally {
  await browser.close();
  server.stop(true);
}
