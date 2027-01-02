/**
 * The arcade playthrough (docs/audit-dec24/playthrough-arcade.md): plays real practice rounds in the app and pictures them.
 * A tool, not a check.
 *
 *   bun scripts/audit/playthrough/play.ts <ids…|all> --url=<dev server> --out=<dir> [--sizes=375x667,390x844]
 *       [--levels=easy,expert] [--runs=strong,weak,early] [--views=2d,3d] [--dpr=2]
 *
 * One server deal per game and level, played again for every run, size and view (the deal's own reply is given back, so the
 * server grades the round it dealt). The page's clock is held: a run passes at its own 60 ticks a second of page time, and is
 * only painted where a picture is taken. Per run: <out>/<game>/<level>-<size>-<view>-<run>-<nn>-<name>.jpg and one line of
 * JSON in <out>/<game>/runs.jsonl.
 *
 * The dev server must carry SUPABASE_SERVICE_ROLE_KEY (any placeholder; see scripts/shots/capture.ts startServer).
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";

import { chromium, type Browser, type BrowserContext, type Page } from "playwright";
import { fromCrossJSON, fromJSON } from "seroval";

import type { PuzzleData } from "../../../src/lib/duel/types";
import { THREE_ENGINE_GAMES } from "../../../src/config/threeConfig";
import { practiceGameUrl } from "../../practice-side-lib";
import { measureScreen, PAGE_INIT, READ, REVEAL_TEXT } from "./page";
import { planRuns, STRONG_TYPES, type PlannedRun } from "./runs";

const args = process.argv.slice(2);
const opt = (n: string, d: string) => args.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? d;
const URL_ = opt("url", "http://127.0.0.1:5191");
const OUT = opt("out", ".shots/playthrough");
const SIZES = opt("sizes", "375x667,390x844").split(",").map((s) => s.split("x").map(Number) as [number, number]);
const LEVELS = opt("levels", "easy,expert").split(",");
const RUNS = opt("runs", "strong,weak,early").split(",");
const VIEWS = opt("views", "2d,3d").split(",");
/** 2x for the 2D view at 390, 1x for the rest unless asked (software drawing is four times as fast; text is measured, not read off). */
const DPR = (view: string, w: number) => Number(opt("dpr", view === "3d" || w < 390 ? "1" : "2"));
const named = args.filter((a) => !a.startsWith("--"));
const GAMES = named[0] === "all" ? STRONG_TYPES : named;
/** Console lines that only say the cloud container has no Supabase, no sound file or an unhurried GPU. */
const NOISE = /supabase|Failed to load resource|ERR_|net::|GPU stall|GL Driver Message|\[vite\]|React DevTools|WebSocket|AudioContext|Failed to fetch|fetch failed|preload/i;

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const fnName = (url: string) => {
  const id = url.split("/_serverFn/")[1]?.split("?")[0] ?? "";
  try {
    return Buffer.from(decodeURIComponent(id), "base64").toString("utf8");
  } catch {
    return id;
  }
};
const find = (v: any, key: string, deep = 0): any => {
  if (!v || typeof v !== "object" || deep > 6) return undefined;
  if (key in v) return v[key];
  for (const x of Object.values(v)) {
    const r = find(x, key, deep + 1);
    if (r !== undefined) return r;
  }
  return undefined;
};
const decode = (text: string) => {
  try {
    return fromCrossJSON(JSON.parse(text), { refs: new Map(), disabledFeatures: 0 } as any);
  } catch {
    try {
      return fromJSON(JSON.parse(text));
    } catch {
      return null;
    }
  }
};

interface Deal {
  body: string;
  headers: Record<string, string>;
  status: number;
  puzzle: PuzzleData;
  plans: PlannedRun[];
}
/** The game and level's one deal, kept beside its pictures, so a second look (3D, a fix) plays the very same round. */
const dealFile = (game: string, level: string) => `${OUT}/${game}/${level}.deal.json`;
const deals = {
  get: (game: string, level: string): Deal | null => (existsSync(dealFile(game, level)) ? (JSON.parse(readFileSync(dealFile(game, level), "utf8")) as Deal) : null),
  set: (game: string, level: string, deal: Deal) => writeFileSync(dealFile(game, level), JSON.stringify(deal)),
};

async function openContext(browser: Browser, level: string, [w, h]: [number, number], three: string[]): Promise<BrowserContext> {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: DPR(three.length ? "3d" : "2d", w), hasTouch: true, isMobile: true });
  await ctx.addInitScript(PAGE_INIT);
  await ctx.addInitScript(`window.__DUELZ_ALLOW_REVEAL_BEAT__ = true; window.__duelzEffects = "full"; window.__DUELZ_3D__ = ${JSON.stringify(three)}; window.__DUELZ_3D_FULL__ = true;
    try { localStorage.setItem("duelz-levels:v1", ${JSON.stringify(JSON.stringify({ catalogue: level, games: {} }))}); } catch {}`);
  return ctx;
}

/** A page is kept through a context's runs: the next one is dealt by the reveal's own Play again. */
let kept: Page | null = null;

async function playOne(ctx: BrowserContext, game: string, level: string, size: [number, number], view: "2d" | "3d", kind: string) {
  const again = kept !== null;
  const page: Page = kept ?? (await ctx.newPage());
  kept = null;
  const began = performance.now();
  const rec: any = { game, level, size: size.join("x"), view, run: kind, errors: [], screens: {}, shots: [] };
  const dir = `${OUT}/${game}`;
  mkdirSync(dir, { recursive: true });
  /** The home bar's inset. The repo's own rule ends controls 16 px above the screen's foot whatever the inset (arcade-play-check). */
  const bar = size[1] >= 812 ? 34 : 0;
  page.removeAllListeners("pageerror");
  page.removeAllListeners("console");
  page.on("pageerror", (e) => rec.errors.push(`page error: ${String(e.message).split("\n")[0]}`));
  page.on("console", (m) => {
    if ((m.type() === "error" || (m.type() === "warning" && /React|Maximum|three/i.test(m.text()))) && !NOISE.test(m.text() + m.location().url)) void Promise.all(m.args().slice(1, 4).map((a) => a.jsonValue().catch(() => ""))).then((more) => rec.errors.push(`${m.type()}: ${m.text().slice(0, 300)} ${more.map((v) => String(v).slice(0, 160)).join(" | ")}`));
  });
  let graded: any = null, sent: any = null, gradeCount = 0;
  // The recorded log is the whole run: a stage's own held-key reading (Fission's "nothing held, so stop") must not add to it.
  if (!again)
    await page.route("**/src/components/puzzles/ArcadeCanvasStage.tsx*", async (route) => {
      const r = await route.fetch({ timeout: 180_000 });
      const code = await r.text();
      const quiet = code.replace(/propsRef\.current\.(tickInput|discreteTick)\?\.\(state\.current\)/g, "(window.__DUELZ_AUDIT_INPUT__ ? null : $&)");
      if (quiet === code) rec.errors.push("tool: the stage's own input was not found");
      return route.fulfill({ response: r, body: quiet });
    });
  if (again) await page.unroute("**/_serverFn/**");
  await page.route("**/_serverFn/**", async (route) => {
    const name = fnName(route.request().url());
    if (/practiceGenerate/.test(name)) {
      const have = deals.get(game, level);
      if (have) return route.fulfill({ status: have.status, headers: have.headers, body: have.body });
      const r = await route.fetch({ timeout: 150_000 });
      const body = await r.text();
      const puzzle = find(decode(body), "puzzle");
      if (!puzzle) throw new Error(`no puzzle in the deal: ${body.slice(0, 200)}`);
      const headers = { ...r.headers() };
      delete headers["content-encoding"];
      delete headers["content-length"];
      deals.set(game, level, { body, headers, status: r.status(), puzzle, plans: await planRuns(puzzle) });
      return route.fulfill({ status: r.status(), headers, body });
    }
    if (/practiceGrade/.test(name)) {
      gradeCount++;
      sent = find(decode(route.request().postData() ?? ""), "answer");
      const r = await route.fetch({ timeout: 180_000 });
      const body = await r.text();
      const d = decode(body);
      graded = { score: find(d, "score"), isCorrect: find(d, "isCorrect"), status: r.status(), extra: find(d, "extraJson") };
      return route.fulfill({ response: r, body });
    }
    return route.continue();
  });
  const n = { i: 0 };
  const marks: Record<string, number> = {};
  const mark = (name: string) => (marks[name] = Math.round(performance.now() - began) / 1000);
  const run = (ms: number) => page.clock.runFor(Math.max(1, Math.round(ms)));
  const read = () => page.evaluate(READ) as Promise<any>;
  const gate = (draw: boolean, gl = draw) => args.includes("--draw-all") ? Promise.resolve() : page.evaluate(([d, g]) => void Object.assign((window as any).__pt, { draw: d, gl: g }), [draw, gl]);
  const shot = async (name: string, measure = true) => {
    const file = `${level}-${size[0]}-${view}-${kind}-${String(n.i++).padStart(2, "0")}-${name}.jpg`;
    await page.screenshot({ path: `${dir}/${file}`, type: "jpeg", quality: 78 });
    rec.shots.push(file);
    if (measure) {
      const m = await page.evaluate(measureScreen, bar ? 15 : 0);
      if (Object.values(m).some((a) => a.length)) rec.screens[name] = m;
    }
  };
  /** Plays on to a tick (or the run's end) unpainted, then paints a few frames. */
  const toTick = async (tick: number) => {
    await gate(false);
    let s = await read();
    // Far from the picture the page draws every fourth tick (the loop's own catch-up); the last second, every tick.
    for (let i = 0; i < 400 && s.tick < tick - 64 && !s.over && !s.moment; i++) {
      await page.evaluate(async (steps) => {
        const clock = (window as any).__pwClock.controller;
        for (let k = 0; k < steps; k++) await clock.fastForward(66);
      }, Math.max(1, Math.min(200, Math.floor((tick - 60 - s.tick) / 4))));
      s = await read();
    }
    for (let i = 0; i < 400 && s.tick < tick && !s.over && !s.moment; i++) {
      await run(Math.max(17, ((tick - s.tick) * 1000) / 60 - 8));
      s = await read();
    }
    await gate(true);
    return s;
  };
  try {
    const ready = page.getByRole("button", { name: /^Ready/ }).first();
    if (again) {
      await page.evaluate(() => Object.assign((window as any).__pt, { draw: true, gl: true, cues: [], texts: {} }));
      await page.getByRole("button", { name: "Play again" }).first().evaluate((el) => (el as HTMLElement).click());
      // Play again opens in its 3-2-1, which starts the round by itself: small steps, or a slow page passes Ready by.
      for (let i = 0; i < 900 && !(await ready.count()); i++) {
        await run(i < 40 ? 4 : 17);
        await wait(40);
      }
    } else {
      await page.clock.install();
      if (bar) await (await ctx.newCDPSession(page)).send("Emulation.setSafeAreaInsetsOverride" as any, { insets: { top: 47, bottom: bar, left: 0, right: 0, topMax: 47, bottomMax: bar, leftMax: 0, rightMax: 0 } } as any);
      await page.goto(practiceGameUrl(URL_, game as never), { waitUntil: "domcontentloaded" });
    }
    await ready.waitFor({ timeout: again ? 40_000 : 150_000 });
    mark("ready");
    const deal = deals.get(game, level)!;
    const plan = deal.plans.find((p) => p.kind === kind)!;
    Object.assign(rec, { seed: (deal.puzzle as any).seed, how: plan.how, sim: { score: plan.score, ticks: plan.ticks, runTicks: plan.runTicks, ended: plan.ended } });
    await page.evaluate((log) => void ((window as any).__DUELZ_AUDIT_INPUT__ = log), { events: plan.events, taps: plan.taps } as any);
    for (let ahead = 150; !again; ahead *= 3)
      try {
        await page.clock.pauseAt((await page.evaluate(() => Date.now())) + ahead);
        break;
      } catch (e) {
        if (ahead > 20_000) throw e;
      }
    await ready.evaluate((el) => (el as HTMLElement).click());
    await run(17);
    let s = await read();
    for (let i = 0; i < 400 && !(s.stage && s.tick > 0 && !s.over); i++) {
      await run(17);
      await wait(s.stage ? 5 : 50);
      // The first press can come before the page is listening.
      if (!s.stage && i % 12 === 11 && (await ready.count())) await ready.evaluate((el) => (el as HTMLElement).click(), undefined, { timeout: 1000 }).catch(() => {});
      s = await read();
    }
    if (args.includes("--talk")) console.log("begun", JSON.stringify({ tick: s.tick, over: s.over, stage: s.stage, t: performance.now() - began }));
    if (view === "3d") {
      for (let i = 0; i < 300 && !s.three && s.tick < 120; i++) {
        await run(17);
        await wait(120);
        s = await read();
      }
      rec.threeAt = s.three ? s.tick : null;
      if (!s.three) rec.errors.push("the 3D view did not show within 2 s of play");
    }
    s = await toTick(Math.min(75, Math.floor(plan.ticks / 4)));
    await run(34);
    await shot("start");
    mark("start");
    await toTick(Math.floor(plan.ticks / 2));
    await run(34);
    await shot("mid");
    // Curl Champ's clock leaves out what follows a stone's release, about 1,000 ticks a run, and stops at two minutes.
    await toTick(Math.max(1, (game === "curling" ? Math.min(plan.ticks - 1076, 7200) : plan.ticks) - 24));
    await run(34);
    await shot("before-end");
    s = await read();
    mark("end");
    rec.threeAtEnd = s.three;
    // A Curl Champ run left half way throws fewer stones, so its clock has further to go: up to 40 s more of play.
    for (let i = 0; i < (game === "curling" ? 2400 : 300) && !s.over && !s.moment; i++) {
      await run(17);
      s = await read();
    }
    rec.endTick = s.tick;
    // The finish as it plays: its moment (src/lib/roundEnd/moment.ts), sampled along its own length.
    for (let i = 0; i < 40 && !s.moment && !s.box && !s.reveal; i++) {
      await run(17);
      await wait(10);
      s = await read();
    }
    rec.moment = s.moment;
    if (s.moment?.phase === "finish") {
      const { startedAt, ms } = s.moment;
      for (const p of [0.04, 0.15, 0.3, 0.5, 0.7, 0.95]) {
        const at = startedAt + ms * p;
        const now = (await read()).now;
        if (at > now + 40) {
          await gate(false);
          await run(at - now - 34);
          await gate(true);
          await run(34);
        }
        await shot(`finish${Math.round(p * 100)}`, p > 0.4);
      }
      s = await read();
    } else {
      rec.errors.push("no finish moment");
      // A game with no round end of its own yet ends the older way: its plaque on the board, then the reveal.
      for (const [name, ms] of [["end1", 250], ["end2", 700], ["end3", 900]] as const) {
        if ((await read()).reveal) break;
        await gate(true);
        await run(ms);
        await shot(name, name === "end3");
      }
      s = await read();
    }
    await gate(true);
    for (let i = 0; i < 200 && s.moment?.phase !== "box" && !s.reveal; i++) {
      if (s.moment?.phase === "marquee" && !rec.marquee) {
        rec.marquee = true;
        await run(700);
        await gate(true);
        await run(34);
        await shot("marquee");
        await gate(true);
      }
      await run(100);
      await wait(20);
      s = await read();
    }
    mark("finish");
    if (s.moment?.phase === "box") {
      for (let i = 0; i < 200 && s.box?.stage !== "ready"; i++) {
        await run(100);
        await wait(s.box ? 15 : 60);
        s = await read();
      }
      await gate(true);
      await run(300);
      // The box opens on CSS time, which the held clock does not hold: wait until its own animations are done.
      for (let i = 0; i < 60; i++) {
        const busy = await page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running" && a.effect?.getComputedTiming().iterations !== Infinity && (a.effect as KeyframeEffect).target?.closest("[data-round-end-box]")).length);
        if (!busy) break;
        await run(34);
        await wait(60);
      }
      s = await read();
      rec.box = s.box;
      await shot("box");
      if (args.includes("--draw-all")) for (const n of [2, 3]) {
        await run(200);
        await wait(300);
        await shot(`box${n}`);
      }
      const go = page.locator("[data-round-end-box] button").last();
      rec.button = await go.innerText().catch(() => null);
      // A real tap (Playwright's own click waits for frames the held clock never gives).
      const at = await go.boundingBox();
      if (!at) throw new Error("the box has no button");
      const [x, y] = [at.x + at.width / 2, at.y + at.height / 2];
      rec.tap = await go.evaluate((el, [px, py]) => { const hit = document.elementFromPoint(px!, py!); return el === hit || el.contains(hit) ? "ok" : `covered by ${hit?.tagName} ${String((hit as HTMLElement | null)?.className).slice(0, 60)}`; }, [x, y]);
      if (bar && at.y + at.height > size[1] - 15) rec.tap += `; its foot is ${Math.round(at.y + at.height)} of ${size[1]}`;
      await page.touchscreen.tap(x, y);
      await wait(100);
      await run(50);
      // Covered: a player is stuck here. Pressed in code so the reveal can still be looked at.
      if ((await read()).box) {
        rec.errors.push(`the box's button does not answer a tap (${rec.tap})`);
        await go.evaluate((el) => (el as HTMLElement).click());
      }
    } else rec.errors.push("no performance box");
    s = await read();
    for (let i = 0; i < 100 && !s.reveal; i++) {
      await run(50);
      await wait(30);
      s = await read();
    }
    if (!s.reveal) rec.errors.push("no answer reveal");
    await run(400);
    await shot("reveal-early", false);
    for (let i = 0; i < 8; i++) {
      await run(700);
      await wait(120);
    }
    await shot("reveal");
    s = await read();
    rec.reveal = s.reveal;
    rec.revealText = await page.evaluate(REVEAL_TEXT);
    const pt = await page.evaluate(() => (window as any).__pt);
    if (rec.errors.length && pt.from?.length) rec.from = pt.from;
    rec.cues = pt.cues.map((c: any) => c[1]).filter((c: string) => /finish|box|end|over|lost|won|win|complete|fail|crash|time|marquee|bank/i.test(c));
    rec.canvasText = Object.entries(pt.texts as Record<string, any>).filter(([, t]) => t.px < 9.95 || t.out > 2 || /…/.test(t.eg)).map(([, t]) => `"${t.eg}" ${t.px.toFixed(1)}px${t.out > 2 ? ` off by ${t.out}` : ""} x${t.n}`);
    Object.assign(rec, { graded: graded && { ...graded, extra: undefined }, gradeCount, parts: graded?.extra ? Object.fromEntries(Object.entries(JSON.parse(graded.extra)).filter(([k]) => /^part_/.test(k))) : null, answer: typeof sent === "string" ? Bun.hash(sent.replace(/#c?diag.*$/, "")).toString(36) : null, claimed: typeof sent === "string" ? sent.slice(0, 60) : null });
  } catch (e) {
    rec.errors.push(`tool: ${String((e as Error).message).split("\n").slice(0, 2).join(" ")}`);
    rec.stuck = await page.evaluate(() => document.body.innerText.replace(/\n+/g, " / ").slice(0, 600)).catch(() => "");
    await page.screenshot({ path: `${dir}/${level}-${size[0]}-${view}-${kind}-99-stuck.jpg`, type: "jpeg", quality: 70 }).catch(() => {});
  }
  rec.marks = marks;
  rec.took = Math.round((performance.now() - began) / 100) / 10;
  // Only with --keep: Play again's 3-2-1 can start the round before a slow page has its input log in (it did from 24 Dec 2026).
  if (process.argv.includes("--keep") && rec.reveal && !rec.errors.some((e: string) => /^(tool|page error)/.test(e))) kept = page;
  else await page.close().catch(() => {});
  appendFileSync(`${dir}/runs.jsonl`, `${JSON.stringify(rec)}\n`);
  const bad = rec.errors.length ? ` !! ${rec.errors.slice(0, 2).join(" / ")}` : "";
  console.log(`${game} ${level} ${rec.size} ${view} ${kind}: sim ${rec.sim?.score} server ${rec.graded?.score} box ${rec.box?.score} reveal ${rec.reveal?.score} ${JSON.stringify(rec.moment?.outcome ?? null)} ended=${JSON.stringify(rec.sim?.ended)} ${rec.took}s${bad}`);
}

/** With --resume, a run already on file (and not stopped by the tool) is not played again. */
function done(game: string, level: string, size: [number, number], view: string, kind: string): boolean {
  const file = `${OUT}/${game}/runs.jsonl`;
  if (!args.includes("--resume") || !existsSync(file)) return false;
  return readFileSync(file, "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l)).some((r) => r.level === level && r.size === size.join("x") && r.view === view && r.run === kind && !r.errors.some((e: string) => e.startsWith("tool:")));
}

/** The 3D switch's name for a game: Swerve's race (swerveRev 6) has a view of its own. */
const threeOf = (game: string): string => (game === "swerve" ? "swerverace" : game);
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM ?? "/opt/pw-browsers/chromium", args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
for (const game of GAMES)
  for (const level of LEVELS)
    for (const size of SIZES)
      for (const view of VIEWS as ("2d" | "3d")[]) {
        if (view === "3d" && !THREE_ENGINE_GAMES.includes(threeOf(game))) continue; // the views players are given
        const ctx = await openContext(browser, level, size, view === "3d" ? [threeOf(game)] : []);
        kept = null;
        for (const kind of RUNS) {
          if (done(game, level, size, view, kind)) continue;
          // A browser that stops answering ends the tool; --resume plays what is left.
          const stuck = setTimeout(() => (console.log(`${game} ${level} ${size.join("x")} ${view} ${kind}: the browser stopped answering`), process.exit(3)), 360_000);
          await playOne(ctx, game, level, size, view, kind);
          clearTimeout(stuck);
        }
        await ctx.close();
      }
await browser.close();
process.exit(0);
