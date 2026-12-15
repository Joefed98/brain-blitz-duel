// Set PLAYWRIGHT_CHROMIUM to the local Chromium launcher, then bun scripts/moon-browser-check.ts.
import { deepStrictEqual, equal, ok } from "node:assert/strict";
import { chromium } from "playwright";
import {
  MOON_GESTURE_REV,
  MOON_FALLBACK_SEED,
  moonGameFor,
  moonDeal,
  moonInput,
  MODE_RIDE,
} from "../src/lib/arcade/ricochetNinja";
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import { decodeMoonRun } from "../src/lib/duel/ricochet";
import type {} from "./moon-gesture-stage";
const executablePath = process.env["PLAYWRIGHT_CHROMIUM"];
ok(executablePath);
const built = await Bun.build({
  entrypoints: [new URL("./moon-gesture-stage.tsx", import.meta.url).pathname],
  target: "browser",
  format: "esm",
  minify: true,
  define: { "import.meta.env": "{}", "process.env.NODE_ENV": '"production"' },
  external: ["#tanstack*", "tanstack-start-manifest:*"],
});
ok(built.success && built.outputs[0], built.logs.map((l) => l.message).join("\n"));
const code = await built.outputs[0].text();
const browser = await chromium.launch({ executablePath });
try {
  for (const level of ["easy", null, "hard", "expert"] as const) {
    const seed = MOON_FALLBACK_SEED,
      rev = MOON_GESTURE_REV;
    const p = { type: "ricochet", seed, ricoRev: rev, ...(level ? { level } : {}) } as const;
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      reducedMotion: "reduce",
    });
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.route("http://localhost:4999/**", (route) =>
      route.fulfill({
        contentType: "text/html",
        body: '<style>[data-game-arena]{width:390px;height:710px}body{margin:0}</style><div id="root"></div>',
      }),
    );
    await page.goto("http://localhost:4999/");
    await page.addScriptTag({ type: "module", content: code });
    await page.waitForFunction(() => !!window.moonMount);
    await page.evaluate((data) => window.moonMount(data), p);
    await page.waitForFunction(
      () => {
        window.moonAdvance(0);
        return !!window.moonAnswer;
      },
      null,
      { polling: 50 },
    );
    const g = moonGameFor(rev, level),
      events = moonDeal(seed, rev, level).witness.map(moonInput);
    const pointer = level === "easy" || level === "expert";
    let s = g.init(seed),
      neutral = false;
    for (const e of events) {
      while (s.tick < e.t - 1) s = g.step(s, null);
      await page.evaluate((t) => window.moonAdvance(t), e.t - 1);
      if (pointer) {
        if (e.b === 1) {
          await page.mouse.move(e.a > 0 ? 300 : 80, 310);
          await page.mouse.down();
        } else await page.mouse.up();
      } else {
        if (e.b === 1) neutral = s.mode !== MODE_RIDE;
        if (neutral) e.a = 0;
        const key = neutral ? "Space" : e.a < 0 ? "ArrowLeft" : "ArrowRight";
        if (e.b === 1) await page.keyboard.down(key);
        else await page.keyboard.up(key);
      }
      s = g.step(s, e);
    }
    const raw = await page.evaluate((t) => {
      window.moonAdvance(t);
      return window.moonAnswer;
    }, g.runTicks);
    ok(raw);
    deepStrictEqual(errors, []);
    deepStrictEqual(decodeMoonRun(raw).events, events);
    const grade = gradeAnswer(p, raw, 0);
    equal(grade.score, 200);
    equal((grade.extra as { flagged: boolean }).flagged, false);
    console.log(
      level ?? "normal",
      pointer ? "pointer" : "keyboard",
      events.length,
      "edges, unflagged 200",
    );
    await page.close();
  }
} finally {
  await browser.close();
}
