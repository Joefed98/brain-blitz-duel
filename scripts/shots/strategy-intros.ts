/** Capture the real intro component with the server's bundled fallback in the local harness.
 * Run --stills to export WebP frames first, then without arguments to capture playback. */
import { strict as assert } from "node:assert";
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";
import stagedInk from "../fixtures/staged-demos/inkbridge.json";
import { startSafeAreaServer } from "../safe-area-server";
import { openThemeScreen } from "../theme-screens";
import { bundledIntroDemo } from "../../src/lib/duel/bundledDemos";
import { pickIntroDemo } from "../../src/lib/duel/introDemo.functions";

const frames = process.argv.includes("--frames"); // 15 frames/s for the full eight seconds
const stills = process.argv.includes("--stills");
const out = ".shots/strategy-intros";
mkdirSync(out, { recursive: true });
const server = await startSafeAreaServer({
  cacheDir: "node_modules/.vite-strategy-intro",
  buildId: "strategy-intro",
});
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM });
try {
  for (const type of ["bubble", "inkbridge"] as const) {
    if (process.argv.includes("--coral") && type !== "bubble") continue;
    const demo = pickIntroDemo(type, null, bundledIntroDemo(type))!;
    const ticks =
      type === "bubble" ? [49, 85, 165, 209, 293, 389, 477] : [69, 137, 153, 193, 293, 397, 477];
    for (const [w, h] of [
      [390, 844],
      [375, 667],
    ] as const)
      for (const reduce of [false, true]) {
        if (stills && (reduce || w === 375)) continue;
        if (process.argv.includes("--reduced") && !reduce) continue;
        const path = out + "/" + type + w;
        const { page, context } = await openThemeScreen(
          browser,
          server.origin,
          {
            name: type,
            mode: "practice",
            search: { game: type },
            plain: true,
            go: async (p) => {
              p.on("pageerror", (e) => console.error(e.message));
              p.on("response", (r) => {
                if (r.status() >= 400) console.error(r.status(), r.url());
              });
              p.on("console", (m) => {
                if (m.type() === "error") console.error(m.location().url, m.text().slice(0, 180));
              });
              await p
                .locator(
                  reduce
                    ? "[data-intro-demo=none] img[data-frame-still]"
                    : "[data-intro-demo=playing] .intro-demo canvas",
                )
                .first()
                .waitFor({ timeout: 30000 });
            },
          },
          { name: w + "x" + h, w, h, scale: 1, reducedMotion: reduce },
          async (ctx) =>
            ctx.addInitScript(
              ({ type, demo }) => {
                let held;
                Object.defineProperty(window, "__harness", {
                  configurable: true,
                  get: () => held,
                  set: (v) => {
                    held = v;
                    if (held?.puzzles) {
                      held.puzzles[type] = demo.puzzle;
                      held.demos = { [type]: demo };
                    }
                  },
                });
                // Advance just the demo's own requestAnimationFrame loop on its sim clock.
                // All layout, artwork, decoding, replay and accessibility branches run normally.
                // Keep practice's auto-Ready deadline on that same clock when
                // headless screenshots take longer than a normal frame.
                const raf = requestAnimationFrame.bind(window);
                const wall = Date.now;
                let start = 0,
                  elapsed = 0;
                Date.now = () => (start ? start + elapsed : wall());
                let run: FrameRequestCallback | undefined,
                  origin = 0;
                window.requestAnimationFrame = (fn) => {
                  if (!fn.toString().includes("drawTick")) return raf(fn);
                  if (!origin) {
                    origin = performance.now();
                    start = wall();
                    return raf(() => fn(origin + 1));
                  }
                  run = fn;
                  return 0;
                };
                Object.assign(window, {
                  seekDemo: (tick: number) => {
                    if (!run) throw Error("No demo clock");
                    elapsed = ((tick - 1) * 1000) / 60;
                    run(origin + elapsed + 1);
                  },
                });
              },
              { type, demo },
            ),
        );
        console.log(path, reduce ? "reduced" : "playing");
        if (reduce) {
          assert.equal(await page.locator(".intro-demo canvas").count(), 0);
          const still = page.locator("img[data-frame-still]").first();
          await still.evaluate((el: HTMLImageElement) => el.decode());
          assert((await still.getAttribute("src"))?.includes(type === "bubble" ? "v17" : "v20"));
          await page
            .getByRole("button", { name: /^Ready/i })
            .first()
            .click({ trial: true, timeout: 15000 });
          await page.screenshot({ path: path + "-still.png" });
        } else if (stills) {
          const image = await page.evaluate(
            async ({ demo, type }) => {
              const src = "/src/lib/arcade/";
              const { ARCADE_REVEAL_RENDERERS, revealWorldH } = await import(
                src + "revealRenderers.ts"
              );
              const { runAtTick } = await import(src + "introDemo.ts");
              const r = ARCADE_REVEAL_RENDERERS[type];
              const c = document.createElement("canvas"),
                ctx = c.getContext("2d")!;
              c.width = 420;
              c.height = Math.round((c.width * revealWorldH(r, demo.puzzle)) / r.worldW);
              ctx.scale(c.width / r.worldW, c.width / r.worldW);
              r.drawFinal(
                ctx,
                demo.puzzle,
                runAtTick(demo.input_log.run, type === "bubble" ? 163 : 302),
                "demo",
              );
              for (let q = 90; q >= 40; q -= 4) {
                const data = c.toDataURL("image/webp", q / 100).split(",")[1]!;
                if (data.length < 80000) return data;
              }
              throw Error("still too large");
            },
            // Rainbow Bridge's still is a frame of today's staged recording (inkRev 20): the coin on the line as it bends.
            { demo: type === "bubble" ? { puzzle: demo.puzzle, input_log: demo.input_log } : { puzzle: stagedInk.puzzle, input_log: { run: stagedInk.log.runs[0] } }, type },
          );
          writeFileSync(
            "public/intro/" + (type === "bubble" ? "bubble-v15" : "inkbridge-v20") + ".webp",
            Buffer.from(image, "base64"),
          );
        } else {
          const canvas = page.locator(".intro-demo canvas");
          console.log(await canvas.boundingBox());
          const hashes = new Set<string>();
          for (const tick of frames ? Array.from({ length: 120 }, (_, i) => 4 * i + 1) : ticks) {
            await page.evaluate(
              (t) => (window as Window & { seekDemo?: (t: number) => void }).seekDemo!(t),
              tick,
            );
            if (ticks.includes(tick))
              hashes.add(
                await canvas.evaluate((el: HTMLCanvasElement) => el.toDataURL(), undefined, {
                  timeout: 4000,
                }),
              );
            await page.screenshot({ path: path + "-" + tick + ".png" });
          }
          assert.equal(hashes.size, ticks.length);
        }
        await context.close();
      }
  }
} finally {
  await browser.close();
  await server.close();
}
