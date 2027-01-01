/**
 * Rainbow Bridge inkRev 22's screenshots (a tool, not a check; docs/arcade-standard/inkbridge.md "inkRev 22"): mounts the real
 * Stage (ink-pluck-harness.tsx) through a Vite dev server in headless Chromium on Playwright's fake clock, paused, and feeds a
 * made-up player's run (ink-pluck-players.ts) through the audit hook, so every frame lands on the sim tick asked for.
 * It saves the play moments, both finishes, and inkRev 21 beside them for the signed look, at 375x667 and 390x844.
 * `--gesture` instead plays one drop with a real finger on the live stage: a line, Drop, a pull and letting go.
 *
 * `--still` instead exports the round intro's still from the staged demo.
 *
 *   bun scripts/shots/ink-pluck-shots.ts [--out=dir] [--scale=2] [--only=pull,win] [--size=390x844] [--gesture | --still]
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import type { Plugin } from "vite";
import type { ArcadeInputEvent } from "../../src/lib/arcade/engine";
import { inkBridgeGameFor, INK_REV_AIM, INK_REV_PLUCK, type InkState } from "../../src/lib/arcade/inkBridge";
import { INK_PLUCK_DEAL } from "../../src/lib/duel/inkPluckDeal.server";
import type { Level } from "../../src/lib/levels/levels";
import { playInkPluck } from "../ink-pluck-players";

const arg = (n: string) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const OUT = resolve(arg("out") ?? "screenshots/ink-pluck-jan1");
const SCALE = Number(arg("scale") ?? 2);
const ONLY = (arg("only") ?? "").split(",").filter(Boolean);
const LEVEL = (arg("level") ?? "normal") as Level;
const want = (name: string) => ONLY.length === 0 || ONLY.some((o) => name.startsWith(o));
mkdirSync(OUT, { recursive: true });

const CHROMIUM = [process.env.PLAYWRIGHT_CHROMIUM, "/opt/pw-browsers/chromium", "/usr/bin/chromium"].find((p): p is string => Boolean(p && existsSync(p)));

/* The stage needs no network; anything that reaches the server is stubbed to answer nothing (as beat-hold's harness does). */
const STUBBED = [/\/src\/lib\/.*\.functions\.ts$/, /\/src\/lib\/duel\/api\.ts$/, /\/src\/lib\/duel\/useDuel\.ts$/, /\/src\/integrations\/supabase\/client\.ts$/];
const START_STUB = `
const builder = () => new Proxy(() => undefined, { get: () => builder, apply: () => builder() });
export const createServerFn = builder;
export const createMiddleware = builder;
export const createIsomorphicFn = builder;
export const createServerOnlyFn = builder;
export const createClientOnlyFn = builder;
export const useServerFn = (fn) => fn;
`;
const ROUTER_STUB = `
export const createFileRoute = () => (options) => ({ options, useParams: () => ({}), useSearch: () => ({}) });
export const useNavigate = () => () => undefined;
export const useRouter = () => ({ navigate: () => undefined, invalidate: () => undefined });
export const useRouterState = () => ({ location: { pathname: "/practice" } });
export const useLocation = () => ({ pathname: "/practice", search: {} });
export const Link = ({ children }) => children;
`;
function stubSource(file: string): string {
  const names = new Set<string>();
  const lines: string[] = [];
  for (const m of readFileSync(file, "utf8").matchAll(/^export\s+(?:async\s+)?(function|const|let|class)\s+(\w+)/gm)) {
    const [, kind, name] = m as unknown as [string, string, string];
    if (names.has(name)) continue;
    names.add(name);
    if (kind === "class") lines.push(`export class ${name} extends Error {}`);
    else if (name === "supabase") lines.push(`export const supabase = new Proxy({}, { get: () => () => ({}) });`);
    else lines.push(`export function ${name}() { return undefined; }`);
  }
  return lines.join("\n");
}
function edge(): Plugin {
  return {
    name: "ink-pluck-shots-edge",
    enforce: "pre",
    async resolveId(source, importer) {
      if (source === "@tanstack/react-router") return "\0ink-router";
      if (source === "@tanstack/react-start") return "\0ink-start";
      if (source.startsWith("\0")) return null;
      const resolved = await this.resolve(source, importer, { skipSelf: true });
      if (resolved && STUBBED.some((re) => re.test(resolved.id.split("?")[0]!))) return `\0ink-stub:${resolved.id.split("?")[0]}`;
      return null;
    },
    load(id) {
      if (id === "\0ink-router") return ROUTER_STUB;
      if (id === "\0ink-start") return START_STUB;
      if (id.startsWith("\0ink-stub:")) return stubSource(id.slice("\0ink-stub:".length));
      return null;
    },
  };
}

function page(): Plugin {
  return {
    name: "ink-pluck-shots-page",
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url?.startsWith("/ink.html")) return next();
        const html = await server.transformIndexHtml(
          req.url,
          `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"></head><body style="margin:0;background:#070709"><div id="root"></div><script type="module" src="/scripts/shots/ink-pluck-harness.tsx"></script></body></html>`,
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
  plugins: [edge(), page(), react(), tailwind()],
  resolve: { alias: { "@": resolve("src") } },
  define: { __DUELZ_BUILD_ID__: JSON.stringify("ink-pluck-shots") },
  server: { host: "127.0.0.1", port: 0, hmr: false },
  optimizeDeps: { entries: ["scripts/shots/ink-pluck-harness.tsx"] },
  cacheDir: `.shots/.vite-ink-pluck${process.argv.includes("--gesture") ? "-g" : ""}`,
});
await server.listen();
const address = server.httpServer!.address();
const origin = `http://127.0.0.1:${typeof address === "object" && address ? address.port : 0}`;

/* ================================ The runs and their moments (worked out in Node on the real sim) ================================ */

type Run = { seed: number; rev: number; log: ArcadeInputEvent[] };
const game = inkBridgeGameFor(INK_REV_PLUCK, LEVEL);
function states(run: Run): InkState[] {
  const by = new Map(run.log.map((e) => [e.t, e]));
  const out = [game.init(run.seed)];
  while (!game.isOver(out[out.length - 1]!)) out.push(game.step(out[out.length - 1]!, by.get(out.length) ?? null));
  return out;
}
const seeds = INK_PLUCK_DEAL[LEVEL];
/** A good player who missed at least once and still potted all six, and a beginner who ran out of time. */
const pick = (who: "good" | "beginner", ok: (all: InkState[]) => boolean): { run: Run; all: InkState[] } => {
  for (let i = 0; i < 40; i++) {
    const run = { seed: seeds[i]!, rev: INK_REV_PLUCK, log: playInkPluck(seeds[i]!, LEVEL, who, i).log }, all = states(run);
    if (ok(all)) return { run, all };
  }
  throw new Error(`no ${who} run fits`);
};
const win = pick("good", (all) => all[all.length - 1]!.levels === 6 && all.some((s) => (s.pluck!.missed?.made.length ?? 0) > 0) && all.some((s) => s.level === 5 && s.pluck!.missed));
const loss = pick("beginner", (all) => all[all.length - 1]!.levels < 6 && all.some((s) => (s.tries ?? 0) >= 2 && !s.dropping && s.pluck!.bridges.length > 0));
const at = (all: InkState[], test: (s: InkState, prev: InkState) => boolean, more = 0): number => {
  const i = all.findIndex((s, k) => k > 0 && test(s, all[k - 1]!));
  return i < 0 ? -1 : i + more;
};
const pulling = (s: InkState) => !!s.pluck!.hold && s.pluck!.hold.pull > 350 && s.pluck!.hold.at - s.tick < 14 && s.pluck!.hold.at - s.tick > 3;
const WIN_PLAY: [string, number][] = [
  ["start", 30],
  ["drawing", at(win.all, (s) => (s.pluck!.draft?.chord ?? 0) > 50 * 4096)],
  ["plan", at(win.all, (s) => s.level === 1 && s.pluck!.bridges.length > 0 && !s.pluck!.draft, 2)],
  ["rolling", at(win.all, (s, p) => s.pluck!.coin.on >= 0 && p.pluck!.coin.on < 0, 5)],
  ["pull", at(win.all, (s) => s.level === 1 && pulling(s))],
  ["bag", at(win.all, (s) => !!s.pluck!.bag && s.tick - s.pluck!.bag.at === 2)],
  ["snap", at(win.all, (s, p) => s.pluck!.made.length > p.pluck!.made.length, 1)],
  ["throw", at(win.all, (s, p) => s.pluck!.made.length > p.pluck!.made.length, 9)],
  ["pot", at(win.all, (s) => s.levels === 2, 9)],
  ["above", at(win.all, (s) => s.level === 2 && pulling(s))],
  ["moving", at(win.all, (s) => s.level === 3 && pulling(s))],
  ["bird", at(win.all, (s) => s.level === 4 && pulling(s))],
  ["two-plan", at(win.all, (s) => s.level === 5 && s.pluck!.bridges.length === 2)],
  ["two-pull", at(win.all, (s) => s.level === 5 && pulling(s))],
  ["miss", at(win.all, (s, p) => !!s.pluck!.missed && !p.pluck!.missed && s.pluck!.missed.made.length > 0, 26)],
];
const LOSS_PLAY: [string, number][] = [["hint", at(loss.all, (s) => (s.tries ?? 0) >= 2 && !s.dropping && s.pluck!.bridges.length > 0 && !s.pluck!.draft, 2)]];
const FINISH: [string, number][] = [["1", 250], ["2", 1300], ["3", 2500], ["4", 3950]];

const { chromium } = await import("playwright");
const browser = await chromium.launch({ ...(CHROMIUM ? { executablePath: CHROMIUM } : {}), args: ["--no-proxy-server"] });

async function open(width: number, height: number, run: Run, clock: boolean) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: SCALE, hasTouch: !clock, isMobile: !clock });
  const p = await ctx.newPage();
  if (clock) {
    // The fake clock, paused: it moves only when the tool runs it, so each frame lands on the tick asked for.
    await p.clock.install({ time: 1_700_000_000_000 });
    await p.clock.pauseAt(1_700_000_000_500);
  }
  const errors: string[] = [];
  p.on("pageerror", (e) => errors.push(String(e)));
  await p.addInitScript(
    ([puzzle, events]) => {
      const w = window as unknown as Record<string, unknown>;
      w["__ink"] = puzzle;
      if (events.length) w["__DUELZ_AUDIT_INPUT__"] = { events };
      w["__duelzPayloads"] = [];
    },
    [{ type: "inkbridge", seed: run.seed, inkRev: run.rev, level: LEVEL }, run.log] as const,
  );
  await p.goto(`${origin}/ink.html`, { timeout: 300_000, waitUntil: "domcontentloaded" });
  if (clock)
    for (let i = 0; i < 600; i++) {
      await p.clock.runFor(50);
      if (await p.locator("canvas").count()) break;
      await p.waitForTimeout(50);
    }
  await p.waitForSelector("#root *", { timeout: 180_000 });
  return { ctx, p, errors };
}
type Page = Awaited<ReturnType<typeof open>>["p"];
const tickOf = (p: Page) => p.evaluate(() => (window as unknown as { __inkTick: () => number }).__inkTick());
/** Runs the fake clock until the stage reaches `tick`, or until the run is over. */
async function runTo(p: Page, tick: number): Promise<void> {
  for (let i = 0; i < 20_000; i++) {
    const now = await tickOf(p);
    if (now === -1 || now >= tick) return;
    await p.clock.runFor(tick - now > 90 ? 1000 : 16);
  }
}
async function shot(p: Page, name: string, w: number, h: number) {
  await p.waitForTimeout(120);
  await p.screenshot({ path: `${OUT}/${name}-${w}x${h}.png` });
  console.log(`${w}x${h} ${name}`);
}

/** One drop by a real finger, real clock: what the phone records, and that the line ends where the finger did. */
async function gesture(w: number, h: number): Promise<void> {
  const seed = seeds[0]!, { ctx, p, errors } = await open(w, h, { seed, rev: INK_REV_PLUCK, log: [] }, false);
  await p.waitForSelector("button[aria-label=Drop]", { state: "attached", timeout: 240_000 });
  await p.waitForTimeout(500);
  const box = (await p.locator("[data-game-arena]").first().boundingBox())!;
  const k = Math.min(box.width / 390, box.height / 730), x0 = box.x + (box.width - 390 * k) / 2;
  const on = (x: number, y: number) => ({ x: x0 + x * k, y: box.y + y * k, id: 1, radiusX: 8, radiusY: 8, force: 1 });
  const cdp = await ctx.newCDPSession(p);
  const touch = (type: string, points: ReturnType<typeof on>[]) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: points });
  const [a, b, c, d] = game.init(seed).list[0]!.ref[0]! as [number, number, number, number];
  await touch("touchStart", [on(a, b)]);
  for (let i = 1; i <= 12; i++) {
    await touch("touchMove", [on(a + ((c - a) * i) / 12, b + ((d - b) * i) / 12)]);
    await p.waitForTimeout(16);
  }
  await p.screenshot({ path: `${OUT}/finger-line-${w}x${h}.png` });
  await touch("touchEnd", []);
  await p.waitForTimeout(120);
  const btn = (await p.locator("button[aria-label=Drop]").boundingBox())!;
  await touch("touchStart", [{ x: btn.x + 22, y: btn.y + 22, id: 2, radiusX: 8, radiusY: 8, force: 1 }]);
  await touch("touchEnd", []);
  await p.waitForTimeout(120);
  await touch("touchStart", [on(200, 420)]);
  for (let i = 1; i <= 10; i++) {
    await touch("touchMove", [on(200 + i, 420 + 9 * i)]);
    await p.waitForTimeout(20);
  }
  await p.screenshot({ path: `${OUT}/finger-pull-${w}x${h}.png` });
  await touch("touchEnd", []);
  await p.waitForTimeout(300);
  await p.screenshot({ path: `${OUT}/finger-after-${w}x${h}.png` });
  console.log(`payloads ${JSON.stringify(await p.evaluate(() => (window as unknown as { __duelzPayloads: unknown[] }).__duelzPayloads))}; line wanted ${[a, b, c, d]}`);
  if (errors.length) console.log(`page errors: ${errors.join(" | ")}`);
  await ctx.close();
}

async function play(w: number, h: number, run: Run, moments: [string, number][], end: string | null) {
  const names = moments.filter(([n, t]) => want(n) && t >= 0).sort((a, b) => a[1] - b[1]), fin = end && want(end);
  if (!names.length && !fin) return;
  const { ctx, p, errors } = await open(w, h, run, true);
  for (const [name, tick] of names) {
    await runTo(p, tick);
    await shot(p, name, w, h);
  }
  if (fin) {
    await runTo(p, 1e9);
    let ms = 0;
    for (const [name, t] of FINISH) {
      await p.clock.runFor(t - ms);
      ms = t;
      await shot(p, `${end}-${name}`, w, h);
    }
    // The box on the settled finish.
    await p.clock.runFor(1500);
    await p.evaluate(() => (window as unknown as { __inkShow: (v: string) => void }).__inkShow("box"));
    await p.clock.runFor(1500);
    await shot(p, `${end}-box`, w, h);
  }
  if (errors.length) console.log(`page errors at ${w}x${h}: ${errors.join(" | ")}`);
  await ctx.close();
}

/** The round intro's still: the staged demo's second drop, the bridge pulled back as the coin falls (public/intro/inkbridge-v22.webp). */
async function still(): Promise<void> {
  const demo = JSON.parse(readFileSync("scripts/fixtures/staged-demos/inkbridge.json", "utf8")) as { puzzle: { seed: number }; log: { runs: string[] } };
  const { p, ctx } = await open(390, 844, { seed: demo.puzzle.seed, rev: INK_REV_PLUCK, log: [] }, true);
  // (Strings, so nothing in the page is bundled from here.)
  const image = (await p.evaluate(`(async () => {
    const { ARCADE_REVEAL_RENDERERS, revealWorldH } = await import("/src/lib/arcade/revealRenderers.ts");
    const { runAtTick } = await import("/src/lib/arcade/introDemo.ts");
    const puzzle = ${JSON.stringify(demo.puzzle)}, run = ${JSON.stringify(demo.log.runs[0])}, r = ARCADE_REVEAL_RENDERERS.inkbridge;
    const c = document.createElement("canvas"), ctx = c.getContext("2d");
    c.width = 420;
    c.height = Math.round((c.width * revealWorldH(r, puzzle)) / r.worldW);
    ctx.scale(c.width / r.worldW, c.width / r.worldW);
    r.drawFinal(ctx, puzzle, runAtTick(run, ${Number(arg("tick") ?? 582)}), "demo");
    for (let q = 90; q >= 40; q -= 4) {
      const data = c.toDataURL("image/webp", q / 100).split(",")[1];
      if (data.length < 80000) return data;
    }
    throw Error("still too large");
  })()`)) as string;
  writeFileSync("public/intro/inkbridge-v22.webp", Buffer.from(image, "base64"));
  await ctx.close();
}

const sizes = (arg("size") ?? "375x667,390x844").split(",").map((s) => s.split("x").map(Number) as [number, number]);
if (process.argv.includes("--still")) await still();
else await Promise.all(
  sizes.map(async ([w, h]) => {
    if (process.argv.includes("--gesture")) return gesture(w, h);
    await play(w, h, win.run, WIN_PLAY, "win");
    await play(w, h, loss.run, LOSS_PLAY, "loss");
    await play(w, h, { seed: 4, rev: INK_REV_AIM, log: [] }, [["was", 60]], null);
  }),
);
await browser.close();
await server.close();
process.exit(0);
