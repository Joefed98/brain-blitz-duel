/**
 * The Storm's screenshots (a tool, not a check; docs/arcade-standard/storm.md): mounts the real Stage from
 * src/puzzles/storm.tsx with the app's CSS (scripts/shots/storm-harness.tsx) in headless Chromium through a Vite dev
 * server on Playwright's fake clock, and saves the signed gallery's moments (docs/mockups/joulz-games-gallery/storm/)
 * at 375×667 and 390×844 (device scale 2), each on an exact sim tick (the harness reads the stage's run clock):
 *
 *  - the oracle's run of STORM_DEAL[3] (outlasted, untouched): `start` (2.4 s), `lane-warning` (11.5 s), `strike`
 *    (12.0 s), `closing-ring` (21.5 s), `storm5` (80.2 s), then the win's `win-moment`, `win-payoff` and `win-banked`
 *    on the presentation clock after the buzzer;
 *  - the weak bot's run of STORM_DEAL[5] (struck down): `loss-moment`, `loss-payoff`, `loss-banked`;
 *  - the reveals of those two runs (`reveal-win`, `reveal-loss`) and the intro still (`intro`).
 *
 * Files: `<moment>-<w>x<h>.png`.
 *
 *   bun scripts/shots/storm-shots.ts [--out=screenshots/joulz-games-dec-2026/storm] [--only=start,strike]
 */
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { Plugin } from "vite";
import { stormOracleEvents, stormEncodeAndReplay } from "../storm-oracle";
import { stormBotEvents } from "../storm-bots";
import { STORM_DEAL } from "../../src/lib/duel/stormDeal.server";

const arg = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const OUT = resolve(arg("out") ?? "screenshots/joulz-games-dec-2026/storm");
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
const oracleRun = stormEncodeAndReplay(seed, oracle, "normal");
const weakSeed = STORM_DEAL[5]!;
const weak = stormBotEvents(weakSeed, "normal", "weak").events;
const weakRun = stormEncodeAndReplay(weakSeed, weak, "normal");
console.log(`oracle run: ${oracleRun.result.score}; weak run: ${weakRun.result.score} (struck down at ${weakRun.result.survived} ticks)`);
const ONLY = (arg("only") ?? "").split(",").filter(Boolean);
const want = (name: string) => ONLY.length === 0 || ONLY.includes(name);

/** The oracle's moments (ticks on STORM_DEAL[3]'s plan: lanes 635→717, closing ring 1173→1235, twin lanes 4742→4802). */
const PLAY: [string, number][] = [
  ["start", 144],
  ["lane-warning", 690],
  ["strike", 720],
  ["closing-ring", 1290],
  ["storm5", 4812],
];
/** The finishes: ms on the presentation clock after the run ended. */
const WIN: [string, number][] = [["win-moment", 380], ["win-payoff", 1300], ["win-banked", 2300]];
const LOSS: [string, number][] = [["loss-moment", 160], ["loss-payoff", 1000], ["loss-banked", 2000]];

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
    // The fake clock, paused: it moves only when the tool runs it, so each frame lands on the tick asked for.
    await p.clock.install({ time: 1_700_000_000_000 });
    await p.clock.pauseAt(1_700_000_000_500);
  }
  const errors: string[] = [];
  p.on("pageerror", (e) => errors.push(String(e)));
  await p.addInitScript(
    ([h, a]) => {
      (window as unknown as Record<string, unknown>)["__storm"] = h;
      if (a) (window as unknown as Record<string, unknown>)["__DUELZ_AUDIT_INPUT__"] = { events: a };
    },
    [harness, audit ?? null] as const,
  );
  await p.goto(`${origin}/storm.html`, { timeout: 300_000, waitUntil: "domcontentloaded" });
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
const tickOf = (p: Page) => p.evaluate(() => (window as unknown as { __stormTick: () => number }).__stormTick());
/** Runs the fake clock until the stage reaches `tick`, or (`end`) until the run that ends on that tick is over. */
async function runTo(p: Page, tick: number, end = false): Promise<void> {
  for (let i = 0; i < 20_000; i++) {
    const now = await tickOf(p);
    if (now === -1 || (!end && now >= tick)) return;
    await p.clock.runFor(tick - now > 90 ? 1000 : 16);
  }
}
async function shot(p: Page, name: string, w: number, h: number) {
  await p.waitForTimeout(120);
  await p.screenshot({ path: `${OUT}/${name}-${w}x${h}.png` });
  console.log(`${w}x${h} ${name}`);
}

for (const [w, h] of sizes) {
  if (PLAY.some(([n]) => want(n)) || WIN.some(([n]) => want(n))) {
    const { ctx, p, errors } = await open(w, h, { mode: "stage", puzzle }, oracle, true);
    await p.waitForSelector("canvas", { timeout: 60_000 });
    for (const [name, tick] of PLAY) {
      if (!want(name) && !WIN.some(([n]) => want(n))) continue;
      await runTo(p, tick);
      if (want(name)) await shot(p, name, w, h);
    }
    if (WIN.some(([n]) => want(n))) {
      await runTo(p, oracleRun.result.survived, true);
      let ms = 0;
      for (const [name, at] of WIN) {
        await p.clock.runFor(at - ms);
        ms = at;
        if (want(name)) await shot(p, name, w, h);
      }
    }
    if (errors.length) console.log(`page errors at ${w}x${h}: ${errors.join(" | ")}`);
    await ctx.close();
  }
  if (LOSS.some(([n]) => want(n))) {
    const { ctx, p, errors } = await open(w, h, { mode: "stage", puzzle: { ...puzzle, seed: weakSeed } }, weak, true);
    await p.waitForSelector("canvas", { timeout: 60_000 });
    await runTo(p, weakRun.result.survived, true);
    let ms = 0;
    for (const [name, at] of LOSS) {
      await p.clock.runFor(at - ms);
      ms = at;
      if (want(name)) await shot(p, name, w, h);
    }
    if (errors.length) console.log(`page errors at ${w}x${h}: ${errors.join(" | ")}`);
    await ctx.close();
  }
  for (const [name, run] of [
    ["reveal-win", { seed, raw: oracleRun.raw, score: oracleRun.result.score, verdict: "Outlasted the storm" }],
    ["reveal-loss", { seed: weakSeed, raw: weakRun.raw, score: weakRun.result.score, verdict: "Struck down" }],
  ] as const) {
    if (!want(name)) continue;
    const r = await open(w, h, { mode: "reveal", puzzle: { ...puzzle, seed: run.seed }, answer: run.raw, score: run.score, verdict: run.verdict });
    await r.p.waitForTimeout(800);
    const scroll = await r.p.evaluate(() => {
      const el = document.querySelector("[data-storm-reveal]") as HTMLElement | null;
      return el ? el.scrollHeight - el.clientHeight : -1;
    });
    if (scroll > 0) console.log(`  ${name} ${w}x${h}: the reveal overflows by ${scroll} px`);
    await r.p.screenshot({ path: `${OUT}/${name}-${w}x${h}.png` });
    console.log(`${w}x${h} ${name}`);
    await r.ctx.close();
  }
}
if (want("intro")) {
  const { ctx, p } = await open(390, 520, { mode: "intro", puzzle });
  await p.waitForTimeout(800);
  await p.screenshot({ path: `${OUT}/intro.png` });
  await ctx.close();
}
await browser.close();
await server.close();
console.log(`saved to ${OUT}`);
process.exit(0);
