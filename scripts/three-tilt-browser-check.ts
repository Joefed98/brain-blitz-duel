/**
 * three-tilt-browser-check (14 Dec 2026, the 3D engine's pilot; headless Chromium, ~3 min): Tilt's 3D view on the real
 * practice screen at 390×844, against the 2D renderer.
 *
 *  1. Same run: the intro example's deal played by the oracle's input log (the dev audit hook, applied tick by tick as
 *     taps are) with the 3D view on and off ends on the same sim state (read from the stage's test probe, every field),
 *     byte for byte the server's replay of that input; the 3D canvas drew throughout the 3D run.
 *  2. Taps map identically: the same finger drags, dispatched at the same screen points, queue the same payloads
 *     (`window.__duelzPayloads`) and the same world points with the 3D view on as off.
 *  3. Switch off: no 3D canvas, and neither three.js's chunk nor Tilt's models are ever requested.
 *  4. Fallbacks to 2D: with reduced motion, with Battery saver, with WebGL unavailable and after a lost WebGL context
 *     the 3D canvas never shows (or hides) and the 2D canvas draws the world on its own background.
 *
 *   bun scripts/three-tilt-browser-check.ts [--url=<origin>]
 */
import type { Browser, Page } from "playwright";
import { TILT_REV_TIMED } from "../src/lib/arcade/tiltPlates";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { INTRO_EXAMPLE_SEED } from "../src/lib/duel/puzzleDemo";
import { withSeededRandom } from "../src/lib/duel/random";
import { decodeTiltRun, replayTiltRun } from "../src/lib/duel/tilt";
import { startServer } from "./arcade-perf";
import { warmUp } from "./browser-load";
import { tiltPlatesRunString } from "./tilt-plates-deal";
import { tiltPlatesRun } from "./tilt-plates-oracle";

const CHROMIUM = process.env.PLAYWRIGHT_CHROMIUM ?? "/opt/pw-browsers/chromium";
const URL_ARG = process.argv.find((a) => a.startsWith("--url="))?.slice(6);
let failures = 0;
const fail = (m: string) => {
  failures++;
  console.log(`FAIL ${m}`);
};
const pass = (m: string) => console.log(`PASS ${m}`);

const example = withSeededRandom(INTRO_EXAMPLE_SEED, () => generatePuzzle("tilt", {})) as unknown as { seed: number; tiltRev: number };
// Changed 22 Dec 2026 (routine consequence of tiltRev 15): the example and the oracle's run are tiltRev 15's.
if (example.tiltRev !== TILT_REV_TIMED) fail(`the intro example deals tiltRev ${example.tiltRev}, not today's ${TILT_REV_TIMED}`);
const oracle = { raw: tiltPlatesRunString(example.seed, "normal", tiltPlatesRun(example.seed, undefined, 9).events) };
const oracleEvents = decodeTiltRun(oracle.raw).events;

/** A server function's name from its dev URL (base64 of its file and export; scripts/shots/capture.ts). */
function serverFnName(url: string): string {
  const id = url.split("/_serverFn/")[1]?.split("?")[0] ?? "";
  try {
    return Buffer.from(decodeURIComponent(id), "base64").toString("utf8");
  } catch {
    return id;
  }
}

interface Mode {
  three?: boolean;
  reduced?: boolean;
  battery?: boolean;
  noWebgl?: boolean;
  loseContext?: boolean;
  audit?: boolean;
  drags?: boolean;
}
interface Outcome {
  answer: string | null;
  seen3d: number;
  seen2d: number;
  requests: string[];
  payloads: unknown[];
  points: unknown[];
  errors: string[];
  bg2d: string;
}

async function play(browser: Browser, origin: string, mode: Mode): Promise<Outcome> {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, reducedMotion: mode.reduced ? "reduce" : "no-preference" });
  const page = await context.newPage();
  const out: Outcome = { answer: null, seen3d: 0, seen2d: 0, requests: [], payloads: [], points: [], errors: [], bg2d: "" };
  page.on("pageerror", (e) => out.errors.push(String(e.message).split("\n")[0]!));
  page.on("request", (r) => {
    if (/\/3d\/tilt|node_modules\/\.vite\/deps\/three|\/three\.module|tilt3d|tiltTable3d|tilttable3d/.test(r.url())) out.requests.push(r.url());
  });
  await page.addInitScript(`window.__duelzEffects = "full"; window.__duelzPayloads = []; window.__duelzWorldPoints = [];
    window.__arcadeProbe = (s, over) => { if (over && !window.__final) window.__final = JSON.stringify(s); };`);
  if (mode.three) await page.addInitScript(`window.__DUELZ_3D__ = ["tilt"];`);
  // Tilt's 3D is on for everyone since 24 Dec 2026, so the 2D runs turn it off themselves.
  else await page.addInitScript(`window.__DUELZ_3D__ = [];`);
  if (mode.battery) await page.addInitScript(`try { localStorage.setItem("duelz-battery-saver:v1", "1"); } catch {}`);
  if (mode.noWebgl)
    await page.addInitScript(`(() => { const get = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, o) { return /webgl/.test(k) ? null : get.call(this, k, o); }; })();`);
  if (mode.audit) await page.addInitScript(`window.__DUELZ_AUDIT_INPUT__ = ${JSON.stringify({ events: oracleEvents })};`);
  await page.route("**/_serverFn/**", async (route) => {
    const body = route.request().postData() ?? "";
    const name = serverFnName(route.request().url());
    if (/practiceGenerate/.test(name))
      return route.continue({ postData: body.replace(/("k":\["type","example"\],"v":\[\{"t":1,"s":"\w+"\},)\{"t":2,"s":3\}/, '$1{"t":2,"s":2}') });
    if (/practiceGrade/.test(name) && body.includes('"answer"') && out.answer === null) {
      // Seroval: the data's keys and values side by side (as scripts/shots/capture.ts reads them).
      try {
        const parsed = JSON.parse(body) as { t: { p: { v: { p: { k: string[]; v: { s?: string }[] } }[] } } };
        const inner = parsed.t.p.v[0]!.p;
        const at = inner.k.indexOf("answer");
        if (at >= 0 && typeof inner.v[at]?.s === "string") out.answer = inner.v[at]!.s!;
      } catch {
        out.errors.push("could not read the grade request");
      }
    }
    return route.continue();
  });
  await page.goto(`${origin}/practice?game=tilt`, { timeout: 300_000 });
  const ready = page.getByRole("button", { name: /ready/i }).first();
  await ready.waitFor({ timeout: 300_000 });
  await ready.click();
  await page.locator("[data-game-stage] canvas.puzzle-board").first().waitFor({ timeout: 120_000 });
  const sample = async () => {
    const s = await page.evaluate(() => {
      const c3 = document.querySelector<HTMLCanvasElement>("[data-three-view]");
      const c2 = document.querySelector<HTMLCanvasElement>("[data-game-stage] canvas.puzzle-board");
      return { live: !!c2, three: !!c3 && c3.style.visibility === "visible", bg: c2 ? getComputedStyle(c2).backgroundColor : "" };
    });
    if (!s.live) return;
    if (s.three) out.seen3d++;
    else out.seen2d++;
    out.bg2d = s.bg;
  };
  await page.waitForTimeout(2500);
  await sample();
  if (mode.loseContext) {
    await page.evaluate(() => {
      const c3 = document.querySelector<HTMLCanvasElement>("[data-three-view]");
      const gl = c3?.getContext("webgl2");
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
    });
    out.seen3d = 0;
    out.seen2d = 0;
    await page.waitForTimeout(800);
    await sample();
  }
  if (mode.drags) {
    const box = (await page.locator("[data-game-stage] canvas.puzzle-board").first().boundingBox())!;
    for (let k = 0; k < 4; k++) {
      const y = box.y + box.height * (0.3 + 0.1 * k);
      await page.mouse.move(box.x + box.width * 0.2, y);
      await page.mouse.down();
      for (let i = 1; i <= 12; i++) await page.mouse.move(box.x + box.width * (0.2 + 0.05 * i) + k, y + i);
      await page.mouse.up();
    }
    out.payloads = await page.evaluate(() => (window as unknown as { __duelzPayloads: unknown[] }).__duelzPayloads);
    out.points = await page.evaluate(() => (window as unknown as { __duelzWorldPoints: unknown[] }).__duelzWorldPoints);
  }
  if (mode.audit) {
    const until = Date.now() + 150_000;
    while (out.answer === null && Date.now() < until) {
      await sample();
      // The run's final sim state, from the stage's own test probe (lib/fx/arcade.ts __arcadeProbe). Grading needs the
      // server's sign-in, which a sandbox may not reach; the state the stage stepped to is the run.
      out.answer = await page.evaluate(() => (window as unknown as { __final?: string }).__final ?? null);
      if (out.answer === null) await page.waitForTimeout(1000);
    }
  }
  await context.close();
  return out;
}

const { chromium } = await import("playwright");
const { origin, proc } = await startServer(URL_ARG, 5192);
const browser = await chromium.launch({ executablePath: CHROMIUM });
try {
  await warmUp(browser, `${origin}/practice?game=tilt`, (p: Page) => p.getByRole("button", { name: /ready/i }).first().waitFor({ timeout: 300_000 }));
  // 1. Same run, 3D on and off.
  const on = await play(browser, origin, { three: true, audit: true });
  const off = await play(browser, origin, { audit: true });
  const server = replayTiltRun(example.seed, oracle.raw, TILT_REV_TIMED);
  const want = JSON.stringify(server.state);
  if (!on.answer || !off.answer) fail(`same run: the run did not end (3D ${on.answer ? "yes" : "no"}, 2D ${off.answer ? "yes" : "no"})`);
  else if (on.answer !== off.answer) {
    const a = JSON.parse(on.answer) as Record<string, unknown>, b = JSON.parse(off.answer) as Record<string, unknown>, w = server.state as unknown as Record<string, unknown>;
    const keys = Object.keys({ ...a, ...b }).filter((k) => JSON.stringify(a[k]) !== JSON.stringify(b[k]) && k !== "list");
    fail(`same run: the final sim state differs with the 3D view on and off: ${keys.map((k) => `${k} 3D ${JSON.stringify(a[k])} 2D ${JSON.stringify(b[k])} server ${JSON.stringify(w[k])}`).join("; ").slice(0, 900)}`);
  }
  else if (on.answer !== want) fail(`same run: the page's final state differs from the server's replay of the same input (score ${server.score})`);
  else {
    const st = JSON.parse(on.answer) as { tick: number; mazes: number };
    pass(`same run: the oracle's input (${oracleEvents.length} events) on the intro example ends on the identical sim state with the 3D view on and off (tick ${st.tick}, ${st.mazes} mazes), byte for byte the server's replay, which scores ${server.score}`);
  }
  if (on.seen3d > 0 && on.seen2d === 0) pass(`same run: the 3D view drew the whole 3D run (${on.seen3d} samples)`);
  else fail(`same run: the 3D view showed in ${on.seen3d} of ${on.seen3d + on.seen2d} samples`);
  if (off.seen3d === 0 && off.requests.length === 0) pass("switch off: no 3D canvas, and three.js and Tilt's models were never requested");
  else fail(`switch off: 3D samples ${off.seen3d}, requests ${off.requests.join(", ")}`);
  // Changed 24 Dec 2026 (routine consequence of the December 2026 look): tiltRev 15 draws the walnut table's own models (was tilt.glb).
  if (on.requests.some((u) => /\/3d\/tilttable\/tilttable\.glb/.test(u))) pass("switch on: tilttable.glb loaded with the game");
  else fail("switch on: tilttable.glb was not requested");
  if (process.argv.includes("--same-only")) process.exit(failures ? 1 : 0);
  // 2. Taps.
  const t3 = await play(browser, origin, { three: true, drags: true });
  const t2 = await play(browser, origin, { drags: true });
  if (t3.seen3d === 0) fail("taps: the 3D view was not showing");
  if (t3.payloads.length > 0 && JSON.stringify(t3.payloads) === JSON.stringify(t2.payloads) && JSON.stringify(t3.points) === JSON.stringify(t2.points))
    pass(`taps: ${t3.payloads.length} payloads and ${t3.points.length} world points from the same drags are identical with the 3D view on and off`);
  else fail(`taps: payloads differ (3D ${t3.payloads.length}, 2D ${t2.payloads.length}): ${JSON.stringify(t3.payloads.slice(0, 3))} vs ${JSON.stringify(t2.payloads.slice(0, 3))}`);
  // 4. Fallbacks.
  for (const [name, mode] of [
    ["reduced motion", { three: true, reduced: true }],
    ["Battery saver", { three: true, battery: true }],
    ["no WebGL", { three: true, noWebgl: true }],
    ["a lost WebGL context", { three: true, loseContext: true }],
  ] as [string, Mode][]) {
    const r = await play(browser, origin, mode);
    const bgOk = r.bg2d !== "" && r.bg2d !== "rgba(0, 0, 0, 0)";
    if (r.seen3d === 0 && r.seen2d > 0 && bgOk && r.errors.length === 0) pass(`fallback: ${name} draws the 2D renderer (2D canvas on its own background ${r.bg2d})`);
    else fail(`fallback: ${name}: 3D samples ${r.seen3d}, 2D ${r.seen2d}, background ${r.bg2d}, errors ${r.errors.join("; ")}`);
  }
  const errs = [...on.errors, ...off.errors, ...t3.errors, ...t2.errors];
  if (errs.length === 0) pass("no page errors");
  else fail(`page errors: ${errs.slice(0, 3).join("; ")}`);
} finally {
  await browser.close();
  if (proc?.pid) try { process.kill(-proc.pid); } catch { /* gone */ }
}
console.log(failures ? `\nthree-tilt-browser-check: ${failures} FAIL` : "\nthree-tilt-browser-check: all PASS");
process.exit(failures ? 1 : 0);
