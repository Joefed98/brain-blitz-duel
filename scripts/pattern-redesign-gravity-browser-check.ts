/**
 * pattern-redesign-gravity-browser-check (the Pattern redesign, 14 Dec 2026; headless Chromium, ~3–5 min): Topsy-Turvy's
 * swipe and its 3D board on the real practice screen at 390×844, modelled on three-tilt-browser-check.
 *
 *  1. Same tilts, same state: the intro example's par routes played board by board as swipes on the board with the 3D
 *     view on, as the arrow buttons with it off, and as swipes with it off all send exactly the same answer (the
 *     tilt list the practice grade request carries, before the standard's draft timeline, which the grader splits off
 *     and which carries only the round-clock times of those same drafts), equal to the routes' own encoding, and the server's replay of it
 *     clears every board. So a swipe sends the same tilt as its arrow, and the 3D view changes nothing it observes.
 *  2. The 3D view drew through the 3D run (its canvas over the board, the 2D art hidden under it); with the switch off
 *     there is no 3D canvas and neither three.js nor the view's chunk is ever requested.
 *  3. Fallbacks to the 2D board: reduced motion, Battery saver, no WebGL and a lost WebGL context each leave (or put)
 *     the 2D board showing, with no page error.
 *
 *   bun scripts/pattern-redesign-gravity-browser-check.ts [--url=<origin>]
 */
import type { Browser, Page } from "playwright";
import { encodeGravityTilts } from "../src/lib/duel/gravity";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { bankedIntroExample } from "../src/lib/duel/puzzleBank.server";
import { INTRO_EXAMPLE_SEED } from "../src/lib/duel/puzzleDemo";
import { withSeededRandom } from "../src/lib/duel/random";
import { replayTopsyPuzzle } from "../src/lib/duel/topsy";
import type { GravityDir, GravityPuzzleData } from "../src/lib/duel/types";
import { startServer } from "./arcade-perf";
import { warmUp } from "./browser-load";
import { pinPrePatternDec22 } from "../src/lib/duel/patternDec22";

// gravityRev 10 (22 Dec 2026) deals switch cups and no tilt limits; this check pins the stamps before it (topsy-switch-check proves the new one).
pinPrePatternDec22(true);

const CHROMIUM = process.env.PLAYWRIGHT_CHROMIUM ?? "/opt/pw-browsers/chromium";
const URL_ARG = process.argv.find((a) => a.startsWith("--url="))?.slice(6);
let failures = 0;
const fail = (m: string) => {
  failures++;
  console.log(`FAIL ${m}`);
};
const pass = (m: string) => console.log(`PASS ${m}`);

const example = (bankedIntroExample("gravity") ?? withSeededRandom(INTRO_EXAMPLE_SEED, () => generatePuzzle("gravity", {}))) as unknown as GravityPuzzleData & { boards: unknown[] };
const routes = example.boardSolutions ?? [];
if (routes.length !== example.boards.length) fail(`the intro example stores ${routes.length} routes for ${example.boards.length} boards`);
const tilts = routes.join("").split("") as GravityDir[];
const want = encodeGravityTilts(tilts);
const replay = replayTopsyPuzzle(example as never, tilts);
if (replay.solved) pass(`the intro example's par routes (${tilts.length} tilts over ${routes.length} boards) clear every board on the server's replay`);
else fail("the intro example's par routes don't clear it on the server's replay");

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
  input?: "swipe" | "arrows";
  reduced?: boolean;
  battery?: boolean;
  noWebgl?: boolean;
  loseContext?: boolean;
  /** Wait this long for the 3D board to show before playing (a cold dev server transforms three.js on first ask). */
  wait3dMs?: number;
}
interface Outcome {
  answer: string | null;
  seen3d: number;
  seen2d: number;
  requests: string[];
  errors: string[];
  diag: string;
}

const DELTA: Record<GravityDir, [number, number]> = { U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0], X: [0, 0], Y: [0, 0] };

async function play(browser: Browser, origin: string, mode: Mode): Promise<Outcome> {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, reducedMotion: mode.reduced ? "reduce" : "no-preference" });
  const page = await context.newPage();
  const out: Outcome = { answer: null, seen3d: 0, seen2d: 0, requests: [], errors: [], diag: "" };
  page.on("pageerror", (e) => out.errors.push(String(e.message).split("\n")[0]!));
  page.on("request", (r) => {
    if (/node_modules\/\.vite\/deps\/three|\/three\.module|topsy3d\b|topsy3d\.ts/.test(r.url())) out.requests.push(r.url());
  });
  await page.addInitScript(`window.__duelzEffects = "full";`);
  if (mode.three) await page.addInitScript(`window.__DUELZ_3D__ = ["gravity"];`);
  if (mode.battery) await page.addInitScript(`try { localStorage.setItem("duelz-battery-saver:v1", "1"); } catch {}`);
  if (mode.noWebgl)
    await page.addInitScript(`(() => { const get = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, o) { return /webgl/.test(k) ? null : get.call(this, k, o); }; })();`);
  await page.route("**/_serverFn/**", async (route) => {
    const body = route.request().postData() ?? "";
    const name = serverFnName(route.request().url());
    if (/practiceGenerate/.test(name))
      return route.continue({ postData: body.replace(/("k":\["type","example"\],"v":\[\{"t":1,"s":"\w+"\},)\{"t":2,"s":3\}/, '$1{"t":2,"s":2}') });
    if (/practiceGrade/.test(name) && body.includes('"answer"') && out.answer === null) {
      try {
        const parsed = JSON.parse(body) as { t: { p: { v: { p: { k: string[]; v: { s?: string }[] } }[] } } };
        const inner = parsed.t.p.v[0]!.p;
        const at = inner.k.indexOf("answer");
        // The tilt list; the standard's draft timeline after the record separator is split off by the grader.
        if (at >= 0 && typeof inner.v[at]?.s === "string") out.answer = inner.v[at]!.s!.split("\u001e")[0]!;
      } catch {
        out.errors.push("could not read the grade request");
      }
    }
    return route.continue();
  });
  await page.goto(`${origin}/practice?game=gravity`, { timeout: 300_000 });
  const ready = page.getByRole("button", { name: /ready/i }).first();
  await ready.waitFor({ timeout: 300_000 });
  await ready.click();
  const box = page.locator("[data-topsy-box]").first();
  await box.waitFor({ timeout: 120_000 });
  const sample = async () => {
    const s = await page.evaluate(() => {
      const b = document.querySelector("[data-topsy-box]");
      const tilt = b?.querySelector(".topsy-tilt");
      return { live: !!b, three: !!b?.hasAttribute("data-topsy-3d"), art: tilt ? Number(getComputedStyle(tilt).opacity) : 0 };
    });
    if (!s.live) return;
    if (s.three) out.seen3d++;
    else if (s.art > 0) out.seen2d++;
  };
  if (mode.wait3dMs) await page.locator("[data-topsy-3d]").first().waitFor({ state: "attached", timeout: mode.wait3dMs }).catch(() => undefined);
  await page.waitForTimeout(2500);
  await sample();
  if (mode.loseContext) {
    await page.evaluate(() => {
      const c3 = document.querySelector<HTMLCanvasElement>("[data-topsy-3d-canvas]");
      const gl = c3?.getContext("webgl2");
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
    });
    out.seen3d = 0;
    out.seen2d = 0;
    await page.waitForTimeout(800);
    await sample();
  }
  if (mode.input) {
    const up = page.getByRole("button", { name: "Up", exact: true }).first();
    for (const dir of tilts) {
      // Wait until the board takes input (a finished board holds for a moment before the next one shows).
      const until = Date.now() + 15_000;
      while (Date.now() < until && (await up.isDisabled())) await page.waitForTimeout(80);
      if (mode.input === "arrows") {
        const name = { U: "Up", D: "Down", L: "Left", R: "Right" }[dir as "U" | "D" | "L" | "R"];
        await page.getByRole("button", { name, exact: true }).first().click();
      } else {
        const b = (await box.boundingBox())!;
        const cx = b.x + b.width / 2, cy = b.y + b.height / 2;
        const [dx, dy] = DELTA[dir];
        await page.mouse.move(cx, cy);
        await page.mouse.down();
        for (let i = 1; i <= 6; i++) await page.mouse.move(cx + dx * 12 * i, cy + dy * 12 * i);
        await page.mouse.up();
      }
      await page.waitForTimeout(350);
      await sample();
    }
    const until = Date.now() + 30_000;
    while (out.answer === null && Date.now() < until) await page.waitForTimeout(250);
  }
  out.diag = await page
    .evaluate(async () => {
      const gate = await import(/* @vite-ignore */ "/src/lib/three/gate.ts");
      const w = window as unknown as { __duelzTopsy3dError?: unknown };
      return JSON.stringify({ error: String(w.__duelzTopsy3dError ?? ""), conditions: gate.threeConditionsHold(), webgl: gate.webglAvailable(), on: gate.threeSwitchOn("gravity") });
    })
    .catch((e) => String(e).split("\n")[0]!);
  await context.close();
  return out;
}

const { chromium } = await import("playwright");
const { origin, proc } = await startServer(URL_ARG, 5194);
const browser = await chromium.launch({ executablePath: CHROMIUM });
try {
  await warmUp(browser, `${origin}/practice?game=gravity`, (p: Page) => p.getByRole("button", { name: /ready/i }).first().waitFor({ timeout: 300_000 }));
  // Warm three.js and the view's chunk on the dev server once (unjudged), as warmUp does for the page.
  await play(browser, origin, { three: true, wait3dMs: 300_000 });
  const swipe3d = await play(browser, origin, { three: true, input: "swipe", wait3dMs: 60_000 });
  const arrows2d = await play(browser, origin, { input: "arrows" });
  const swipe2d = await play(browser, origin, { input: "swipe" });
  const runs: [string, Outcome][] = [["swipes, 3D on", swipe3d], ["arrows, 3D off", arrows2d], ["swipes, 3D off", swipe2d]];
  for (const [name, r] of runs) {
    if (r.answer === null) fail(`same tilts: the ${name} run sent no answer`);
    else if (r.answer !== want) fail(`same tilts: the ${name} run sent ${JSON.stringify(r.answer)}, not the routes' ${JSON.stringify(want)}`);
  }
  if (runs.every(([, r]) => r.answer === want))
    pass(`same tilts: swipes with the 3D view on, the arrow buttons with it off and swipes with it off send the identical answer (${tilts.length} tilts, every board cleared on the server's replay)`);
  if (swipe3d.seen3d > 0 && swipe3d.seen2d === 0) pass(`3D: the 3D board drew through the whole 3D run (${swipe3d.seen3d} samples), the 2D art hidden under it`);
  else fail(`3D: the 3D board showed in ${swipe3d.seen3d} of ${swipe3d.seen3d + swipe3d.seen2d} samples (${swipe3d.diag})`);
  if (swipe3d.requests.length > 0) pass("3D: three.js and the view's chunk load with the game when the switch is on");
  else fail("3D: the view's chunk was never requested with the switch on");
  if ([arrows2d, swipe2d].every((r) => r.seen3d === 0 && r.seen2d > 0 && r.requests.length === 0))
    pass("switch off: no 3D canvas, the 2D board throughout, and three.js and the view's chunk were never requested");
  else fail(`switch off: 3D samples ${arrows2d.seen3d + swipe2d.seen3d}, requests ${[...arrows2d.requests, ...swipe2d.requests].slice(0, 3).join(", ")}`);
  for (const [name, mode] of [
    ["reduced motion", { three: true, reduced: true }],
    ["Battery saver", { three: true, battery: true }],
    ["no WebGL", { three: true, noWebgl: true }],
    ["a lost WebGL context", { three: true, loseContext: true }],
  ] as [string, Mode][]) {
    const r = await play(browser, origin, mode);
    if (r.seen3d === 0 && r.seen2d > 0 && r.errors.length === 0) pass(`fallback: ${name} shows the 2D board`);
    else fail(`fallback: ${name}: 3D samples ${r.seen3d}, 2D ${r.seen2d}, errors ${r.errors.join("; ")}`);
  }
  const errs = runs.flatMap(([, r]) => r.errors);
  if (errs.length === 0) pass("no page errors");
  else fail(`page errors: ${errs.slice(0, 3).join("; ")}`);
} finally {
  await browser.close();
  if (proc?.pid) try { process.kill(-proc.pid); } catch { /* gone */ }
}
console.log(failures ? `\npattern-redesign-gravity-browser-check: ${failures} FAIL` : "\npattern-redesign-gravity-browser-check: all PASS");
process.exit(failures ? 1 : 0);
