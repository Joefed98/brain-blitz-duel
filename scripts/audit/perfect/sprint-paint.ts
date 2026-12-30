/** Chromium cost per race picture, including a forced pixel readback.
 * This times the actual replay and canvas layers, excluding React and sound.
 * Run from each checkout. No frame-rate or device inference. */
import { chromium } from "playwright";
import { generateSprintLive } from "../../../src/lib/duel/sprint.server";
import { sprintKitInputs } from "../../sprint-kits";

const deal = generateSprintLive(41030);
const inputs = sprintKitInputs(deal, "great", 41030);
const built = await Bun.build({
  entrypoints: ["src/lib/duel/sprint.ts", "src/puzzles/sprintLook.renderer.ts"],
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
    if (path === "/speed-art/sprint-captain.webp") return new Response(Bun.file("public" + path));
    if (path === "/")
      return new Response("<canvas></canvas>", { headers: { "content-type": "text/html" } });
    const file = files.get(path.slice(1));
    return file
      ? new Response(file, { headers: { "content-type": "application/javascript" } })
      : new Response(null, { status: 404 });
  },
});
const browser = await chromium.launch({
  executablePath: process.env.PLAYWRIGHT_CHROMIUM ?? "/usr/bin/chromium",
});
try {
  const page = await browser.newPage();
  await page.goto("http://127.0.0.1:" + server.port);
  const results = await page.evaluate(
    async ({ p, log }) => {
      const load = (name: string) => import("/" + name + ".js");
      const r: typeof import("../../../src/puzzles/sprintLook.renderer") =
        await load("sprintLook.renderer");
      const game: typeof import("../../../src/lib/duel/sprint") = await load("sprint");
      await new Promise<void>((resolve) => r.loadSprintCaptain(resolve));
      const canvas = document.querySelector("canvas")!,
        ctx = canvas.getContext("2d")!;
      const metrics = [];
      const median = (xs: number[]) => Math.round(1000 * xs.sort((a, b) => a - b)[2]!) / 1000;
      for (const [w, h, d] of [
        [375, 615, 1],
        [390, 792, 2],
        [554, 760, 1],
      ] as const) {
        const view = r.sprintView(w, h);
        canvas.width = w * d;
        canvas.height = h * d;
        ctx.setTransform(d, 0, 0, d, 0, 0);
        const samples: number[] = [],
          replay: number[] = [];
        for (let b = -1; b < 5; b++) {
          let logic = 0;
          const from = performance.now();
          for (let n = 0; n < 60; n++) {
            const t = p.goMs + n * 170;
            const prefix = log.filter((e) => e.t < t);
            const st = performance.now();
            const frame = game.replaySprint(p, prefix, t);
            logic += performance.now() - st;
            const k = frame.hurdles.indexOf(null);
            const air = Math.max(0, frame.end.airUntil - t);
            const x = frame.distanceMm / 1000;
            const pose = air
              ? "hurdle"
              : (("cycle" +
                  (Math.floor((x / 4.4) * 8) %
                    8)) as import("../../../src/puzzles/sprintLook.renderer").SprintPose);
            r.drawSprintScene(
              ctx,
              view,
              {
                pos: x,
                pose,
                air: view.CAPT_H * 0.66 * Math.sin((Math.PI * air) / game.SPRINT_AIR_MS),
                lean: 0,
                dust: false,
                hurdles: p.hurdles.map((at, i) => ({
                  at: at / 1000,
                  fallen: frame.hurdles[i] === false ? 1 : 0,
                })),
                strip:
                  k < 0
                    ? null
                    : [(p.hurdles[k]! - p.zoneFarMm) / 1000, (p.hurdles[k]! - p.zoneNearMm) / 1000],
                finish: null,
              },
              d,
            );
            ctx.getImageData(2, 3, 1, 1);
          }
          if (b >= 0) {
            samples.push((performance.now() - from) / 60);
            replay.push(logic / 60);
          }
        }
        metrics.push({ w, h, d, replay: median(replay), withDraw: median(samples) });
      }
      return metrics;
    },
    { p: deal, log: inputs },
  );
  console.log(JSON.stringify(results));
} finally {
  await browser.close();
  server.stop();
}
