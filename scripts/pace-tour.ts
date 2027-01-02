/** Local Node production stage only. Run after room-playthrough/stage.ts --build.
 * bun scripts/pace-tour.ts 390 first|pick|trace|pages|word|phases|games|sample|frames|finish|lobby [game ids...] > observations.ndjson
 */
import { chromium } from "playwright";
import { ACTIVE_PUZZLE_TYPES } from "../src/lib/duel/catalogue";

const [, , size, mode, ...subset] = process.argv;
const width = Number(size);
const origin = "http://127.0.0.1:" + (process.env.PACE_PORT || "4400");
const browser = await chromium.launch({
  args: ["--disable-gpu"],
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
});
let dropped = 0;
const fresh = mode === "first" || mode === "pick";
async function open(path: string) {
  const page = await browser.newPage({
    viewport: { width, height: width === 390 ? 844 : 667 },
    isMobile: true,
    hasTouch: true,
    serviceWorkers: "block",
  });
  page.on("pageerror", (e) => console.error(path, page.url(), e.message));
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: fresh ? 4 : 2 });
  await cdp.send("Network.enable");
  await cdp.send("Network.emulateNetworkConditions", {
    offline: false,
    latency: 80,
    downloadThroughput: fresh ? 200000 : 1250000,
    uploadThroughput: 250000,
  });
  await page.addInitScript((first) => {
    Object.defineProperty(navigator, "webdriver", { get: () => false });
    if (first) {
      const marks: Record<string, number> = {};
      Object.assign(window, { welcomeMarks: marks });
      const watch = new MutationObserver(() => {
        if (document.querySelector("[data-welcome=choice]"))
          marks.choice ??= Math.round(performance.now());
        if (document.querySelector("[data-launch][data-leaving]"))
          marks.leaving ??= Math.round(performance.now());
        if (document.querySelector("[data-launch][data-done]")) {
          marks.done = Math.round(performance.now());
          watch.disconnect();
        }
      });
      watch.observe(document, {
        subtree: true,
        childList: true,
        attributes: true,
        attributeFilter: ["data-leaving", "data-done"],
      });
      return;
    }
    localStorage.setItem(
      "duelz-terms:v1",
      JSON.stringify({ version: 1, agreedAt: "2026-10-20T12:00:00.000Z" }),
    );
    localStorage.setItem("duelz-first-game:v1", "1");
  }, fresh);
  // Simulate a dropped join broadcast. Keep the socket, heartbeats and all
  // other room messages working so only the missing roster entry is tested.

  if (mode === "lobby" && path === "/settings")
    await page.routeWebSocket(/\/realtime\/v1\/websocket/, (ws) => {
      const server = ws.connectToServer();
      server.onMessage((msg) => {
        if (
          String(msg).includes("postgres_changes") &&
          String(msg).includes("duel_players") &&
          String(msg).includes("INSERT")
        ) {
          dropped++;
          return;
        }
        ws.send(msg);
      });
    });
  await page.goto(origin + path, { waitUntil: "commit" });
  return page;
}
const pages = {
  "/": "[data-hp-banner]:not([data-hp-banner=pending])",
  "/account": "[data-account-flow]",
  "/practice": "[data-games-catalogue][data-hydrated]",
  "/daily": "[data-daily-state]",
  "/rated": "[data-rated-phase]",
  "/rooms": "#name",
  "/profile": "[data-profile-page]",
  "/leaderboards": "[data-board-picker]",
  "/tournaments": "[data-tournaments-tab]",
  "/settings": "[data-settings-page]",
  "/practice?game=numhunt": "[data-intro-header]",
};
try {
  if (fresh) {
    const p = await open("/");
    // A choice counts only if a card can actually receive a tap.
    const active = await p.waitForFunction(
      (kind) => {
        for (const card of document.querySelectorAll<HTMLElement>('[data-card="' + kind + '"]')) {
          const rect = card.getBoundingClientRect();
          const x = rect.left + rect.width / 2,
            y = rect.top + rect.height / 2;
          if (rect.height && card.contains(document.elementFromPoint(x, y))) {
            return {
              x,
              y,
              at: Math.round(performance.now()),
              early: !!card.closest("[data-first-choice]"),
            };
          }
        }
      },
      subset[0] || "puzzle",
      { timeout: 60000 },
    );
    const target = await active.jsonValue();
    await p.evaluate((value) => Reflect.set(window, "paceTarget", value), target);
    if (mode === "pick") {
      const deals: string[] = [];
      p.on("request", (r) => {
        if (r.method() === "POST" && /numhunt|blockfall/.test(r.postData() ?? ""))
          deals.push(r.url().split("/").pop()!.slice(0, 16));
      });
      await p.touchscreen.tap(target.x, target.y);
      await p.waitForSelector('[data-welcome="try"],[data-welcome-note]', { timeout: 90000 });
      const lesson = await p.waitForSelector('[data-welcome="try"][data-step="try"]', { timeout: 90000 });
      console.log(
        JSON.stringify({
          width,
          target,
          lesson: await lesson.getAttribute("data-kind"),
          deals,
          screen: await p.evaluate(() => document.body.innerText.slice(0, 150)),
        }),
      );
    }
    if (process.env.PACE_SHOT) await p.screenshot({ path: process.env.PACE_SHOT });
    if (mode === "first") await p.waitForSelector("[data-welcome=choice]", { timeout: 60000 });
    await p.waitForSelector("[data-launch][data-done]", { state: "attached", timeout: 60000 });
    console.log(
      JSON.stringify(
        await p.evaluate(() => ({
          fcp: performance.getEntriesByName("first-contentful-paint")[0]?.startTime,
          marks: Reflect.get(window, "welcomeMarks"),
          active: Reflect.get(window, "paceTarget"),
          choice: Math.round(performance.now()),
          text: document.body.innerText.slice(0, 55),
          resources: performance
            .getEntriesByType("resource")
            .filter((r) => /welcome|practice-|startup-|styles-/.test(r.name))
            .map((r) => [
              r.name.split("/").pop(),
              Math.round(r.startTime),
              Math.round(r.responseEnd),
            ]),
        })),
      ),
    );
  } else if (mode === "trace") {
    const p = await open("/");
    await p.waitForFunction(
      () =>
        document.querySelector("[data-hp-banner]:not([data-hp-banner=pending])") &&
        document.querySelector("[data-launch][data-done]"),
      null,
      { timeout: 90000 },
    );
    console.log(
      JSON.stringify(
        await p.evaluate(() => ({
          ready: performance.now(),
          paint: performance.getEntriesByType("paint").map((r) => r.startTime),
          dom: performance.getEntriesByType("navigation")[0],
          res: (performance.getEntriesByType("resource") as PerformanceResourceTiming[]).map(
            (r) => [
              r.name.split("/").pop()?.slice(0, 55),
              Math.round(r.startTime),
              Math.round(r.responseEnd),
              r.transferSize,
            ],
          ),
        })),
      ),
    );
  } else if (mode === "lobby") {
    const host = await open("/settings");
    await host.waitForSelector("[data-launch][data-done]", { state: "attached", timeout: 60000 });
    await host.evaluate(() => window.__TSR_ROUTER__!.navigate({ to: "/rooms" }));
    await host.fill("#name", "Ali");
    await host.getByRole("button", { name: "Create a room" }).click();
    await host.waitForURL(/\/duel\//);
    await host.waitForSelector("[data-lobby-grid]");
    const guest = await open(new URL(host.url()).pathname);
    await guest.waitForSelector("[data-launch][data-done]", { state: "attached", timeout: 60000 });
    await guest.fill("#link-name", "Bo");
    const t = Date.now();
    await guest.getByRole("button", { name: "Join room" }).click();
    await guest.waitForSelector("[data-lobby-grid]");
    const joined = Date.now() - t;
    const reached = await host
      .getByRole("button", { name: /^start game/i })
      .waitFor({ timeout: 20000 })
      .then(
        () => true,
        () => false,
      );
    console.log(JSON.stringify({ width, joined, dropped, reached, elapsed: Date.now() - t }));
  } else if (mode === "finish") {
    for (const solve of [true, false]) {
      const p = await open("/practice?game=numhunt&quick=1");
      await p.waitForSelector("[data-round-layout] [data-ascend-spot]:enabled", { timeout: 90000 });
      await p.waitForFunction(() => !document.querySelector(".intro-count, [data-start-hold]"));
      const result = await p.evaluate(async (win) => {
        const start = performance.now();
        const seen: Record<string, number> = {};
        const frames: number[] = [];
        const root = document.querySelector("[data-round-layout]")!;
        let taps = 0,
          outcome: string | null = null;
        while (performance.now() - start < 150000) {
          await new Promise(requestAnimationFrame);
          const at = Math.round(performance.now() - start);
          if (!seen.held) frames.push(at);
          if (win && !seen.held && at - (seen.tap ?? 0) >= 350) {
            const next = Array.from(
              root.querySelectorAll<HTMLButtonElement>("[data-ascend-spot]:enabled"),
            )
              .filter((b) => b.querySelector('[data-disc="todo"]'))
              .sort((a, b) => Number(a.dataset.ascendSpot) - Number(b.dataset.ascendSpot))[0];
            if (next) {
              seen.tap = at;
              taps++;
              next.click();
            }
          }
          if (document.querySelector("[data-board-held]")) seen.held ??= at;
          outcome ??=
            document.querySelector("[data-board-finish]")?.getAttribute("data-board-finish") ??
            null;
          if (outcome) seen.finish ??= at;
          const box = document.querySelector("[data-round-end-box]");
          if (box) seen.box ??= at;
          if (box?.getAttribute("data-stage") === "ready" && !seen.ready) {
            seen.ready = at;
            box.querySelector("button")?.click();
          }
          if (document.querySelector("[data-reveal-screen]")) {
            seen.reveal = at;
            break;
          }
        }
        const gaps = frames
          .slice(1)
          .map((v, i) => v - frames[i])
          .sort((a, b) => a - b);
        return {
          outcome,
          taps,
          ...seen,
          mean: Math.round((10 * (frames.at(-1)! - frames[0])) / gaps.length) / 10,
          p95: gaps[Math.floor(gaps.length * 0.95)],
          last: document.body.innerText.slice(0, 85),
        };
      }, solve);
      console.log(JSON.stringify({ width, solve, ...result }));
      await p.close();
    }
  } else if (mode === "word") {
    const p = await open("/practice?game=wordsmith&quick=1");
    await p.getByRole("button", { name: /^Ready$/i }).click({ timeout: 45000 });
    await p.waitForFunction(
      () =>
        !document.querySelector("[data-start-hold], .intro-count") &&
        document.querySelector(".nu-actions"),
      undefined,
      { timeout: 90000 },
    );
    await p.waitForTimeout(2200);
    for (const i of [4, 1, 2, 3, 0]) {
      await p
        .locator('[data-wordsmith-tile="' + i + '"]')
        .first()
        .click();
    }
    const profile = process.env.PACE_PROFILE;
    const session = await p.context().newCDPSession(p);
    if (profile) {
      await session.send("Profiler.enable");
      await session.send("Profiler.start");
    }
    const sample = await p.evaluate(async () => {
      const button = document.querySelector<HTMLButtonElement>(".nu-actions button:last-child")!;
      performance.clearResourceTimings();
      const start = performance.now();
      button.click();
      let pending: number | undefined, disabled: number | undefined;
      while (performance.now() - start < 8000) {
        await new Promise(requestAnimationFrame);
        const ms = Math.round(performance.now() - start);
        if (button.disabled) disabled ??= ms;
        if (document.querySelector(".nu-word [data-jz=loading]")) pending ??= ms;
        if (!button.disabled && (disabled || document.querySelector("[data-ws-message]")))
          return {
            pending,
            disabled,
            ms,
            requests: (performance.getEntriesByType("resource") as PerformanceResourceTiming[])
              .filter((r) => r.initiatorType === "fetch")
              .map((r) => [
                r.name.split("/").pop()?.slice(0, 12),
                Math.round(r.startTime - start),
                Math.round(r.responseStart - start),
                Math.round(r.responseEnd - start),
                r.transferSize,
              ]),
            word: document.querySelector(".nu-word")?.textContent,
          };
      }
      return { pending, disabled, fail: true };
    });
    if (profile)
      await Bun.write(profile, JSON.stringify((await session.send("Profiler.stop")).profile));
    console.log(JSON.stringify({ width, ...sample }));
  } else if (mode === "pages") {
    for (const path of ["/daily", "/practice?game=numhunt", "/"]) {
      const p = await open(path);
      for (const [target, sel] of Object.entries(pages)) {
        if (path !== "/" && target !== path) continue;
        const t =
          target === path
            ? 0
            : await p.evaluate((to) => {
                const t = performance.now();
                void window.__TSR_ROUTER__!.navigate({ href: to });
                return t;
              }, target);
        try {
          await p.waitForFunction(
            (s) => document.querySelector(s) && document.querySelector("[data-launch][data-done]"),
            sel,
            { timeout: 60000 },
          );
          console.log(
            JSON.stringify({
              width,
              target,
              cold: !t,
              ...(await p.evaluate(
                (start) => ({
                  style: document.getElementById("app-styles")?.getAttribute("media"),
                  paint: performance.getEntriesByType("paint").map((x) => x.startTime),
                  ms: Math.round(performance.now() - start),
                  text: document.body.innerText.slice(0, 80),
                }),
                t,
              )),
            }),
          );
        } catch {
          console.error(target, await p.evaluate(() => document.body?.innerText.slice(0, 140)));
        }
        await p.waitForTimeout(500);
      }
      await p.close();
    }
  } else {
    const p = await open("/settings");
    await p.waitForSelector("[data-launch][data-done]", { state: "attached", timeout: 60000 });
    for (const game of subset.length ? subset : ACTIVE_PUZZLE_TYPES) {
      try {
        await p.evaluate(async () => {
          await window.__TSR_ROUTER__!.navigate({ to: "/settings" });
        });
        await p.waitForSelector("[data-settings-page]", { timeout: 5000 });
        const row = await p.evaluate(
          async ({ id, sampleMs, framesOnly, trackFrames }) => {
            const start = performance.now();
            const seen: Record<string, number> = {};
            const clock = Date.now;
            const frames: number[] = [];
            void window.__TSR_ROUTER__!.navigate({
              to: "/practice",
              search: { game: id, quick: "1" },
            });
            await new Promise<void>((resolve) => {
              function sample() {
                const t = performance.now() - start;
                const mark = (name: string) => {
                  seen[name] ??= Math.round(t);
                };
                if (!seen.play && document.querySelector("[data-making-puzzle]")) mark("loading");
                // The Jan 2 first-play goal now waits for Ready. A board may
                // already be mounted under the goal or the count.
                const intro = !seen.play && document.querySelector("[data-intro-header]");
                if (intro && !seen.ready) {
                  mark("intro");
                  const ready = Array.from(
                    document.querySelectorAll<HTMLButtonElement>("button:enabled"),
                  ).find((button) => /^ready$/i.test(button.innerText.trim()));
                  if (ready) {
                    mark("ready");
                    ready.click();
                  }
                }
                const digit = seen.play
                  ? null
                  : (document.querySelector("[data-countdown-stage]")?.getAttribute("data-count") ??
                    document.querySelector(".intro-countdown-number")?.textContent);
                if (digit) {
                  mark("digit" + digit);
                  if (!document.querySelector(".intro-count[data-held], [data-start-hold=loader]"))
                    mark("seen" + digit);
                }
                if (
                  (seen.play || document.querySelector("[data-round-layout] [data-game-stage]")) &&
                  !intro &&
                  !digit
                ) {
                  mark("play");
                  if (trackFrames && t - seen.play > 250 && !seen.end) frames.push(t);
                  if (t - seen.play > 250 + sampleMs && !seen.end) {
                    mark("end");
                    if (framesOnly) {
                      resolve();
                      return;
                    }
                    Date.now = () => clock() + 600000;
                  }
                }
                if (!seen.end && t > 45000) {
                  resolve();
                  return;
                }
                if (!seen.end) {
                  requestAnimationFrame(sample);
                  return;
                }
                if (document.querySelector("[data-board-held]")) mark("held");
                const box = document.querySelector("[data-round-end-box]");
                if (box) mark("box");
                if (box?.getAttribute("data-stage") === "ready" && !seen.continue) {
                  mark("continue");
                  box.querySelector("button")?.click();
                }
                if (document.querySelector("[data-reveal-screen]")) {
                  mark("reveal");
                  const card = document.querySelector("[data-reveal-card], [data-reveal-picture]");
                  const scene = document.querySelector("[data-run-scene]");
                  if (
                    scene
                      ? scene.getAttribute("data-run-scene") !== "pending"
                      : card?.childElementCount &&
                        !card.querySelector("[data-reveal-waiting]") &&
                        card.getBoundingClientRect().height > 0
                  )
                    mark("body");
                  const content = document.querySelector(".answer-reveal-content");
                  if (seen.body && (!content || Number(getComputedStyle(content).opacity) >= 0.99))
                    mark("visible");
                  if (!seen.visible && t - seen.reveal < 8000) {
                    requestAnimationFrame(sample);
                    return;
                  }
                  resolve();
                  return;
                }
                if (t > 45000 || (seen.end && t - seen.end > 20000)) {
                  resolve();
                  return;
                }
                requestAnimationFrame(sample);
              }
              requestAnimationFrame(sample);
            });
            Date.now = clock;
            if (!trackFrames) return { ...seen, last: document.body.innerText.slice(0, 65) };
            const gaps = frames
              .slice(1)
              .map((v, i) => v - frames[i])
              .sort((a, b) => a - b);
            return {
              ...seen,
              n: gaps.length,
              mean: Math.round((10 * (frames.at(-1)! - frames[0])) / gaps.length) / 10,
              p95: Math.round(gaps[Math.floor(gaps.length * 0.95)] ?? NaN),
              last: document.body.innerText.slice(0, 65),
            };
          },
          {
            id: game,
            trackFrames: mode !== "phases",
            framesOnly: mode === "frames",
            sampleMs: mode === "sample" ? 6000 : 2000,
          },
        );
        console.log(JSON.stringify({ width, game, ...row }));
      } catch (e) {
        console.error(game, String(e));
      }
    }
  }
} finally {
  await browser.close();
}
