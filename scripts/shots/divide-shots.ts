/**
 * The Divide's screenshots (a tool, not a check; docs/arcade-standard/divide.md): mounts the real Stage from
 * src/puzzles/divide.tsx with the app's CSS (scripts/shots/divide-harness.tsx) in headless Chromium through a Vite dev
 * server on Playwright's fake clock, and saves the signed round-4 mockup's moments (gallery #752, games/divide.md) at
 * 375×667 and 390×844 (device scale 2), each on an exact sim tick (the harness reads the stage's run clock):
 *
 *  - `start`: Normal, before the first swipe; `easy`, `normal`, `hard`, `expert`: each level's start;
 *  - a strong player's run of a dealt Normal seed: `play-a` (a claim front halfway across a ×2 loop), `play-b` (out on
 *    the wire with a near miss, the chain window running), `win` (the card, on the presentation clock after the end);
 *  - a run that loses its third life: `loss` (the card);
 *  - `reveal` (the strong run's board, every loop numbered) and the intro still (`intro`).
 *
 * Files: `divide-<moment>-<w>x<h>.png`.
 *
 * With --3d the stage draws its 3D view (src/lib/three/games/divide3d.ts, the full tier even on software GL) and the files
 * are `divide-3d-<moment>-<w>x<h>.png`.
 *
 *   bun scripts/shots/divide-shots.ts [--out=screenshots/joulz-games-dec-2026/divide] [--only=start,play-a] [--3d]
 */
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { Plugin } from "vite";
import type { ArcadeInputEvent } from "../../src/lib/arcade/engine";
import type { Level } from "../../src/lib/levels/levels";
import { DIVIDE_REV_DEEP, divideInit, divideStep, DIVIDE_INPUT, DIVIDE_UP, type DivideState } from "../../src/lib/arcade/divide";
import { DIVIDE_SWEEP_TICKS } from "../../src/lib/arcade/divide.renderer";
import { replayDivideRun } from "../../src/lib/duel/divide";
import { DIVIDE_DEALS } from "../../src/lib/duel/divideDeal.server";
import { divideAnswerFor, dividePlay } from "../divide-oracle";

const arg = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const OUT = resolve(arg("out") ?? "screenshots/joulz-games-dec-2026/divide");
mkdirSync(OUT, { recursive: true });

const CHROMIUM = [process.env["PLAYWRIGHT_CHROMIUM"], "/opt/pw-browsers/chromium", "/usr/bin/chromium"].find((p): p is string => Boolean(p && existsSync(p)));

/* The network edge, stubbed as the Storm's tool does (the stage needs none of it). */
const STUBBED = [/\/src\/lib\/.*\.functions\.ts$/, /\/src\/lib\/duel\/api\.ts$/, /\/src\/lib\/duel\/useDuel\.ts$/, /\/src\/lib\/duel\/useRoomChat\.ts$/, /\/src\/integrations\/supabase\/client\.ts$/];
const ROUTER_STUB = `
export const createFileRoute = () => (options) => ({ options, useParams: () => ({}), useSearch: () => ({}) });
export const useNavigate = () => () => undefined;
export const useRouter = () => ({ navigate: () => undefined, invalidate: () => undefined });
export const useRouterState = () => ({ location: { pathname: "/" } });
export const useLocation = () => ({ pathname: "/" });
export const Link = ({ children }) => children;
`;
const START_STUB = `
const builder = () => new Proxy(() => undefined, { get: () => builder, apply: () => builder() });
export const createServerFn = builder;
export const createMiddleware = builder;
export const createIsomorphicFn = builder;
export const createServerOnlyFn = builder;
export const createClientOnlyFn = builder;
export const useServerFn = (fn) => fn;
`;
function stubSource(file: string): string {
  const text = readFileSync(file, "utf8");
  const names = new Set<string>();
  const lines: string[] = [];
  for (const m of text.matchAll(/^export\s+(?:async\s+)?(function|const|let|class)\s+(\w+)/gm)) {
    const [, kind, name] = m as unknown as [string, string, string];
    if (names.has(name)) continue;
    names.add(name);
    if (kind === "class") lines.push(`export class ${name} extends Error {}`);
    else if (name === "supabase") lines.push(`export const supabase = new Proxy({}, { get: () => () => undefined });`);
    else lines.push(`export function ${name}() { return undefined; }`);
  }
  return lines.join("\n");
}

function page(): Plugin {
  return {
    name: "divide-harness-page",
    enforce: "pre",
    async resolveId(source, importer) {
      if (source === "@tanstack/react-router") return "\0stub-router";
      if (source === "@tanstack/react-start") return "\0stub-start";
      if (source.startsWith("\0")) return null;
      const resolved = await this.resolve(source, importer, { skipSelf: true });
      if (resolved && STUBBED.some((re) => re.test(resolved.id.split("?")[0]!))) return `\0stub:${resolved.id.split("?")[0]}`;
      return null;
    },
    load(id) {
      if (id === "\0stub-router") return ROUTER_STUB;
      if (id === "\0stub-start") return START_STUB;
      if (id.startsWith("\0stub:")) return stubSource(id.slice("\0stub:".length));
      return null;
    },
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url?.startsWith("/divide.html")) return next();
        const html = await server.transformIndexHtml(
          req.url,
          `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"></head><body style="margin:0;background:#06080F"><div id="root"></div><script type="module" src="/scripts/shots/divide-harness.tsx"></script></body></html>`,
        );
        res.setHeader("content-type", "text/html");
        res.end(html);
      });
    },
  };
}

/** Steps a run's events through the sim, calling `see` on every state. */
function walk(seed: number, level: Level, events: readonly ArcadeInputEvent[], see: (s: DivideState) => void): DivideState {
  const byTick = new Map(events.map((e) => [e.t, e]));
  let s = divideInit(seed, level, DIVIDE_REV_DEEP);
  while (!s.ended) {
    s = divideStep(s, byTick.get(s.tick + 1) ?? null);
    see(s);
  }
  return s;
}

const ONLY = (arg("only") ?? "").split(",").filter(Boolean);
const THREE = process.argv.includes("--3d");
const PREFIX = THREE ? "divide-3d" : "divide";
const want = (name: string) => ONLY.length === 0 || ONLY.includes(name);

/** A strong player's policy (the bots' Great band, loops held to about a quarter of the field), so a loop the size of the
 * mockup's closes in the chain window. */
const STRONG = { foresight: 120, jitter: 6, top: 6, maxWait: 144, maxDepth: 10, maxGain: 180, chainAware: true } as const;
/** Searches the dealt Normal seeds for a run that `pick` accepts. */
function findRun(pick: (sd: number, events: ArcadeInputEvent[]) => Record<string, number> | null): { seed: number; events: ArcadeInputEvent[]; at: Record<string, number> } {
  for (const sd of DIVIDE_DEALS.normal.slice(0, 60)) {
    for (let i = 0; i < 3; i++) {
      const p = dividePlay(sd, "normal", { ...STRONG, rng: sd ^ (i * 0x9e3779b1), rev: DIVIDE_REV_DEEP });
      const at = pick(sd, p.events);
      if (at) return { seed: sd, events: p.events, at };
    }
  }
  throw new Error("no dealt Normal run fits");
}
// Play 1 (a ×2 loop of 85–185 cells, the front 45 % across), play 2 (out on the wire early in the run, a third of the
// field or less claimed, chain running, a near miss) and the win, from one run.
const main = findRun((sd, events) => {
  let a = 0;
  let b = 0;
  let held = false;
  const end = walk(sd, "normal", events, (s) => {
    const c5 = s.pops.find((q) => q.t === s.tick && q.k === 5 && q.v === 2);
    if (!a && c5 && s.claim && s.claim.cells.length >= 85 && s.claim.cells.length <= 185 && s.land < 370) a = s.tick + Math.round(DIVIDE_SWEEP_TICKS * 0.45);
    const n3 = s.pops.find((q) => q.t === s.tick && q.k === 3);
    // A candidate holds only if the wire is still out half a second later (not a loop closing on top of "Close!").
    if (b && !held && s.tick <= b + 30 && !s.trail.length) b = 0;
    if (b && s.tick > b + 30) held = true;
    if (!b && n3 && s.trail.length >= 8 && s.chain >= 1 && s.land <= 212) b = s.tick + 4;
  });
  return a && b && end.ended === 1 ? { a, b, end: end.tick } : null;
});
const seed = main.seed;
const oracle = main.events;
const playA = main.at["a"]!;
const playB = main.at["b"]!;
const endTick = main.at["end"]!;
const oracleAnswer = divideAnswerFor(seed, "normal", oracle, DIVIDE_REV_DEEP);
const oracleRun = replayDivideRun(seed, oracleAnswer, "normal", undefined, DIVIDE_REV_DEEP);
// The loss: a run that loses its third life early (a third of the field or less claimed, as the mockup's).
const lost = findRun((sd, events) => {
  const end = walk(sd, "normal", events, () => {});
  return end.ended === 2 && end.land <= 226 ? { end: 1 } : null;
});
const lossSeed = lost.seed;
const loss = lost.events;
const lossAnswer = divideAnswerFor(lossSeed, "normal", loss, DIVIDE_REV_DEEP);
const lossRun = replayDivideRun(lossSeed, lossAnswer, "normal", undefined, DIVIDE_REV_DEEP);
console.log(`main: seed ${seed}, ${oracleRun.score}, play-a ${playA}, play-b ${playB}, end ${endTick}; loss: seed ${lossSeed}, ${lossRun.score} at ${lossRun.state.tick}`);

const { createServer } = await import("vite");
const react = (await import("@vitejs/plugin-react")).default;
const tailwind = (await import("@tailwindcss/vite")).default;
const server = await createServer({
  configFile: false,
  root: process.cwd(),
  logLevel: "error",
  plugins: [page(), react(), tailwind()],
  resolve: { alias: { "@": resolve("src") } },
  define: { __DUELZ_BUILD_ID__: JSON.stringify("divide-shots") },
  server: { host: "127.0.0.1", port: 6100 + (process.pid % 800), strictPort: true, hmr: false },
  optimizeDeps: { entries: ["scripts/shots/divide-harness.tsx"] },
  cacheDir: "node_modules/.vite-divide-shots",
});
await server.listen();
const address = server.httpServer!.address();
const origin = `http://127.0.0.1:${typeof address === "object" && address ? address.port : 6100 + (process.pid % 800)}`;
console.log(`dev server ${origin}`);

const { chromium } = await import("playwright");
const browser = await chromium.launch({ ...(CHROMIUM ? { executablePath: CHROMIUM } : {}), args: ["--no-proxy-server"] });
const sizes = [
  [375, 667],
  [390, 844],
] as const;

async function open(width: number, height: number, harness: Record<string, unknown>, audit?: unknown, clock = false) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, hasTouch: false });
  const p = await ctx.newPage();
  if (clock) {
    await p.clock.install({ time: 1_700_000_000_000 });
    await p.clock.pauseAt(1_700_000_000_500);
  }
  const errors: string[] = [];
  p.on("pageerror", (e) => errors.push(String(e)));
  await p.addInitScript(
    ([h, a]) => {
      (window as unknown as Record<string, unknown>)["__divide"] = h;
      if ((h as { three?: boolean }).three) {
        (window as unknown as Record<string, unknown>)["__DUELZ_3D__"] = ["divide"];
        (window as unknown as Record<string, unknown>)["__DUELZ_3D_FULL__"] = true;
      }
      if (a) (window as unknown as Record<string, unknown>)["__DUELZ_AUDIT_INPUT__"] = { events: a };
    },
    [harness, audit ?? null] as const,
  );
  await p.goto(`${origin}/divide.html`, { timeout: 300_000, waitUntil: "domcontentloaded" });
  if (clock) {
    for (let i = 0; i < 600; i++) {
      await p.clock.runFor(50);
      if (await p.locator("canvas").count()) break;
      await p.waitForTimeout(50);
    }
  }
  await p.waitForSelector("#root *", { timeout: 180_000 });
  return { ctx, p, errors };
}

type Page = Awaited<ReturnType<typeof open>>["p"];
const tickOf = (p: Page) => p.evaluate(() => (window as unknown as { __divideTick: () => number }).__divideTick());
async function runTo(p: Page, tick: number, end = false): Promise<void> {
  for (let i = 0; i < 20_000; i++) {
    const now = await tickOf(p);
    if (now === -1 || (!end && now >= tick)) return;
    await p.clock.runFor(tick - now > 90 ? 1000 : 16);
  }
}
async function shot(p: Page, name: string, w: number, h: number) {
  await p.evaluate(() => document.fonts?.ready);
  await p.clock.runFor(32);
  await p.waitForTimeout(150);
  await p.screenshot({ path: `${OUT}/${PREFIX}-${name}-${w}x${h}.png` });
  console.log(`${w}x${h} ${name}`);
}

const stage = (p: Record<string, unknown>) => ({ mode: "stage", puzzle: p, three: THREE });
const puzzle = (sd: number, level?: Level) => ({ type: "divide", seed: sd, divideRev: 2, ...(level && level !== "normal" ? { level } : {}) });
for (const [w, h] of sizes) {
  for (const lv of ["start", "easy", "normal", "hard", "expert"] as const) {
    if (!want(lv)) continue;
    const level: Level = lv === "start" ? "normal" : lv;
    const sd = lv === "start" ? seed : DIVIDE_DEALS[level][0]!;
    // The level frames: a swipe up at 2 s, so the spark is just off the border with its wire out (as the mockup's).
    const up: ArcadeInputEvent[] = lv === "start" ? [] : [{ t: 120, k: DIVIDE_INPUT, a: DIVIDE_UP, b: 0, c: 0, d: 0 }];
    const { ctx, p, errors } = await open(w, h, stage(puzzle(sd, level)), up, true);
    await p.waitForSelector("canvas", { timeout: 60_000 });
    await runTo(p, 140);
    await shot(p, lv, w, h);
    if (errors.length) console.log(`page errors: ${errors.join(" | ")}`);
    await ctx.close();
  }
  if (want("play-a") || want("play-b") || want("win")) {
    const { ctx, p, errors } = await open(w, h, stage(puzzle(seed)), oracle, true);
    await p.waitForSelector("canvas", { timeout: 60_000 });
    for (const [name, at] of ([["play-b", playB], ["play-a", playA]] as const).slice().sort((x, y) => x[1] - y[1])) {
      await runTo(p, at);
      if (want(name)) await shot(p, name, w, h);
    }
    if (want("win")) {
      await runTo(p, endTick, true);
      await p.clock.runFor(2300);
      await shot(p, "win", w, h);
    }
    if (errors.length) console.log(`page errors: ${errors.join(" | ")}`);
    await ctx.close();
  }
  if (want("loss")) {
    const { ctx, p, errors } = await open(w, h, stage(puzzle(lossSeed)), loss, true);
    await p.waitForSelector("canvas", { timeout: 60_000 });
    await runTo(p, lossRun.state.tick, true);
    await p.clock.runFor(2000);
    await shot(p, "loss", w, h);
    if (errors.length) console.log(`page errors: ${errors.join(" | ")}`);
    await ctx.close();
  }
  if (want("reveal")) {
    const r = await open(w, h, { mode: "reveal", puzzle: puzzle(seed), answer: oracleAnswer, score: oracleRun.score, verdict: "Won" });
    await r.p.waitForTimeout(1200);
    const scroll = await r.p.evaluate(() => {
      const el = document.querySelector("[data-divide-reveal]") as HTMLElement | null;
      return el ? el.scrollHeight - el.clientHeight : -1;
    });
    if (scroll > 0) console.log(`  reveal ${w}x${h}: overflows by ${scroll} px`);
    await r.p.screenshot({ path: `${OUT}/divide-reveal-${w}x${h}.png` });
    console.log(`${w}x${h} reveal`);
    await r.ctx.close();
  }
}
if (want("intro")) {
  const { ctx, p } = await open(390, 560, { mode: "intro", puzzle: puzzle(seed) });
  await p.waitForTimeout(1000);
  await p.screenshot({ path: `${OUT}/divide-intro.png` });
  await ctx.close();
}
await browser.close();
await server.close();
console.log(`saved to ${OUT}`);
process.exit(0);
