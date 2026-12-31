/**
 * On the disposable local production build. Pass the two ports separated
 * by a comma for interleaved trials. This does not modify recorded deals.
 *
 * bun scripts/audit/perfect/performance.ts fragile --ports=5399,5398 --out=.shots/timing
 */
import { chromium, type Browser } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { watchPlay, describeTrace } from "./frames";
import { startWork } from "./work";

const argv = process.argv.slice(2);
const option = (key: string, fallback: string) =>
  argv.find((a) => a.startsWith("--" + key + "="))?.split("=")[1] ?? fallback;
const ports = option("ports", "5399").split(",");
const games = argv.filter((a) => !a.startsWith("--"));
const dimensions = option("widths", "390,1440").split(",").map(Number);
const reps = Number(option("runs", "3"));
const dir = option("out", ".shots/timing");
const rate = Number(option("rate", "1"));
const count = Number(option("taps", "10"));
const counter = option("counter", "");
type Probe = Window & {
  __arcadeProbe?: (state: Record<string, unknown>) => void;
  contactsApplied?: { at: number; count: number }[];
};
const level = option("level", "normal");
const duration = Number(option("ms", "6000"));
const warm = Number(option("warm", "0"));
const heights: Record<number, number> = { 375: 667, 390: 844, 1280: 800, 1440: 900, 1920: 1080 };
if (
  !games.length ||
  !ports.every((p) => /^\d{4,5}$/.test(p)) ||
  !dimensions.every((w) => heights[w])
)
  throw Error("Pass a game, local ports and supported sizes");
mkdirSync(dir, { recursive: true });

async function run(browser: Browser, game: string, port: string, width: number, rep: number) {
  const desktop = width > 800;
  const suffix = [game, level, width, port, rep].join("-");
  const prefix = join(dir, suffix);
  const context = await browser.newContext({
    viewport: { width, height: heights[width]! },
    deviceScaleFactor: 1,
    isMobile: !desktop,
    hasTouch: !desktop,
    serviceWorkers: "block",
  });
  const errors: string[] = [];
  try {
    await context.addInitScript(watchPlay);
    // On games with a cumulative counter (e.g. Bonk --counter=taps), also
    // observe the first simulation frame reporting each contact. The probe
    // only reads the state. Blank taps count if the game processed them.
    if (counter)
      await context.addInitScript((key) => {
        const w = window as Probe;
        const changes: { at: number; count: number }[] = [];
        w.contactsApplied = changes;
        w.__arcadeProbe = (state) => {
          const n = state[key];
          if (typeof n === "number" && n !== changes.at(-1)?.count)
            changes.push({ at: performance.now(), count: n });
        };
      }, counter);
    await context.addInitScript((lv) => {
      if (location.protocol === "http:")
        localStorage.setItem("duelz-levels:v1", JSON.stringify({ catalogue: lv, games: {} }));
    }, level);
    const page = await context.newPage();
    page.on("pageerror", (e) => errors.push(e.message));
    const c = await context.newCDPSession(page);
    if (rate !== 1) await c.send("Emulation.setCPUThrottlingRate", { rate });
    await page.goto("http://127.0.0.1:" + port + "/practice?page=" + game, {
      waitUntil: "domcontentloaded",
      timeout: 90000,
    });
    const play = page.locator("[data-game-page-play]").first();
    await play.waitFor({ timeout: 60000 });
    await page.evaluate(() => document.fonts.ready.then(() => true));
    await page.waitForTimeout(450);
    const measure = argv.includes("--work");
    const started = measure ? await startWork(c) : null;
    if (desktop) await play.click();
    else await play.tap();
    await page.waitForFunction(() => window.playTrace.go !== 0, null, { timeout: 30000 });
    const opening = await started?.();
    const stage = page.locator("[data-game-stage]").first();
    const field = stage.locator("[data-game-arena]").first();
    // Several non-arcade games lay out their controls directly in the stage.
    const target = argv.includes("--all-stages") && !(await field.isVisible()) ? stage : field;
    const box = await target.boundingBox({ timeout: 4000 });
    if (!box) throw Error("Missing arena");
    // A repeatable spread of contacts in the interior. Measure event delivery,
    // not points or correctness. Individual game drivers exercise legal moves.
    const pts = [
      [0.5, 0.8],
      [0.33, 0.54],
      [0.69, 0.48],
      [0.38, 0.79],
      [0.15, 0.52],
      [0.81, 0.27],
      [0.52, 0.55],
      [0.61, 0.71],
      [0.75, 0.44],
      [0.31, 0.36],
    ];
    // Optional second study. Keep all start and play timings intact, even
    // when waiting a little longer to sample a settled game's thread costs.
    if (warm) await page.waitForTimeout(warm);
    const stop = measure ? await startWork(c) : null;
    const start = Date.now();
    for (let i = 0; i < count; i++) {
      const [x, y] = pts[i % pts.length]!;
      await page.waitForTimeout(
        Math.max(0, start + ((i + 1) * duration) / (count + 1) - Date.now()),
      );
      const target = { x: box.x + box.width * x!, y: box.y + box.height * y! };
      if (desktop) await page.mouse.click(target.x, target.y);
      else await page.touchscreen.tap(target.x, target.y);
    }
    await page.waitForTimeout(Math.max(0, start + duration - Date.now()));
    const work = await stop?.();
    const out = await page.evaluate(() => {
      const t = window.playTrace;
      t.stopped = true;
      const resources = performance.getEntriesByType("resource") as PerformanceResourceTiming[];
      return {
        t,
        changes: (window as Probe).contactsApplied,
        requests: resources
          .filter(
            (r) =>
              (r.startTime >= t.pressed && r.startTime < t.go) ||
              (r.initiatorType === "img" && r.startTime < t.pressed),
          )
          .map((r) => ({
            name: r.name.includes("_serverFn")
              ? "rpc"
              : r.name.split("?")[0]!.split("/").pop()?.slice(0, 64),
            from: Math.round(r.startTime - t.pressed),
            ms: Math.round(r.duration),
            bytes: r.transferSize,
          })),
      };
    });
    const summary = describeTrace(out.t);
    const taps = out.t.taps.filter((t) => t.onStage);
    const applied = out.changes?.at(-1)?.count;
    // A missing counter increment would make subsequent matches ambiguous.
    const applicationMs =
      applied === count && taps.length === count
        ? taps.map((tap, i) => {
            const seen = out.changes?.find((x) => x.count >= i + 1);
            if (!seen || seen.at < tap.at) throw Error("Inconsistent simulation counter");
            return Math.round((seen.at - tap.at + tap.delay) * 10) / 10;
          })
        : undefined;
    const score = {
      game,
      level,
      port,
      width,
      rep,
      rate,
      box,
      ...summary,
      opening,
      work,
      applied,
      applicationMs,
      errors,
    };
    writeFileSync(prefix + ".json", JSON.stringify({ ...score, ...out }));
    if (rep === 1 && !argv.includes("--no-shots")) await page.screenshot({ path: prefix + ".png" });
    console.log(
      suffix,
      JSON.stringify([
        score.toStage,
        score.toPlay,
        score.empty,
        score.startFrames?.max,
        score.playFrames?.mean,
        score.playFrames?.p95,
        score.playFrames?.max,
        score.routed,
        score.input?.p95,
        score.nextFrame?.p95,
        errors,
      ]),
    );
    if (errors.length) process.exitCode = 1;
  } finally {
    await context.close();
  }
}
const browser = await chromium.launch({
  executablePath: process.env.PLAYWRIGHT_CHROMIUM ?? "/usr/bin/chromium",
});
try {
  for (const game of games)
    for (const width of dimensions)
      for (let rep = 1; rep <= reps; rep++)
        for (const port of rep % 2 ? [...ports] : [...ports].reverse()) {
          try {
            await run(browser, game, port, width, rep);
          } catch (e) {
            console.error("Fail", game, port, width, rep, e);
            process.exitCode = 1;
          }
        }
} finally {
  await browser.close();
}
