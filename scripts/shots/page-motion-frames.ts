/**
 * Page motion's frames on a slow phone (26 Dec 2026; a tool, not a check): the real app's page changes at 390×844 with the
 * main thread slowed, and for each the time from the tap to the first frame of the new page, how long the move took, and
 * how many of its 60 a second were never drawn (the gaps between the frames Chromium drew, from its own trace).
 *
 *   bun scripts/shots/page-motion-frames.ts --origin=http://127.0.0.1:4173 [--slow=4] [--times=5] [--out=<file.json>]
 *
 * Run it on a production build (NITRO_PRESET=node-server bunx vite build; PORT=4173 node .output/server/index.mjs). Chromium
 * draws in software here, so read the numbers against another build's, not as a phone's own.
 */
import { existsSync, writeFileSync } from "node:fs";
import { chromium, type CDPSession, type Page } from "playwright";

import { ONBOARDING_KEY } from "../../src/lib/onboarding";

const arg = (name: string) =>
  process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const ORIGIN = arg("origin") ?? "http://127.0.0.1:4173";
const SLOW = Number(arg("slow") ?? 4);
const FRAME = 1000 / 60;
const TIMES = Number(arg("times") ?? 5);
const CHROMIUM = [
  process.env["PLAYWRIGHT_CHROMIUM"],
  "/opt/pw-browsers/chromium",
  "/usr/bin/chromium",
].find((p): p is string => Boolean(p && existsSync(p)))!;

interface TraceEvent {
  name: string;
  ts: number;
}
const browser = await chromium.launch({
  executablePath: CHROMIUM,
  args: ["--no-sandbox", "--disable-blink-features=AutomationControlled"],
});
const context = await browser.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
});
await context.addInitScript((key) => {
  (window as unknown as Record<string, unknown>)["__DUELZ_ALLOW_SPLASH__"] = false;
  (window as unknown as Record<string, unknown>)["__DUELZ_SHOP_TAB__"] = true;
  localStorage.setItem("duelz-terms:v1", JSON.stringify({ at: "2026-11-01" }));
  localStorage.setItem(key, "1");
}, ONBOARDING_KEY);
const page = await context.newPage();
const cdp = await context.newCDPSession(page);

const tab = (id: string) => (p: Page) =>
  p.locator(`[data-app-tabbar] [data-tab='${id}']`).first().tap();
const back = (p: Page) => p.evaluate(() => history.back());
const STEPS: [string, string, (p: Page) => Promise<unknown>][] = [
  ["tab-games", "Home to Games", tab("practice")],
  ["tab-compete", "Games to Compete", tab("tournaments")],
  ["tab-you", "Compete to You", tab("you")],
  ["up", "You to Settings", (p) => p.getByRole("button", { name: "Settings" }).first().tap()],
  [
    "down",
    "Settings back to You",
    (p) => p.getByRole("button", { name: "Back", exact: true }).first().tap(),
  ],
  ["tab-home", "You to Home", tab("play")],
  ["push", "Home to Rooms", (p) => p.getByRole("button", { name: "Create" }).first().tap()],
  ["pop", "Rooms back to Home", back],
];

/** One page change under a trace. */
async function measure(session: CDPSession, act: (p: Page) => Promise<unknown>) {
  const events: TraceEvent[] = [];
  const collect = (e: { value: unknown[] }) => events.push(...(e.value as TraceEvent[]));
  session.on("Tracing.dataCollected", collect);
  await session.send("Tracing.start", {
    transferMode: "ReportEvents",
    traceConfig: { includedCategories: ["viz", "blink.user_timing"] },
  } as never);
  await page.evaluate(() => {
    const w = window as unknown as Record<string, unknown>;
    w["__first"] = w["__over"] = w["__tap"] = null;
    const was = document.querySelector("[data-shell-column]")?.firstElementChild ?? null;
    const tapped = () => {
      performance.mark("pm-tap");
      w["__tap"] = performance.now();
      const look = () => {
        const now = document.querySelector("[data-shell-column]")?.firstElementChild ?? null;
        if (now === was) return requestAnimationFrame(look);
        // The next frame's start: this one, with the new page in it, has been drawn.
        requestAnimationFrame(() => {
          performance.mark("pm-first");
          w["__first"] = performance.now();
          const running = () =>
            document
              .getAnimations()
              .filter(
                (a) =>
                  /^(motion-|moment-fade)/.test((a as CSSAnimation).animationName ?? "") &&
                  a.playState === "running",
              );
          // The first animation may start a frame or two after the page does.
          let seen = false;
          const rest = () => {
            if (running().length) seen = true;
            if (running().length || (!seen && performance.now() - (w["__first"] as number) < 150))
              return requestAnimationFrame(rest);
            performance.mark("pm-over");
            w["__over"] = performance.now();
          };
          rest();
        });
      };
      requestAnimationFrame(look);
    };
    for (const type of ["click", "popstate"])
      window.addEventListener(type, () => w["__tap"] === null && tapped(), { capture: true });
  });
  await act(page);
  await page.waitForFunction(
    () => (window as unknown as Record<string, unknown>)["__over"] !== null,
    undefined,
    { timeout: 15_000 },
  );
  await page.waitForTimeout(120);
  const times = await page.evaluate(() => {
    const w = window as unknown as Record<string, number>;
    return { first: w["__first"]! - w["__tap"]!, move: w["__over"]! - w["__first"]! };
  });
  const done = new Promise((r) => session.once("Tracing.tracingComplete", r));
  await session.send("Tracing.end");
  await done;
  session.off("Tracing.dataCollected", collect);
  const at = (name: string) => events.find((e) => e.name === name)?.ts ?? 0;
  const [from, to] = [at("pm-first"), at("pm-over")];
  const drawn = events
    .filter((e) => e.name === "DirectRenderer::DrawFrame" && e.ts >= from && e.ts <= to)
    .map((e) => e.ts / 1000)
    .sort((x, y) => x - y);
  if (drawn.length < 2) throw new Error("the trace holds no drawn frames");
  const gaps = drawn.slice(1).map((ts, i) => ts - drawn[i]!);
  const missed = gaps.reduce((n, gap) => n + Math.max(0, Math.round(gap / FRAME) - 1), 0);
  return {
    ...times,
    frames: Math.round((drawn.at(-1)! - drawn[0]!) / FRAME),
    missed,
    longest: Math.max(...gaps),
  };
}

await page.goto(`${ORIGIN}/`, { waitUntil: "load" });
await page.locator("[data-app-tabbar]").waitFor();
// Every page's code first, so a time is the page change's own.
await page.waitForTimeout(6000);
await cdp.send("Emulation.setCPUThrottlingRate", { rate: SLOW });
type Row = Awaited<ReturnType<typeof measure>>;
const all: Record<string, Row[]> = {};
for (let i = 0; i <= TIMES; i++)
  for (const [id, , act] of STEPS) {
    const row = await measure(cdp, act);
    if (i) (all[id] ??= []).push(row); // the first round warms every page
    await page.waitForTimeout(500);
  }
const mid = (list: number[]) => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)]!;
const table = STEPS.map(([id, label]) => {
  const rows = all[id]!;
  return {
    id,
    label,
    firstMs: Math.round(mid(rows.map((r) => r.first))),
    moveMs: Math.round(mid(rows.map((r) => r.move))),
    frames: rows.reduce((n, r) => n + r.frames, 0),
    missed: rows.reduce((n, r) => n + r.missed, 0),
    longestMs: Math.round(Math.max(...rows.map((r) => r.longest))),
  };
});
for (const r of table)
  console.log(
    `${r.label.padEnd(24)} new page after ${String(r.firstMs).padStart(4)} ms, move ${String(r.moveMs).padStart(4)} ms, frames dropped ${r.missed} of ${r.frames}, longest gap ${r.longestMs} ms`,
  );
if (arg("out"))
  writeFileSync(arg("out")!, JSON.stringify({ slow: SLOW, times: TIMES, rows: table }, null, 1));
await browser.close();
