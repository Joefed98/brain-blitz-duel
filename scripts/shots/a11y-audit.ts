/**
 * Accessibility audit of the games (24 Dec 2026; a tool, not a check; docs/audit-dec24/accessibility.md). Plays each game to
 * a win and a loss and measures what a player with Reduce Motion, Battery saver, larger text or low vision gets.
 *
 *   bun scripts/shots/a11y-audit.ts [ids…, default every playable game] [--modes=rm,saver,normal,text] [--ends=win,loss]
 *       [--sizes=375x667,390x844] [--out=.shots/a11y] [--workers=3] [--shard=k/n] [--url=<running dev server>]
 *
 *  rm      Reduce Motion: the finish, the box, its count and the reveal are photographed as they settle; anything that still
 *          moves is named (the CSS or Web Animation, and the changed pixels).
 *  saver   Battery saver alone: the finish stepped 16 times a second, its last frame, the box and the reveal.
 *  normal  nothing on: the finish stepped 16 times a second, for flashes; its last frame is what `rm` must also show.
 *  text    the browser's text size at 130 %: what is cut.
 *
 * --ends=win,loss plays the first loss; --ends=all adds every other way a game can be lost (loss-<cause>).
 * --frames keeps every stepped frame (<id>-…-f<ms>.jpg) and the list of spots that flash (`flash.spots`).
 * --no-play skips the reading before the end (a race against the clock can't wait for it).
 * --contrast adds the phone's Increase Contrast to any of them.
 *
 * Ends are real play where scripts/shots/round-ends/<id>.ts has a recipe or a driver solves it, else the finish is asked for
 * (signed-compare.ts says how). The page's clock and every CSS animation are stepped by hand, so runs are repeatable.
 * Writes <out>/<id>-<w>x<h>-<mode>-<end>-<phase>.jpg and one JSON a run in <out>/runs/.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { createCanvas, loadImage } from "@napi-rs/canvas";
import { chromium, type Browser, type Page } from "playwright";

import { CATALOGUE_DATA } from "../../src/lib/duel/catalogue.data";
import { isPlayable, puzzleInfo } from "../../src/lib/duel/catalogue";
import type { PuzzleType } from "../../src/lib/duel/types";
import { OUTCOMES } from "../../src/lib/roundEnd/outcomes.data";
import { BATTERY_SAVER_KEY } from "../../src/lib/battery";
import { freezeClock } from "../browser-load";
import { changed, contrast, measureDom, moving, pixels, type Pixels } from "./a11y-lib";
import { newRun, ready, REVEAL, startServer } from "./capture";
import { DRIVERS } from "./drivers";
import { exampleFor } from "./examples";
import type { Recipes } from "./round-ends/recipe";

const args = process.argv.slice(2);
const opt = (name: string) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const OUT = opt("out") ?? ".shots/a11y";
const MODES = (opt("modes") ?? "rm,saver,normal,text").split(",");
const ENDS = (opt("ends") ?? "win,loss").split(",");
const SIZES = (opt("sizes") ?? "375x667,390x844").split(",");
const WORKERS = Number(opt("workers") ?? 3);
const named = args.filter((a) => !a.startsWith("--")) as PuzzleType[];
let games = named.length ? named : (Object.keys(CATALOGUE_DATA) as PuzzleType[]).filter((t) => isPlayable(t)).sort();
const shard = opt("shard")?.split("/").map(Number);
if (shard) games = games.filter((_, i) => i % shard[1]! === shard[0]! - 1);
mkdirSync(join(OUT, "runs"), { recursive: true });

/** In the page before the app: what canvases write and what Web Animations are asked for. */
const INSTRUMENT = `
window.__a11y = { canvasText: {}, waapi: [] };
{
  // The fake clock waits on a real zero timer between ticks, which a browser holds to 4 ms: a message instead.
  const later = window.setTimeout.bind(window);
  const port = new MessageChannel();
  const due = [];
  port.port1.onmessage = () => due.shift()?.();
  window.setTimeout = (task, ms, ...rest) => {
    if (ms) return later(task, ms, ...rest);
    due.push(task);
    port.port2.postMessage(0);
    return 0;
  };

  const P = CanvasRenderingContext2D.prototype;
  for (const fn of ["fillText", "strokeText"]) {
    const real = P[fn];
    P[fn] = function (text, x, y, ...rest) {
      try {
        const c = this.canvas;
        if (c.isConnected && String(text).trim() && this.globalAlpha > 0.05) {
          const m = this.getTransform();
          const box = c.getBoundingClientRect();
          const px = parseFloat((/([\\d.]+)px/.exec(this.font) || [0, 0])[1]) * Math.hypot(m.c, m.d) * (box.height / c.height || 1);
          const key = String(text).replace(/\\d+/g, "0").slice(0, 40);
          const was = window.__a11y.canvasText[key];
          if (px > 0 && (!was || px < was)) window.__a11y.canvasText[key] = Math.round(px * 10) / 10;
        }
      } catch {}
      return real.call(this, text, x, y, ...rest);
    };
  }
  // While the tool runs an arcade clock on to its end, the on-screen canvas is not painted (the sim still steps every tick).
  for (const fn of ["fill", "stroke", "fillRect", "strokeRect", "drawImage"]) {
    const real = P[fn];
    P[fn] = function (...rest) {
      if (window.__a11ySkip && this.canvas.isConnected) return;
      return real.apply(this, rest);
    };
  }
  const animate = Element.prototype.animate;
  Element.prototype.animate = function (frames, options) {
    const a = animate.call(this, frames, options);
    try {
      const t = a.effect.getComputedTiming();
      const props = [...new Set(a.effect.getKeyframes().flatMap((k) => Object.keys(k)))].filter((k) => !["offset", "computedOffset", "easing", "composite"].includes(k));
      window.__a11y.waapi.push({ el: this.getAttribute("class") || Object.keys(this.dataset)[0] || this.tagName, ms: Number(t.endTime), props: props.join("+") });
    } catch {}
    return a;
  };
}`;

/** Moves every CSS and Web Animation on by hand: they do not follow the page's fake clock. */
const stepAnimations = (page: Page, ms: number) =>
  page.evaluate((dt) => {
    const w = window as unknown as { __stepped?: WeakSet<Animation> };
    const seen = (w.__stepped ??= new WeakSet());
    for (const a of document.getAnimations()) {
      if (!seen.has(a)) {
        seen.add(a);
        if (a.playState === "finished") continue;
        a.pause();
        a.currentTime = 0;
        continue;
      }
      if (a.playState !== "paused") continue;
      const end = Number(a.effect?.getComputedTiming().endTime ?? 0);
      const next = Number(a.currentTime ?? 0) + dt;
      if (Number.isFinite(end) && next >= end) a.finish();
      else a.currentTime = next;
    }
  }, ms);

type Flash = { cells: number; most: number; at: number; spots: number[] };
/**
 * WCAG 2.3.1 on a 10 px grid: the most cells that flash more than three times inside one second. `red`: the saturated red
 * flash (either side 80 % red or more, a swing of over 20 in (R − G − B) × 320) in place of the general one.
 */
function flashes(frames: Pixels[], stepMs: number, red = false): Flash {
  if (frames.length < 4) return { cells: 0, most: 0, at: 0, spots: [] };
  const g = 10;
  const [cw, ch] = [Math.floor(frames[0]!.w / g), Math.floor(frames[0]!.h / g)];
  const f = (v: number) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  const share: Float32Array[] = [];
  const grids = frames.map((p) => {
    const out = new Float32Array(cw * ch);
    const reds = new Float32Array(cw * ch);
    share.push(reds);
    for (let cy = 0; cy < ch; cy++)
      for (let cx = 0; cx < cw; cx++) {
        let sum = 0;
        const rgb: [number, number, number] = [0, 0, 0];
        for (const [ox, oy] of [[2, 2], [7, 2], [5, 5], [2, 7], [7, 7]] as const) {
          const i = ((cy * g + oy) * p.w + cx * g + ox) * 4;
          const [lr, lg, lb] = [f(p.d[i]!), f(p.d[i + 1]!), f(p.d[i + 2]!)];
          rgb[0] += lr / 5;
          rgb[1] += lg / 5;
          rgb[2] += lb / 5;
          sum += 0.2126 * lr + 0.7152 * lg + 0.0722 * lb;
        }
        const all = rgb[0] + rgb[1] + rgb[2];
        reds[cy * cw + cx] = all > 0 ? rgb[0] / all : 0;
        out[cy * cw + cx] = red ? Math.max(0, rgb[0] - rgb[1] - rgb[2]) * 320 : sum / 5;
      }
    return out;
  });
  const span = Math.round(1000 / stepMs);
  let best: Flash = { cells: 0, most: 0, at: 0, spots: [] };
  const swings = (v: number, ref: number, k: number, from: number, c: number) =>
    red ? Math.abs(v - ref) > 20 && Math.max(share[k]![c]!, share[from]![c]!) >= 0.8 : Math.abs(v - ref) >= 0.1 && Math.min(v, ref) < 0.8;
  const turns: number[][] = [];
  for (let c = 0; c < cw * ch; c++) {
    // Turning points: a swing of 10 % or more, dark side under 0.8.
    const at: number[] = [];
    let ref = grids[0]![c]!;
    let from = 0;
    let dir = 0;
    for (let k = 1; k < grids.length; k++) {
      const v = grids[k]![c]!;
      if ((dir === 1 && v > ref) || (dir === -1 && v < ref)) [ref, from] = [v, k];
      else if (swings(v, ref, k, from, c)) {
        dir = v > ref ? 1 : -1;
        [ref, from] = [v, k];
        at.push(k);
      }
    }
    turns.push(at);
  }
  for (let s = 0; s + 1 < grids.length; s += 2) {
    const spots: number[] = [];
    let most = 0;
    turns.forEach((at, c) => {
      const n = Math.floor(at.filter((k) => k >= s && k < s + span).length / 2);
      if (n > 3) spots.push(c);
      most = Math.max(most, n);
    });
    if (spots.length > best.cells || (spots.length === best.cells && most > best.most)) best = { cells: spots.length, most, at: s * stepMs, spots };
  }
  return best;
}

const moment = (page: Page, id: string) =>
  page.evaluate(async (type) => {
    const m = (await import(/* @vite-ignore */ "/src/lib/roundEnd/moment.ts")) as typeof import("../../src/lib/roundEnd/moment");
    const now = m.roundEndNow(type);
    return now ? { phase: now.phase, ms: now.ms, age: performance.now() - now.startedAt, still: now.still, outcome: now.outcome.result === "win" ? "win" : `loss-${now.outcome.cause}` } : null;
  }, id);

const lossesOf = (id: string) => (OUTCOMES as Record<string, { losses: readonly string[] }>)[id]?.losses ?? ["clock"];
const firstLoss = (id: string, recipes: Recipes) => lossesOf(id).find((c) => recipes[`loss-${c}` as keyof Recipes]) ?? lossesOf(id)[0]!;

async function recipesOf(id: string): Promise<Recipes> {
  const file = join(import.meta.dir, "round-ends", `${id}.ts`);
  return existsSync(file) ? ((await import(file)) as { default: Recipes }).default : {};
}

async function audit(browser: Browser, origin: string, id: PuzzleType, size: string, mode: string, end: string, driven = true): Promise<Record<string, unknown>> {
  const [w, h] = size.split("x").map(Number) as [number, number];
  const recipes = await recipesOf(id);
  // The loss with a recipe first: a played end over an asked one.
  const cause = end.startsWith("loss-") ? end.slice(5) : firstLoss(id, recipes);
  const shot = end === "win" ? "win" : `loss-${cause}`;
  const recipe = recipes[shot as keyof Recipes];
  const full = exampleFor(id);
  const driver = DRIVERS[id];
  const solves = driven && !recipe && shot === "win" && Boolean(driver?.solve);
  const asked = !recipe && !solves;
  const still = mode === "rm";
  // Settings off, and Battery saver alone: the finish and the box run, frame by frame.
  const runs = mode === "normal" || mode === "saver";
  const file = (phase: string) => join(OUT, `${id}-${size}-${mode}-${end}-${phase}.jpg`);
  const run = await newRun(browser, origin, id, [w, h], {
    clock: true,
    reduced: still,
    level: recipe?.level ?? null,
    seed: recipe ? recipe.seed?.(full) : solves ? (driver!.seedNearSolved?.(full) ?? driver!.seedMid?.(full)) : driver?.seedMid?.(full),
    audit: recipe ? recipe.audit?.(full) : driver?.audit?.(full, solves ? "solve" : "mid"),
    init: `${INSTRUMENT}${mode === "saver" ? `try { localStorage.setItem(${JSON.stringify(BATTERY_SAVER_KEY)}, "1"); } catch {}` : ""}${asked ? `window.__DUELZ_ROUND_END__ = ${JSON.stringify(shot === "win" ? "win" : shot.slice(5))};` : ""}`,
  });
  // A screen that broke says so in the console, not as a page error (the app's own error page catches it).
  run.page.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource|supabase/i.test(m.text())) run.errors.push(m.text().slice(0, 600)); });
  const { page } = run;
  if (args.includes("--contrast")) await page.emulateMedia({ contrast: "more" });
  const out: Record<string, unknown> = { id, size, mode, end, shot, how: asked ? "asked" : "played", errors: run.errors };
  const laps: Record<string, number> = {};
  let lapAt = Date.now();
  const lap = (name: string) => {
    laps[name] = Date.now() - lapAt;
    lapAt = Date.now();
  };
  out["laps"] = laps;
  const save = async (phase: string, buf?: Buffer) => {
    const shotBuf = buf ?? (await page.screenshot());
    if (buf) {
      const img = await loadImage(buf);
      const c = createCanvas(img.width, img.height);
      c.getContext("2d").drawImage(img, 0, 0);
      writeFileSync(file(phase), c.toBuffer("image/jpeg", 82));
    } else await page.screenshot({ path: file(phase), type: "jpeg", quality: 82 });
    return pixels(shotBuf);
  };
  // What canvases write now, not on an earlier frame (before a resize, or while a word grows in).
  const measure = async () => {
    await page.evaluate(() => void ((window as unknown as { __a11y: { canvasText: object } }).__a11y.canvasText = {}));
    if (out["still"] !== undefined) await page.clock.runFor(34);
    await page.waitForTimeout(120);
    return page.evaluate(measureDom);
  };
  const readReveal = async () => {
    await page.clock.runFor(50);
    await page.waitForTimeout(80);
    const a = await save("reveal0");
    out["revealMoving"] = (await moving(page)).slice(0, 20);
    await page.clock.runFor(700);
    await page.waitForTimeout(60);
    const b = await pixels(await page.screenshot());
    await page.clock.runFor(2500);
    await page.waitForTimeout(60);
    // Text fitted on the frame after a resize: the held clock needs that frame.
    for (let i = 0; i < 3; i++) {
      await page.clock.runFor(40);
      await page.waitForTimeout(40);
    }
    const c = await save("reveal");
    out["revealSteps"] = [changed(a, b), changed(b, c)];
    out["reveal"] = await measure();
    if (mode === "rm") out["revealContrast"] = await contrast(page);
  };
  try {
    await ready(run);
    const ctx = { page, puzzle: full, wait: (ms: number) => page.waitForTimeout(ms) };
    page.setDefaultTimeout(8000);
    // Mid-play as dealt: what is on screen before the end.
    if ((still || mode === "text") && !args.includes("--no-play")) {
      out["playMoving"] = (await moving(page)).slice(0, 12);
      out["play"] = await measure();
      out["playContrast"] = mode === "rm" ? await contrast(page) : [];
      await save("play");
      if (puzzleInfo(id).category !== "arcade") {
        const a = await pixels(await page.screenshot());
        await page.waitForTimeout(500);
        out["playIdle"] = changed(a, await pixels(await page.screenshot()));
      }
    }
    lap("opened");
    if (recipe) await recipe.play?.(ctx);
    else {
      const begun = driver?.partial && (!solves || !(driver.seedNearSolved || driver.solveFromStart)) ? driver.partial(ctx) : null;
      if (solves) await begun;
      else await begun?.catch(() => {});
      if (solves) await driver!.solve!(ctx);
    }
    lap("played");
    let now = await moment(page, id);
    const settled = Date.now() + (asked || puzzleInfo(id).category === "arcade" ? 0 : 5000);
    while (!now && Date.now() < settled) {
      await page.waitForTimeout(40);
      now = await moment(page, id);
    }
    const arcade = puzzleInfo(id).category === "arcade";
    if (!now && !arcade) await page.clock.fastForward(200_000);
    for (let i = 0; i < 700 && !now; i++) {
      if (arcade) {
        const paint = (skip: boolean) => page.evaluate((v) => {
          (window as unknown as { __a11ySkip: boolean }).__a11ySkip = v;
          document.documentElement.style.visibility = v ? "hidden" : "";
        }, skip);
        if (!args.includes("--draw-all")) await paint(true);
        await page.clock.runFor(450);
        await paint(false);
        await page.clock.runFor(50);
      } else await page.clock.runFor(250);
      now = await moment(page, id);
      if (!now && (await page.locator(REVEAL).count())) {
        // No finish of its own (the games still on the old end): straight to the reveal.
        if (still || mode === "text" || mode === "saver") await readReveal();
        return { ...out, note: "no finish" };
      }
    }
    if (!now) return { ...out, note: "did not end" };
    lap("ended");
    out["outcome"] = now.outcome;
    out["still"] = now.still;
    await page.evaluate(() => void ((window as unknown as { __a11y: { waapi: unknown[]; canvasText: object } }).__a11y.canvasText = {}));
    await freezeClock(page);
    const age = (await moment(page, id))?.age ?? 0;
    const frames: Pixels[] = [];
    const step = 62;
    const shoot = async () => {
      const buf = await page.screenshot({ type: "jpeg", quality: 60 });
      if (args.includes("--frames")) writeFileSync(file(`f${String(frames.length * step).padStart(5, "0")}`), buf);
      return pixels(buf);
    };
    // The box may be up already (its stage has no end).
    const left = Number.isFinite(now.ms) && now.ms ? Math.max(0, Math.round(now.ms - age)) : 0;
    if (still) {
      const first = await save("finish0");
      out["finishMoving"] = (await moving(page)).slice(0, 20);
      const steps: { share: number; box: unknown }[] = [];
      let last = first;
      for (const part of [0.25, 0.3, 0.35]) {
        await page.clock.runFor(Math.floor(left * part));
        await page.waitForTimeout(60);
        const next = await pixels(await page.screenshot());
        steps.push(changed(last, next));
        last = next;
      }
      out["finishSteps"] = steps;
      await save("finish");
    } else if (runs) {
      for (let t = 0; t < left - 80; t += step) {
        await page.clock.runFor(step);
        await stepAnimations(page, step);
        frames.push(await shoot());
      }
      await save("finish");
    } else {
      await page.clock.runFor(Math.max(0, left - 60));
      await save("finish");
    }
    if (mode !== "normal") {
      out["finish"] = await measure();
      if (mode === "rm") out["finishContrast"] = await contrast(page);
    }
    lap("finish");
    const box = page.locator("[data-round-end-box]");
    // Into the box: from its first frame to everything counted.
    const boxFrames: { t: number; p: Pixels }[] = [];
    let t = 0;
    for (let i = 0; i < 190; i++) {
      const stage = await box.getAttribute("data-stage", { timeout: 50 }).catch(() => null);
      if (runs && t < 2400) frames.push(await shoot());
      if (stage && !runs && mode !== "text" && boxFrames.length < 24) boxFrames.push({ t, p: await pixels(await page.screenshot({ type: "jpeg", quality: 60 })) });
      if (stage === "ready" && (runs || boxFrames.length) && t > (still ? 200 : 1400)) break;
      if (stage === "ready" && mode === "text") break;
      const by = runs ? step : 100;
      await page.clock.runFor(by);
      if (runs) await stepAnimations(page, step);
      else await page.waitForTimeout(15);
      if (stage) t += by;
    }
    if (runs) {
      // The finish and the box after it, as one run.
      const keep = ({ spots, ...f }: Flash) => (args.includes("--frames") ? { ...f, spots } : f);
      out["flash"] = keep(flashes(frames, step));
      out["redFlash"] = keep(flashes(frames, step, true));
    }
    if (still) {
      out["boxMoving"] = (await moving(page)).slice(0, 20);
      const lastBox = boxFrames.at(-1);
      out["boxSteps"] = lastBox ? boxFrames.slice(0, -1).map((f, i) => ({ t: f.t, ...changed(f.p, boxFrames[i + 1]!.p) })).filter((s) => s.share > 0.02) : null;
    }
    await save("box");
    if (mode !== "normal") {
      out["box"] = await measure();
      if (mode === "rm") out["boxContrast"] = await contrast(page);
    }
    lap("box");
    if (still || mode === "text" || mode === "saver") {
      out["waapi"] = await page.evaluate(() => (window as unknown as { __a11y: { waapi: { ms: number }[] } }).__a11y.waapi.filter((a) => a.ms > 60));
      const button = box.locator("button").last();
      const blocked = await button.click({ timeout: 2500 }).then(() => null, (e: Error) => e.message.split("\n").slice(-6).join(" ").slice(0, 400));
      if (blocked) {
        out["continueBlocked"] = blocked;
        await button.evaluate((b) => (b as HTMLElement).click()).catch(() => {});
      }
      for (let i = 0; i < 30 && !(await page.locator(REVEAL).count()); i++) await page.clock.runFor(100);
      if (await page.locator(REVEAL).count()) {
        await readReveal();
      } else {
        out["note"] = "no reveal after the box";
        await save("failed");
        out["buttons"] = await page.locator("button").evaluateAll((b) => b.map((x) => `${x.className}|${x.textContent}`.slice(0, 80)));
      }
    }
    lap("reveal");
    return out;
  } catch (error) {
    if (solves) {
      await run.close();
      return { ...(await audit(browser, origin, id, size, mode, end, false)), how: "asked (the driver could not solve it)" };
    }
    await page.screenshot({ path: file("failed"), type: "jpeg", quality: 70, timeout: 3000 }).catch(() => {});
    return { ...out, note: String((error as Error).message ?? error).split("\n").slice(0, 4).join(" ") };
  } finally {
    await run.close().catch(() => {});
  }
}

const { origin, proc } = await startServer();
const text = MODES.includes("text");
const flags = text ? ["--blink-settings=defaultFontSize=21,defaultFixedFontSize=17"] : [];
if (text && MODES.length > 1) throw new Error("run --modes=text on its own: the text size is the browser's own setting");
const endsOf = new Map(await Promise.all(games.map(async (id) => {
  if (!ENDS.includes("all")) return [id, ENDS] as const;
  const first = firstLoss(id, await recipesOf(id));
  return [id, ["win", "loss", ...lossesOf(id).filter((c) => c !== first).map((c) => `loss-${c}`)]] as const;
})));
const jobs = games.flatMap((id) => MODES.flatMap((mode) => SIZES.flatMap((size) => endsOf.get(id)!.map((end) => ({ id, mode, size, end })))));
const pending = jobs.filter((j) => args.includes("--again") || !existsSync(join(OUT, "runs", `${j.id}-${j.size}-${j.mode}-${j.end}.json`)));
console.log(`${pending.length} of ${jobs.length} runs to do`);
const began = Date.now();
let done = 0;
const work = async () => {
  // A browser a worker: a slow page in one never holds the others up.
  let browser = await chromium.launch({ args: flags, executablePath: process.env["PLAYWRIGHT_CHROMIUM"] ?? "/opt/pw-browsers/chromium" });
  let used = 0;
  for (let j = pending.shift(); j; j = pending.shift()) {
    if (++used % 25 === 0) {
      await browser.close();
      browser = await chromium.launch({ args: flags, executablePath: process.env["PLAYWRIGHT_CHROMIUM"] ?? "/opt/pw-browsers/chromium" });
    }
    const at = Date.now();
    const limit = new Promise<Record<string, unknown>>((r) => setTimeout(() => r({ ...j, note: "tool time-out (240 s)" }), 240_000));
    const result = await Promise.race([audit(browser, origin, j!.id, j!.size, j!.mode, j!.end).catch((e) => ({ ...j, note: String(e).split("\n")[0] })), limit]);
    writeFileSync(join(OUT, "runs", `${j.id}-${j.size}-${j.mode}-${j.end}.json`), JSON.stringify(result));
    done++;
    console.log(`${Math.round((Date.now() - began) / 1000)}s ${done} ${j.id} ${j.size} ${j.mode} ${j.end} ${Math.round((Date.now() - at) / 1000)}s ${(result as { note?: string }).note ?? ""}`);
  }
  await browser.close();
};
await Promise.all(Array.from({ length: WORKERS }, work));
if (proc?.pid) process.kill(-proc.pid);
process.exit(0);
