/**
 * Take an actual Practice deal all the way to Continue. The target and rack
 * come from the visible board. All actions use the normal event handlers and
 * the disposable server grades them. No fake clock or grading stub.
 *
 * bun scripts/audit/perfect/quick-round.ts 5378 390 2
 */
import { chromium, type Locator } from "playwright";
import { solveTarget, TARGET_OPERATORS } from "../../../src/lib/duel/target";
import { watchPlay, describeTrace } from "./frames";

declare global {
  interface Window {
    resultAt: { tap: number; box: number; next: number; answer: number };
  }
}

const [port, size = "390", samples = "1", linger = "4000"] = process.argv.slice(2);
const width = Number(size);
const mobile = width === 390;
if (!port || !/^\d{4,5}$/.test(port) || (!mobile && width !== 1440))
  throw Error("Use the local Practice port and a width of 390 or 1440");
const browser = await chromium.launch({
  executablePath: process.env.PLAYWRIGHT_CHROMIUM ?? "/usr/bin/chromium",
});
try {
  for (let run = 1; run <= Number(samples); run++) {
    const context = await browser.newContext({
      viewport: { width, height: mobile ? 844 : 900 },
      hasTouch: mobile,
      isMobile: mobile,
      serviceWorkers: "block",
    });
    try {
      const page = await context.newPage();
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      await page.addInitScript(watchPlay);
      await page.goto("http://127.0.0.1:" + port + "/practice?page=target", {
        waitUntil: "domcontentloaded",
      });
      const play = page.locator("[data-game-page-play]").first();
      await play.waitFor();
      await page.evaluate(() => document.fonts.ready.then(() => true));
      await page.waitForTimeout(450);
      const press = (button: Locator) => (mobile ? button.tap() : button.click());
      await press(play);
      await page.waitForFunction(() => window.playTrace.go > 0);
      const root = page.locator("[data-game-stage] [data-exact-look]");
      const target = Number(await root.locator(".nex-target").textContent());
      const tiles = root.locator("button[data-tile-id]");
      const route = solveTarget((await tiles.allTextContents()).map(Number), target);
      if (!route?.length) throw Error("No move for visible target " + target);
      await page.waitForTimeout(Number(linger));
      // Locator waits can add a polling interval to the external timings.
      // Also timestamp the real clicks and the first DOM update with each
      // result, on the page clock. Look only for children and button state.
      await page.evaluate(() => {
        const at = (window.resultAt = { tap: 0, box: 0, next: 0, answer: 0 });
        document.addEventListener(
          "click",
          (e) => {
            if (!(e.target instanceof Element)) return;
            if (e.target.closest("[data-round-end-box] button")) at.next = performance.now();
            else if (e.target.closest("[data-game-stage] button[data-tile-id]"))
              at.tap = performance.now();
          },
          true,
        );
        const observer = new MutationObserver(() => {
          if (!at.box && document.querySelector("[data-round-end-box] button:enabled"))
            at.box = performance.now();
          if (at.next && document.querySelector("[data-answer-reveal] [data-exact-reveal]")) {
            at.answer = performance.now();
            observer.disconnect();
          }
        });
        observer.observe(document.body, {
          subtree: true,
          childList: true,
          attributeFilter: ["disabled"],
        });
      });
      const now = () => page.evaluate(() => performance.now());
      let last = 0;
      for (const move of route) {
        const available = await tiles.evaluateAll((buttons) =>
          buttons.map((b) => ({
            value: Number(b.textContent),
            selected: b.getAttribute("aria-pressed") === "true",
          })),
        );
        const a = available.findIndex((t) => t.value === move.a);
        const b = available.findIndex((t, i) => i !== a && t.value === move.b);
        if (a < 0 || b < 0) throw Error(JSON.stringify({ available, move }));
        if (!available[a]!.selected) await press(tiles.nth(a));
        await press(
          root
            .locator('[data-game-controls="operators"] button')
            .nth(TARGET_OPERATORS.indexOf(move.operator)),
        );
        last = await now();
        await press(tiles.nth(b));
        if (move.result === target) break;
        await page.waitForFunction(
          (count) =>
            document.querySelectorAll("[data-game-stage] button[data-tile-id]").length < count,
          available.length,
        );
      }
      const next = page.locator("[data-round-end-box] button:enabled").first();
      await next.waitFor();
      const box = await now();
      const button = await next.innerText();
      const pressAt = await now();
      await press(next);
      await page.locator("[data-answer-reveal] [data-exact-reveal]").first().waitFor();
      const answer = await now();
      const outcome = await page.evaluate(
        ({ pressAt, last }) => {
          const trace = window.playTrace;
          trace.stopped = true;
          const at = window.resultAt;
          if (!(at.tap > 0 && at.box >= at.tap && at.next >= at.box && at.answer >= at.next))
            throw Error("Round events out of order " + JSON.stringify(at));
          const downloads = performance.getEntriesByType("resource") as PerformanceResourceTiming[];
          const chunks = (id: string) =>
            downloads.filter((r) => r.name.includes("/" + id + "-") && r.name.endsWith(".js"));
          const parts = chunks("practiceRevealParts")[0];
          const when = (id: string) => {
            const file = chunks(id)[0];
            return file ? Math.round(file.startTime - trace.go) : null;
          };
          const scripts = downloads.filter((r) => r.name.endsWith(".js"));
          const delays = (a: number, b: number) => {
            const frames = trace.frames.filter((t) => t >= a && t < b);
            const gaps = frames.slice(1).map((t, i) => t - frames[i]!);
            return Math.round(Math.max(0, ...gaps));
          };
          return {
            trace,
            parts: parts ? Math.round(parts.startTime - trace.go) : null,
            wired: downloads.filter(
              (r) => r.startTime < last && r.name.includes("/practiceRevealParts-"),
            ).length,
            art: chunks("revealRenderers").length,
            answerCode: when("AnswerReveal"),
            boxCode: when("RoundEndBox"),
            scriptsInPlay: scripts.filter((r) => r.startTime >= trace.go && r.startTime < last)
              .length,
            scriptsBeforeEnd: scripts.filter(
              (r) => r.startTime >= trace.pressed && r.startTime < last,
            ).length,
            scriptsAtEnd: scripts.filter((r) => r.startTime >= last && r.startTime < pressAt)
              .length,
            clickToBox: Math.round(at.box - at.tap),
            nextToAnswer: Math.round(at.answer - at.next),
            finishP95: (() => {
              const frames = trace.frames.filter((t) => t >= at.tap && t < at.box);
              const gaps = frames
                .slice(1)
                .map((t, i) => t - frames[i]!)
                .sort((a, b) => a - b);
              return Math.round(10 * (gaps[Math.ceil(gaps.length * 0.95) - 1] ?? 0)) / 10;
            })(),
            finishGap: delays(last, pressAt),
            activeGap: delays(trace.go, last),
            play: Math.round(last - trace.go),
            text: document.querySelector("[data-exact-reveal]")?.textContent?.trim().slice(0, 150),
          };
        },
        { pressAt, last },
      );
      const { trace, ...rest } = outcome;
      const file = process.argv.find((x) => x.startsWith("--trace="))?.slice(8);
      if (file) {
        const { writeFileSync } = await import("node:fs");
        writeFileSync(file + "-" + run + ".json", JSON.stringify(outcome), { flag: "wx" });
      }
      const { toPlay, routed, contacts, empty } = describeTrace(trace);
      console.log(
        JSON.stringify({
          port,
          width,
          run,
          target,
          toPlay,
          routed,
          contacts,
          empty,
          ...rest,
          lastToBox: Math.round(box - last),
          continueToAnswer: Math.round(answer - pressAt),
          button,
          errors,
        }),
      );
      if (
        errors.length ||
        !outcome.text?.includes(String(target)) ||
        !outcome.text.includes("Spot on")
      )
        throw Error("Check failed");
    } finally {
      await context.close();
    }
  }
} finally {
  await browser.close();
}
