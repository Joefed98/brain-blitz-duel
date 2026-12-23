/**
 * Circuit Duel's screenshots (a tool, not a check; docs/arcade-standard/circuit.md "Look"): mounts the real Stage from
 * src/puzzles/circuit.tsx with the app's CSS (scripts/shots/circuit-harness.tsx) in headless Chromium through a Vite dev
 * server on Playwright's paused fake clock, and saves the signed gallery's moments
 * (docs/mockups/joulz-games-gallery/circuit/) at 375×667 and 390×844, each on an exact sim tick (the harness counts the
 * stage's one read of the audit log a tick). The runs are the gallery's: Normal, deal CIRCUIT_DEALS.normal[11]:
 *
 *  - the great bot's run (still live at the buzzer): `start` (tick 120, the first source counting down), `overdrive`
 *    (tick 300, overdrive held), `live` (tick 2,400, mid play with turns), then the WIN's `win-moment`, `win-payoff`
 *    and `win-banked` on the presentation clock after the buzzer;
 *  - the average bot's run (the last spark burns out): `burnout` (the first burn-out, tick 866), then the LOSS's
 *    `loss-moment`, `loss-payoff`, `loss-banked`;
 *  - the reveals of those two runs (`reveal-win`, `reveal-loss`) and the intro still (`intro`).
 *
 * The bot's overdrive presses are made on the strip's own touch area (see the harness), and the answer the stage
 * submits is replayed and checked against the server's run of the same log (the run on screen is the run scored).
 * 390 × 844 has a 34 px stand-in for an iPhone's home-bar inset under the play column, as the gallery's phone.
 * Files: `<moment>-<w>x<h>.png`.
 *
 *   bun scripts/shots/circuit-shots.ts [--out=screenshots/joulz-games-dec-2026/circuit] [--only=start,live] [--scale=2]
 */
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { Plugin } from "vite";
import { CIRCUIT_DEALS } from "../../src/lib/duel/circuitDeal.server";
import { replayCircuitRun } from "../../src/lib/duel/circuit";
import { circuitBotEvents } from "../circuit-bots";
import { circuitRunThroughServer } from "../circuit-oracle";

const arg = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const OUT = resolve(arg("out") ?? "screenshots/joulz-games-dec-2026/circuit");
const SCALE = Number(arg("scale") ?? 2);
mkdirSync(OUT, { recursive: true });

const CHROMIUM = [process.env["PLAYWRIGHT_CHROMIUM"], "/opt/pw-browsers/chromium", "/usr/bin/chromium"].find((p): p is string => Boolean(p && existsSync(p)));

/*
 * The network edge, stubbed as storm-shots.ts does (the stage itself needs none of it, but shared components it imports
 * reach server functions, Supabase and the router): every export defers to a no-op.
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
    name: "circuit-harness-page",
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
        if (!req.url?.startsWith("/circuit.html")) return next();
        const html = await server.transformIndexHtml(
          req.url,
          `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"></head><body style="margin:0;background:#07070A"><div id="root"></div><script type="module" src="/scripts/shots/circuit-harness.tsx"></script></body></html>`,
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
const port = 6900 + (process.pid % 800);
const server = await createServer({
  configFile: false,
  root: process.cwd(),
  logLevel: "error",
  plugins: [page(), react(), tailwind()],
  resolve: { alias: { "@": resolve("src") } },
  define: { __DUELZ_BUILD_ID__: JSON.stringify("circuit-shots") },
  server: { host: "127.0.0.1", port, strictPort: true, hmr: false },
  optimizeDeps: { entries: ["scripts/shots/circuit-harness.tsx"] },
  cacheDir: "node_modules/.vite-circuit-shots",
});
await server.listen();
const address = server.httpServer!.address();
const origin = `http://127.0.0.1:${typeof address === "object" && address ? address.port : port}`;
console.log(`dev server ${origin}`);

const seed = CIRCUIT_DEALS.normal[11]!;
const puzzle = { type: "circuit", seed, circuitRev: 1 };
const great = circuitBotEvents(seed, "normal", "great");
const greatRun = circuitRunThroughServer(seed, great, "normal");
const average = circuitBotEvents(seed, "normal", "average");
const averageRun = circuitRunThroughServer(seed, average, "normal");
console.log(`seed ${seed}: great ${greatRun.result.score} (ended ${greatRun.result.state.ended}), average ${averageRun.result.score} (${averageRun.result.burns} burn-outs, ended ${averageRun.result.state.ended} at ${averageRun.result.state.endTick})`);
const ONLY = (arg("only") ?? "").split(",").filter(Boolean);
const want = (name: string) => ONLY.length === 0 || ONLY.includes(name);

const GREAT_PLAY: [string, number][] = [["start", 120], ["overdrive", 300], ["live", 2400]];
const AVERAGE_PLAY: [string, number][] = [["burnout", 866]];
/** The finishes: ms on the presentation clock after the run ended. */
const WIN: [string, number][] = [["win-moment", 420], ["win-payoff", 1300], ["win-banked", 1900]];
const LOSS: [string, number][] = [["loss-moment", 300], ["loss-payoff", 1300], ["loss-banked", 1900]];

const { chromium } = await import("playwright");
const browser = await chromium.launch({ ...(CHROMIUM ? { executablePath: CHROMIUM } : {}), args: ["--no-proxy-server"] });
const sizes = [
  [375, 667],
  [390, 844],
] as const;

async function open(width: number, height: number, harness: Record<string, unknown>, clock = false) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: SCALE, hasTouch: false });
  const p = await ctx.newPage();
  if (clock) {
    // The fake clock, paused: it moves only when the tool runs it, so each frame lands on the tick asked for.
    await p.clock.install({ time: 1_700_000_000_000 });
    await p.clock.pauseAt(1_700_000_000_500);
  }
  const errors: string[] = [];
  p.on("pageerror", (e) => errors.push(String(e)));
  await p.addInitScript((h) => {
    (window as unknown as Record<string, unknown>)["__circuit"] = h;
  }, harness);
  await p.goto(`${origin}/circuit.html`, { timeout: 300_000, waitUntil: "domcontentloaded" });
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
const tickOf = (p: Page) => p.evaluate(() => (window as unknown as { __circuitTick: () => number }).__circuitTick());
const submitted = (p: Page) => p.evaluate(() => (window as unknown as { __circuit: { submitted?: string } }).__circuit.submitted ?? null);
/** Runs the fake clock until the stage reaches `tick`. */
async function runTo(p: Page, tick: number): Promise<void> {
  for (let i = 0; i < 20_000; i++) {
    const now = await tickOf(p);
    if (now >= tick) return;
    await p.clock.runFor(tick - now > 90 ? 1000 : 16);
  }
}
async function shot(p: Page, name: string, w: number, h: number) {
  await p.waitForTimeout(120);
  await p.screenshot({ path: `${OUT}/${name}-${w}x${h}.png` });
  console.log(`${w}x${h} ${name} (tick ${await tickOf(p)})`);
}
/** Plays the run to its end, then each finish beat on the presentation clock; checks the submitted answer. */
async function finish(p: Page, endTick: number, beats: [string, number][], w: number, h: number, expected: number) {
  await runTo(p, endTick);
  let ms = 0;
  for (const [name, at] of beats) {
    await p.clock.runFor(at - ms);
    ms = at;
    if (want(name)) await shot(p, name, w, h);
  }
  await p.clock.runFor(2000);
  const raw = await submitted(p);
  const score = raw ? replayCircuitRun(seed, raw, "normal").score : null;
  console.log(`  submitted run scores ${score ?? "nothing"} (the server's run of the bot's log: ${expected})${score === expected ? "" : "  MISMATCH"}`);
}

const wantAny = (list: [string, number][]) => list.some(([n]) => want(n));
for (const [w, h] of sizes) {
  const inset = h >= 800 ? 34 : 0;
  if (wantAny(GREAT_PLAY) || wantAny(WIN)) {
    const { ctx, p, errors } = await open(w, h, { mode: "stage", puzzle, events: great, inset }, true);
    await p.waitForSelector("canvas", { timeout: 60_000 });
    for (const [name, tick] of GREAT_PLAY) {
      if (!want(name) && !wantAny(WIN)) continue;
      await runTo(p, tick);
      if (want(name)) await shot(p, name, w, h);
    }
    if (wantAny(WIN)) await finish(p, greatRun.result.state.endTick, WIN, w, h, greatRun.result.score);
    if (errors.length) console.log(`page errors at ${w}x${h}: ${errors.join(" | ")}`);
    await ctx.close();
  }
  if (wantAny(AVERAGE_PLAY) || wantAny(LOSS)) {
    const { ctx, p, errors } = await open(w, h, { mode: "stage", puzzle, events: average, inset }, true);
    await p.waitForSelector("canvas", { timeout: 60_000 });
    for (const [name, tick] of AVERAGE_PLAY) {
      await runTo(p, tick);
      if (want(name)) await shot(p, name, w, h);
    }
    if (wantAny(LOSS)) await finish(p, averageRun.result.state.endTick, LOSS, w, h, averageRun.result.score);
    if (errors.length) console.log(`page errors at ${w}x${h}: ${errors.join(" | ")}`);
    await ctx.close();
  }
  for (const [name, run] of [
    ["reveal-win", greatRun],
    ["reveal-loss", averageRun],
  ] as const) {
    if (!want(name)) continue;
    const r = await open(w, h, { mode: "reveal", puzzle, answer: run.raw, score: run.result.score, inset: h >= 800 ? 42 : 14, buttons: h >= 800 });
    await r.p.waitForTimeout(1200);
    const scroll = await r.p.evaluate(() => {
      const el = document.querySelector("[data-circuit-reveal]") as HTMLElement | null;
      return el ? el.scrollHeight - el.clientHeight : -1;
    });
    if (scroll > 0) console.log(`  ${name} ${w}x${h}: the reveal overflows by ${scroll} px`);
    await r.p.screenshot({ path: `${OUT}/${name}-${w}x${h}.png` });
    console.log(`${w}x${h} ${name}`);
    if (r.errors.length) console.log(`page errors: ${r.errors.join(" | ")}`);
    await r.ctx.close();
  }
}
if (want("intro")) {
  const { ctx, p } = await open(390, 720, { mode: "intro", puzzle });
  await p.waitForTimeout(1500);
  await p.screenshot({ path: `${OUT}/intro.png` });
  await ctx.close();
}
await browser.close();
await server.close();
console.log(`saved to ${OUT}`);
process.exit(0);
