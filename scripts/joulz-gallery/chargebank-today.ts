/**
 * Joulz games gallery, Charge & Bank: TODAY's frames for the mockup sheets (a copy of scripts/shots/chargebank-shots.ts
 * that plays one whole minute per phone size and saves every moment the gallery shows beside its mockup: calm, warning,
 * clutch, wipe, buzzer, reveal). Writes screenshots/joulz-games-gallery/chargebank/today/today-<moment>-<w>x<h>.png.
 *
 *   bun scripts/joulz-gallery/chargebank-today.ts [--seed=N] [--out=dir]
 *
 * (Original header follows.) Charge & Bank's screenshots (a tool, not a check; bankRev 1): mounts the real stage (scripts/shots/chargebank-harness.tsx)
 * through a Vite dev server in headless Chromium, plays a few seconds for real (taps on the CHARGE pad, a bank), and
 * saves frames at 375×667 and 390×844 (device scale 2) to screenshots/joulz-games-dec-2026/: chargebank-<size>.png (live
 * play, a warning lit), chargebank-<size>-bank.png (a deposit's pop), chargebank-<size>-intro.png, -reveal.png (the
 * near-perfect bot's run on the seed) and -reveal-wipe.png (a weak bot's run with a wipe).
 *
 * Two thumbs: it also proves CHARGE and BANK both land while the other is held, with real multi-touch through CDP
 * (Input.dispatchTouchEvent with two touch points): a CHARGE finger goes down and stays down, a BANK finger lands beside
 * it, and the stage must queue both (window.__duelzPayloads) and the sim must deposit; then the other way round. It
 * prints "two thumbs: PASS" or exits non-zero.
 *
 *   bun scripts/shots/chargebank-shots.ts [--seed=N] [--out=dir]
 */
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { Plugin } from "vite";
import { cbCycleAt, cbPhase, type CbCycle } from "../../src/lib/arcade/chargebank";

const arg = (n: string) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const OUT = resolve(arg("out") ?? "screenshots/joulz-games-gallery/chargebank/today");
const SEED = Number(arg("seed") ?? 301794028);
/** A Normal deal seed on which the weak bot is wiped once (its reveal shows a wipe). */
const WIPE_SEED = 1315925082;
mkdirSync(OUT, { recursive: true });

const CHROMIUM = [process.env.PLAYWRIGHT_CHROMIUM, "/opt/pw-browsers/chromium", "/usr/bin/chromium"].find((p): p is string => Boolean(p && existsSync(p)));

/* The stage needs no network; anything that reaches the server is stubbed to answer nothing (as beat-hold's harness does). */
const STUBBED = [/\/src\/lib\/.*\.functions\.ts$/, /\/src\/integrations\/supabase\/client\.ts$/];
const START_STUB = `
const builder = () => new Proxy(() => undefined, { get: () => builder, apply: () => builder() });
export const createServerFn = builder;
export const createMiddleware = builder;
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
    else lines.push(`export async function ${name}() { return null; }`);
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
  cacheDir: ".shots/.vite-chargebank-gallery",
});
await server.listen();
const address = server.httpServer!.address();
const origin = `http://127.0.0.1:${typeof address === "object" && address ? address.port : 0}`;

const { chromium } = await import("playwright");
const browser = await chromium.launch(CHROMIUM ? { executablePath: CHROMIUM } : {});

for (const [w, h] of [[375, 667], [390, 844]] as const) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  const p = await ctx.newPage();
  const errors: string[] = [];
  p.on("pageerror", (e) => errors.push(String(e)));
  await p.addInitScript(() => {
    (window as unknown as { __cbState: unknown }).__cbState = null;
  });
  await p.goto(`${origin}/chargebank.html?seed=${SEED}`, { waitUntil: "networkidle", timeout: 120_000 });
  await p.waitForSelector("canvas", { timeout: 60_000 });
  await p.waitForTimeout(300);
  const box = (await p.locator("canvas").first().boundingBox())!;
  const scale = Math.min(box.width / 390, box.height / 720);
  const ox = box.x + (box.width - 390 * scale) / 2;
  const oy = box.y;
  const at = (x: number, y: number) => ({ x: ox + x * scale, y: oy + y * scale });
  const charge = at(110, 620);
  const bank = at(305, 620);
  type Seen = { tick: number; ci: number; charge: number; ended: number; deposits: number; wipes: number; cycles: CbCycle[] } | null;
  const read = async (): Promise<Seen> => p.evaluate(() => (window as unknown as { __cbState: Seen }).__cbState) as Promise<Seen>;
  const shot = async (m: string) => { await p.screenshot({ path: `${OUT}/today-${m}-${w}x${h}.png` }); console.log(`${w}x${h} ${m}`); };
  const done = new Set<string>();
  let lastBankCycle = -1;
  let clutches = 0;
  let wipeCycle = -1;
  const t0 = Date.now();
  while (Date.now() - t0 < 90_000) {
    const s = await read();
    if (!s) { await p.waitForTimeout(40); continue; }
    if (s.ended) {
      await p.waitForTimeout(700);
      await shot("buzzer");
      break;
    }
    const cyc = cbCycleAt(s.cycles, s.ci, s.tick + 1);
    const ph = cbPhase(s.cycles, cyc, s.tick + 1);
    if (!done.has("calm") && ph.lit === 0 && !ph.surge && s.charge > 5000 && s.tick > 240) { await shot("calm"); done.add("calm"); }
    if (done.has("calm") && !done.has("warning") && ph.lit === 2 && s.charge > 7000) { await shot("warning"); done.add("warning"); }
    // after two clutch banks, hold through one warning so the surge wipes the charge
    if (wipeCycle >= 0 && !done.has("wipe") && s.wipes > 0) { await p.waitForTimeout(160); await shot("wipe"); done.add("wipe"); }
    // a warning that fizzled wipes nothing: try the next one
    if (wipeCycle >= 0 && cyc !== wipeCycle && !done.has("wipe")) wipeCycle = -1;
    if (clutches >= 2 && wipeCycle < 0 && ph.lit > 0 && s.charge > 1500) { wipeCycle = cyc; console.log(`${w}x${h} holding through warning ${cyc} at tick ${s.tick}`); }
    const holding = wipeCycle === cyc && !done.has("wipe");
    // the last 2 s of calm: keep charging, never bank, so the buzzer catches charge unbanked (a warning is still clutched)
    const late = s.tick > 3480 && ph.lit === 0 && !ph.surge;
    if (!holding && !late && ph.clutch && s.charge > 0 && lastBankCycle !== cyc) {
      await p.touchscreen.tap(bank.x, bank.y);
      lastBankCycle = cyc;
      clutches++;
      if (!done.has("clutch") && done.has("warning")) { await p.waitForTimeout(140); await shot("clutch"); done.add("clutch"); }
      continue;
    }
    if (!ph.surge && (holding || late || ph.lit < 3)) await p.touchscreen.tap(charge.x, charge.y);
    await p.waitForTimeout(40);
  }
  const { chargebankBotRun } = await import("../chargebank-bots");
  for (const [tag, seed, skill] of [["reveal", SEED, "near"], ["reveal-wipe", WIPE_SEED, "weak"]] as const) {
    const raw = chargebankBotRun(seed, "normal", skill).raw;
    await p.goto(`${origin}/chargebank.html?view=reveal&seed=${seed}&answer=${encodeURIComponent(raw)}`, { waitUntil: "networkidle" });
    await p.waitForTimeout(500);
    await shot(tag);
  }
  console.log(`${w}x${h}: saved${errors.length ? ` · page errors: ${errors.join(" | ")}` : ""}`);
  await ctx.close();
}
await browser.close();
await server.close();
process.exit(process.exitCode ?? 0);
