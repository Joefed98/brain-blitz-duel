/**
 * The puzzle playthrough audit (24 Dec 2026, docs/audit-dec24/playthrough-puzzles.md): every puzzle played on the real
 * Practice route, real input, the server's own grade. A tool, not a check.
 *
 *   PRACTICE_SEAL_KEY=audit SUPABASE_SERVICE_ROLE_KEY=x SUPABASE_URL=http://127.0.0.1:9 npx vite dev --port 5190 --host 127.0.0.1
 *   bun scripts/shots/playthrough/run.ts <games…> [--url=http://127.0.0.1:5190] [--out=.shots/playthrough]
 *       [--levels=easy,expert] [--sizes=375x667,390x844] [--ways=quick,slow,timeout] [--seed=41] [--jobs=3] [--dpr=1]
 *
 * One run: a deal at the level (the practice handler's own dealOne, sealed with the server's key so its answers are known
 * here), Ready, the driver's play, then the finish, the performance box and the answer reveal. "quick" finishes the board at
 * once; "slow" lets the clock run down first and finishes it late; "timeout" plays half and lets the clock run out. The
 * page's clock is moved on for the wait, so the deal is re-sealed at the grade with the time the player spent (the server
 * holds a claim to its own clock). Each run writes its frames
 * and a JSON of what was measured: page errors, the finish's phases, the stored grade against the box and the reveal, and
 * the page probe's lines (probe.ts).
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import type { Browser, Page } from "playwright";
import { fromCrossJSON, toCrossJSONAsync } from "seroval";

process.env["PRACTICE_SEAL_KEY"] ??= "audit";

import { boxValues } from "../../../src/components/roundEnd/boxValues";
import { puzzlePrepMs, puzzleTimeLimitMs } from "../../../src/lib/duel/catalogue";
import { dealOne } from "../../../src/lib/duel/generate.server";
import { sealDeal } from "../../../src/lib/duel/practiceSeal.server";
import { withSeededRandom } from "../../../src/lib/duel/random";
import { puzzleDef } from "../../../src/lib/duel/registry";
import { splitPuzzle } from "../../../src/lib/duel/secrets";
import type { PuzzleData, PuzzleType } from "../../../src/lib/duel/types";
import { practiceGameUrl } from "../../practice-side-lib";
import { FOLLOW, probePage, type Probe } from "./probe";
import { PLAYS, type PlayCtx, type Way } from "./plays";
import { INTRO_MS } from "../../../src/lib/duel/types";

const args = process.argv.slice(2);
const opt = (n: string) => args.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const URL_ = opt("url") ?? "http://127.0.0.1:5190";
const OUT = opt("out") ?? ".shots/playthrough";
const LEVELS = (opt("levels") ?? "easy,expert").split(",");
const SIZES = (opt("sizes") ?? "375x667,390x844").split(",").map((s) => s.split("x").map(Number) as [number, number]);
const WAYS = (opt("ways") ?? "quick,slow,timeout").split(",") as Way[];
const SEED = Number(opt("seed") ?? 41);
const JOBS = Number(opt("jobs") ?? 3);
const DPR = Number(opt("dpr") ?? 1);
const GAMES = args.filter((a) => !a.startsWith("--"));
const CHROMIUM = process.env["PLAYWRIGHT_CHROMIUM"] ?? "/opt/pw-browsers/chromium";

export function deal(game: string, level: string, seed = SEED): PuzzleData {
  return withSeededRandom(seed, () => dealOne(game as PuzzleType, { unblockRow: null, bankSeed: seed, level: level as never } as never));
}

const fnName = (url: string) => {
  try {
    return Buffer.from(decodeURIComponent(url.split("/_serverFn/")[1]?.split("?")[0] ?? ""), "base64").toString("utf8");
  } catch {
    return "";
  }
};

interface Graded {
  score: number;
  isCorrect: boolean;
  msRemaining: number;
  answer: string;
  extra: Record<string, unknown> | null;
  correctCount?: number;
  errors?: number;
  reactionAvgMs?: number;
  puzzle: PuzzleData;
}
interface Moment { at: number; phase: string | null; outcome: { result: string; cause?: string } | null; ms: number | null; startedAt: number | null }

async function one(browser: Browser, game: string, level: string, size: [number, number], way: Way) {
  const id = `${size[0]}-${level}-${way}`;
  const dir = join(OUT, game);
  mkdirSync(dir, { recursive: true });
  const faults: string[] = [];
  const probes: Record<string, Probe> = {};
  const facts: Record<string, unknown> = { game, level, size: size.join("x"), way };
  const full = deal(game, level);
  const sequence = !!(puzzleDef(game as PuzzleType) as { roundEnd?: unknown }).roundEnd;
  const { pub, priv } = splitPuzzle(full);
  const context = await browser.newContext({ viewport: { width: size[0], height: size[1] }, deviceScaleFactor: DPR, hasTouch: false });
  await context.addInitScript(`(() => { let s = 20261013 >>> 0; Math.random = () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    try { localStorage.setItem("duelz-levels:v1", JSON.stringify({ catalogue: ${JSON.stringify(level)}, games: {} })); } catch {} })();`);
  await context.addInitScript(FOLLOW);
  const page: Page = await context.newPage();
  let graded: Graded | null = null;
  let grades = 0;
  const console_: string[] = [];
  page.on("pageerror", (e) => console_.push(`page error: ${String(e.message ?? e).split("\n")[0]}`));
  page.on("console", (m) => {
    if (m.type() !== "error") return;
    const text = m.text().split("\n")[0]!.slice(0, 220);
    // The container has no database or analytics: those calls fail for every game alike.
    if (/Failed to load resource|ERR_|net::|supabase|Supabase|WebSocket|fetch/.test(text)) return;
    console_.push(`console error: ${text}`);
  });
  await page.clock.install();
  await page.route("**/*", (route) => {
    const u = route.request().url();
    return u.startsWith(URL_) || u.startsWith("data:") || u.startsWith("blob:") ? route.fallback() : route.abort();
  });
  let sealedNow = "";
  let readyAt = 0;
  await page.route("**/_serverFn/**", async (route) => {
    const name = fnName(route.request().url());
    if (/practiceGenerateFn/.test(name)) {
      const sealed = (sealedNow = await sealDeal(pub as PuzzleData, priv as never, { __dealtAt: Date.now() }));
      const body = JSON.stringify(await toCrossJSONAsync({ result: { puzzle: pub, sealed }, error: undefined, context: {} }, { refs: new Map() }));
      return route.fulfill({ status: 200, headers: { "content-type": "application/json", "x-tss-serialized": "true" }, body });
    }
    if (/practiceGradeFn/.test(name)) {
      grades++;
      let postData = route.request().postData() ?? "";
      const spentMs = readyAt ? (await page.evaluate(() => Date.now()).catch(() => 0)) - readyAt : 0;
      if (spentMs > 0 && moved) postData = postData.replaceAll(sealedNow, await sealDeal(pub as PuzzleData, priv as never, { __dealtAt: Date.now() - spentMs - INTRO_MS }));
      const response = await route.fetch({ postData, timeout: 90_000 }).catch(() => null);
      // The run closed first.
      if (!response) return;
      const text = await response.text();
      try {
        const line = text.trimStart().startsWith("{") ? text : text.slice(text.indexOf("{"));
        const got = fromCrossJSON(JSON.parse(line), { refs: new Map() }) as { result?: Graded & { extraJson?: string }; error?: unknown };
        if (got.result) graded = { ...got.result, extra: got.result.extraJson ? JSON.parse(got.result.extraJson) : null };
        else faults.push(`the grade failed: ${String(got.error)}`);
      } catch (e) {
        faults.push(`grade reply not read: ${String(e).slice(0, 80)} ${text.slice(0, 120)}`);
      }
      return route.fulfill({ response, body: text });
    }
    return route.continue();
  });
  const wait = (ms: number) => page.waitForTimeout(ms);
  // The recipes that hold the clock wait out their inputs in real time for the server's receipt; the re-seal does that here.
  const real = page.waitForTimeout.bind(page);
  page.waitForTimeout = (ms: number) => real(ms > 6000 ? 50 : ms);
  page.setDefaultTimeout(12_000);
  let moved = false;
  const shot = async (name: string, probe = true) => {
    await page.screenshot({ path: join(dir, `${id}-${name}.jpg`), type: "jpeg", quality: 82 });
    if (probe) probes[name] = await page.evaluate(probePage);
  };
  const log = () => page.evaluate(() => (window as unknown as { __pt: { log: Moment[] } }).__pt.log);
  try {
    await page.goto(practiceGameUrl(URL_, game), { waitUntil: "domcontentloaded" });
    const readyBtn = page.getByRole("button", { name: /^Ready/ }).first();
    await readyBtn.waitFor({ timeout: 90_000 });
    await page.evaluate((g) => {
      const w = window as unknown as { __pt: { type: string }; __ptStart: () => Promise<void> };
      w.__pt.type = g;
      return w.__ptStart();
    }, game);
    if (way === "quick") await shot("intro");
    const play = PLAYS[game];
    if (play?.audit) await page.evaluate((log) => void ((window as unknown as { __DUELZ_AUDIT_INPUT__: unknown }).__DUELZ_AUDIT_INPUT__ = log), play.audit({ puzzle: full, level: level as PlayCtx["level"], way }));
    await readyBtn.click();
    await page.locator("[data-game-stage]").first().waitFor({ timeout: 30_000 });
    const t0 = (readyAt = await page.evaluate(() => Date.now()));
    const limit = puzzleTimeLimitMs(full), prep = puzzlePrepMs(full);
    const spent = async () => (await page.evaluate(() => Date.now())) - t0;
    // Lets the round's clock run to `ms` from its start.
    const jumpTo = async (ms: number) => {
      const left = ms - (await spent());
      if (left <= 0) return;
      moved = true;
      await page.clock.fastForward(left);
      await wait(150);
    };
    await wait(900);
    await shot("start");
    if (way === "help") {
      // What the help says against what is on the screen: read by eye, both listed here.
      facts["buttons"] = await page.locator("[data-game-stage] button").evaluateAll((els) => [...new Set(els.filter((e) => e.getBoundingClientRect().width > 4).map((e) => (e.getAttribute("aria-label") ?? e.textContent ?? "").replace(/\s+/g, " ").trim()))]);
      await page.locator('button[aria-label="Game menu"]').first().click();
      await page.locator("[data-game-menu-help]").click();
      await page.locator("[data-help-sheet]").waitFor();
      await wait(600);
      await shot("help");
      facts["help"] = (await page.locator("[data-help-sheet]").innerText()).replace(/\s+/g, " ").trim();
      await context.close();
      const lines = Object.entries(probes).flatMap(([k, p]) => p.faults.map((f) => `[${k}] ${f}`));
      writeFileSync(join(dir, `${id}.json`), JSON.stringify({ ...facts, faults: console_, probe: lines }, null, 1));
      return { id: `${game} ${id}`, faults: console_, lines, facts };
    }
    // A game with no round end of its own (no `roundEnd`): its board's finale, then the reveal, and no performance box.
    facts["sequence"] = sequence;
    const ended = async () => grades > 0 || (await log()).some((m) => m.phase);
    let error: unknown = null;
    if (!play) faults.push("no driver");
    else {
      const ctx: PlayCtx = { page, puzzle: full, level: level as PlayCtx["level"], way, wait, ended };
      if (play.live) moved = game !== "wordthief";
      const run = way === "timeout" ? play.half : way === "slow" ? (play.live?.slow ?? play.win) : play.win;
      if (way === "slow" && !play.live) await jumpTo(prep + limit - Math.max(20_000, (play.winMs ?? 8000) * 1.5 + 3000));
      const playing = run(ctx).then(() => undefined, (e) => void (error = e));
      if (way === "timeout" && !play.live) {
        await playing;
        await wait(500);
        if (!(await ended())) await shot("mid");
      } else {
        // A picture while it is being played.
        const from = Date.now();
        await Promise.race([playing, wait(play.live ? 1500 : Math.min(9000, (play.winMs ?? 8000) * 0.4))]);
        if (Date.now() - from > 1200 && !(await ended())) await shot("mid");
      }
      // The play is over when the round is: a driver still waiting for a move that will never come is not waited for.
      let played = false;
      void playing.then(() => (played = true));
      while (!played && !(await ended())) await wait(60);
      if (error) faults.push(`the play stopped: ${String((error as Error).message ?? error).split("\n").slice(0, 2).join(" ").slice(0, 220)}`);
    }
    await page.clock.resume();
    if (way === "timeout" && !(await ended())) await jumpTo(prep + limit - 1500);
    // The finish.
    const until = Date.now() + (way === "timeout" ? 20_000 : 12_000);
    let first: Moment | undefined;
    if (!sequence) {
      while (!(await ended()) && Date.now() < until) await wait(40);
      if (!(await ended())) {
        await shot("stuck");
        faults.push(`the round did not end after the ${way} play`);
        await jumpTo(prep + limit + 500);
        for (let i = 0; i < 200 && !(await ended()); i++) await wait(50);
      }
      for (const n of [1, 2, 3]) {
        if (await page.locator("[data-reveal-score], [data-arcade-reveal]").count()) break;
        await shot(`finish${n}`, n > 1);
        await wait(500);
      }
    } else while (!(first = (await log()).find((m) => m.phase === "finish")) && Date.now() < until) await wait(40);
    if (sequence && !first) {
      await shot("stuck");
      faults.push(graded ? "graded, but no finish played" : `no finish: the round did not end after the ${way} play`);
      if (!graded) {
        // Let it time out so the run still has its end.
        await jumpTo(prep + limit + 500);
        for (let i = 0; i < 200 && !(first = (await log()).find((m) => m.phase === "finish")); i++) await wait(50);
      }
    }
    if (first) {
      const at = async (p: number) => {
        const now = await page.evaluate(() => performance.now());
        await wait(Math.max(0, first!.startedAt! + (first!.ms ?? 0) * p - now));
      };
      for (const [i, p] of [0.12, 0.5, 0.88].entries()) {
        await at(p);
        await shot(`finish${i + 1}`, i > 0);
      }
    }
    const boxEl = page.locator("[data-round-end-box]").first();
    const hasBox = sequence && (await boxEl.waitFor({ timeout: 12_000 }).then(() => true, () => false));
    if (hasBox) {
      await page.locator('[data-round-end-box][data-stage="ready"]').waitFor({ timeout: 12_000 }).catch(() => faults.push("the box never finished counting"));
      await wait(500);
      await shot("box");
      const text = (await boxEl.innerText()).replace(/\s+/g, " ").trim();
      facts["boxText"] = text;
      facts["boxOutcome"] = await boxEl.getAttribute("data-outcome");
      const next = boxEl.locator("button").last();
      facts["boxButton"] = (await next.innerText().catch(() => "")).trim();
      await next.click({ timeout: 4_000 }).catch(async (e) => {
        faults.push(`the box's button did not take a press: ${String(e).split("\n").slice(0, 1)}`);
        await next.evaluate((b) => (b as HTMLElement).click());
      });
    } else if (sequence) faults.push("no performance box");
    const reveal = page.locator("[data-reveal-score], [data-arcade-reveal]").first();
    // A cold server's first grade can take a while: that is the server's start, not the game.
    for (let i = 0; i < 600 && !graded; i++) await wait(100);
    const hasReveal = await reveal.waitFor({ timeout: 15_000 }).then(() => true, () => false);
    if (hasReveal) {
      // The reveal settles: how many frames change the size of a fitted board. One that goes on is a flicker.
      const refits = await page.evaluate(
        () =>
          new Promise<number>((done) => {
            const until = performance.now() + 1900;
            let last = "";
            let changes = 0;
            const look = () => {
              const now = Array.from(document.querySelectorAll<HTMLElement>(".answer-reveal-content [style*='scale(']"), (e) => e.style.transform).join();
              if (now !== last) changes += 1;
              last = now;
              if (performance.now() < until) requestAnimationFrame(look);
              else done(changes);
            };
            look();
          }),
      );
      facts["refits"] = refits;
      if (refits > 6) faults.push(`the reveal's board changes size ${refits} times in 1.9 s`);
      await shot("reveal");
      facts["revealScore"] = await page.locator("[data-reveal-score]").first().getAttribute("data-reveal-score").catch(() => null);
      facts["revealText"] = (await page.locator("main, body").first().innerText()).replace(/\s+/g, " ").trim().slice(0, 900);
      const breakdown = page.getByRole("button", { name: /breakdown/i }).first();
      if ((await breakdown.count()) && way !== "slow") {
        await breakdown.click({ timeout: 3_000 }).catch(() => faults.push("Breakdown did not take a press"));
        await wait(600);
        await shot("breakdown");
        facts["breakdownText"] = (await page.locator("[role=dialog]").first().innerText().catch(() => "")).replace(/\s+/g, " ").trim().slice(0, 900);
      }
    } else {
      faults.push("no answer reveal");
      await shot("noreveal");
    }
  } catch (e) {
    faults.push(`run stopped: ${String((e as Error).message ?? e).split("\n").slice(0, 3).join(" ").slice(0, 260)}`);
    await shot("stopped", false).catch(() => undefined);
  }
  const moments = await log().catch(() => [] as Moment[]);
  await page.unrouteAll({ behavior: "ignoreErrors" }).catch(() => undefined);
  await context.close();
  /* ---------------------------------------------------- what was stored against what was shown */
  const g = graded as Graded | null;
  facts["moments"] = moments.map((m) => `${m.phase ?? "-"}${m.outcome ? `:${m.outcome.result}${m.outcome.cause ? `/${m.outcome.cause}` : ""}` : ""}@${Math.round(m.at)}`);
  const finishes = moments.filter((m) => m.phase === "finish");
  if (finishes.length > 1) faults.push(`the finish started ${finishes.length} times`);
  if (g) {
    const { answer: _a, puzzle: _p, ...rest } = g;
    facts["stored"] = { score: g.score, isCorrect: g.isCorrect, msRemaining: g.msRemaining, extra: rest.extra };
    if (grades !== 1) faults.push(`graded ${grades} times`);
    const def = puzzleDef(game as PuzzleType) as never as { roundEnd?: { boxParts?: string[]; line?: never }; achieved?: never };
    try {
      const v = boxValues(g.puzzle, { correct: g.isCorrect, score: g.score, msRemaining: g.msRemaining, answer: g.answer, extra: g.extra, correctCount: g.correctCount, errors: g.errors, reactionAvgMs: g.reactionAvgMs } as never, def.achieved, def.roundEnd?.boxParts, def.roundEnd?.line);
      facts["boxParts"] = v.parts.map((p) => `${p.name}=${p.value ?? p.words}${p.max ? `/${p.max}` : ""}`);
      facts["boxLine"] = v.line;
      const nums = v.parts.filter((p) => p.value !== null);
      // What a mistake took stands in the line under the parts ("47 of 47 hit, −5 hedgehogs").
      const taken = [...String(v.line ?? "").matchAll(/−(\d+)\s/g)].reduce((s, m) => s + Number(m[1]), 0);
      const sum = nums.reduce((s, p) => s + p.value!, 0) - taken;
      if (sequence && nums.length && nums.length === v.parts.length && sum !== g.score) faults.push(`the box's parts add to ${sum}, the stored score is ${g.score}`);
      for (const p of nums) if (p.max !== null && p.value! > p.max) faults.push(`the box part ${p.name} shows ${p.value} of ${p.max}`);
      const text = String(facts["boxText"] ?? "");
      if (text && !text.replace(/\s/g, "").includes(String(g.score))) faults.push(`the box does not show the stored ${g.score}: "${text}"`);
      for (const p of v.parts) if (text && p.value !== null && !new RegExp(`(^|\\D)${p.value}(\\D|$)`).test(text)) faults.push(`the box does not show ${p.name} ${p.value}: "${text}"`);
    } catch (e) {
      faults.push(`boxValues threw: ${String(e).slice(0, 120)}`);
    }
    if (facts["revealScore"] !== undefined && facts["revealScore"] !== null && Number(facts["revealScore"]) !== g.score) faults.push(`the reveal shows ${facts["revealScore"]}, the stored score is ${g.score}`);
    // Bonk, Pull!, Landing Lights, One Match and Ballpark count 150 or more as the win (they have no board to finish).
    const won = g.isCorrect || (/^(whack|clayshoot|landing|onematch|numline)$/.test(game) && g.score >= 150);
    if (!won && g.score >= 150) faults.push(`unfinished round stored ${g.score}`);
    if (g.isCorrect && g.score < 150) faults.push(`finished round stored ${g.score}`);
    const shown = finishes[0]?.outcome?.result;
    if (shown && (shown === "win") !== won) faults.push(`the finish says ${shown}, the stored verdict is ${g.isCorrect ? "right" : "wrong"} (${g.score})`);
    if (way !== "timeout" && !won) faults.push(`the ${way} play did not finish the board (stored ${g.score})`);
  } else faults.push("no stored grade");
  faults.push(...new Set(console_));
  const lines = Object.entries(probes).flatMap(([k, p]) => p.faults.map((f) => `[${k}] ${f}`));
  writeFileSync(join(dir, `${id}.json`), JSON.stringify({ ...facts, faults, probe: lines, minFont: Object.fromEntries(Object.entries(probes).map(([k, p]) => [k, p.minFont])) }, null, 1));
  return { id: `${game} ${id}`, faults, lines, facts };
}

// A request still in flight when its page closes: that run is over, the others go on.
process.on("unhandledRejection", (e) => console.error(`late: ${String(e).split("\n")[0]}`));

async function main() {
  const { chromium } = await import("playwright");
  const browser = await chromium.launch({ executablePath: CHROMIUM });
  const queue = GAMES.flatMap((g) => SIZES.flatMap((s) => LEVELS.flatMap((l) => WAYS.map((w) => [g, l, s, w] as const))));
  await Promise.all(
    Array.from({ length: JOBS }, async () => {
      for (let next = queue.shift(); next; next = queue.shift()) {
        const t = Date.now();
        const r = await one(browser, next[0], next[1], next[2], next[3]);
        const s = r.facts["stored"] as { score: number; isCorrect: boolean } | undefined;
        console.log(`${r.faults.length ? "FAULT" : "ok   "} ${r.id} ${s ? `${s.score}${s.isCorrect ? " win" : " loss"}` : "-"} ${Math.round((Date.now() - t) / 1000)}s ${r.faults.join(" | ")}${r.lines.length ? ` · ${r.lines.length} probe` : ""}`);
      }
    }),
  );
  await browser.close();
}
if (import.meta.main) await main();
