/**
 * offline-practice-check (24 Dec 2026; docs/offline-practice.md "The phone's own score"): offline Practice with the phone's
 * own scores switched on, end to end, in headless Chromium at 390×844 on a production build made with
 * JOULZ_OFFLINE_SCORES=1 (kept apart from .output, which is put back) and the local database (offline-rounds-lib.ts).
 *
 *   Every game the switch covers (a part takes its share): opened and played to the end with the network cut, by untidy
 *   taps and drags. The phone shows its own score, on the answer screen for an open deal or the waiting screen for a
 *   sealed one, and keeps the round. Reconnected, the server marks the round and stores its own score: the same one.
 *   Every request is read: none carries the phone's result.
 *
 *   Then every game's best recorded or kit-played round goes the same way (marked with no signal by the built app's own
 *   code, queued, sent, compared), so no game is proved on zeros alone.
 *
 *   The last two parts prove, on a phone each:
 *    - the best and star show offline on the game's page, and are not laid over another player's;
 *    - both hold once the sign-in has run out with no signal to renew it;
 *    - a phone result that is wrong is replaced by the server's, which marks the round's moves again, and so are the best
 *      and star;
 *    - a round is sent only while the player who played it is signed in, and is stored as theirs;
 *    - a phone with no room keeps the round until it is sent;
 *    - a phone with no room to note that a round was answered does not send it again;
 *    - a round the server fails on is left, and the ones after it still go; it goes too once the server is well;
 *    - a round whose answer never reached the phone goes again and is stored once (practice_store_play);
 *    - two tabs sending at once store each round once;
 *    - with the sign-in run out and its renewal already failed, a round still goes as soon as the signal is back;
 *    - a game whose files are cut off on their way still starts, or offers Try again.
 *
 *   bun scripts/offline-practice-check.ts [--part=k/n] [--out=<a build made with the switch on>] [--games=a,b] [--shots=<dir>] [--trace]
 */
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, renameSync, rmSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

import { chromium, type Browser, type BrowserContext, type Page } from "playwright";

import { OFFLINE_SCORED_TYPES, OPEN_DEAL_TYPES } from "../src/config/offlineScoresConfig";
import { gradeAnswer } from "../src/lib/duel/generate.server";
import { practiceTrustedMs } from "../src/lib/duel/practiceReceipt";
import { sealDeal } from "../src/lib/duel/practiceSeal.server";
import { stampSignature } from "../src/lib/duel/practiceStamps";
import { splitPuzzle } from "../src/lib/duel/secrets";
import type { PuzzleData, PuzzleType } from "../src/lib/duel/types";
import type { QueuedRun } from "../src/lib/offline/queue";
import { STAR_SCORE } from "../src/lib/practice/progressRules";
import { goodRounds } from "./offline-good-rounds";
import { CHROMIUM, fumble, phone, setWarp, startSite, stored, until, type Phone, type Site } from "./offline-rounds-lib";
import { SERVICE_KEY } from "./server-fn-harness";
import { partOf } from "./theme-screens";

const argv = process.argv.slice(2);
const arg = (name: string) => argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const SHOTS = arg("shots");
const only = arg("games")?.split(",") as PuzzleType[] | undefined;
/** The last two parts are the scenarios; the ones before them share the games. */
const [part, parts] = (arg("part") ?? "0/0").split("/").map(Number) as [number, number];
if (parts > 0 && parts < 3) throw new Error("at least three parts: the games, then two of scenarios");
const all = parts === 0 && (!only || argv.includes("--wrong"));
const wrongResults = all || (parts > 0 && part === parts - 1);
const wrongSends = all || (parts > 0 && part === parts);
const games = (parts === 0 ? [...OFFLINE_SCORED_TYPES] : part > parts - 2 ? [] : partOf([...OFFLINE_SCORED_TYPES], [`--part=${part}/${parts - 2}`])).filter((t) => !only || only.includes(t));
const TABS = 3;

const began = Date.now();
let passes = 0;
const failures: string[] = [];
const ok = (cond: unknown, label: string) => {
  if (cond) passes++;
  else {
    failures.push(label);
    console.log(`  FAIL ${label}`);
  }
};

/** A production build with the switch on, in a folder of its own; .output is left as it was. */
function build(): { out: string; done: () => void } {
  const given = arg("out");
  if (given) return { out: resolve(given), done: () => {} };
  const dir = mkdtempSync(join(tmpdir(), "offline-practice-build-"));
  const kept = join(resolve("."), `.output-kept-${process.pid}`);
  if (existsSync(".output")) renameSync(".output", kept);
  try {
    const res = spawnSync("bunx", ["vite", "build"], { stdio: ["ignore", "pipe", "pipe"], env: { ...process.env, NITRO_PRESET: "node-server", JOULZ_OFFLINE_SCORES: "1" }, encoding: "utf8", timeout: 600_000 });
    if (res.status !== 0) throw new Error(`build failed\n${res.stdout.slice(-1500)}\n${res.stderr.slice(-1500)}`);
    cpSync(".output", join(dir, "out"), { recursive: true, verbatimSymlinks: true });
    if (!existsSync(join(dir, "node_modules"))) symlinkSync(resolve("node_modules"), join(dir, "node_modules"));
  } finally {
    rmSync(".output", { recursive: true, force: true });
    if (existsSync(kept)) renameSync(kept, ".output");
  }
  return { out: join(dir, "out"), done: () => rmSync(dir, { recursive: true, force: true }) };
}

const userId = (n: number) => `00000000-0000-4000-8000-0000000002${String(n).padStart(2, "0")}`;
const runsOf = (page: Page) => stored<QueuedRun>(page, "runs");
const plays = (site: Site, user: string) =>
  JSON.parse(site.db.psql(`select coalesce(json_agg(json_build_object('id', id, 'g', game_id, 's', score) order by id), '[]') from public.practice_plays where user_id = '${user}'`).out) as { id: number; g: string; s: number }[];

/** Opens Practice with a connection until the wanted games' deals and the app's own files are on the phone. */
async function fill(ph: Phone, need: readonly PuzzleType[]): Promise<boolean> {
  await ph.page.goto(`${ph.origin}/practice`);
  const packs = await until(async () => {
    const have = new Set((await stored<{ type: string }>(ph.page, "packs")).map((p) => p.type));
    return need.every((g) => have.has(g));
  }, 150_000, 500);
  const files = await until(
    () =>
      ph.page.evaluate(async () => {
        const names = await caches.keys();
        const app = names.find((n) => n.startsWith("joulz-app"));
        return !!navigator.serviceWorker.controller && !!app && (await (await caches.open("joulz-media-v1")).keys()).length > 800;
      }),
    150_000,
    700,
  );
  return packs && files;
}

interface Shown {
  started: boolean;
  /** "reveal": the answer screen; "waiting": the sealed puzzle's screen. */
  end: "reveal" | "waiting" | null;
  /** The score drawn, once it has finished counting up. */
  score: number | null;
}

const REVEAL = "[data-answer-reveal]";
const WAITING = "[data-offline-result]";

/** A game that did not start: which of the phone's stores and the offline worker still answer (printed only, never asserted). */
const whatAnswers = (page: Page) =>
  Promise.race([
    new Promise<string>((done) => setTimeout(() => done("the page itself does not"), 40_000)),
    page
      .evaluate(async () => {
        const ask = (what: string, asked: Promise<unknown>) =>
          Promise.race([
            asked.then(() => `${what} yes`, (e) => `${what} fails (${String(e)})`),
            new Promise<string>((done) => setTimeout(() => done(`${what} NO`), 5_000)),
          ]);
        const db = new Promise<IDBDatabase>((done, fail) => {
          const open = indexedDB.open("joulz-offline");
          open.onsuccess = () => done(open.result);
          open.onerror = () => fail(open.error);
        });
        const use = (store: string, mode: IDBTransactionMode) =>
          db.then((d) => new Promise<void>((done, fail) => {
            const tx = d.transaction(store, mode);
            tx.objectStore(store).count();
            tx.oncomplete = () => done();
            tx.onabort = () => fail(tx.error);
          }));
        const answers = [await ask("database", db)];
        for (const store of ["packs", "runs"]) for (const mode of ["readonly", "readwrite"] as const) answers.push(await ask(`${store} ${mode}`, use(store, mode)));
        answers.push(await ask("caches", caches.keys()), await ask("worker", fetch("/tiles/tower.webp")));
        const files = (performance.getEntriesByType("resource") as PerformanceResourceTiming[]).filter((r) => r.responseEnd === 0).map((r) => new URL(r.name).pathname);
        return `${answers.join(", ")}; files still coming: ${files.join(" ") || "none"}`;
      })
      .catch((e) => String(e).slice(0, 200)),
  ]);

/** Opens a game and plays it to its end screen. */
async function play(ph: Phone, game: PuzzleType, seed: number): Promise<Shown> {
  const { page } = ph;
  await page.goto(`${ph.origin}/practice?game=${game}&quick=1`, { waitUntil: "commit" });
  const started = await page.locator("[data-game-stage], [data-arcade-play]").first().waitFor({ timeout: 30_000 }).then(() => true, () => false);
  if (!started) {
    console.log(`  what answers: ${await whatAnswers(page)}`);
    console.log(`  ${game} did not start: ${page.url()} "${(await page.locator("body").innerText().catch(() => "")).replace(/\s+/g, " ").slice(0, 240)}"`);
    return { started, end: null, score: null };
  }
  await page.waitForTimeout(500);
  await setWarp(page, 7);
  const over = async () => {
    const at = await page.evaluate(([r, w]) => ({ end: !!document.querySelector(`${r}, ${w}`), box: !!document.querySelector("[data-round-end-box]") }), [REVEAL, WAITING] as const);
    if (!at.end && at.box) await page.getByRole("button", { name: "Continue", exact: true }).click({ timeout: 1200 }).catch(() => {});
    return at.end;
  };
  if (!(await fumble(page, over, 40_000, seed))) await until(over, 60_000);
  await setWarp(page, 1);
  await page.waitForTimeout(400);
  const end = (await page.locator(REVEAL).count()) ? "reveal" : (await page.locator(WAITING).count()) ? "waiting" : null;
  // The number drawn (a count-up runs to the end first), never the best beside it.
  const drawn = () =>
    page.evaluate(() => {
      const el = document.querySelector<HTMLElement>("[data-answer-reveal] [data-reveal-score], [data-offline-score]");
      const at = el?.innerText.match(/\d+/)?.[0];
      return at === undefined ? null : Number(at);
    });
  // A count-up may wait a moment before it starts: read until the number has rested on the kept result (or 8 s are up).
  const kept = end ? (await runsOf(page)).filter((r) => r.type === game).at(-1)?.phone?.score : undefined;
  const seen: (number | null)[] = [];
  const rested = async () => {
    seen.push(end ? await drawn() : null);
    return seen.length > 3 && seen.slice(-4).every((n) => n === kept);
  };
  await until(rested, 8_000, 250);
  const score = seen.at(-1) ?? null;
  if (argv.includes("--trace")) console.log(`  ${game}: kept ${kept}, drawn ${seen.join(" ")}`);
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/${game}.png` });
  return { started, end, score };
}

const allSent = (page: Page, ms = 60_000) => until(async () => (await runsOf(page)).every((r) => r.status !== "queued"), ms, 400);

/** Notes every request body, and whether one carries the phone's own result. */
function readRequests(ctx: BrowserContext): { bodies: number; leaks: string[] } {
  const seen = { bodies: 0, leaks: [] as string[] };
  ctx.on("request", (req) => {
    if (!req.url().includes("/_serverFn/")) return;
    const body = req.postData() ?? "";
    if (!body.includes("sealed")) return;
    seen.bodies++;
    for (const word of ["provisional", '"phone"', '"score"', '"isCorrect"', '"player"', '"serverExtra"']) if (body.includes(word)) seen.leaks.push(word);
  });
  return seen;
}

/**
 * Untidy taps often score nothing, so every game also gets a properly played round: its best recorded or kit-played one,
 * sealed as the server seals a deal, marked with no signal by the built app's own code and put in the phone's queue.
 */
async function wellPlayed(site: Site, ph: Phone, out: string): Promise<void> {
  const file = readdirSync(join(out, "public/assets")).find((f) => /^phoneGrade-.*\.js$/.test(f));
  if (!file) return ok(false, "the build holds the phone's marking");
  process.env["SUPABASE_SERVICE_ROLE_KEY"] = SERVICE_KEY;
  delete process.env["PRACTICE_SEAL_KEY"];
  const best = new Map<PuzzleType, { puzzle: PuzzleData; sealed: string; answer: string; msRemaining: number; score: number }>();
  for (const type of games) {
    for (const r of await goodRounds(type)) {
      const { score } = gradeAnswer(structuredClone(r.puzzle), r.answer, practiceTrustedMs(r.puzzle, r.left, undefined).ms, undefined, undefined);
      if (score <= (best.get(type)?.score ?? 0)) continue;
      const { pub, priv } = splitPuzzle(structuredClone(r.puzzle));
      best.set(type, { puzzle: pub, sealed: await sealDeal(pub, priv), answer: r.answer, msRemaining: r.left, score });
    }
    ok(best.has(type), `${type}: has a round that scores`);
  }
  // Opened to the end before the signal is cut: an app cut off while it opens may open itself again (START_GUARD), under this
  // check's feet.
  await ph.page.goto(`${ph.origin}/practice`);
  await ph.page.waitForFunction(() => {
    const launch = document.querySelector("[data-launch]");
    return !launch || launch.hasAttribute("data-leaving") || launch.hasAttribute("data-done");
  });
  const before = Math.max(0, ...plays(site, userId(10)).map((p) => p.id));
  await ph.offline(true);
  for (const [type, round] of best) {
    const marked = await ph.page.evaluate(
      async ([url, r]) => {
        const { phoneGrade } = (await import(url)) as { phoneGrade: (p: unknown, a: string, ms: number) => Promise<{ result: { score: number } } | null> };
        return (await phoneGrade(r.puzzle, r.answer, r.msRemaining))?.result ?? null;
      },
      [`/assets/${file}`, round] as const,
    );
    ok(marked && marked.score > 0, `${type}: a well-played round scores on the phone (${marked?.score})`);
    await putRun(ph.page, { id: `good-${type}`, type, stamp: stampSignature(round.puzzle), packSeed: null, puzzle: round.puzzle, sealed: round.sealed, answer: round.answer, msRemaining: round.msRemaining, playedAt: Date.now(), provisional: null, status: "queued", attempts: 0, player: userId(10), phone: marked });
  }
  await ph.offline(false);
  ok(await allSent(ph.page, 120_000), "every well-played round is sent");
  const stored = plays(site, userId(10)).filter((p) => p.id > before);
  const runs = await runsOf(ph.page);
  for (const type of best.keys()) {
    const run = runs.find((r) => r.id === `good-${type}`);
    const mine = stored.filter((p) => p.g === type);
    ok(mine.length === 1 && run?.status === "confirmed" && mine[0]!.s === run.phone?.score, `${type}: well played, the server stored ${mine.map((p) => p.s).join(",") || "nothing"}, the phone made it ${run?.phone?.score} (${run?.status} ${run?.reason ?? ""})`);
    if (argv.includes("--trace")) console.log(`  ${type}: well played ${mine[0]?.s}`);
  }
}

/** Puts a run in the phone's queue. */
async function putRun(page: Page, run: Record<string, unknown>): Promise<void> {
  await page.evaluate(
    (value) =>
      new Promise<void>((done, fail) => {
        const open = indexedDB.open("joulz-offline");
        open.onerror = () => fail(open.error);
        open.onsuccess = () => {
          const q = open.result.transaction("runs", "readwrite").objectStore("runs").put(value);
          q.onerror = () => fail(q.error);
          q.onsuccess = () => {
            open.result.close();
            done();
          };
        };
      }),
    run,
  );
}

/** One phone, its games shared between a few tabs (each plays its own): the app's files are fetched once. */
async function everyGame(site: Site, browser: Browser): Promise<void> {
  const user = userId(10);
  const ph = await phone(browser, site, user);
  const sent = readRequests(ph.ctx);
  ok(await fill(ph, games), `${games.length} games' deals and the app's files are saved`);
  const tabs: Phone[] = [ph];
  while (tabs.length < Math.min(TABS, games.length)) {
    const page = await ph.ctx.newPage();
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(String(e).slice(0, 200)));
    tabs.push({ ...ph, page, errors });
  }
  await ph.offline(true);
  const waiting = [...games];
  await Promise.all(
    tabs.map(async (tab, k) => {
      for (let game = waiting.shift(); game; game = waiting.shift()) {
        tab.errors.length = 0;
        const type = game;
        const shown = await play(tab, type, 7 + k);
        const run = (await runsOf(tab.page)).filter((r) => r.type === type).at(-1);
        ok(shown.started && run, `${type}: dealt, played and kept offline`);
        ok(run?.phone, `${type}: the phone marked the round itself`);
        const score = run?.phone?.score;
        ok(shown.end === (OPEN_DEAL_TYPES.has(type) ? "reveal" : "waiting"), `${type}: ends on ${OPEN_DEAL_TYPES.has(type) ? "its answer screen" : "the waiting screen"} (${shown.end})`);
        ok(score !== undefined && shown.score === score, `${type}: shows the phone's score ${score} (${shown.score})`);
        ok(tab.errors.length === 0, `${type}: no page error (${tab.errors[0] ?? ""})`);
      }
    }),
  );
  const kept = await runsOf(ph.page);
  ok(kept.length === games.length && plays(site, user).length === 0, `nothing reached the server while offline (${kept.length} rounds kept, ${plays(site, user).length} stored)`);
  await ph.offline(false);
  ok(await allSent(ph.page, 120_000), "every round is sent once back online");
  const stored = plays(site, user);
  for (const run of await runsOf(ph.page)) {
    const mine = stored.filter((p) => p.g === run.type);
    ok(run.status === "confirmed" && run.score === run.phone?.score && mine.length === 1 && mine[0]!.s === run.phone?.score, `${run.type}: the server stored ${mine.map((p) => p.s).join(",") || "nothing"}, the phone showed ${run.phone?.score} (${run.status} ${run.reason ?? ""})`);
  }
  await wellPlayed(site, ph, built.out);
  ok(sent.bodies >= kept.length * 2 && sent.leaks.length === 0, `${sent.bodies} rounds sent, none with the phone's result (${[...new Set(sent.leaks)].join(", ")})`);
  await ph.ctx.close();
}

async function changeRun(page: Page, id: string, patch: Record<string, unknown>): Promise<void> {
  await page.evaluate(
    ([key, change]) =>
      new Promise<void>((done) => {
        const open = indexedDB.open("joulz-offline");
        open.onsuccess = () => {
          const store = open.result.transaction("runs", "readwrite").objectStore("runs");
          const q = store.get(key as string);
          q.onsuccess = () => {
            store.put({ ...(q.result as object), ...(change as object) }).onsuccess = () => {
              open.result.close();
              done();
            };
          };
        };
      }),
    [id, patch] as const,
  );
}

/** The game's page's own best, with the page opened afresh. */
async function pageBest(ph: Phone, game: PuzzleType): Promise<string | null> {
  const { page } = ph;
  await page.goto(`${ph.origin}/practice?page=${game}`, { waitUntil: "commit" });
  await page.locator("[data-game-best], [data-game-page]").first().waitFor({ timeout: 20_000 });
  await page.waitForTimeout(1500);
  return page.locator("[data-game-page] [data-game-best]").first().getAttribute("data-game-best").catch(() => null);
}

/** How many of the game's stars its page shows, as last opened. */
const pageStars = (page: Page) => page.locator("[data-game-page-stars]").first().getAttribute("data-game-page-stars").catch(() => null);

/** The phone's storage is full for rounds while the "check-full" flag is up. */
const canFillUp = (ctx: BrowserContext) =>
  ctx.addInitScript(() => {
    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (this: IDBObjectStore, ...a: [unknown, IDBValidKey?]) {
      if (this.name === "runs" && localStorage.getItem("check-full") === "1") throw new DOMException("full", "QuotaExceededError");
      return put.apply(this, a);
    };
  });

async function resultsGoWrong(site: Site, browser: Browser): Promise<void> {
  const user = userId(50);
  const ph = await phone(browser, site, user);
  const { page, ctx } = ph;
  await canFillUp(ctx);
  ok(await fill(ph, ["skyline", "cups", "fivehands"]), "the phone is ready");
  await ph.offline(true);

  // Bests and stars, offline.
  await play(ph, "skyline", 3);
  const first = (await runsOf(page)).at(-1)!;
  ok((await pageBest(ph, "skyline")) === String(first.phone?.score), `the offline best shows on the game's page (${first.phone?.score})`);
  await changeRun(page, first.id, { phone: { ...first.phone!, score: STAR_SCORE + 13 } });
  ok((await pageBest(ph, "skyline")) === String(STAR_SCORE + 13), "a waiting round's score is what the page shows");
  ok((await pageStars(page)) === "1", "and its star");
  await changeRun(page, first.id, { player: userId(99) });
  ok((await pageBest(ph, "skyline")) === null, "another player's waiting round is not laid over this one's bests");
  ok((await pageStars(page)) === "0", "nor its star");
  await changeRun(page, first.id, { player: user });

  // Over an hour with no signal: the sign-in has run out and can't be renewed.
  await page.evaluate(() => {
    for (const key of Object.keys(localStorage))
      if (/^sb-.*-auth-token$/.test(key)) localStorage.setItem(key, JSON.stringify({ ...JSON.parse(localStorage.getItem(key)!), expires_at: Math.floor(Date.now() / 1000) - 60 }));
  });
  ok((await pageBest(ph, "skyline")) === String(STAR_SCORE + 13), "bests still show once the sign-in has run out");
  const late = await play(ph, "fivehands", 9);
  const lateRun = (await runsOf(page)).find((r) => r.type === "fivehands");
  ok(late.end === "reveal" && lateRun?.player === user, `a round ends and is kept for its player once the sign-in has run out (${late.end}, ${lateRun?.player})`);

  // A full phone.
  await page.evaluate(() => localStorage.setItem("check-full", "1"));
  const full = await play(ph, "cups", 4);
  ok(full.end === "reveal", `with no room, the round still ends on its answer screen (${full.end})`);
  ok(!(await runsOf(page)).some((r) => r.type === "cups"), "with no room, the round is held, not stored");
  await page.evaluate(() => localStorage.removeItem("check-full"));

  // Back online with that page still open: the wrong result is corrected and the held round goes.
  await ph.offline(false);
  ok(await until(async () => plays(site, user).some((p) => p.g === "cups"), 40_000), "the held round is sent when the signal returns");
  ok(await allSent(page), "the stored round is sent");
  const real = plays(site, user).find((p) => p.g === "skyline")!.s;
  ok(real === first.phone?.score, "the server's score is its own replay's, whatever the phone's record said");
  const settled = (await runsOf(page)).find((r) => r.id === first.id);
  ok(settled?.status === "confirmed" && settled.score === real, `the round's kept score is the server's (${settled?.score})`);
  ok((await pageBest(ph, "skyline")) === String(real), `the best is the server's again (${real})`);
  ok(real < STAR_SCORE && (await pageStars(page)) === "0", `and the star the phone had shown is gone (${real} is under ${STAR_SCORE})`);
  const each = plays(site, user).map((p) => p.g).sort().join(",");
  ok(each === "cups,fivehands,skyline", `each round is stored once (${each})`);
  ok(ph.errors.length === 0, `no page error (${ph.errors[0] ?? ""})`);
  await ctx.close();
}

/** The sign-in ran out with no signal and its renewal failed for good (auth-js then answers from memory for a minute). */
async function signInRanOut(site: Site, browser: Browser): Promise<void> {
  const user = userId(90);
  const ph = await phone(browser, site, user);
  const { page, ctx } = ph;
  ok(await fill(ph, ["cups"]), "the phone is ready");
  await ph.offline(true);
  await play(ph, "cups", 4);
  await page.goto(`${ph.origin}/practice`, { waitUntil: "commit" });
  await page.locator("[data-offline-run]").first().waitFor({ timeout: 10_000 }).catch(() => {});
  await page.evaluate(() => {
    for (const key of Object.keys(localStorage))
      if (/^sb-.*-auth-token$/.test(key)) localStorage.setItem(key, JSON.stringify({ ...JSON.parse(localStorage.getItem(key)!), expires_at: Math.floor(Date.now() / 1000) - 60 }));
  });
  let failed = 0;
  let last = Date.now();
  ctx.on("requestfailed", (r) => {
    if (r.url().includes("/auth/v1/token")) [failed, last] = [failed + 1, Date.now()];
  });
  // The library's own tries take about 25 s, the longest wait between two 12.8 s: quiet for longer, it has given up.
  await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  ok(await until(async () => failed >= 7 && Date.now() - last > 14_000, 90_000), `the renewal fails with no signal (${failed} tries)`);
  await ph.offline(false);
  ok(await until(async () => plays(site, user).length === 1, 20_000), "with the sign-in run out, a round goes as soon as the signal is back");
  ok(await allSent(page), "and the phone knows it");
  ok(ph.errors.length === 0, `no page error (${ph.errors[0] ?? ""})`);
  await ctx.close();
}

/** Two players on one phone: each one's rounds are seen by them, and sent for them, alone. */
async function sharedPhone(site: Site, browser: Browser): Promise<void> {
  const [one, two] = [userId(80), userId(81)];
  const ph = await phone(browser, site, one);
  const { page, ctx } = ph;
  ok(await fill(ph, ["cups", "snap"]), "the phone is ready");
  await ph.offline(true);
  await play(ph, "cups", 4);
  const listed = async () => {
    await page.goto(`${ph.origin}/practice`, { waitUntil: "commit" });
    await page.locator("[data-offline-run]").first().waitFor({ timeout: 10_000 }).catch(() => {});
    return (await page.locator("[data-offline-run]").evaluateAll((all) => all.map((e) => e.getAttribute("data-offline-run")))).sort().join(",");
  };
  ok((await listed()) === "cups", "a player sees their round waiting");

  await ph.signInAs(two);
  await play(ph, "snap", 6);
  ok((await listed()) === "snap", "another player sees only theirs");
  await ph.offline(false);
  ok(await until(async () => plays(site, two).length > 0, 40_000), "the signed-in player's round is sent");
  await page.waitForTimeout(3000);
  const waiting = (await runsOf(page)).find((r) => r.type === "cups");
  ok(waiting?.status === "queued" && waiting.attempts === 0, `the other player's round is kept and not tried (${waiting?.status}, ${waiting?.attempts})`);
  ok(plays(site, two).map((p) => p.g).join() === "snap" && plays(site, one).length === 0, "nothing of theirs is stored for anyone");

  await ph.signInAs(one);
  ok(await until(async () => plays(site, one).length > 0, 40_000), "it is sent once they are back");
  ok(await allSent(page), "and the phone knows it");
  ok(plays(site, one).map((p) => p.g).join() === "cups" && plays(site, two).map((p) => p.g).join() === "snap", "each round is stored once, for the player who played it");
  ok(ph.errors.length === 0, `no page error (${ph.errors[0] ?? ""})`);
  await ctx.close();
}

async function sendsGoWrong(site: Site, browser: Browser): Promise<void> {
  const user = userId(60);
  const ph = await phone(browser, site, user);
  const { page, ctx } = ph;
  await canFillUp(ctx);
  ok(await fill(ph, ["commonground", "snap", "fivehands"]), "the phone is ready");

  // A round the server fails on, with another behind it.
  await ph.offline(true);
  await play(ph, "commonground", 5);
  await play(ph, "snap", 6);
  await page.goto(`${ph.origin}/practice`, { waitUntil: "commit" });
  const sick = (route: import("playwright").Route) =>
    (route.request().postData() ?? "").includes("commonground") ? route.fulfill({ status: 500, body: "sick" }) : route.fallback();
  await ctx.route("**/_serverFn/**", sick);
  // The next one's answer is held back until the signal is gone again: stored, but the phone never hears, so it goes twice.
  let sentSnap = 0;
  const late = async (route: import("playwright").Route) => {
    const body = route.request().postData() ?? "";
    if (!body.includes("sealed") || !body.includes("snap")) return route.fallback();
    if (++sentSnap > 1) return route.fallback();
    const response = await route.fetch();
    await new Promise((go) => setTimeout(go, 3000));
    await route.fulfill({ response }).catch(() => {});
  };
  await ctx.route("**/_serverFn/**", late);
  await ph.offline(false);
  ok(await until(async () => plays(site, user).some((p) => p.g === "snap"), 40_000), "a round the server fails on doesn't hold back the next one");
  ok((await runsOf(page)).find((r) => r.type === "commonground")?.status === "queued", "the failed round is still queued");
  await ctx.unroute("**/_serverFn/**", sick);

  // No room even to note that a round was answered: it still isn't sent twice.
  await ph.offline(true);
  await play(ph, "fivehands", 11);
  await page.evaluate(() => localStorage.setItem("check-full", "1"));
  const hands = () => plays(site, user).filter((p) => p.g === "fivehands").length;
  await ph.offline(false);
  ok(await until(async () => hands() === 1, 40_000), "a round is sent with no room to note it");
  await page.waitForTimeout(1500);
  await page.reload();
  await page.waitForTimeout(6000);
  ok(hands() === 1 && !(await runsOf(page)).some((r) => r.type === "fivehands" && r.status === "queued"), `and is not sent again (${hands()} stored)`);
  await page.evaluate(() => localStorage.removeItem("check-full"));

  // Two tabs, both told the signal is back.
  ok(sentSnap === 2 && plays(site, user).filter((p) => p.g === "snap").length === 1, `a round whose answer never reached the phone goes again (${sentSnap} sent) and is stored once`);
  const other = await ctx.newPage();
  await other.goto(`${ph.origin}/practice`);
  await ph.offline(true);
  await play(ph, "snap", 8);
  await ph.offline(false);
  await Promise.all([page, other].map((p) => p.evaluate(() => window.dispatchEvent(new Event("online")))));
  ok(await allSent(page), "both tabs settle with nothing left to send");
  await page.waitForTimeout(1500);
  const count = (g: string) => plays(site, user).filter((p) => p.g === g).length;
  ok(count("snap") === 2 && count("commonground") === 1 && count("fivehands") === 1, `each round is stored once (${JSON.stringify(plays(site, user).map((p) => p.g))})`);
  ok(ph.errors.length === 0, `no page error (${ph.errors[0] ?? ""})`);
  await ctx.close();
}

/** A game whose files are cut off on their way, as when the browser stops the offline worker (no worker here: the check fails them). */
async function codeCutOff(site: Site, browser: Browser): Promise<void> {
  const noWorker = { newContext: (o: object) => browser.newContext({ ...o, serviceWorkers: "block" }) } as unknown as Browser;
  const { page, ctx, origin, errors } = await phone(noWorker, site, userId(70));
  // From a game's own file being asked for, everything fails for this long.
  let game = "";
  let cutMs = 0;
  let from = 0;
  let cut = 0;
  await ctx.route("**/assets/*.js", (route) => {
    if (!from && game && new URL(route.request().url()).pathname.startsWith(`/assets/${game}-`)) from = Date.now();
    return from && Date.now() - from < cutMs ? (cut++, route.abort()) : route.fallback();
  });
  const open = async (type: PuzzleType, ms: number) => {
    [game, cutMs, from, cut] = [type, ms, 0, 0];
    await page.goto(`${origin}/practice?game=${type}&quick=1`, { waitUntil: "commit" });
  };
  const started = () => page.locator("[data-game-stage], [data-arcade-play]").first().waitFor({ timeout: 25_000 }).then(() => true, () => false);
  await open("orbit", 300);
  ok((await started()) && cut > 0, `a game whose files are cut off once still starts (${cut} cut)`);
  await open("cups", 600_000);
  const again = page.getByRole("button", { name: "Try again", exact: true }).first();
  ok(await again.waitFor({ timeout: 25_000 }).then(() => cut > 0, () => false), `one whose files never come offers Try again (${cut} cut)`);
  cutMs = 0;
  await again.click({ timeout: 5_000 }).catch(() => {});
  ok(await started(), "and Try again starts it once they do");
  ok(errors.length === 0, `no page error (${errors[0] ?? ""})`);
  await ctx.close();
}

if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const built = build();
let site: Site | null = null;
let browser: Browser | null = null;
try {
  site = await startSite(built.out);
  browser = await chromium.launch(CHROMIUM ? { executablePath: CHROMIUM } : {});
  await Promise.all([games.length ? everyGame(site, browser) : null, ...(wrongResults ? [resultsGoWrong(site, browser), sharedPhone(site, browser), signInRanOut(site, browser)] : []), wrongSends ? sendsGoWrong(site, browser).then(() => codeCutOff(site!, browser!)) : null]);
} catch (error) {
  ok(false, `the check ran to the end: ${error instanceof Error ? error.message : String(error)}`);
} finally {
  await browser?.close();
  site?.stop();
  built.done();
}
console.log(`offline-practice-check: ${passes} passed, ${failures.length} failed (${games.length} games, ${Math.round((Date.now() - began) / 1000)} s)`);
for (const f of failures) console.log(`  FAIL ${f}`);
process.exit(failures.length ? 1 : 0);
