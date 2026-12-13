/**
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
import { stormBotEvents } from "../storm-bots";
import { STORM_DEAL } from "../../src/lib/duel/stormDeal.server";

const arg = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const OUT = resolve(arg("out") ?? "screenshots/joulz-games-dec-2026");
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
// The reveal: a near-perfect bot's run on a deal seed with a bit of everything (hits, close calls, gold taken and missed).
let revealRun: { seed: number; raw: string } | null = null;
{
  // Best first: outlasted with a hit or two and gold missed; else any run with hits and close calls.
  const tries = STORM_DEAL.slice(0, 30).map((seed) => ({ seed, ...stormEncodeAndReplay(seed, stormBotEvents(seed, "normal", "near").events, "normal") }));
  const pick =
    tries.find((t) => t.result.outlasted && t.result.hits >= 1 && t.result.closes >= 3 && t.result.cells < 20) ??
    tries.find((t) => t.result.hits >= 1 && t.result.closes >= 3 && t.result.cells >= 8) ??
    tries[0]!;
  revealRun = { seed: pick.seed, raw: pick.raw };
  console.log(`reveal run: seed ${pick.seed}, ${pick.result.score} (${pick.result.hits} hits, ${pick.result.closes} close calls, ${pick.result.cells} gold, outlasted ${pick.result.outlasted})`);
}
const weakSeed = STORM_DEAL[5]!;
const weak = stormBotEvents(weakSeed, "normal", "weak").events;
const weakRun = stormEncodeAndReplay(weakSeed, weak, "normal");
console.log(`weak run: ${weakRun.result.score} (struck down at ${weakRun.result.survived} ticks)`);

const { chromium } = await import("playwright");
const browser = await chromium.launch({ ...(CHROMIUM ? { executablePath: CHROMIUM } : {}), args: ["--no-proxy-server"] });
const sizes = [
  [375, 667],
  [390, 844],
] as const;

async function open(width: number, height: number, harness: Record<string, unknown>, audit?: unknown) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, hasTouch: false });
  const p = await ctx.newPage();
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
  await p.waitForSelector("#root *", { timeout: 180_000 });
  return { ctx, p, errors };
}

for (const [w, h] of sizes) {
  // Live play: a real drag first (the relative drag), then the oracle's log through the audit hook.
  {
    const { ctx, p, errors } = await open(w, h, { mode: "stage", puzzle }, oracle.filter((e) => e.t > 60));
    await p.waitForSelector("canvas", { timeout: 60_000 });
    const box = (await p.locator("canvas").first().boundingBox())!;
    await p.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.85);
    await p.mouse.down();
    for (let i = 1; i <= 20; i++) await p.mouse.move(box.x + box.width * (0.5 - i * 0.01), box.y + box.height * (0.85 - i * 0.008), { steps: 1 });
    await p.mouse.up();
    await p.waitForTimeout(AT_S * 1000);
    await p.screenshot({ path: `${OUT}/storm-${w}x${h}.png` });
    if (errors.length) console.log(`page errors at ${w}x${h}: ${errors.join(" | ")}`);
    await ctx.close();
  }
  // A weak player's run to the end, then its reveal.
  {
    const { ctx, p } = await open(w, h, { mode: "stage", puzzle: { ...puzzle, seed: weakSeed } }, weak);
    await p.waitForFunction(() => Boolean((window as unknown as { __storm: { submitted?: string } }).__storm.submitted), undefined, { timeout: 100_000, polling: 250 });
    await p.screenshot({ path: `${OUT}/storm-${w}x${h}-end.png` });
    const submitted = await p.evaluate(() => (window as unknown as { __storm: { submitted?: string } }).__storm.submitted ?? "");
    await ctx.close();
    const r = await open(w, h, { mode: "reveal", puzzle: { ...puzzle, seed: weakSeed }, answer: submitted });
    await r.p.waitForTimeout(500);
    await r.p.screenshot({ path: `${OUT}/storm-${w}x${h}-reveal-struck.png` });
    await r.ctx.close();
  }
  if (revealRun) {
    const r = await open(w, h, { mode: "reveal", puzzle: { ...puzzle, seed: revealRun.seed }, answer: revealRun.raw });
    await r.p.waitForTimeout(500);
    await r.p.screenshot({ path: `${OUT}/storm-${w}x${h}-reveal.png` });
    await r.ctx.close();
  }
}
{
  const { ctx, p } = await open(390, 520, { mode: "intro", puzzle });
  await p.waitForTimeout(800);
  await p.screenshot({ path: `${OUT}/storm-intro.png` });
  await ctx.close();
}
await browser.close();
await server.close();
console.log(`saved to ${OUT}`);
process.exit(0);
