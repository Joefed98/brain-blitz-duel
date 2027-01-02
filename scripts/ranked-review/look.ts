/**
 * bun scripts/ranked-review/look.ts <type> [--levels=easy,normal,hard,expert] [--who=good] [--at=1,10,25,45,70] [--deal=0]
 *     [--url=http://127.0.0.1:5190] [--out=<dir>] [--size=390x844] [--jobs=2] [--tag=x] [--way=win|half|none]
 * The real app's Practice round in Chromium at phone size, dealt and sealed as the server deals it. An arcade game is played by a review
 * player's own input log on that very deal (applied tick by tick, as a thumb's would be recorded); a puzzle is played with real touches by
 * the playthrough recipes (scripts/shots/playthrough/plays.ts). Writes pictures (2x), and a JSON of faults, text sizes, target sizes,
 * touch response (Event Timing) and frame gaps. No GPU here: 3D is drawn by software, so its frame gaps say nothing about a phone.
 * The dev server: PRACTICE_SEAL_KEY=audit SUPABASE_SERVICE_ROLE_KEY=x SUPABASE_URL=http://127.0.0.1:9 npx vite dev --port 5190 --host 127.0.0.1
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { Browser, CDPSession, Page } from "playwright";
import { toCrossJSONAsync } from "seroval";

process.env["PRACTICE_SEAL_KEY"] ??= "audit";
import { sealDeal } from "../../src/lib/duel/practiceSeal.server";
import { splitPuzzle } from "../../src/lib/duel/secrets";
import type { PuzzleData } from "../../src/lib/duel/types";
import { practiceGameUrl } from "../practice-side-lib";
import { hashText } from "../puzzle-fairness/kit";
import { probePage } from "../shots/playthrough/probe";
import { PLAYS } from "../shots/playthrough/plays";
import { kitPlayers } from "./kit-players";
import { dealFor, eventsOf, isArcadeRun, LEVELS, makeRng, PICTURES, playersFile, type Level, type Players } from "./lib";

const args = process.argv.slice(2);
const opt = (k: string) => args.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
export const URL_ = opt("url") ?? "http://127.0.0.1:5190";
const OUT = opt("out") ?? PICTURES;

const fnName = (url: string) => {
  try { return Buffer.from(decodeURIComponent(url.split("/_serverFn/")[1]?.split("?")[0] ?? ""), "base64").toString("utf8"); } catch { return ""; }
};
export interface Open { page: Page; cdp: CDPSession; faults: string[]; close(): Promise<void> }
/** Practice opened on `puzzle`, its intro up, Ready not pressed. Touch is real: the recipes' mouse is sent as a finger. */
/** Ballpark's turns (the shared recipe knows only "place"): touch the ruler near the number and Place, or tap a name. */
async function ballpark(c: any): Promise<void> {
  for (let i = 0; i < 40 && !(await c.ended()); i++) {
    const names = c.page.locator("[data-game-stage] .nbp-name");
    if (await names.count()) await names.nth(i % (await names.count())).tap({ timeout: 2000 }).catch(() => undefined);
    else {
      const box = await c.page.locator("[data-game-stage] [data-numline-ruler]").first().boundingBox().catch(() => null);
      if (box) await c.page.touchscreen.tap(box.x + box.width / 2, box.y + box.height * (0.25 + 0.13 * (i % 5)));
      await c.wait(400);
      await c.page.locator("[data-game-stage] .nbp-place").first().tap({ timeout: 2000 }).catch(() => undefined);
    }
    await c.wait(1500);
  }
}

export async function openRound(browser: Browser, type: string, puzzle: PuzzleData, level: Level, size: [number, number] = [390, 844], dpr = 2): Promise<Open> {
  const { pub, priv } = splitPuzzle(puzzle);
  const ctx = await browser.newContext({ viewport: { width: size[0], height: size[1] }, deviceScaleFactor: dpr, hasTouch: true, isMobile: true });
  await ctx.addInitScript(`window.__DUELZ_3D_FULL__ = true; window.__duelzEffects = "full";
    try { localStorage.setItem("duelz-levels:v1", JSON.stringify({ catalogue: ${JSON.stringify(level)}, games: {} })); } catch {}
    window.__rr = { ev: [], gaps: [], long: 0 };
    try { new PerformanceObserver((l) => { for (const e of l.getEntries()) if (/pointerdown|pointerup|click|touchstart/.test(e.name)) window.__rr.ev.push([e.name, Math.round(e.processingStart - e.startTime), Math.round(e.duration)]); }).observe({ type: "event", durationThreshold: 16, buffered: true }); } catch {}
    try { new PerformanceObserver((l) => { window.__rr.long += l.getEntries().length; }).observe({ type: "longtask" }); } catch {}
    (() => { let last = 0; const f = (t) => { if (last) window.__rr.gaps.push(t - last); last = t; requestAnimationFrame(f); }; requestAnimationFrame(f); })();`);
  const page = await ctx.newPage();
  const faults: string[] = [];
  page.on("pageerror", (e) => faults.push(`page error: ${String(e.message ?? e).split("\n")[0]}`));
  page.on("console", (m) => {
    const t = m.text().split("\n")[0]!.slice(0, 220);
    if (m.type() === "error" && !/Failed to load resource|ERR_|net::|supabase|WebSocket|fetch/i.test(t)) faults.push(`console error: ${t}`);
  });
  await page.route("**/*", (r) => (/^(data|blob):/.test(r.request().url()) || r.request().url().startsWith(URL_) ? r.fallback() : r.abort()));
  await page.route("**/_serverFn/**", async (r) => {
    if (!/practiceGenerateFn/.test(fnName(r.request().url()))) return r.continue();
    const sealed = await sealDeal(pub as PuzzleData, priv as never, { __dealtAt: Date.now() });
    const body = JSON.stringify(await toCrossJSONAsync({ result: { puzzle: pub, sealed }, error: undefined, context: {} }, { refs: new Map() }));
    return r.fulfill({ status: 200, headers: { "content-type": "application/json", "x-tss-serialized": "true" }, body });
  });
  const cdp = await ctx.newCDPSession(page);
  // A recipe's mouse becomes a finger.
  let at = { x: 0, y: 0 }, down = false;
  const send = (kind: string) => cdp.send("Input.dispatchTouchEvent", { type: kind as never, touchPoints: kind === "touchEnd" ? [] : [{ x: at.x, y: at.y, id: 1 }] });
  const m = page.mouse as any;
  m.move = async (x: number, y: number, o?: { steps?: number }) => {
    const from = { ...at }, n = down ? (o?.steps ?? 1) : 1;
    for (let i = 1; i <= n; i++) { at = { x: from.x + ((x - from.x) * i) / n, y: from.y + ((y - from.y) * i) / n }; if (down) await send("touchMove"); }
  };
  m.down = async () => { down = true; await send("touchStart"); };
  m.up = async () => { down = false; await send("touchEnd"); };
  m.click = async (x: number, y: number, o?: { delay?: number }) => { at = { x, y }; await m.down(); await page.waitForTimeout(o?.delay ?? 40); await m.up(); };
  page.setDefaultTimeout(15_000);
  // The dev server runs out of memory now and then and starts again (serve.sh): wait for it, and open the page afresh.
  for (let go = 0; ; go++) {
    for (let i = 0; i < 60 && !(await fetch(URL_).then((r) => r.ok, () => false)); i++) await rest(2000);
    const open = await page.goto(practiceGameUrl(URL_, type), { waitUntil: "domcontentloaded", timeout: 90_000 })
      .then(() => page.getByRole("button", { name: /^Ready/ }).first().waitFor({ timeout: go < 3 ? 45_000 : 120_000 })).then(() => true, (e) => { if (go >= 3) throw e; return false; });
    if (open) break;
    faults.length = 0;
  }
  return { page, cdp, faults, close: async () => { await page.unrouteAll({ behavior: "ignoreErrors" }).catch(() => undefined); await ctx.close(); } };
}
/** The sim tick on screen (arcade). */
export const tickNow = (page: Page) => page.evaluate(async () => Math.round((1e7 - ((await import(/* @vite-ignore */ "/src/lib/arcade/clock.ts" as string)) as any).arcadeMsRemaining(1e7)) / (1000 / 60)));
/** Every button and tappable on the board: the smallest side, and how many are under 44 and under 34 px. */
export const targets = (page: Page) => page.evaluate(() => {
  const list = [...document.querySelectorAll<HTMLElement>("[data-game-stage] button, [data-game-stage] [role=button], [data-game-stage] [data-cell]")].filter((e) => !(e as HTMLButtonElement).disabled && getComputedStyle(e).pointerEvents !== "none").map((e) => { const r = e.getBoundingClientRect(); return { s: Math.min(r.width, r.height), n: (e.getAttribute("aria-label") ?? e.textContent ?? "").trim().slice(0, 24) }; }).filter((t) => t.s > 3);
  const s = list.map((t) => t.s).sort((a, b) => a - b);
  return { count: s.length, smallest: Math.round(s[0] ?? 0), median: Math.round(s[s.length >> 1] ?? 0), under44: s.filter((x) => x < 43.5).length, under34: s.filter((x) => x < 33.5).length, smallestName: list.sort((a, b) => a.s - b.s)[0]?.n };
});
const rest = (ms: number) => new Promise((f) => setTimeout(f, ms));
export async function launch(): Promise<Browser> {
  const { chromium } = await import("playwright");
  return chromium.launch({ executablePath: process.env["PLAYWRIGHT_CHROMIUM"] ?? "/opt/pw-browsers/chromium", args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
}

async function one(browser: Browser, type: string, level: Level) {
  const puzzle = dealFor(type, level, Number(opt("deal") ?? 0));
  const dir = join(OUT, type);
  mkdirSync(dir, { recursive: true });
  const tag = opt("tag") ? `-${opt("tag")}` : "";
  const size = (opt("size") ?? "390x844").split("x").map(Number) as [number, number];
  const facts: any = { type, level, size: size.join("x"), shots: [] };
  const o = await openRound(browser, type, puzzle, level, size);
  const { page } = o;
  const shot = async (name: string) => {
    await page.screenshot({ path: join(dir, `${level}-${name}${tag}.jpg`), type: "jpeg", quality: 84 });
    const p = await page.evaluate(probePage);
    facts.shots.push({ name, minFont: p.minFont, faults: p.faults });
  };
  try {
    await rest(700);
    await shot("intro");
    const way = opt("way") ?? "win";
    const arc = isArcadeRun(type);
    if (arc && way !== "none") {
      const file = playersFile(type);
      const P = (existsSync(file) ? (await import(file)).default : kitPlayers(type)) as Players | null;
      const who = opt("who") ?? "good";
      const run = P ? await ((P as any)[who] ?? P.rules?.[who])(puzzle, makeRng(hashText(`${type}:${level}:${opt("deal") ?? 0}:${who}`)), level) : null;
      if (run) { const log = eventsOf(run.answer); facts.who = who; await page.evaluate((l) => void ((window as any).__DUELZ_AUDIT_INPUT__ = l), log); }
    }
    await page.evaluate(() => { const r = (window as any).__rr; r.gaps.length = 0; r.ev.length = 0; r.long = 0; });
    await page.getByRole("button", { name: /^Ready/ }).first().click();
    await page.locator("[data-game-stage]").first().waitFor({ timeout: 30_000 });
    const over = async () => page.evaluate(() => !!document.querySelector("[data-round-end-box],[data-reveal-score],[data-arcade-reveal]"));
    if (arc) {
      for (const s of (opt("at") ?? "1,10,25,45,70").split(",").map(Number)) {
        const until = Date.now() + 90_000;
        while ((await tickNow(page)) < s * 60 && !(await over()) && Date.now() < until) await rest(30);
        if (await over()) break;
        await shot(`${s}s`);
        if (s <= 1) facts.targets = await targets(page);
      }
      const until = Date.now() + 75_000;
      while (!(await over()) && Date.now() < until) await rest(120);
      await rest(1900);
      await shot("end");
    } else {
      await rest(1000);
      await shot("start");
      facts.targets = await targets(page);
      const play: any = type === "numline" ? { half: ballpark, win: ballpark } : PLAYS[type];
      if (play && way !== "none") {
        const c: any = { page, puzzle, level, way: "quick", wait: rest, ended: over };
        let err: unknown = null;
        const busy = (way === "half" ? play.half : play.win)(c).then(() => undefined, (e) => void (err = e));
        await Promise.race([busy, rest(Math.min(7000, (play.winMs ?? 8000) * 0.5))]);
        if (!(await over())) await shot("mid");
        await Promise.race([busy, rest(40_000)]);
        if (err) facts.playError = String(err).split("\n")[0]!.slice(0, 200);
        await rest(700);
        await shot("finish");
        for (let i = 0; i < 80 && !(await over()); i++) await rest(100);
        await rest(1500);
        await shot("end");
      }
    }
  } catch (e) {
    facts.stopped = String((e as Error).message ?? e).split("\n").slice(0, 3).join(" ");
    await shot("stopped").catch(() => undefined);
  }
  const r: any = await page.evaluate(() => (window as any).__rr).catch(() => null);
  if (r) {
    const g = (r.gaps as number[]).sort((a, b) => a - b), e = (r.ev as [string, number, number][]);
    facts.frames = { n: g.length, medianMs: Math.round(g[g.length >> 1] ?? 0), p95Ms: Math.round(g[Math.floor(g.length * 0.95)] ?? 0), worstMs: Math.round(g.at(-1) ?? 0), longTasks: r.long };
    facts.touch = { slowEvents: e.length, worstWaitMs: Math.max(0, ...e.map((x) => x[1])), worstToPaintMs: Math.max(0, ...e.map((x) => x[2])) };
  }
  facts.faults = o.faults;
  await o.close();
  writeFileSync(join(dir, `${level}${tag}.json`), JSON.stringify(facts, null, 1));
  return facts;
}

if (import.meta.main && !process.env["RR_SLOT"]) {
  // Two browsers at a time, whoever asked (slot.sh).
  process.exit(await Bun.spawn([join(import.meta.dir, "slot.sh"), "browser", "2", "bun", import.meta.path, ...process.argv.slice(2)], { stdout: "inherit", stderr: "inherit" }).exited);
} else if (import.meta.main) {
  const types = args.filter((a) => !a.startsWith("--"));
  const levels = (opt("levels")?.split(",") ?? [...LEVELS]) as Level[];
  const jobs = types.flatMap((t) => levels.map((l) => [t, l] as const));
  const browser = await launch();
  await Promise.all(Array.from({ length: Number(opt("jobs") ?? 2) }, async () => {
    for (let j = jobs.shift(); j; j = jobs.shift()) {
      // The dev server restarts itself when it runs out of memory: a round it drops is played again.
      let f: any = null;
      for (let go = 0; go < 4 && !f; go++) f = await one(browser, j[0], j[1]).then((r: any) => (r.stopped && go < 2 ? null : r), async () => (await Bun.sleep(8000), null));
      if (!f) { console.log(`${j[0]} ${j[1]}: NOT PLAYED (the page would not open)`); continue; }
      const faults = [...f.faults, ...f.shots.flatMap((s: any) => s.faults.map((x: string) => `[${s.name}] ${x}`))];
      console.log(`${j[0]} ${j[1]}: ${f.stopped ? `STOPPED ${f.stopped}` : "ok"}${f.playError ? ` play: ${f.playError}` : ""} font>=${Math.min(...f.shots.map((s: any) => s.minFont))} targets ${JSON.stringify(f.targets ?? null)} frames ${JSON.stringify(f.frames)} touch ${JSON.stringify(f.touch)}\n${[...new Set(faults)].map((x) => `   ${x}`).join("\n")}`);
    }
  }));
  await browser.close();
  // The server-side imports keep timers open.
  process.exit(0);
}
