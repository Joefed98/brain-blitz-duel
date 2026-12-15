// Run with an HTTP origin serving docs/mockups/strategy-redesign as argv[2].
// Real practice frame and game painters. Use recorded runs to seek directly to a repeatable tick.
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { chromium } from "playwright";
import { startSafeAreaServer } from "../safe-area-server";
import { fixThemeClock, openThemeScreen } from "../theme-screens";
import { decodeMatchupRun } from "../../src/lib/duel/matchup";
import { matchupGameFor, matchupGoalsMet, matchupGoalsOf } from "../../src/lib/arcade/matchup";
import { bubbleGameFor, BUB_INPUT_SHOT } from "../../src/lib/arcade/bubble";
import { inkBridgeGameFor } from "../../src/lib/arcade/inkBridge";
import type { ArcadeInputEvent } from "../../src/lib/arcade/engine";
import { mkdirSync } from "node:fs";

const out = ".shots/strategy";
mkdirSync(out, { recursive: true });
const proof = JSON.parse(
  gunzipSync(readFileSync("scripts/fixtures/strategy-visual-proofs.json.gz")).toString(),
);
const gem = JSON.parse(readFileSync("scripts/fixtures/gemstone-overcharge-perfect.json", "utf8"));
const swaps = decodeMatchupRun(gunzipSync(Buffer.from(gem.raw, "base64")).toString()).events;
const games = { matchup: "gemstone", bubble: "coralpop", inkbridge: "rainbow" } as const;
function frames(game: keyof typeof games, level: string | null) {
  const { seed, events } =
    game === "matchup"
      ? { seed: gem.seed, events: swaps }
      : proof.find(
          (p: { type: string; level: string | null }) => p.type === game && p.level === level,
        );
  const sim =
    game === "matchup"
      ? matchupGameFor(15, level)
      : game === "bubble"
        ? bubbleGameFor(15, level)
        : inkBridgeGameFor(18, level);
  const pub = {
    type: game,
    seed,
    ...(level ? { level } : {}),
    matchupRev: 15,
    bubbleRev: 15,
    inkRev: 18,
    speedPar: 1,
    puzzleScoreRev: 3,
  };
  const at = new Map<number, ArcadeInputEvent>(events.map((e: ArcadeInputEvent) => [e.t, e]));
  let s = sim.init(seed),
    mid = s,
    sunset = s,
    prev = s;
  const start = s;
  if (level) return { pub, start };
  while (!sim.isOver(s as never) && s.tick < sim.runTicks) {
    prev = s;
    s = sim.step(s as never, at.get(s.tick + 1) ?? null);
    if ("dropping" in s && s.level === 6 && s.dropping && s.dropTicks === 28) sunset = s;
    if (
      game === "inkbridge"
        ? s.tick === events.find((e: ArcadeInputEvent) => e.k === 13).t + 17
        : game === "matchup"
          ? s.tick === 1180
          : s.tick >= 420 && mid === start && "flightColour" in s && !s.flightColour
    )
      mid = s;
  }
  if (sim.score(s as never) !== 200) throw Error(game + " win " + sim.score(s as never));
  console.log(
    game,
    "win",
    s.tick,
    "cells" in s ? matchupGoalsMet(s) + "/" + matchupGoalsOf(s) : "",
  );
  const win = s;
  s = sim.init(seed);
  while (!sim.isOver(s as never) && s.tick < sim.runTicks) {
    const shot = { t: s.tick + 1, k: BUB_INPUT_SHOT, a: 0, b: -1536, c: 2, d: 0 };
    const input =
      game === "bubble"
        ? s.tick % 50 === 0
          ? shot
          : null
        : s.tick < (game === "inkbridge" ? sunset : mid).tick
          ? (at.get(s.tick + 1) ?? null)
          : null;
    s = sim.step(s as never, input);
  }
  if (game === "inkbridge" && sunset === start) throw Error("no sunset");
  return { pub, start, sunset, mid, prev, win, loss: s };
}

const server = await startSafeAreaServer({
  cacheDir: "node_modules/.vite-strategy-review",
  buildId: "strategy-review",
});
fixThemeClock();
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM });
try {
  for (const game of Object.keys(games) as (keyof typeof games)[]) {
    if (process.argv[3] && process.argv[3] !== game) continue;
    const name = games[game];
    const normal = frames(game, null);
    for (const [w, h] of [
      [390, 844],
      [375, 667],
    ] as const) {
      const { context, page } = await openThemeScreen(
        browser,
        server.origin,
        {
          name: game,
          mode: "practice",
          search: { page: game },
          plain: true,
          go: async (p) => {
            p.on("pageerror", (e) => console.log("pageerror", e.message));
            await p.locator("[data-game-page-play]").first().click({ timeout: 30000 });
            await p.locator("[data-game-arena] canvas").first().waitFor({ timeout: 45000 });
            await p.waitForTimeout(450);
          },
        },
        { name: w + "x" + h, w, h, scale: 1 },
        async (ctx) =>
          ctx.addInitScript(
            ([game, p]) => {
              let held;
              Object.defineProperty(window, "__harness", {
                configurable: true,
                get: () => held,
                set: (v) => {
                  held = v;
                  if (held?.puzzles) held.puzzles[game] = p;
                },
              });
            },
            [game, normal.pub] as const,
          ),
      );
      if (game !== "inkbridge")
        await page.evaluate(() => {
          window.requestAnimationFrame = () => 0;
        });
      const mock = await context.newPage();
      await page.screenshot({ path: out + "/" + game + w + "-live.png" });
      console.log(
        "mounted",
        game,
        w,
        await page.locator("[data-game-arena] canvas").first().boundingBox(),
      );
      for (const phase of ["easy", "expert", "mid", "win", "loss", "banked", "sunset"] as const) {
        if (phase === "sunset" && game !== "inkbridge") continue;
        const state =
          phase === "easy" || phase === "expert"
            ? frames(game, phase).start
            : normal[phase === "banked" ? "win" : phase];
        // Capture the real retry dock during a drop. Let the mounted practice
        // game take Release, then hold it for the recorded mid-play states.
        if (game === "inkbridge" && phase === "mid") {
          await page.getByRole("button", { name: "RELEASE", exact: true }).click();
          await page
            .getByRole("button", { name: "DROP AGAIN", exact: true })
            .waitFor({ timeout: 8000 });
          await page.evaluate(() => {
            window.requestAnimationFrame = () => 0;
          });
        }
        const file = out + "/" + game + w + "-" + phase;
        await page.evaluate(
          async ({ state, prev, game, phase }) => {
            const src = document.querySelector<HTMLCanvasElement>("[data-game-arena] canvas")!;
            const b = src.getBoundingClientRect();
            const canvas = document.createElement("canvas");
            document.getElementById("review")?.remove();
            canvas.id = "review";
            canvas.width = Math.round(b.width);
            canvas.height = Math.round(b.height);
            canvas.style.cssText = `position:fixed;z-index:1000;left:${b.x}px;top:${b.y}px;width:${b.width}px;height:${b.height}px`;
            src.style.visibility = "hidden";
            src.parentElement!.appendChild(canvas);
            const id = game === "inkbridge" ? "inkBridge" : game;
            const art = await import("/src/lib/arcade/" + id + ".renderer.ts");
            const fx = await import("/src/lib/arcade/arcadeFx.renderer.ts");
            if (game === "inkbridge") {
              const scene = document.querySelector<HTMLCanvasElement>("[data-arena-scene]")!;
              const rect = scene.getBoundingClientRect(),
                k = b.width / 390,
                r = scene.width / rect.width;
              const x = b.x - rect.x,
                y = b.y - rect.y;
              const ctx = scene.getContext("2d")!;
              const view = {
                worldW: 390,
                worldH: 730,
                left: -x / k,
                right: (rect.width - x) / k,
                top: -y / k,
                bottom: (rect.height - y) / k,
                scale: k,
                boxTop: 0,
              };
              ctx.save();
              ctx.setTransform(k * r, 0, 0, k * r, x * r, y * r);
              ctx.beginPath();
              ctx.rect(view.left, 0, view.right - view.left, view.bottom);
              ctx.clip();
              art.inkArenaScene(ctx, view, art.inkSceneGround(state), 730, art.inkSunset(state));
              ctx.restore();
              document.querySelector<HTMLElement>("[data-game-controls=tools]")!.style.visibility =
                art.inkRunClosed(state) ? "hidden" : "visible";
            }
            let time = 100000;
            const restore = fx.setArcadeFxClock(() => time);
            const draw = art.drawMatchupArt ?? art.drawBubbleArt ?? art.drawInkBridgeArt;
            const c = canvas.getContext("2d")!,
              size = { width: canvas.width, height: canvas.height };
            if (game === "bubble" && (phase === "win" || phase === "banked")) draw(c, prev, size);
            draw(c, state, size);
            time = Math.max(time, fx.arcadeFxMomentUntil(game));
            time +=
              phase === "banked"
                ? 1450
                : phase === "loss"
                  ? game === "matchup"
                    ? 510
                    : 770
                  : game === "bubble"
                    ? 700
                    : 570;
            draw(c, state, size);
            if (game === "bubble" && phase === "mid")
              art.drawBubbleAimTrail(c, size, { vx: 460, vy: -1465, fast: 2 }, state);
            restore();
          },
          { state, prev: normal.prev, game, phase },
        );
        await page.screenshot({ path: file + "-build.png" });
        const finish =
          phase === "win" || phase === "banked" ? "win" : phase === "loss" ? "lose" : "";
        const url =
          process.argv[2] +
          "/round-" +
          (game === "inkbridge" ? 4 : 3) +
          "/screens/" +
          name +
          ".html?";
        const query =
          "finish=" +
          finish +
          (game === "inkbridge" && (phase === "expert" || phase === "sunset") ? "&zoom=out" : "");
        let t =
          phase === "banked"
            ? 7
            : phase === "mid" || phase === "sunset"
              ? 2.4
              : finish
                ? game === "bubble"
                  ? phase === "win"
                    ? 3.35
                    : 3.7
                  : game === "inkbridge"
                    ? 4
                    : 1.75
                : 0.1;
        if (game === "matchup" && finish && phase !== "banked") {
          await mock.goto(url + query + "&t=0");
          t =
            (await mock.evaluate(() => Number(document.documentElement.dataset.playEnd))) +
            (phase === "win" ? 1.42 : 1.04);
        }
        if (game === "inkbridge" && finish && phase !== "banked") {
          await mock.goto(url + query + "&t=0");
          t = await mock.evaluate(() => Number(document.documentElement.dataset.potAt) + 0.28);
        }
        await mock.goto(url + query + "&t=" + t);
        await mock.waitForTimeout(300);
        await mock.screenshot({ path: file + "-mock.png" });
        console.log(file, t);
      }
      await context.close();
    }
  }
} finally {
  await browser.close();
  await server.close();
}
