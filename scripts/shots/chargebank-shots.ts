/**
 * Charge & Bank's screenshots (a tool, not a check; docs/arcade-standard/chargebank.md "Look"): mounts the real Stage
 * from src/puzzles/chargebank.tsx (scripts/shots/chargebank-harness.tsx, the arcade play screen with its scene) through
 * a Vite dev server in headless Chromium on Playwright's fake clock, paused, and feeds a bot's input log through the
 * audit hook (window.__DUELZ_AUDIT_INPUT__, dev builds only), so every frame lands on the exact sim tick asked for. It
 * saves the signed gallery's moments (docs/mockups/joulz-games-gallery/chargebank/) at 375×667 and 390×844:
 *
 *  - bankRev 2 (22 Dec 2026), the steady player on the first Normal deal (a win): `start`, `real-first-light`,
 *    `real-third-light`, `clutch`, `false-first-light`, `false-third-light`, `false-over`, `win-clutch` (its last clutch),
 *    then `win-moment`, `win-payoff` and `win-banked` on the presentation clock after the buzzer;
 *  - the weak bot on the second deal: `wipe` (a surge takes its charge);
 *  - the third deal held from its last deposit but one to the buzzer (a loss): `loss-moment`, `loss-payoff`, `loss-banked`;
 *  - the reveals of the win and of the weak run (`reveal-win`, `reveal-loss`), and the intro still (`intro`).
 *
 * It also proves the two thumbs first (real multi-touch through CDP on the live stage, real clock): a CHARGE finger
 * held while BANK lands deposits; BANK held while CHARGE lands counts the press. "two thumbs: PASS".
 *
 * Files: `<moment>-<w>x<h>.png`.
 *
 *   bun scripts/shots/chargebank-shots.ts [--out=dir] [--scale=2] [--only=start,clutch] [--no-thumbs]
 */
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { Plugin } from "vite";
import { cbPhase, type CbState } from "../../src/lib/arcade/chargebank";
import { cb2Init, cb2Step } from "../../src/lib/arcade/chargebank2";
import type { ArcadeInputEvent } from "../../src/lib/arcade/engine";
import { ev } from "../chargebank-lib";
import { CHARGEBANK2_DEALS } from "../../src/lib/duel/chargebank2Deal.server";
import { bot2Events, phoneRun2, steadyEvents } from "../chargebank2-lib";

const arg = (n: string) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const OUT = resolve(arg("out") ?? "screenshots/joulz-games-dec-2026/chargebank");
const SCALE = Number(arg("scale") ?? 2);
const ONLY = (arg("only") ?? "").split(",").filter(Boolean);
const want = (name: string) => ONLY.length === 0 || ONLY.includes(name);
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
    name: "chargebank-shots-edge",
    enforce: "pre",
    async resolveId(source, importer) {
      if (source === "@tanstack/react-router") return "\0cb-router";
      if (source === "@tanstack/react-start") return "\0cb-start";
      if (source.startsWith("\0")) return null;
      const resolved = await this.resolve(source, importer, { skipSelf: true });
      if (resolved && STUBBED.some((re) => re.test(resolved.id.split("?")[0]!))) return `\0cb-stub:${resolved.id.split("?")[0]}`;
      return null;
    },
    load(id) {
      if (id === "\0cb-router") return ROUTER_STUB;
      if (id === "\0cb-start") return START_STUB;
      if (id.startsWith("\0cb-stub:")) return stubSource(id.slice("\0cb-stub:".length));
      return null;
    },
  };
}

function page(): Plugin {
  return {
    name: "chargebank-shots-page",
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url?.startsWith("/chargebank.html")) return next();
        const html = await server.transformIndexHtml(
          req.url,
          `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"></head><body style="margin:0;background:#070709"><div id="root"></div><script type="module" src="/scripts/shots/chargebank-harness.tsx"></script></body></html>`,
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
  define: { __DUELZ_BUILD_ID__: JSON.stringify("chargebank-shots") },
  server: { host: "127.0.0.1", port: 0, hmr: false },
  optimizeDeps: { entries: ["scripts/shots/chargebank-harness.tsx"] },
  cacheDir: ".shots/.vite-chargebank",
});
await server.listen();
const address = server.httpServer!.address();
const origin = `http://127.0.0.1:${typeof address === "object" && address ? address.port : 0}`;

/* ================================ The runs and their moments (worked out in Node on the real sim) ================================ */

const WIN_SEED = CHARGEBANK2_DEALS.normal[0]!;
const WIPE_SEED = CHARGEBANK2_DEALS.normal[1]!;
const LOSS_SEED = CHARGEBANK2_DEALS.normal[2]!;
const winEvents = steadyEvents(WIN_SEED, "normal");
const wipeEvents = bot2Events(WIPE_SEED, "normal", "weak");
/** The loss: the steady run up to its last deposit but one, then charging to the buzzer and never banking again. */
const lossEvents: ArcadeInputEvent[] = (() => {
  const all = steadyEvents(LOSS_SEED, "normal");
  const banks = all.filter((e) => e.k === 2);
  return all.filter((e) => e.k !== 2 || e.t <= banks[banks.length - 2]!.t);
})();
const winRun = phoneRun2(WIN_SEED, "normal", winEvents);
const wipeRun = phoneRun2(WIPE_SEED, "normal", wipeEvents);
const lossRun = phoneRun2(LOSS_SEED, "normal", lossEvents);
console.log(`win run: ${winRun.result.score} (unbanked ${winRun.live.lostEnd}); wipe run: ${wipeRun.result.score} (${wipeRun.live.wipes} wipes); loss run: ${lossRun.result.score} (unbanked ${lossRun.live.lostEnd})`);

/** The first tick (after `from`) at which `test` holds on the run's states. */
function tickWhere(seed: number, events: readonly ArcadeInputEvent[], test: (s: CbState, prev: CbState) => boolean, from = 1): number {
  const by = new Map(events.map((e) => [e.t, e]));
  let s = cb2Init(seed);
  for (let t = 1; t <= 3600; t++) {
    const prev = s;
    s = cb2Step(s, by.get(t) ?? null);
    if (t >= from && test(s, prev)) return t;
  }
  throw new Error("no such tick");
}
const phaseOf = (s: CbState) => cbPhase(s.cycles, s.ci, s.tick);
const lit = (n: number, surge: boolean, from: number) => tickWhere(WIN_SEED, winEvents, (s) => phaseOf(s).lit === n && s.cycles[s.ci]!.surge === surge && s.charge > 2000, from);
const lastClutch = tickWhere(WIN_SEED, winEvents, (s, p) => s.clutches > p.clutches && s.tick > 3400);
const falseThird = lit(3, false, 380);
const PLAY: [string, number][] = (
  [
    ["start", 40],
    ["real-first-light", lit(1, true, 380) + 10],
    ["real-third-light", lit(3, true, 380) + 6],
    ["clutch", tickWhere(WIN_SEED, winEvents, (s, p) => s.clutches > p.clutches, 380) + 12],
    ["false-first-light", lit(1, false, 380) + 10],
    ["false-third-light", falseThird + 6],
    ["false-over", tickWhere(WIN_SEED, winEvents, (s, p) => s.ci > p.ci && !p.cycles[p.ci]!.surge, falseThird) + 8],
    ["win-clutch", lastClutch + 8],
  ] as [string, number][]
).sort((x, y) => x[1] - y[1]);
const WIPE_AT = tickWhere(WIPE_SEED, wipeEvents, (s, p) => s.wipes > p.wipes) + 9;
/** The finishes: ms on the presentation clock after the run ended. */
const WIN: [string, number][] = [["win-moment", 300], ["win-payoff", 1150], ["win-banked", 1990]];
const LOSS: [string, number][] = [["loss-moment", 300], ["loss-payoff", 1150], ["loss-banked", 1990]];
console.log(`moments: ${PLAY.map(([n, t]) => `${n}@${t}`).join(" ")} wipe@${WIPE_AT}`);

const { chromium } = await import("playwright");
const browser = await chromium.launch({ ...(CHROMIUM ? { executablePath: CHROMIUM } : {}), args: ["--no-proxy-server"] });

async function open(width: number, height: number, harness: Record<string, unknown> | null, audit: readonly ArcadeInputEvent[] | null, clock: boolean, query = "") {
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
    ([h, a]) => {
      const w = window as unknown as Record<string, unknown>;
      if (h) w["__cb"] = h;
      if (a) w["__DUELZ_AUDIT_INPUT__"] = { events: a };
      w["__cbState"] = null;
      w["__cbAge"] = 0;
      w["__duelzPayloads"] = [];
    },
    [harness, audit] as const,
  );
  await p.goto(`${origin}/chargebank.html${query}`, { timeout: 300_000, waitUntil: "domcontentloaded" });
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
const tickOf = (p: Page) => p.evaluate(() => (window as unknown as { __cbTick: () => number }).__cbTick());
/** Runs the fake clock until the stage reaches `tick`, or (`end`) until the run is over. */
async function runTo(p: Page, tick: number, end = false): Promise<void> {
  for (let i = 0; i < 20_000; i++) {
    const now = await tickOf(p);
    if (now === -1 || (!end && now >= tick)) return;
    // Near the tick (or the buzzer) one frame at a time, so the finish's clock starts within a frame of the end.
    await p.clock.runFor((end ? 3600 : tick) - now > 90 ? 1000 : 16);
  }
}
async function shot(p: Page, name: string, w: number, h: number) {
  await p.waitForTimeout(150);
  const age = await p.evaluate(() => (window as unknown as { __cbAge: number }).__cbAge);
  if (age > 0) console.log(`  ${name}: ${Math.round(age)} ms after the buzzer`);
  await p.screenshot({ path: `${OUT}/${name}-${w}x${h}.png` });
  console.log(`${w}x${h} ${name}`);
}

/** Two thumbs, with real multi-touch on the live stage (real clock): CHARGE held while BANK lands, then the other way. */
async function thumbs(w: number, h: number): Promise<boolean> {
  const { ctx, p, errors } = await open(w, h, null, null, false, `?seed=${WIN_SEED}`);
  try {
    await p.waitForSelector("[data-chargebank-pad=charge]", { state: "attached", timeout: 240_000 });
  } catch (e) {
    console.log(`page errors: ${errors.join(" | ")}`);
    throw e;
  }
  await p.waitForTimeout(300);
  const centre = async (sel: string) => {
    const b = (await p.locator(sel).boundingBox())!;
    return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
  };
  const charge = await centre("[data-chargebank-pad=charge]");
  const bank = await centre("[data-chargebank-pad=bank]");
  type Seen = { deposits: number; taps: number; deadTaps: number; charge: number } | null;
  const read = async () => (await p.evaluate(() => (window as unknown as { __cbState: Seen }).__cbState))!;
  const cdp = await ctx.newCDPSession(p);
  const touch = (type: string, points: { x: number; y: number; id: number }[]) =>
    cdp.send("Input.dispatchTouchEvent", { type, touchPoints: points.map((q) => ({ x: q.x, y: q.y, id: q.id, radiusX: 8, radiusY: 8, force: 1 })) });
  // Press until something is held (a pulse has to be met), then wait out its pulse.
  for (let i = 0; i < 60 && !((await read())?.charge > 0); i++) {
    await p.touchscreen.tap(charge.x, charge.y);
    await p.waitForTimeout(110);
  }
  const before = await read();
  await touch("touchStart", [{ ...charge, id: 1 }]);
  await p.waitForTimeout(60);
  await touch("touchStart", [{ ...charge, id: 1 }, { ...bank, id: 2 }]);
  await p.waitForTimeout(150);
  const held = await read();
  await touch("touchEnd", [{ ...charge, id: 1 }]);
  await p.waitForTimeout(40);
  await touch("touchEnd", []);
  await p.waitForTimeout(600);
  await touch("touchStart", [{ ...bank, id: 3 }]);
  await p.waitForTimeout(60);
  await touch("touchStart", [{ ...bank, id: 3 }, { ...charge, id: 4 }]);
  await p.waitForTimeout(150);
  const after = await read();
  await touch("touchEnd", [{ ...bank, id: 3 }]);
  await touch("touchEnd", []);
  const presses = (s: NonNullable<Seen>) => s.taps + s.deadTaps;
  const okA = held.deposits === before.deposits + 1;
  const okB = after.deposits === held.deposits && presses(after) > presses(held);
  console.log(`${w}x${h} two thumbs: ${okA && okB ? "PASS" : "FAIL"} (CHARGE held + BANK: deposits ${before.deposits}→${held.deposits}; BANK held + CHARGE: presses ${presses(held)}→${presses(after)})`);
  await ctx.close();
  return okA && okB;
}

const sizes = [[375, 667], [390, 844]] as const;
for (const [w, h] of sizes) {
  if (!process.argv.includes("--no-thumbs") && ONLY.length === 0 && !(await thumbs(w, h))) process.exitCode = 1;
  if (PLAY.some(([n]) => want(n)) || WIN.some(([n]) => want(n))) {
    const { ctx, p, errors } = await open(w, h, { mode: "stage", seed: WIN_SEED }, winEvents, true);
    for (const [name, tick] of PLAY) {
      if (!want(name) && !WIN.some(([n]) => want(n))) continue;
      await runTo(p, tick);
      if (want(name)) await shot(p, name, w, h);
    }
    if (WIN.some(([n]) => want(n))) {
      await runTo(p, 3600, true);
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
  if (want("wipe")) {
    const { ctx, p, errors } = await open(w, h, { mode: "stage", seed: WIPE_SEED }, wipeEvents, true);
    await runTo(p, WIPE_AT);
    await shot(p, "wipe", w, h);
    if (errors.length) console.log(`page errors at ${w}x${h}: ${errors.join(" | ")}`);
    await ctx.close();
  }
  if (LOSS.some(([n]) => want(n))) {
    const { ctx, p, errors } = await open(w, h, { mode: "stage", seed: LOSS_SEED }, lossEvents, true);
    await runTo(p, 3600, true);
    let ms = 0;
    for (const [name, at] of LOSS) {
      await p.clock.runFor(at - ms);
      ms = at;
      if (want(name)) await shot(p, name, w, h);
    }
    if (errors.length) console.log(`page errors at ${w}x${h}: ${errors.join(" | ")}`);
    await ctx.close();
  }
  for (const [name, seed, raw] of [["reveal-win", WIN_SEED, winRun.raw], ["reveal-loss", WIPE_SEED, wipeRun.raw]] as const) {
    if (!want(name)) continue;
    const r = await open(w, h, { mode: "reveal", seed, answer: raw }, null, false);
    await r.p.waitForTimeout(900);
    const over = await r.p.evaluate(() => {
      const el = document.querySelector("[data-chargebank-reveal]") as HTMLElement | null;
      return el ? el.scrollHeight - el.clientHeight : -1;
    });
    if (over > 0) console.log(`  ${name} ${w}x${h}: the reveal overflows by ${over} px`);
    await shot(r.p, name, w, h);
    await r.ctx.close();
  }
}
if (want("intro")) {
  const { ctx, p } = await open(390, 520, { mode: "intro", seed: 7 }, null, false);
  await p.waitForTimeout(800);
  await p.screenshot({ path: `${OUT}/intro.png` });
  await ctx.close();
}
await browser.close();
await server.close();
console.log(`saved to ${OUT}`);
process.exit(process.exitCode ?? 0);
