/**
 * TODAY for the Joulz games gallery (docs/mockups/joulz-games-gallery/storm/): a copy of scripts/shots/storm-shots.ts
 * that drives the real Stage on Playwright's fake clock, so each frame lands on an exact sim tick. Moments: the start,
 * a lane warning, a lane strike (a close call), a closing ring, STORM 5's twin lanes, the oracle outlasting the storm
 * (WIN), a weak bot struck down (LOSS), and the two reveals.
 *
 *   bun scripts/joulz-gallery/storm-today.ts [--out=<dir>]
 *
 * Original header follows.
 * The Storm's screenshots (a tool, not a check; docs/arcade-standard/storm.md): mounts the real Stage from
 * src/puzzles/storm.tsx with the app's CSS (scripts/shots/storm-harness.tsx) in headless Chromium through a Vite dev
 * server, plays it for real and saves frames at 375×667 and 390×844 (device scale 2):
 *
 *  - `storm-<size>.png`: a drag (real pointer events, the relative drag), then the oracle's log fed tick by tick through
 *    the dev-only audit hook (src/lib/arcade/auditInput.ts, as the screenshot audit does), about 24 s into the storm;
 *  - `storm-<size>-end.png`: a weak bot's run until the storm strikes it down;
 *  - `storm-<size>-reveal-struck.png`: that run's reveal; `storm-<size>-reveal.png`: a near-perfect bot's run's reveal
 *    (hits, close calls, gold taken and missed); `storm-intro.png`: the intro still.
 *
 *   bun scripts/shots/storm-shots.ts [--out=screenshots/joulz-games-dec-2026] [--at=24]
 */
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { Plugin } from "vite";
import { stormOracleEvents, stormEncodeAndReplay } from "../storm-oracle";
import { stormGameFor } from "../../src/lib/arcade/storm";
import { stormBotEvents } from "../storm-bots";
import { STORM_DEAL } from "../../src/lib/duel/stormDeal.server";

const arg = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const OUT = resolve(arg("out") ?? "screenshots/joulz-games-gallery/storm/today");
const AT_S = Number(arg("at") ?? 35.1);
mkdirSync(OUT, { recursive: true });

const CHROMIUM = [process.env["PLAYWRIGHT_CHROMIUM"], "/opt/pw-browsers/chromium", "/usr/bin/chromium"].find((p): p is string => Boolean(p && existsSync(p)));

/*
 * The network edge, stubbed as beat-hold-browser-check does (the stage itself needs none of it, but shared components
 * it imports reach server functions, Supabase and the router): every export defers to a no-op.
 */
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
    name: "storm-harness-page",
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
        if (!req.url?.startsWith("/storm.html")) return next();
        const html = await server.transformIndexHtml(
          req.url,
          `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"></head><body style="margin:0;background:#07070A"><div id="root"></div><script type="module" src="/scripts/shots/storm-harness.tsx"></script></body></html>`,
        );
        res.setHeader("content-type", "text/html");
        res.end(html);
      });
    },
  };
}

const { createServer } = await import("vite");
const react = (await import("@vitejs/plugin-react")).default;
const tailwind = (await import("@tailwindcss/vite")).default;
const server = await createServer({
  configFile: false,
  root: process.cwd(),
  logLevel: "error",
  plugins: [page(), react(), tailwind()],
  resolve: { alias: { "@": resolve("src") } },
  define: { __DUELZ_BUILD_ID__: JSON.stringify("storm-shots") },
  server: { host: "127.0.0.1", port: 6100 + (process.pid % 800), strictPort: true, hmr: false },
  optimizeDeps: { entries: ["scripts/shots/storm-harness.tsx"] },
  cacheDir: "node_modules/.vite-storm-shots",
});
await server.listen();
const address = server.httpServer!.address();
const origin = `http://127.0.0.1:${typeof address === "object" && address ? address.port : 6100 + (process.pid % 800)}`;
console.log(`dev server ${origin}`);


const seed = STORM_DEAL[3]!;
const puzzle = { type: "storm", seed, stormRev: 1 };
const oracle = stormOracleEvents(seed, "normal").events;
const weakSeed = STORM_DEAL[5]!;
const weak = stormBotEvents(weakSeed, "normal", "weak").events;
const weakRun = stormEncodeAndReplay(weakSeed, weak, "normal");
console.log(`weak run: struck down at tick ${weakRun.result.survived}`);
// The reveal (as storm-shots.ts): a near-perfect bot's run with hits, close calls and gold missed.
const tries = STORM_DEAL.slice(0, 30).map((s) => ({ seed: s, ...stormEncodeAndReplay(s, stormBotEvents(s, "normal", "near").events, "normal") }));
const pick =
  tries.find((t) => t.result.outlasted && t.result.hits >= 1 && t.result.closes >= 3 && t.result.cells < 20) ??
  tries.find((t) => t.result.hits >= 1 && t.result.closes >= 3 && t.result.cells >= 8) ??
  tries[0]!;
// The WIN reveal: the oracle's outlasted run.
const oracleRun = stormEncodeAndReplay(seed, oracle, "normal");
void stormGameFor;

/** Moments on the oracle's run of STORM_DEAL[3] (ticks found by replaying the plan: lanes 635→717, closing ring
 * 1173→1235, twin lanes 4742→4802→4852). */
const MOMENTS: [string, number][] = [
  ["start", 150],
  ["lane-warning", 690],
  ["strike", 720],
  ["closing-ring", 1290],
  ["storm5", 4812],
  ["win", 5400 + 20],
];
const TICK_MS = 1000 / 60;
void TICK_MS;
const { chromium } = await import("playwright");
const browser = await chromium.launch({ ...(CHROMIUM ? { executablePath: CHROMIUM } : {}), args: ["--no-proxy-server"] });
const sizes = [[375, 667], [390, 844]] as const;

async function open(width: number, height: number, harness: Record<string, unknown>, audit?: unknown, clock = false) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, hasTouch: false });
  const p = await ctx.newPage();
  if (clock) await p.clock.install({ time: 1_700_000_000_000 });
  p.on("pageerror", (e) => console.log(`page error: ${String(e)}`));
  await p.addInitScript(([h, a]) => {
    (window as unknown as Record<string, unknown>)["__storm"] = h;
    if (a) (window as unknown as Record<string, unknown>)["__DUELZ_AUDIT_INPUT__"] = { events: a };
  }, [harness, audit ?? null] as const);
  await p.goto(`${origin}/storm.html`, { timeout: 300_000, waitUntil: "domcontentloaded" });
  if (clock) {
    for (let i = 0; i < 600; i++) {
      await p.clock.runFor(50);
      if (await p.locator("canvas").count()) break;
      await p.waitForTimeout(50);
    }
  }
  await p.waitForSelector("#root *", { timeout: 180_000 });
  return { ctx, p };
}

for (const [w, h] of sizes) {
  {
    const { ctx, p } = await open(w, h, { mode: "stage", puzzle }, oracle, true);
    await p.waitForSelector("canvas", { timeout: 60_000 });
    await p.clock.runFor(100);
    let ms = 0;
    for (const [name, tick] of MOMENTS) {
      // The stage runs a little ahead of the fake clock (its first frames and rAF's 16 ms steps; measured from the HUD).
      const want = Math.max(0, Math.round(((tick / 60 - 0.37) / 1.0115) * 1000));
      while (ms < want) { const step = Math.min(1000, want - ms); await p.clock.runFor(step); ms += step; }
      await p.waitForTimeout(150);
      await p.screenshot({ path: `${OUT}/storm-${name}-${w}x${h}.png` });
      console.log(`${w}x${h} ${name}`);
    }
    await ctx.close();
  }
  {
    const { ctx, p } = await open(w, h, { mode: "stage", puzzle: { ...puzzle, seed: weakSeed } }, weak, true);
    await p.waitForSelector("canvas", { timeout: 60_000 });
    await p.clock.runFor(100);
    const want = Math.round((((weakRun.result.survived + 20) / 60 - 0.37) / 1.0115) * 1000);
    for (let ms = 0; ms < want; ms += 1000) await p.clock.runFor(Math.min(1000, want - ms));
    await p.waitForTimeout(150);
    await p.screenshot({ path: `${OUT}/storm-loss-${w}x${h}.png` });
    await ctx.close();
  }
  for (const [name, run] of [["reveal-win", { seed, raw: oracleRun.raw }], ["reveal", { seed: pick.seed, raw: pick.raw }], ["reveal-loss", { seed: weakSeed, raw: weakRun.raw }]] as const) {
    const r = await open(w, h, { mode: "reveal", puzzle: { ...puzzle, seed: run.seed }, answer: run.raw });
    await r.p.waitForTimeout(800);
    await r.p.screenshot({ path: `${OUT}/storm-${name}-${w}x${h}.png` });
    await r.ctx.close();
  }
}
await browser.close();
await server.close();
console.log(`saved to ${OUT}`);
process.exit(0);
