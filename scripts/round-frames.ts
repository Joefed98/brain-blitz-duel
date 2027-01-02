/** Local production Practice only. Run the Node build on 127.0.0.1:5310 with PRACTICE_SEAL_KEY=frame-rate-local-only.
 * JOBS=3 bun scripts/round-frames.ts observations.ndjson [game ids...] resumes completed pairs.
 * Browser traffic is local only. Input probes exercise controls, not a solution to each round.
 */
import { ACTIVE_PUZZLE_TYPES, puzzleName, puzzleTimeLimitMs } from "../src/lib/duel/catalogue";
import { dealOne } from "../src/lib/duel/generate.server";
import { withSeededRandom } from "../src/lib/duel/random";
import { splitPuzzle } from "../src/lib/duel/secrets";
import { sealDeal } from "../src/lib/duel/practiceSeal.server";
import { chromium } from "playwright";
import { appendFileSync, readFileSync, existsSync } from "node:fs";
let nodeId = 1000;
/** A plain value in the server functions' wire form (Seroval's JSON). */
function wire(v: unknown): unknown {
  if (v === null || v === undefined) return { t: 2, s: v === null ? 0 : 1 };
  if (typeof v === "boolean") return { t: 2, s: v ? 2 : 3 };
  if (typeof v === "number") return { t: 0, s: v };
  if (typeof v === "string")
    return { t: 1, s: JSON.stringify(v).slice(1, -1).replace(/</g, "\\x3C") };
  if (Array.isArray(v)) return { t: 9, i: nodeId++, a: v.map(wire), o: 0 };
  const entries = Object.entries(v as object).filter(([, x]) => x !== undefined);
  return {
    t: 10,
    i: nodeId++,
    p: { k: entries.map(([k]) => k), v: entries.map(([, x]) => wire(x)) },
    o: 0,
  };
}

const [out, ...only] = process.argv.slice(2);
const origin = "http://127.0.0.1:5310";
process.env.PRACTICE_SEAL_KEY = "frame-rate-local-only";
const completed = new Set(
  (existsSync(out) ? readFileSync(out, "utf8") : "")
    .trim()
    .split("\n")
    .filter(Boolean)
    .map((s) => {
      const r = JSON.parse(s);
      return r.id + r.rate;
    }),
);
const queue = ACTIVE_PUZZLE_TYPES.filter((id) => !only.length || only.includes(id))
  .flatMap((id) => [4, 6].map((rate) => ({ id, rate })))
  .filter(({ id, rate }) => !completed.has(id + rate));
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--disable-gpu", "--enable-precise-memory-info"],
});
async function worker() {
  while (queue.length) {
    const { id, rate } = queue.shift()!;
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
      serviceWorkers: "block",
    });
    try {
      const puzzle = withSeededRandom(20270102, () => dealOne(id, { bankSeed: 20270102 }));
      const { pub, priv } = splitPuzzle(puzzle);
      const sealed = await sealDeal(pub as typeof puzzle, priv as Record<string, unknown>, {
        __dealtAt: Date.now(),
      });
      const body = JSON.stringify(
        wire({ result: { puzzle: pub, sealed }, error: undefined, context: {} }),
      );
      await page.route("**/*", (r) => {
        const req = r.request();
        if (!req.url().startsWith(origin + "/")) return r.abort();
        if (
          req.url().includes("/_serverFn/") &&
          /"k":\["type","example"/.test(req.postData() ?? "")
        )
          return r.fulfill({
            contentType: "application/json",
            headers: { "x-tss-serialized": "true" },
            body,
          });
        return r.continue();
      });
      const cdp = await page.context().newCDPSession(page);
      await page.addInitScript(() => {
        localStorage.setItem(
          "duelz-terms:v1",
          JSON.stringify({ version: 1, agreedAt: "2026-10-20T12:00:00.000Z" }),
        );
        localStorage.setItem("duelz-first-game:v1", "1");
        const w = window as any;
        const heap = () => (performance as any).memory.usedJSHeapSize;
        const gaps: number[] = [],
          taps: number[] = [];
        let start = 0,
          last = 0,
          play = 0,
          initial = 0,
          tasks = 0;
        new PerformanceObserver((list) => {
          for (const e of list.getEntries()) if (start && e.startTime >= start) tasks++;
        }).observe({ type: "longtask" });
        new PerformanceObserver((list) => {
          for (const e of list.getEntries())
            if (play && e.startTime >= play && e.name === "pointerdown") taps.push(e.duration);
        }).observe({ type: "event", durationThreshold: 16 } as any);
        function step(t: number) {
          if (!start && document.querySelector(".intro-count")) {
            start = t;
            initial = heap();
          }
          if (start) {
            if (last) gaps.push(t - last);
            last = t;
            if (
              !play &&
              document.querySelector("[data-round-layout] [data-game-stage]") &&
              !document.querySelector(".intro-count,[data-start-hold]")
            )
              w.play = play = t;
            if (
              play &&
              document.querySelector(
                "[data-board-held],[data-round-end-box],[data-practice-scoring]",
              )
            ) {
              const ms = t - start,
                n = gaps.length;
              gaps.sort((a, b) => a - b);
              w.result = {
                ms,
                playing: t - play,
                n,
                mean: ms / n,
                p95: gaps[Math.floor(n * 0.95)],
                worst: gaps[n - 1],
                drops: gaps.reduce((a, b) => a + Math.max(0, Math.round(b * 0.06) - 1), 0),
                tasks,
                heap: (heap() - initial) / 1048576,
                taps,
                level: document.documentElement.dataset.reducedEffects || 0,
              };
              return;
            }
          }
          requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
      });
      await cdp.send("Emulation.setCPUThrottlingRate", { rate });
      page.on("pageerror", (e) => console.error(id, e.message.slice(0, 180)));
      await page.goto(origin + "/practice?game=" + id + "&quick=1", {
        waitUntil: "domcontentloaded",
        timeout: 60000,
      });
      await page.waitForFunction(() => (window as any).play, null, {
        timeout: 60000,
        polling: 250,
      });
      console.error(id, rate, "playing", puzzleTimeLimitMs(puzzle));
      const taps = async () => {
        for (let i = 0; i < 100; i++) {
          await page.waitForTimeout(i ? 3000 : 600);
          const xy = await page.evaluate((i) => {
            const stage = document.querySelector("[data-round-layout] [data-game-stage]");
            if (!stage || (window as any).result) return;
            const controls = [
              ...stage.querySelectorAll("button:enabled,[role=button],canvas"),
            ].filter(
              (e) =>
                e.clientWidth > 12 &&
                e.clientHeight > 12 &&
                !e.matches("[data-arena-scene],[data-arena-ambient]"),
            );
            const el =
              controls[(i * 7 + Math.floor(controls.length / 2)) % controls.length] || stage;
            const r = el.getBoundingClientRect();
            return [Math.round(r.x + r.width * 0.5), Math.round(r.y + r.height * 0.5)];
          }, i);
          if (!xy) return;
          if (xy[0] < 0 || xy[0] >= 390 || xy[1] < 0 || xy[1] >= 844) continue;
          await page.touchscreen.tap(xy[0], xy[1]);
        }
      };
      void taps().catch(() => {});
      await page.waitForFunction(() => (window as any).result, null, {
        timeout: Math.max(180000, puzzleTimeLimitMs(puzzle) + 90000),
        polling: 500,
      });
      const row = {
        id,
        name: puzzleName(id),
        rate,
        ...(await page.evaluate(() => (window as any).result)),
      };
      console.log(JSON.stringify(row));
      appendFileSync(out, JSON.stringify(row) + "\n");
    } catch (e) {
      console.error(
        id,
        rate,
        String(e).slice(0, 500),
        await page
          .locator("body")
          .innerText({ timeout: 1500 })
          .catch(() => ""),
      );
    } finally {
      await page.close();
    }
  }
}
await Promise.all(Array.from({ length: Number(process.env.JOBS || 2) }, worker));
await browser.close();
