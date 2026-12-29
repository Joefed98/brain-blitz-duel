/**
 * The arcade frame-rate pass's measuring tool (24 Dec 2026; a tool, not a check; docs/audit-dec24/frame-rate.md).
 *
 * Plays each arcade game's recorded run on today's stamp (scripts/fixtures/replay-runs.json) in the real practice screen of
 * a production-style build (scripts/frame-rate-build.sh), input by input through the dev audit hook, and measures it in
 * headless Chromium. It is a browser on a server, not a phone: the numbers rank the games, they promise nothing.
 *
 *   scripts/frame-rate-build.sh <commit> <folder>
 *   bun scripts/frame-rate.ts --dir=<folder> [<id> ...] [--mode=frames|raster|adaptive|memory] [--json=<path>]
 *       [--jobs=2]      games at once, each browser held to its own two cores
 *       [--view=2d|3d|both|shipped]  shipped (default): what players get, and the 2D fallback of a game that ships in 3D
 *       [--full3d]      the 3D full tier (a phone's materials and shadows) even on this machine's software WebGL
 *       [--dpr=2] [--size=390x844] [--rates=1,4,6] [--no-profile] [--rounds=10]
 *
 * frames    effects pinned full; two stretches of the run (30 % and 65 % through), each at every CPU rate; then a CPU
 *           profile and a count of canvas and WebGL calls a frame.
 * raster    every canvas painted in software at once and every draw call timed, by the function that asked for it.
 * adaptive  the governor on (lib/fx/lowEnd.ts) at 4x and 6x: when it steps down, and the frame rate it reaches.
 * memory    ten whole rounds in a row on one page (Play again), the page's clock run fast; the heap after a forced GC.
 *
 * Observes only. The page's clock is sped up only between measured stretches. Every request that isn't to the local server
 * is refused, so nothing here can reach the live project.
 */
import { spawn, type ChildProcess } from "node:child_process";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import type { Browser, CDPSession, Page } from "playwright";

import { THREE_ENGINE_GAMES } from "../src/config/threeConfig";
import { decodeInputEvents, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import { ACTIVE_ARCADE_GAMES } from "../src/lib/arcade/arcadeFxGames.renderer";
import { splitPuzzle } from "../src/lib/duel/secrets";
import type { PuzzleData } from "../src/lib/duel/types";
import { followSourceFor, makeStepper, parseRun, replayToEnd } from "../src/lib/replay/steppers";
import { THREE_VIEWS } from "../src/lib/three/gate";

const args = process.argv.slice(2);
const opt = (name: string) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const DIR = opt("dir");
const MODE = opt("mode") ?? "frames";
const VIEW = opt("view") ?? "shipped";
const FULL3D = args.includes("--full3d");
const JOBS = Number(opt("jobs") ?? 2);
const DPR = Number(opt("dpr") ?? 2);
const [VW, VH] = (opt("size") ?? "390x844").split("x").map(Number) as [number, number];
const RATES = (opt("rates") ?? "1,4,6").split(",").map(Number);
const PROFILE = !args.includes("--no-profile");
const ROUNDS = Number(opt("rounds") ?? 10);
const PORT = Number(opt("port") ?? 5310);
const ONLY = args.filter((a) => !a.startsWith("--"));
const CHROMIUM = process.env.PLAYWRIGHT_CHROMIUM ?? "/opt/pw-browsers/chromium";
/** A throwaway key for the local server only: the tool seals the recorded deal with it, as the server would. */
const SEAL_KEY = "frame-rate-local-only";

/* ------------------------------------------------------------ the page's side */

const INIT = String.raw`(() => {
  const now0 = performance.now.bind(performance), raf0 = window.requestAnimationFrame.bind(window);
  // The page's clock: real time, or run fast between measured stretches.
  let k = 1, rb = now0(), vb = rb, lastV = 0;
  const v = (r) => vb + (r - rb) * k;
  performance.now = () => v(now0());
  const fr = (window.__fr = { on: false, gaps: [], script: [], work: [], tick: 0, over: false, until: 0, gl: { calls: 0, tris: 0, uploads: 0, frames: 0 }, ops: {}, opFrames: 0, reduced: [], three: [], ends: 0 });
  fr.warp = (n) => { const r = now0(); vb = v(r); rb = r; k = n; };
  fr.start = () => { fr.gaps = []; fr.script = []; fr.work = []; fr.gl = { calls: 0, tris: 0, uploads: 0, frames: 0 }; last = 0; curT = -1; fr.on = true; };
  fr.stop = () => { fr.on = false; return { gaps: fr.gaps, script: fr.script, work: fr.work, gl: fr.gl }; };
  let curT = -1, last = 0, script = 0;
  const done = new MessageChannel();
  done.port1.onmessage = (e) => { if (fr.on) fr.work.push(now0() - e.data); };
  window.requestAnimationFrame = (cb) => raf0((t) => {
    const vt = Math.max(lastV, v(t));
    lastV = vt;
    if (!fr.on || fr.over) return cb(vt);
    if (t !== curT) {
      if (curT >= 0) fr.script.push(script);
      if (last) fr.gaps.push(t - last);
      last = t; curT = t; script = 0; fr.gl.frames++;
      done.port2.postMessage(t);
    }
    const a = now0();
    cb(vt);
    script += now0() - a;
  });
  window.__arcadeProbe = (state, over) => {
    fr.tick = state.tick || 0;
    if (over && !fr.over) fr.ends++;
    fr.over = over;
    if (fr.until && (fr.tick >= fr.until || over)) { fr.until = 0; fr.warp(1); }
  };
  fr.skipTo = (tick, speed) => { fr.until = tick; fr.warp(speed); };
  // When the governor steps down, and when the 3D view comes and goes (page time).
  new MutationObserver(() => {
    const level = document.documentElement.dataset.reducedEffects || "0";
    if ((fr.reduced.at(-1) || ["0"])[0] !== level) fr.reduced.push([level, now0()]);
    const three = document.querySelector("[data-three-shown]") ? 1 : 0;
    if ((fr.three.at(-1) || [0])[0] !== three) fr.three.push([three, now0()]);
  }).observe(document, { attributes: true, subtree: true, childList: true });
  // WebGL calls a frame.
  for (const C of [window.WebGL2RenderingContext, window.WebGLRenderingContext]) {
    if (!C) continue;
    const P = C.prototype;
    const count = (name, tris) => { const f = P[name]; if (f) P[name] = function (...a) { if (fr.until) return; if (fr.on) { fr.gl.calls++; fr.gl.tris += tris(a); } return f.apply(this, a); }; };
    const t = (mode, n) => (mode === 4 ? n / 3 : mode === 5 || mode === 6 ? Math.max(0, n - 2) : 0);
    count("drawElements", (a) => t(a[0], a[1])); count("drawArrays", (a) => t(a[0], a[2]));
    count("drawElementsInstanced", (a) => t(a[0], a[1]) * a[4]); count("drawArraysInstanced", (a) => t(a[0], a[2]) * a[3]);
    for (const n of ["texImage2D", "texSubImage2D", "bufferData", "bufferSubData"]) { const f = P[n]; if (f) P[n] = function (...a) { if (fr.on) fr.gl.uploads++; return f.apply(this, a); }; }
  }
  // Canvas calls a frame, counted only when asked (it slows the page).
  fr.countOps = () => {
    const P = CanvasRenderingContext2D.prototype;
    fr.ops = {}; fr.opFrames = 0;
    let going = true;
    const kept = {};
    const add = (n) => { fr.ops[n] = (fr.ops[n] || 0) + 1; };
    for (const n of ["fill", "stroke", "fillRect", "strokeRect", "clearRect", "drawImage", "fillText", "strokeText", "clip", "createLinearGradient", "createRadialGradient", "createPattern", "measureText", "getImageData", "putImageData", "save"]) {
      const f = (kept[n] = P[n]);
      P[n] = function (...a) {
        add(n);
        if (this.shadowBlur > 0 && /fill|stroke|drawImage/.test(n)) add("shadowed");
        if (this.filter && this.filter !== "none") add("filtered");
        if (/fill|stroke|drawImage/.test(n) && this.globalCompositeOperation !== "source-over") add("blended");
        if (n === "fillRect" || n === "drawImage") {
          const m = this.getTransform();
          const [w, h] = n === "fillRect" ? [a[2], a[3]] : a.length === 9 ? [a[7], a[8]] : a.length === 5 ? [a[3], a[4]] : [a[0].width || 0, a[0].height || 0];
          const px = Math.min(1, Math.abs((m.a * m.d - m.b * m.c) * w * h) / Math.max(1, this.canvas.width * this.canvas.height));
          fr.ops.cover = (fr.ops.cover || 0) + px;
          if (px > 0.5) add("full-canvas layers");
        }
        return f.apply(this, a);
      };
    }
    const make = document.createElement.bind(document);
    document.createElement = (t, o) => { if (String(t).toLowerCase() === "canvas") add("new canvas"); return make(t, o); };
    const step = () => { if (!going) return; fr.opFrames++; raf0(step); };
    raf0(step);
    fr.endOps = () => { going = false; Object.assign(P, kept); document.createElement = make; return { ops: fr.ops, n: fr.opFrames }; };
  };
})();`;

/* ------------------------------------------------------------ the recorded runs */

interface Recorded { type: string; puzzle: PuzzleData; answer: string; events: ArcadeInputEvent[]; taps: number[] | null; ticks: number }

const RUNS = (JSON.parse(readFileSync(new URL("./fixtures/replay-runs.json", import.meta.url), "utf8")) as { runs: { type: string; puzzle: PuzzleData; answer: string }[] }).runs;

/** The game's latest recorded run (the last added is on today's stamp). */
export function recordedRun(type: string): Recorded {
  const run = RUNS.filter((r) => r.type === type).at(-1);
  if (!run) throw new Error(`${type}: no recorded run`);
  const stepper = makeStepper(run.puzzle, run.answer);
  if (!stepper) throw new Error(`${type}: no stepper`);
  const field = parseRun(run.answer).inputField;
  const taps = followSourceFor(run.puzzle)?.taps ? field.split(",").map(Number).filter(Number.isInteger) : null;
  return { type, puzzle: run.puzzle, answer: run.answer, events: taps ? taps.map((t) => ({ t, k: 0, a: 0, b: 0, c: 0, d: 0 })) as never : [...decodeInputEvents(field)], taps, ticks: replayToEnd(stepper).ticks };
}

let nodeId = 1000;
/** A plain value in the server functions' wire form (Seroval's JSON). */
function wire(v: unknown): unknown {
  if (v === null || v === undefined) return { t: 2, s: v === null ? 0 : 1 };
  if (typeof v === "boolean") return { t: 2, s: v ? 2 : 3 };
  if (typeof v === "number") return { t: 0, s: v };
  if (typeof v === "string") return { t: 1, s: JSON.stringify(v).slice(1, -1).replace(/</g, "\\x3C") };
  if (Array.isArray(v)) return { t: 9, i: nodeId++, a: v.map(wire), o: 0 };
  const entries = Object.entries(v as object).filter(([, x]) => x !== undefined);
  return { t: 10, i: nodeId++, p: { k: entries.map(([k]) => k), v: entries.map(([, x]) => wire(x)) }, o: 0 };
}

async function dealReply(run: Recorded): Promise<string> {
  process.env["PRACTICE_SEAL_KEY"] = SEAL_KEY;
  const { sealDeal } = await import("../src/lib/duel/practiceSeal.server");
  const { pub, priv } = splitPuzzle(run.puzzle);
  const sealed = await sealDeal(pub as PuzzleData, priv as Record<string, unknown>, { __dealtAt: Date.now() });
  return JSON.stringify(wire({ result: { puzzle: pub, sealed }, error: undefined, context: {} }));
}

/* ------------------------------------------------------------ the browser */

const median = (a: number[]) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)] ?? 0;
const mean = (a: number[]) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
const at = (a: number[], q: number) => [...a].sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * q))] ?? 0;
const round = (x: number, d = 1) => Number(x.toFixed(d));

export interface Stretch { rate: number; frames: number; frameMs: number; worstMs: number; p95Ms: number; dropped: number; scriptMs: number; workMs: number; work95: number; calls: number; tris: number; uploads: number }

function summarise(rate: number, parts: { gaps: number[]; script: number[]; work: number[]; gl: { calls: number; tris: number; uploads: number; frames: number } }[]): Stretch {
  const gaps = parts.flatMap((p) => p.gaps), script = parts.flatMap((p) => p.script), work = parts.flatMap((p) => p.work);
  const wanted = gaps.reduce((a, b) => a + b, 0) / (1000 / 60);
  const gl = parts.reduce((s, p) => ({ calls: s.calls + p.gl.calls, tris: s.tris + p.gl.tris, uploads: s.uploads + p.gl.uploads, frames: s.frames + p.gl.frames }), { calls: 0, tris: 0, uploads: 0, frames: 0 });
  const n = Math.max(1, gl.frames);
  return {
    rate, frames: gaps.length, frameMs: round(mean(gaps)), worstMs: round(Math.max(0, ...gaps)), p95Ms: round(at(gaps, 0.95)),
    dropped: round(Math.max(0, 1 - gaps.length / Math.max(1, wanted)) * 100), scriptMs: round(mean(script), 2), workMs: round(mean(work), 2), work95: round(at(work, 0.95), 2),
    calls: Math.round(gl.calls / n), tris: Math.round(gl.tris / n), uploads: Math.round(gl.uploads / n),
  };
}

export async function openGame(browser: Browser, run: Recorded, three: boolean, effects: "full" | null, extra?: string) {
  const context = await browser.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: DPR, serviceWorkers: "block" });
  const page = await context.newPage();
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e.message).split("\n")[0]!));
  await page.addInitScript(`window.__DUELZ_3D__ = ${JSON.stringify(three ? [run.type] : [])};${FULL3D ? "window.__DUELZ_3D_FULL__ = true;" : ""}${effects ? `window.__duelzEffects = "${effects}";` : ""}window.__DUELZ_AUDIT_INPUT__ = ${JSON.stringify(run.taps ? { taps: run.taps, events: run.events } : { events: run.events })};`);
  await page.addInitScript(INIT);
  if (extra) await page.addInitScript(extra);
  const reply = await dealReply(run);
  await page.route("**/*", (route) => {
    const r = route.request();
    if (!r.url().startsWith(`http://127.0.0.1:${PORT}`)) return /^(data|blob):/.test(r.url()) ? route.continue() : route.abort();
    // Practice's deal: the recorded one. Its request is the one that names a type and whether it is the example.
    if (r.url().includes("/_serverFn/") && /"k":\["type","example"/.test(r.postData() ?? "")) return route.fulfill({ status: 200, contentType: "application/json", headers: { "x-tss-serialized": "true" }, body: reply });
    return route.continue();
  });
  await page.goto(`http://127.0.0.1:${PORT}/practice?game=${run.type}`, { waitUntil: "domcontentloaded" });
  const ready = page.getByRole("button", { name: /^Ready/ }).first();
  await ready.waitFor({ timeout: 60_000 });
  await page.waitForTimeout(700);
  await ready.click();
  await page.locator("[data-game-stage] canvas").first().waitFor({ timeout: 60_000 });
  await page.waitForFunction(() => (window as never as { __fr: { tick: number } }).__fr.tick > 0, null, { timeout: 40_000 });
  if (three) await page.waitForFunction(() => !!document.querySelector("[data-three-shown]"), null, { timeout: 40_000 }).catch(() => {});
  const cdp = await context.newCDPSession(page);
  return { context, page, cdp, errors };
}

const fr = (page: Page, code: string) => page.evaluate(`(() => { const fr = window.__fr; return (${code}); })()`) as Promise<never>;
/** Circuit's recorded taps only land at real speed, so it is walked to a nearer place instead of run there. */
const AT_REAL_SPEED = new Set(["circuit"]);
const skipTo = async (page: Page, tick: number, game = "") => {
  if (AT_REAL_SPEED.has(game)) tick = Math.min(tick, (await fr(page, "fr.tick") as number) + 240);
  await fr(page, `fr.skipTo(${tick}, ${AT_REAL_SPEED.has(game) ? 1 : 10})`);
  await page.waitForFunction(() => (window as never as { __fr: { until: number } }).__fr.until === 0, null, { timeout: 90_000, polling: 100 });
  await page.waitForTimeout(400);
};
const canvases = (page: Page) => page.evaluate(() => [...document.querySelectorAll("canvas")].map((c) => `${c.width}x${c.height}${c.hasAttribute("data-arena-scene") ? " scene" : c.hasAttribute("data-arena-ambient") ? " ambient" : c.hasAttribute("data-three-view") ? " 3d" : ""}`));

/** Self time a frame by function, from a CPU profile. */
function byFunction(profile: { nodes: { id: number; callFrame: { functionName: string; url: string }; children?: number[] }[]; samples: number[]; timeDeltas: number[] }, frames: number): [string, number][] {
  const byId = new Map(profile.nodes.map((n) => [n.id, n]));
  const out = new Map<string, number>();
  profile.samples.forEach((id, i) => {
    const { functionName, url } = byId.get(id)!.callFrame;
    if (functionName === "(idle)") return;
    const key = url ? `${functionName || "(anon)"} [${url.split("/").pop()!.replace(/-[\w-]{8}\.js$/, "")}]` : functionName;
    out.set(key, (out.get(key) ?? 0) + (profile.timeDeltas[i] ?? 0) / 1000);
  });
  return [...out].map(([k, ms]) => [k, round(ms / Math.max(1, frames), 2)] as [string, number]).sort((a, b) => b[1] - a[1]).slice(0, 25);
}

export interface FramesResult { game: string; view: "2d" | "3d"; shown3d: boolean; ticks: number; stretches: Stretch[]; canvases: string[]; profile?: [string, number][]; ops?: Record<string, number>; errors: string[] }

async function frames(browser: Browser, run: Recorded, three: boolean): Promise<FramesResult> {
  const { context, page, cdp, errors } = await openGame(browser, run, three, "full");
  try {
    const parts = new Map<number, Parameters<typeof summarise>[1]>(RATES.map((r) => [r, []]));
    const out: FramesResult = { game: run.type, view: three ? "3d" : "2d", shown3d: await page.evaluate(() => !!document.querySelector("[data-three-shown]")), ticks: run.ticks, stretches: [], canvases: [], errors };
    // A stretch needs about 9 s of run (540 ticks at real speed), the profile 3 s more; a short run starts sooner.
    for (const share of [0.3, 0.65]) {
      await skipTo(page, Math.max(30, Math.min(Math.round(run.ticks * share), run.ticks - (share < 0.5 ? 1450 : 600))), run.type);
      for (const rate of RATES) {
        await cdp.send("Emulation.setCPUThrottlingRate", { rate });
        await page.waitForTimeout(250);
        await fr(page, "fr.start()");
        await page.waitForTimeout(rate === 1 ? 1800 : 2600);
        parts.get(rate)!.push(await fr(page, "fr.stop()"));
      }
      await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
      if (share > 0.5 || !PROFILE) continue;
      out.canvases = await canvases(page);
      await cdp.send("Profiler.enable");
      await cdp.send("Profiler.setSamplingInterval", { interval: 250 });
      await fr(page, "fr.start()");
      await cdp.send("Profiler.start");
      await page.waitForTimeout(1300);
      const { profile } = (await cdp.send("Profiler.stop")) as never as { profile: Parameters<typeof byFunction>[0] };
      const got = (await fr(page, "fr.stop()")) as { gaps: number[] };
      out.profile = byFunction(profile, got.gaps.length);
      await cdp.send("Profiler.disable");
      await fr(page, "fr.countOps()");
      await page.waitForTimeout(600);
      const ops = (await fr(page, "fr.endOps()")) as { ops: Record<string, number>; n: number };
      out.ops = Object.fromEntries(Object.entries(ops.ops).map(([k, n]) => [k, round(n / Math.max(1, ops.n), 1)] as const).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]));
    }
    if (out.canvases.length === 0) out.canvases = await canvases(page);
    out.stretches = RATES.map((r) => summarise(r, parts.get(r)!));
    return out;
  } catch (e) {
    throw new Error(`${String((e as Error).message).split("\n")[0]} at ${JSON.stringify(await fr(page, "({ tick: fr.tick, over: fr.over, ends: fr.ends, until: fr.until })").catch(() => "?"))}`);
  } finally {
    await context.close();
  }
}

export interface RasterResult { game: string; view: "2d" | "3d"; perFrameMs: number; calls: [string, number, number][]; callers: [string, number, number][] }

/** Every canvas painted at once in software and every call timed: where painting goes, by call and by the function asking. */
const RASTER_INIT = String.raw`(() => {
  const get = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (kind, o) { return kind === "2d" ? get.call(this, kind, { ...(o || {}), willReadFrequently: true }) : get.call(this, kind, o); };
  Error.stackTraceLimit = 7;
  const now = performance.now.bind(performance);
  const r = (window.__raster = { on: false, calls: {}, callers: {} });
  const P = CanvasRenderingContext2D.prototype, gid = P.getImageData;
  const add = (m, k, ms) => { const e = (m[k] = m[k] || [0, 0]); e[0] += ms; e[1]++; };
  for (const name of ["fill", "stroke", "fillRect", "strokeRect", "clearRect", "drawImage", "fillText", "strokeText", "putImageData"]) {
    const f = P[name];
    P[name] = function (...a) {
      if (!r.on || !this.canvas || !this.canvas.width) return f.apply(this, a);
      gid.call(this, 0, 0, 1, 1);
      const t = now();
      const out = f.apply(this, a);
      gid.call(this, 0, 0, 1, 1);
      const ms = now() - t;
      const src = a[0] && name === "drawImage" ? "(" + (a[0].width || 0) + "x" + (a[0].height || 0) + ")" : "";
      const how = (this.shadowBlur > 0 ? " +shadow" : "") + (this.globalCompositeOperation !== "source-over" ? " " + this.globalCompositeOperation : "") + (this.filter && this.filter !== "none" ? " +filter" : "");
      add(r.calls, name + src + how, ms);
      const at = (new Error().stack || "").split("\n").slice(2, 6).map((l) => (l.match(/at (?:Object\.|Array\.)?(\S+) \(/) || [, "·"])[1]).join(" < ");
      add(r.callers, name + src + how + "  " + at, ms);
      return out;
    };
  }
})();`;

async function raster(browser: Browser, run: Recorded, three: boolean): Promise<RasterResult> {
  const { context, page } = await openGame(browser, run, three, "full", RASTER_INIT);
  try {
    await skipTo(page, Math.max(30, Math.min(Math.round(run.ticks * 0.45), run.ticks - 500)), run.type);
    await fr(page, "(window.__raster.on = true, fr.start())");
    await page.waitForTimeout(4000);
    const got = (await fr(page, "({ n: fr.stop().gaps.length, calls: window.__raster.calls, callers: window.__raster.callers })")) as { n: number; calls: Record<string, [number, number]>; callers: Record<string, [number, number]> };
    const n = Math.max(1, got.n);
    const top = (m: Record<string, [number, number]>, k: number) => Object.entries(m).map(([key, [ms, c]]) => [key, round(ms / n, 2), round(c / n, 1)] as [string, number, number]).sort((a, b) => b[1] - a[1]).slice(0, k);
    return { game: run.type, view: three ? "3d" : "2d", perFrameMs: round(Object.values(got.calls).reduce((a, [ms]) => a + ms, 0) / n, 2), calls: top(got.calls, 14), callers: top(got.callers, 16) };
  } finally {
    await context.close();
  }
}

export interface AdaptiveResult { game: string; view: "2d" | "3d"; rate: number; stepped: [string, number][]; threeGone: number | null; before: Stretch; after: Stretch; ratioCanvases: string[] }

/**
 * The governor on: when it steps down at a CPU rate, and the frames before and after. Played from the start at real
 * speed: the rule times each frame by the page's clock, so a fast-forward would look like a slow phone to it.
 */
async function adaptive(browser: Browser, run: Recorded, three: boolean): Promise<AdaptiveResult[]> {
  const out: AdaptiveResult[] = [];
  for (const rate of RATES.filter((r) => r > 1)) {
    const { context, page, cdp } = await openGame(browser, run, three, null);
    try {
      await page.waitForFunction(() => (window as never as { __fr: { tick: number } }).__fr.tick > 60, null, { timeout: 60_000 });
      const early = (await fr(page, "fr.reduced.length")) as number;
      await cdp.send("Emulation.setCPUThrottlingRate", { rate });
      const start = (await page.evaluate(() => performance.now())) as number;
      await fr(page, "fr.start()");
      await page.waitForTimeout(2000);
      const before = summarise(rate, [await fr(page, "fr.stop()")]);
      await page.waitForTimeout(6000);
      await fr(page, "fr.start()");
      await page.waitForTimeout(3000);
      const after = summarise(rate, [await fr(page, "fr.stop()")]);
      const log = (await fr(page, "({ reduced: fr.reduced, three: fr.three })")) as { reduced: [string, number][]; three: [number, number][] };
      if (early) console.log(`${run.type}: stepped down before the CPU was slowed`);
      out.push({ game: run.type, view: three ? "3d" : "2d", rate, stepped: log.reduced.map(([l, t]) => [l, round((t - start) / 1000)]), threeGone: log.three.filter(([on]) => !on).map(([, t]) => round((t - start) / 1000))[0] ?? null, before, after, ratioCanvases: await canvases(page) });
    } finally {
      await context.close();
    }
  }
  return out;
}

export interface MemoryResult { game: string; view: "2d" | "3d"; heapMb: number[]; nodes: number[]; canvasMb: number[]; rssMb: number[]; rounds: number }

/** The browser processes' private memory (Linux), MB: this browser's own, by its user data folder. */
function rss(browserPid: number): number {
  const kids = new Map<number, number[]>();
  for (const p of readdirSync("/proc")) {
    if (!/^\d+$/.test(p)) continue;
    try {
      const s = readFileSync(`/proc/${p}/stat`, "utf8");
      const parent = Number(s.slice(s.lastIndexOf(")") + 2).split(" ")[1]);
      kids.set(parent, [...(kids.get(parent) ?? []), Number(p)]);
    } catch { /* gone */ }
  }
  let kb = 0;
  const walk = (p: number) => {
    try {
      for (const m of readFileSync(`/proc/${p}/smaps_rollup`, "utf8").matchAll(/Private_(?:Clean|Dirty):\s+(\d+)/g)) kb += Number(m[1]);
    } catch { /* gone */ }
    for (const c of kids.get(p) ?? []) walk(c);
  };
  walk(browserPid);
  return round(kb / 1024, 0);
}

async function memory(browser: Browser, pid: number, run: Recorded, three: boolean): Promise<MemoryResult> {
  const { context, page, cdp } = await openGame(browser, run, three, "full");
  const out: MemoryResult = { game: run.type, view: three ? "3d" : "2d", heapMb: [], nodes: [], canvasMb: [], rssMb: [], rounds: 0 };
  try {
    // Every canvas the page has made and still holds, on screen or not.
    for (let n = 1; n <= ROUNDS; n++) {
      await fr(page, `(fr.skipTo(${run.ticks + 5000}, 10), 0)`);
      const again = page.getByRole("button", { name: /^Play again/i }).first();
      const next = page.getByRole("button", { name: /^(Continue|See your score|Next|Skip)/i }).first();
      const until = Date.now() + 90_000;
      while (!(await again.isVisible().catch(() => false)) && Date.now() < until) {
        if (await next.isVisible().catch(() => false)) await next.dispatchEvent("click").catch(() => {}); // not click(): a box that bobs (Hover) never holds still for it
        await page.waitForTimeout(200);
      }
      await fr(page, "(fr.warp(1), 0)");
      await cdp.send("HeapProfiler.collectGarbage");
      const m = Object.fromEntries(((await cdp.send("Performance.enable"), await cdp.send("Performance.getMetrics")) as { metrics: { name: string; value: number }[] }).metrics.map((x) => [x.name, x.value]));
      out.heapMb.push(round(m["JSHeapUsedSize"]! / 1e6));
      out.nodes.push(m["Nodes"]!);
      out.rssMb.push(rss(pid));
      out.rounds = n;
      if (n === ROUNDS) break;
      await again.dispatchEvent("click");
      const ready = page.getByRole("button", { name: /^Ready/ }).first();
      await page.waitForFunction(() => { const f = (window as never as { __fr: { over: boolean } }).__fr; return !f.over && !!document.querySelector("[data-game-stage] canvas"); }, null, { timeout: 15_000 }).catch(async () => { if (await ready.isVisible().catch(() => false)) await ready.click(); });
      await page.waitForFunction(() => !(window as never as { __fr: { over: boolean } }).__fr.over, null, { timeout: 60_000 });
    }
    return out;
  } finally {
    await context.close();
  }
}

/* ------------------------------------------------------------ the run */

const line = (s: Stretch) => `${s.rate}x ${s.frameMs.toFixed(1).padStart(5)} ms (worst ${s.worstMs.toFixed(0)}, dropped ${s.dropped.toFixed(0)} %) script ${s.scriptMs.toFixed(1)} work ${s.workMs.toFixed(1)}${s.calls ? ` · ${s.calls} draws ${(s.tris / 1000).toFixed(0)}k tris` : ""}`;

async function main() {
  if (!DIR) throw new Error("--dir=<folder> (scripts/frame-rate-build.sh)");
  const games = (ONLY.length ? ONLY : [...ACTIVE_ARCADE_GAMES]) as string[];
  const jobs = games.flatMap((g) => {
    const has = g in THREE_VIEWS, ships = THREE_ENGINE_GAMES.includes(g);
    const views = VIEW === "both" ? (has ? [true, false] : [false]) : VIEW === "3d" ? (has ? [true] : []) : VIEW === "2d" ? [false] : ships ? [true, false] : [false];
    return views.map((three) => ({ g, three }));
  });
  if (await fetch(`http://127.0.0.1:${PORT}/practice`).then(() => true, () => false)) throw new Error(`port ${PORT} is taken: another build would be measured (--port=)`);
  const server: ChildProcess = spawn("node", [".output/server/index.mjs"], { cwd: DIR, stdio: "ignore", env: { ...process.env, PORT: String(PORT), HOST: "127.0.0.1", PRACTICE_SEAL_KEY: SEAL_KEY } });
  process.on("exit", () => server.kill("SIGKILL"));
  for (const sig of ["SIGTERM", "SIGINT"] as const) process.on(sig, () => process.exit(1));
  const results: unknown[] = [];
  const save = () => { const p = opt("json"); if (p) writeFileSync(p, JSON.stringify({ size: `${VW}x${VH}`, dpr: DPR, mode: MODE, results }, null, 1) + "\n"); };
  try {
    for (let i = 0; i < 60; i++) { try { if ((await fetch(`http://127.0.0.1:${PORT}/practice`)).ok) break; } catch { /* starting */ } await new Promise((r) => setTimeout(r, 300)); }
    const { chromium } = await import("playwright");
    const queue = [...jobs];
    await Promise.all(Array.from({ length: JOBS }, async (_, w) => {
      for (let job = queue.shift(); job; job = queue.shift()) {
        const bs = await chromium.launchServer({ executablePath: CHROMIUM, args: ["--js-flags=--expose-gc"] });
        const pid = bs.process().pid!;
        if (JOBS === 2 && MODE !== "memory") spawn("taskset", ["-acp", w ? "2,3" : "0,1", String(pid)], { stdio: "ignore" });
        const browser = await chromium.connect(bs.wsEndpoint());
        const name = `${job.g} ${job.three ? "3D" : "2D"}`.padEnd(14);
        try {
          const run = recordedRun(job.g);
          for (let tries = 0; ; tries++) {
            try {
              if (MODE === "memory") {
                const r = await memory(browser, pid, run, job.three);
                results.push(r);
                console.log(`${name} heap ${r.heapMb.join(" ")} MB · nodes ${r.nodes[0]} → ${r.nodes.at(-1)} · process ${r.rssMb.join(" ")} MB`);
              } else if (MODE === "adaptive") {
                for (const r of await adaptive(browser, run, job.three)) {
                  results.push(r);
                  console.log(`${name} ${r.rate}x steps ${r.stepped.map(([l, t]) => `${l}@${t}s`).join(" ") || "none"}${job.three ? ` 3D gone ${r.threeGone ?? "never"}` : ""} · before ${line(r.before)} · after ${line(r.after)}`);
                }
              } else if (MODE === "raster") {
                const r = await raster(browser, run, job.three);
                results.push(r);
                console.log(`${name} painting ${r.perFrameMs} ms a frame\n${r.callers.map(([k, ms, c]) => `    ${ms.toFixed(2).padStart(6)} ms ${c.toFixed(1).padStart(6)}×  ${k}`).join("\n")}`);
              } else {
                const r = await frames(browser, run, job.three);
                results.push(r);
                console.log(`${name} ${r.stretches.map(line).join(" | ")}${job.three && !r.shown3d ? " · 3D NOT SHOWN" : ""}${r.errors.length ? ` · errors ${r.errors[0]}` : ""}`);
              }
              break;
            } catch (error) {
              if (tries) throw error;
            }
          }
        } catch (error) {
          results.push({ game: job.g, view: job.three ? "3d" : "2d", failed: String((error as Error).message).split("\n")[0] });
          console.log(`${name} FAILED ${String((error as Error).message).split("\n")[0]}`);
        }
        save();
        await browser.close().catch(() => {});
        await bs.close();
      }
    }));
  } finally {
    server.kill();
    save();
  }
}

if (import.meta.main) {
  await main();
  process.exit(0);
}
