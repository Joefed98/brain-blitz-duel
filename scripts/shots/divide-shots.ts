/**
 * The Divide's screenshots (a tool, not a check; docs/arcade-standard/divide.md): mounts the real Stage from
 * src/puzzles/divide.tsx with the app's CSS (scripts/shots/divide-harness.tsx) in headless Chromium through a Vite dev
 * server on Playwright's fake clock, and saves divideRev 3's moments at 375×667 and 390×844 (device scale 2), each on an
 * exact sim tick (the harness reads the stage's run clock):
 *
 *  - `start`: Normal, before the first swipe; `easy`, `normal`, `hard`, `expert`: each level just after it;
 *  - a strong player's run of a dealt Normal board: `smoulder`, `cage` (about to shut), `caged`, `charged`, `lightning`, `win`;
 *  - `burning` and `loss` (a third life lost to the fire), and `clock` (the buzzer);
 *  - `reveal` (the strong run's board) and the intro still (`intro`).
 *
 * Files: `divide-<moment>-<w>x<h>.png`.
 *
 *   bun scripts/shots/divide-shots.ts [--out=screenshots/divide-jan-2027] [--only=start,cage]
 */
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { Plugin } from "vite";
import type { ArcadeInputEvent } from "../../src/lib/arcade/engine";
import type { Level } from "../../src/lib/levels/levels";
import { DIVIDE_INPUT, DIVIDE_UP } from "../../src/lib/arcade/divide";
import { divide3Front, divide3GameFor, divide3Head, DIVIDE_REV_CAGE, type Divide3State } from "../../src/lib/arcade/divide3";
import { replayDivideRun } from "../../src/lib/duel/divide";
import { divide3DealAt } from "../../src/lib/duel/divide3Deal.server";
import { DIVIDE3_BOTS, playDivide3, type Divide3BotName } from "../divide3-bots";
import { divide3Raw } from "../divide3-deal";

const arg = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const OUT = resolve(arg("out") ?? "screenshots/divide-jan-2027");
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

const ONLY = (arg("only") ?? "").split(",").filter(Boolean);
const want = (name: string) => ONLY.length === 0 || ONLY.includes(name);

interface Found { seed: number; events: ArcadeInputEvent[]; at: Record<string, number>; end: Divide3State }
/** The first of a computer player's runs on Normal's dealt boards that `pick` takes, with the ticks it names. */
function findRun(who: Divide3BotName, pick: (s: Divide3State, at: Record<string, number>) => void, done: (end: Divide3State, at: Record<string, number>) => boolean): Found {
  const game = divide3GameFor("normal");
  for (let i = 0; i < 120; i++) {
    const seed = divide3DealAt(i, "normal");
    const { events } = playDivide3(seed, "normal", DIVIDE3_BOTS[who]);
    const by = new Map(events.map((e) => [e.t, e]));
    const at: Record<string, number> = {};
    let s = game.init(seed);
    while (!s.ended) {
      s = game.step(s, by.get(s.tick + 1) ?? null);
      pick(s, at);
    }
    if (done(s, at)) return { seed, events, at, end: s };
  }
  throw new Error(`no dealt Normal run of ${who} fits`);
}
const now = (s: Divide3State, k: number) => s.pops.some((p) => p.k === k && p.t === s.tick);
// A strong run with everything in it: the wire smouldering, a cage about to shut, charged, lightning, the win.
const main = findRun("master", (s, at) => {
  if (s.fires[0]?.hold === 12 && s.trail.length > 6) at["smoulder"] ??= s.tick;
  if (now(s, 8) && !now(s, 11) && !at["caged"]) {
    at["cage"] = s.tick - 4;
    at["caged"] = s.tick + 12;
  }
  if (now(s, 11)) {
    at["charged"] ??= s.tick - 3;
    at["lightning"] ??= s.tick + 4;
  }
}, (end, at) => end.ended === 1 && ["smoulder", "cage", "charged", "lightning"].every((k) => at[k]));
// A run that burns for its third life with a good part of the board claimed, and one the buzzer stops.
const lost = findRun("beginner", (s, at) => {
  if (s.fires.some((f) => !f.hold) && s.trail.length > 8 && divide3Head(s) - divide3Front(s) < 1200) at["burning"] ??= s.tick;
}, (end, at) => end.ended === 2 && end.hit?.why === 1 && end.land > 120 && at["burning"]! > 0);
const late = findRun("beginner", () => {}, (end) => end.ended === 3 && end.land > 200);
const answer = divide3Raw(main.seed, "normal", main.events);
const graded = replayDivideRun(main.seed, answer, "normal", undefined, DIVIDE_REV_CAGE);
console.log(`main: seed ${main.seed}, ${graded.score}, ${JSON.stringify(main.at)}, ends ${main.end.tick}; loss: seed ${lost.seed} at ${lost.end.tick}; clock: seed ${late.seed}`);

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
  await p.screenshot({ path: `${OUT}/divide-${name}-${w}x${h}.png` });
  console.log(`${w}x${h} ${name}`);
}

const puzzle = (sd: number, level?: Level) => ({ type: "divide", seed: sd, divideRev: DIVIDE_REV_CAGE, ...(level && level !== "normal" ? { level } : {}) });
const stage = (sd: number, level?: Level) => ({ mode: "stage", puzzle: puzzle(sd, level) });
/** A run on the stage, stopped at each of its moments, then `after` ms into its finish. */
async function film(w: number, h: number, run: Found, moments: readonly string[], finish: string, after: number) {
  if (![...moments, finish].some(want)) return;
  const { ctx, p, errors } = await open(w, h, stage(run.seed), run.events, true);
  await p.waitForSelector("canvas", { timeout: 60_000 });
  for (const name of [...moments].sort((a, b) => run.at[a]! - run.at[b]!)) {
    await runTo(p, run.at[name]!);
    if (want(name)) await shot(p, name, w, h);
  }
  if (want(finish)) {
    await runTo(p, run.end.tick, true);
    await p.clock.runFor(after);
    await shot(p, finish, w, h);
  }
  if (errors.length) console.log(`page errors: ${errors.join(" | ")}`);
  await ctx.close();
}
for (const [w, h] of sizes) {
  for (const lv of ["start", "easy", "normal", "hard", "expert"] as const) {
    if (!want(lv)) continue;
    const level: Level = lv === "start" ? "normal" : lv;
    // The level frames: a swipe up at 2 s, so the wire is just out.
    const up: ArcadeInputEvent[] = lv === "start" ? [] : [{ t: 120, k: DIVIDE_INPUT, a: DIVIDE_UP, b: 0, c: 0, d: 0 }];
    const { ctx, p, errors } = await open(w, h, stage(lv === "start" ? main.seed : divide3DealAt(0, level), level), up, true);
    await p.waitForSelector("canvas", { timeout: 60_000 });
    await runTo(p, 140);
    await shot(p, lv, w, h);
    if (errors.length) console.log(`page errors: ${errors.join(" | ")}`);
    await ctx.close();
  }
  await film(w, h, main, ["smoulder", "cage", "caged", "charged", "lightning"], "win", 1500);
  await film(w, h, lost, ["burning"], "loss", 1500);
  await film(w, h, late, [], "clock", 1500);
  if (want("reveal")) {
    const r = await open(w, h, { mode: "reveal", puzzle: puzzle(main.seed), answer, score: graded.score, verdict: "Won" });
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
  const { ctx, p } = await open(390, 560, { mode: "intro", puzzle: puzzle(main.seed) });
  await p.waitForTimeout(1000);
  await p.screenshot({ path: `${OUT}/divide-intro.png` });
  await ctx.close();
}
await browser.close();
await server.close();
console.log(`saved to ${OUT}`);
process.exit(0);
