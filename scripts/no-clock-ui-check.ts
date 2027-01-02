/**
 * no-clock-ui-check (25 Dec 2026; docs/build-dec-2026/no-clock/README.md): practice with no clock in the running app.
 *
 *   page     the 47 puzzles' pages have the gold timed Play and the silver "No clock"; the others have the one Play.
 *   lights   the press spreads the light and the screen is never dark or empty between the page and the board; with Reduce
 *            Motion nothing spreads and the screen just changes.
 *   round    "No clock, no score" is on screen in every frame from the press to the end; no clock, score, star or countdown.
 *   answer   Keep going goes back to the same board; Show it ends it. No answer is on the phone before that.
 *   solved   a real solve ends on "Solved, in your own time", with no score; its two buttons deal a new one or a timed one.
 *   ends     a round not solved says so, with the answer one press away; Ballpark says Placed, with its closeness.
 *   leave    the menu and the browser's Back both leave freely; the end is asked for again when it didn't arrive.
 *   nothing  the phone calls no server function that records, and keeps nothing but "recently played", the sound settings any press
 *            writes and the round's own draft: no best, star, streak, goal or day count.
 *
 *   bun scripts/no-clock-ui-check.ts [--url=http://127.0.0.1:5301] [--only=round]   (NO_CLOCK_URL does what --url does, for repeat-check;
 *   start that server with PRACTICE_SEAL_KEY=no-clock-ui-check)
 */
import type { Page } from "playwright";

import { NO_CLOCK_TYPES } from "../src/lib/duel/noClock";
import { startServer } from "./arcade-perf";
import { fillBoxSix, fnName, NO_CLOCK, noClockPage, openRound } from "./no-clock/drive";
import { hydrated, launch, PHONES, type PhoneOptions } from "./round-flow/session";

const arg = (n: string) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const only = arg("only")?.split(",");
const failures: string[] = [];
let checks = 0;
const ok = (cond: boolean, msg: string) => {
  checks++;
  if (!cond) failures.push(msg);
};

// The server this check starts seals its deals with this key, and the check reads the answer with it, whatever key the machine has
// set for practice (2 Jan 2027: the two disagreed in a cloud session, and "page" and "round" ended on "OperationError").
process.env["PRACTICE_SEAL_KEY"] ??= "no-clock-ui-check";
const { origin, proc } = await startServer(arg("url") ?? process.env["NO_CLOCK_URL"], 5392, 9000);
const browser = await launch();
const [small, tall] = PHONES;
const phone = (type: string, o: PhoneOptions = tall) => noClockPage(browser, origin, type, o);

/** All a no-clock round may ask the server for, besides what any page asks for as it opens. */
const ROUND_CALLS = /^practiceNoClock(Deal|Start|End)Fn$/;
const PAGE_CALLS = /^(appVersionFn|hillBoardFn|earlyAccessFn|getMyPracticeProgressFn)$/;
/** A timed round's own furniture, which must never be on a no-clock screen. */
const TIMED = "[data-reveal-score], [data-round-end-box], [data-intro], [data-countdown], [data-frame-clock], [data-frame-timer], [role='timer'], [data-stars]";

/** Watches every frame from the press on: what the player has on screen. */
const watch = (page: Page) =>
  page.evaluate((timed) => {
    const w = window as unknown as { __nc: { dark: number; spread: number; said: number; frames: number; timed: string[] } };
    w.__nc = { dark: 0, spread: 0, said: 0, frames: 0, timed: [] };
    let pressed = false;
    addEventListener("click", (e) => (pressed ||= Boolean((e.target as Element).closest("[data-game-page-no-clock]"))), true);
    const step = () => {
      if (pressed) {
        const spread = document.querySelector("[data-no-clock-spread]");
        const line = document.querySelector("[data-no-clock-line]");
        const page = document.querySelector("[data-game-page-play]");
        w.__nc.frames++;
        if (spread) w.__nc.spread++;
        if (line && line.getBoundingClientRect().width > 60) w.__nc.said++;
        else if (!spread && !page) w.__nc.dark++;
        if (line) for (const el of document.querySelectorAll(timed)) w.__nc.timed.push(el.outerHTML.slice(0, 90));
      }
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, TIMED);
const watched = (page: Page) => page.evaluate(() => (window as unknown as { __nc: { dark: number; spread: number; said: number; frames: number; timed: string[] } }).__nc);
const saved = (page: Page) => page.evaluate(() => Object.fromEntries(Object.entries(localStorage)) as Record<string, string>);
const shows = (page: Page, sel: string) => page.waitForSelector(sel, { timeout: 30_000 }).then(() => true, () => false);

const parts: Record<string, () => Promise<void>> = {
  async page() {
    const p = await phone("sudoku");
    ok((await p.page.locator("[data-game-page-play]").count()) === 1 && (await p.page.locator(NO_CLOCK("sudoku")).count()) === 1, "page: Box Six has its two buttons");
    ok((await p.page.locator(".jz-btn[data-variant='gold']").count()) === 1, "page: one gold button");
    const words = await p.page.locator("[data-no-clock-duo]").innerText();
    ok(/for a score/.test(words) && /No score/.test(words), `page: each says what it is (${words.replace(/\s+/g, " ")})`);
    for (const type of ["wordthief", "minesweeper", "numhunt", "commonground", "snake"]) {
      await p.page.goto(`${origin}/practice?page=${type}`, { waitUntil: "load" });
      ok(await shows(p.page, `[data-game-page-play="${type}"]`), `page: ${type} opens`);
      ok((await p.page.locator("[data-game-page-no-clock]").count()) === 0 && !(NO_CLOCK_TYPES as readonly string[]).includes(type), `page: ${type} has no "No clock"`);
    }
    await p.context.close();
  },
  async round() {
    for (const o of [small, tall]) {
      const p = await phone("sudoku", o);
      await watch(p.page);
      const before = await saved(p.page);
      let sealedOnly = true;
      p.page.on("response", async (r) => {
        if (r.url().includes("_serverFn/") && /practiceNoClock(Deal|Start)/.test(fnName(r.url()))) sealedOnly &&= !/"solution"/.test(await r.text().catch(() => ""));
      });
      await openRound(p.page, "sudoku");
      const at = `${o.width}`;
      const first = await watched(p.page);
      ok(first.spread > 5, `lights ${at}: the light spreads (${first.spread} frames)`);
      ok(first.dark === 0, `lights ${at}: never dark or empty between the page and the board (${first.dark} of ${first.frames} frames)`);
      ok(sealedOnly, `answer ${at}: no answer reaches the phone with the deal`);
      const solution = (await p.secret())["solution"] as number[];
      await fillBoxSix(p.page, solution, 1);
      await p.page.click("[data-no-clock-show]");
      ok(await shows(p.page, "[data-no-clock-foot]"), `answer ${at}: Show answer asks once`);
      const filled = await p.page.locator(".killer-digit").allInnerTexts();
      await p.page.click("[data-no-clock-keep]");
      ok((await p.page.locator("[data-no-clock-foot]").count()) === 0 && JSON.stringify(await p.page.locator(".killer-digit").allInnerTexts()) === JSON.stringify(filled), `answer ${at}: Keep going goes back to the same board`);
      ok(!p.calls.includes("practiceNoClockEndFn"), `answer ${at}: nothing is asked of the server until Show it`);
      await fillBoxSix(p.page, solution);
      ok(await shows(p.page, "[data-no-clock-end='solved']"), `solved ${at}: the end sheet`);
      const end = (await p.page.locator("[data-no-clock-end]").innerText()).replace(/\s+/g, " ");
      ok(/Solved, in your own time/.test(end) && /You took \d+:\d\d/.test(end) && /nothing was scored/.test(end) && !/\/ ?200|\+\d|coin|best/i.test(end), `solved ${at}: the time and no score (${end})`);
      const seen = await watched(p.page);
      ok(seen.timed.length === 0, `round ${at}: nothing of a timed round on screen (${seen.timed[0] ?? ""})`);
      ok(seen.said > 0 && seen.dark === 0, `round ${at}: "No clock, no score" in every frame to the end (${seen.dark} without)`);
      const after = await saved(p.page);
      const moved = Object.keys({ ...before, ...after }).filter((k) => before[k] !== after[k]);
      ok(moved.every((k) => k === "duelz-practice-recent:v1" || k === "duelz-first-game:v1" || k === "duelz_sound_settings_v2" || k.startsWith("duelz.timeline.v1:practice-noclock-")), `nothing ${at}: the phone saves nothing but the recent list, the sound settings and the round's own unfinished draft (${moved.join(", ")})`);
      ok(p.calls.every((c) => ROUND_CALLS.test(c) || PAGE_CALLS.test(c)), `nothing ${at}: no call that records (${p.calls.filter((c) => !ROUND_CALLS.test(c) && !PAGE_CALLS.test(c)).join(", ")})`);
      ok(p.calls.filter((c) => c === "practiceNoClockEndFn").length === 1, `nothing ${at}: one end`);
      if (o === tall) {
        await p.page.click("[data-no-clock-again]");
        ok(await shows(p.page, "[data-no-clock-show]"), "solved: Another one deals another");
        ok(p.calls.filter((c) => c === "practiceNoClockDealFn").length === 2, "solved: a new deal from the server");
      } else {
        await p.page.click("[data-no-clock-timed]");
        await p.page.waitForSelector("[data-no-clock-header]", { state: "detached", timeout: 30_000 });
        ok(await p.page.waitForFunction(() => /\b[321]\b|Ready|GO/.test(document.body.innerText), undefined, { timeout: 30_000 }).then(() => true, () => false), "solved: Play it timed counts in a timed round");
        ok(p.calls.some((c) => c === "practiceGenerateFn"), "solved: Play it timed is an ordinary timed deal");
      }
      ok(p.errors.length === 0, `round ${at}: no page errors (${p.errors[0] ?? ""})`);
      await p.context.close();
    }
  },
  async still() {
    const p = await phone("wordsmith", { ...tall, reducedMotion: true });
    await watch(p.page);
    await openRound(p.page, "wordsmith");
    const seen = await watched(p.page);
    ok(seen.spread === 0, "lights: Reduce Motion spreads nothing");
    ok(seen.dark === 0, `lights: Reduce Motion is never dark or empty (${seen.dark} of ${seen.frames} frames)`);
    await p.page.click("[data-no-clock-show]");
    await p.page.click("[data-no-clock-show-it]");
    ok(await shows(p.page, "[data-no-clock-answer='words']"), "answer: Nucleus shows its words");
    await p.page.click("[data-no-clock-done]");
    ok(await shows(p.page, NO_CLOCK("wordsmith")), "answer: Done goes back to the page");
    await p.context.close();
  },
  async ends() {
    // Not solved: said plainly, with the answer one press away. Ballpark places; it never "solves".
    const p = await phone("flood", small);
    await openRound(p.page, "flood");
    // Colour Flood's moves run out on the same two colours, turn about.
    for (let i = 0; i < 60 && !(await p.page.locator("[data-no-clock-end]").count()); i++) {
      await p.page.locator("[data-game-stage] button:not([aria-label*='locked']):not([aria-label*='in use'])").nth(i % 6).click({ timeout: 1_000 }).catch(() => undefined);
      await p.page.waitForTimeout(150);
    }
    ok(await shows(p.page, "[data-no-clock-end='unsolved']"), "ends: a round not solved ends on the same sheet");
    ok(/Not solved this time/.test(await p.page.locator("[data-no-clock-end]").innerText()), "ends: it says so");
    await p.page.click("[data-no-clock-see]");
    ok(await shows(p.page, "[data-no-clock-answer='board']"), "ends: See the answer shows it");
    await p.page.goto(`${origin}/practice?page=numline`, { waitUntil: "load" });
    await hydrated(p.page, NO_CLOCK("numline"));
    await openRound(p.page, "numline");
    for (let i = 0; i < 24 && !(await p.page.locator("[data-no-clock-end]").count()); i++) {
      // Ballpark takes turns since ballparkRev 3 (26 Dec 2026): place a number, then name a marked one.
      const name = p.page.locator("[data-numline-name]").first();
      if (await name.count()) {
        await name.click({ timeout: 2_000 }).catch(() => undefined);
        await p.page.waitForTimeout(900);
        continue;
      }
      const box = (await p.page.locator("[data-round-layout]").boundingBox())!;
      await p.page.mouse.click(box.x + box.width / 2, box.y + box.height * (0.3 + 0.02 * i));
      await p.page.getByRole("button", { name: "Place", exact: true }).click({ timeout: 2_000 }).catch(() => undefined);
      await p.page.waitForTimeout(900);
    }
    ok(await shows(p.page, "[data-no-clock-end]"), "ends: Ballpark ends when all are placed");
    const end = (await p.page.locator("[data-no-clock-end]").innerText()).replace(/\s+/g, " ");
    ok(/Placed, in your own time/.test(end) && /Closeness \d+%/.test(end), `ends: Ballpark says Placed, and how close (${end})`);
    await p.context.close();
  },
  async leave() {
    const p = await phone("unblock");
    await openRound(p.page, "unblock");
    await p.page.click("[data-game-menu-button]");
    await p.page.click("[data-game-menu-leave]");
    ok(await shows(p.page, NO_CLOCK("unblock")), "leave: the menu's Leave goes back to the page");
    ok(!p.calls.includes("practiceNoClockEndFn"), "leave: a round walked away from sends nothing");
    // An end that doesn't arrive is asked for again, with the same answer.
    let drop = true;
    await p.page.route("**/_serverFn/**", (route) => (drop && fnName(route.request().url()) === "practiceNoClockEndFn" ? route.abort() : route.fallback()));
    await openRound(p.page, "unblock");
    await p.page.click("[data-no-clock-show]");
    await p.page.click("[data-no-clock-show-it]");
    ok(await shows(p.page, "[data-no-clock-retry]"), "leave: an end that didn't arrive says so");
    drop = false;
    await p.page.click("[data-no-clock-retry]");
    ok(await shows(p.page, "[data-no-clock-answer-foot]"), "leave: Try again brings the answer");
    await p.context.close();
  },
  async back() {
    const p = await phone("tents");
    // A page opened from inside the app, so Back has somewhere of the app's to go.
    await openRound(p.page, "tents");
    await p.page.goBack().catch(() => null);
    ok(await p.page.waitForSelector("[data-no-clock-header]", { state: "detached", timeout: 15_000 }).then(() => true, () => false), "leave: the browser's Back leaves the round");
    ok(!p.calls.includes("practiceNoClockEndFn"), "leave: Back sends nothing");
    await p.context.close();
  },
};

const run = Object.entries(parts).filter(([name]) => !only || only.includes(name));
// Three pages at a time, the longest parts first: all at once slow each other past their own timings.
const LONGEST = ["ends", "round", "page", "leave"];
const rank = (name: string) => (LONGEST.indexOf(name) + 1 || LONGEST.length + 1);
const queue = [...run].sort(([a], [b]) => rank(a) - rank(b));
await Promise.all(
  [0, 1, 2].map(async () => {
    for (let next = queue.shift(); next; next = queue.shift()) {
      const [name, part] = next;
      await part().catch((e: unknown) => {
        failures.push(`${name}: ${String(e).split("\n")[0]}`);
      });
    }
  }),
);
await browser.close();
if (proc?.pid) process.kill(-proc.pid);
for (const f of failures) console.log(`✗ ${f}`);
console.log(`${failures.length ? "FAIL" : "PASS"} no-clock-ui-check: ${checks - failures.length} of ${checks} (${run.map(([n]) => n).join(", ")})`);
process.exit(failures.length ? 1 : 0);
