/**
 * live-rally-screen-check (signed Dec 2026: docs/design/mockups-dec-2026/live-match, n-r-1 to n-r-9, 7A and 8): a live Rally round
 * on the room's own screens in Chromium, with the test address's switches on, at 390 x 844 and 375 x 667. The live server runs
 * in the page (live-rally-harness.tsx), a scripted rival plays, and matches are played in real time.
 *
 *  - The court is where an ordinary Rally's is in the same room, under a header 52 px high.
 *  - Every state drawn: waiting, the count, playing, a point won and lost, match point, a quiet rival and one who is back, this
 *    phone's own drop with the seconds left, extra time, the end; a rival who never comes.
 *  - The intro says the live game, not Practice's. The result says the stored score; the replay plays, moves, turns and closes.
 *  - Nothing is cut or spills, with the longest name too; no page error.
 *
 * About a minute and a half (extra time is played for real).   bun scripts/live-rally-screen-check.ts
 */
import { existsSync } from "node:fs";
import { chromium, type Page } from "playwright";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { withSeededRandom } from "../src/lib/duel/random";
import type { PuzzleData } from "../src/lib/duel/types";
import { checker, same } from "./live-field-prove";
import { openRally, startBench } from "./live-rally-bench";
import type { RallyScene } from "./live-rally-harness";
import { CHROMIUM_PATHS, partOf } from "./theme-screens";

const check = checker("live-rally-screen-check");
const PHONE = { w: 390, h: 844 };
const SMALL = { w: 375, h: 667 };
type Size = typeof PHONE;
interface Now {
  tick: number;
  points: [number, number];
  done: boolean;
  mode: string | null;
  text: string;
  flash: string | null;
  head: { h: number; y: number; w: number } | null;
  court: { x: number; y: number; w: number; h: number } | null;
}
/** What has been on screen, sampled every 50 ms in the page, each different one once. */
const WATCH = `(() => {
  const seen = (window.__seen = []);
  let last = "";
  setInterval(() => {
    const r = window.__rally, live = document.querySelector("[data-rally-live]");
    if (!live || !r?.points) return;
    const box = (n) => { const b = n && n.getBoundingClientRect(); return b ? { x: b.x, y: b.y, w: b.width, h: b.height } : null; };
    const head = document.querySelector(".rll-head");
    const now = { tick: r.tick, points: r.points, done: r.done, mode: live.dataset.rallyLive, text: (live.innerText || "").replace(/\\s+/g, " ").trim(),
      flash: head?.querySelector("[data-flash]")?.dataset.side ?? null, head: box(head), court: box(live.querySelector("canvas")), headText: (head?.innerText || "").replace(/\\s+/g, " ") };
    const key = JSON.stringify([now.mode, now.text, now.flash, now.headText]);
    if (key !== last) { last = key; seen.push(now); }
  }, 50);
})()`;
/** Text that is cut off or runs out of the screen. */
const spills = (page: Page): Promise<string[]> =>
  page.evaluate(() =>
    [...document.querySelectorAll(".rll-side")].flatMap((side) => {
      // The header's own parts: a score never touches the lights or the "Quiet" beside it.
      const score = side.querySelector(".rll-score")!.getBoundingClientRect(), by = side.querySelector(".rll-lights, .rll-quiet")!.getBoundingClientRect();
      return score.left < by.right && by.left < score.right ? [`the score touches ${side.textContent}`] : [];
    }).concat([...document.querySelectorAll<HTMLElement>(".rll-head *, [data-rally-live] :is(h2,p,b,small), .rll-page :is(h1,h3,p,span,b,button), .rll-replay :is(h1,small,p,span,button)")]
      .filter((n) => n.childElementCount === 0 && n.textContent?.trim())
      .filter((n) => {
        const b = n.getBoundingClientRect();
        return b.width > 0 && (n.scrollWidth > n.clientWidth + 1 || b.left < -1 || b.right > innerWidth + 1 || b.bottom > innerHeight + 1 || /…$/.test(n.textContent ?? "") || parseFloat(getComputedStyle(n).fontSize) < 10);
      })
      .map((n) => `${n.className || n.tagName}: ${n.textContent}`)));

const bench = await startBench();
const browser = await chromium.launch({ executablePath: CHROMIUM_PATHS.find((p) => p && existsSync(p)) });
async function open(scene: RallyScene, size: Size, rival?: string) {
  const it = await openRally(browser, bench.origin, scene, size, { ...(rival ? { rival } : {}), first: WATCH });
  return { ...it, seen: () => it.page.evaluate(() => (window as unknown as { __seen: (Now & { headText: string })[] }).__seen) };
}
const has = (list: Now[], mode: string, text: RegExp) => list.some((s) => s.mode === mode && text.test(s.text));
const until = (page: Page, cond: string, ms = 80_000) => page.waitForFunction(`(() => { const r = window.__rally; return ${cond}; })()`, null, { timeout: ms, polling: 50 }).then(() => true, () => false);
const RESULT = `!!document.querySelector("[data-rally-result]")`;

/** A whole match, its result and its replay. */
async function whole(size: Size, rival: string, wins: RallyScene["wins"]): Promise<void> {
  const at = `${size.w} x ${size.h}`;
  const { page, context, errors, seen } = await open({ seed: 120, wins, rivalAfter: 900 }, size, rival);
  const cut: string[] = [];
  const spy = setInterval(() => void spills(page).then((s) => cut.push(...s), () => {}), 700);
  const over = await until(page, RESULT);
  const list = await seen();
  const won = wins.filter((w) => w === "me").length > wins.length / 2;
  check(over && has(list, "wait", new RegExp(`${rival} is connecting`)) && has(list, "wait", /You’re in/), `${at}: it says the rival is connecting and this player is in`);
  check(["count", "play", "over"].every((m) => list.some((s) => s.mode === m)), `${at}: the count, the match and its end`);
  check(list.every((s) => s.head!.h === 52 && s.head!.y === 0 && Math.round(s.head!.w) === size.w), `${at}: its header is 52 px high and as wide as the phone`);
  check(new Set(list.map((s) => JSON.stringify(s.court))).size === 1 && list[0]!.court!.y === 52, `${at}: and the court under it never moves`);
  check(list.some((s) => s.mode === "play" && s.flash === "me") && list.some((s) => s.mode === "play" && s.flash === "them"), `${at}: a point lights its winner's side`);
  check(has(list, "play", won ? /Match point/ : new RegExp(`Match point ${rival}`)), `${at}: match point is said, and whose`);
  await page.waitForTimeout(500);
  const result = await page.evaluate(() => ({ text: document.querySelector<HTMLElement>("[data-rally-result]")!.innerText.replace(/\s+/g, " "), won: document.querySelector<HTMLElement>("[data-rally-result]")!.dataset["won"], points: (window as unknown as { __rally: { points: number[] } }).__rally.points, scores: (window as unknown as { __harness: { room: { results: { score: number }[] } } }).__harness.room.results.map((r) => r.score) }));
  check(result.won === (won ? "yes" : "no") && result.text.includes(won ? "You win" : `${rival} wins`) && result.scores.every((s) => result.text.includes(String(s))), `${at}: the result says who won and the stored scores (${result.scores.join(" and ")})`);
  cut.push(...(await spills(page)));
  await page.getByRole("button", { name: "Watch the replay" }).click();
  const tick = () => page.evaluate(() => Number(document.querySelector<HTMLElement>("[data-rally-replay]")?.dataset["tick"] ?? -1));
  await page.waitForTimeout(700);
  const t1 = await tick();
  await page.waitForTimeout(500);
  const t2 = await tick();
  check(t1 >= 0 && t2 > t1, `${at}: the replay plays (${t1}, ${t2})`);
  await page.getByRole("button", { name: "Pause" }).click();
  await page.getByRole("button", { name: "The next point" }).click();
  await page.waitForTimeout(200);
  const [t3, held] = [await tick(), await page.locator("[data-rally-replay]").getAttribute("data-rally-replay")];
  await page.getByRole("button", { name: "Turn round" }).click();
  await page.waitForTimeout(200);
  check(t3 !== t2 && held === "paused" && (await tick()) === t3 && (await page.locator(".rll-replay-head").innerText()).includes(`From ${rival}’s end`), `${at}: it pauses, moves to a point and turns round`);
  cut.push(...(await spills(page)));
  // The room goes on under it, and it stays until it's closed.
  await page.evaluate(() => (window as unknown as { __rallyGo: (p: string) => void }).__rallyGo("result"));
  await page.waitForTimeout(500);
  const stays = await page.locator("[data-rally-replay]").count();
  await page.keyboard.press("Escape");
  await page.waitForTimeout(200);
  check(stays === 1 && (await page.locator("[data-rally-replay]").count()) === 0, `${at}: it stays up over the room's next screen until it is closed`);
  clearInterval(spy);
  check(cut.length === 0, `${at}: nothing is cut or spills (${[...new Set(cut)].slice(0, 3).join(" | ")})`);
  check(errors.length === 0, `${at}: no page error (${errors.slice(0, 2).join(" | ")})`);
  await context.close();
}

async function lines(size: Size): Promise<void> {
  const { page, context, seen } = await open({ seed: 7, wins: ["me", "them"], drops: [{ who: "them", tick: 60, forMs: 5_000 }, { who: "me", tick: 560, forMs: 6_500 }] }, size);
  const cut: string[] = [];
  const spy = setInterval(() => void spills(page).then((s) => cut.push(...s), () => {}), 700);
  await until(page, `window.__seen.some((s) => s.text.includes("You’re back"))`, 50_000);
  clearInterval(spy);
  const list = await seen();
  const quiet = [...new Set(list.flatMap((s) => /Quiet, (\d+) s/.exec(s.headText)?.[1] ?? []))].map(Number);
  check(has(list, "play", /Marlowe’s gone quiet Play on/) && quiet.length >= 3 && quiet.every((n, i) => !i || n < quiet[i - 1]!), `${size.w}: a quiet rival is said, with the seconds they have (${quiet.join(", ")})`);
  check(has(list, "play", /Marlowe’s back/), `${size.w}: and that they are back`);
  const left = [...new Set(list.flatMap((s) => (s.mode === "lost" ? (/You have (\d+) second/.exec(s.text)?.[1] ?? []) : [])))].map(Number);
  check(left.length >= 3 && left.every((n, i) => !i || n < left[i - 1]!) && has(list, "lost", /Connection lost Reconnecting The match is still going/) && has(list, "play", /You’re back/), `${size.w}: this phone's own drop, with its seconds, and back (${left.join(", ")})`);
  check(cut.length === 0, `${size.w}: nothing is cut in either (${cut.slice(0, 3).join(" | ")})`);
  await context.close();
}

async function never(): Promise<void> {
  const { page, context, seen } = await open({ seed: 7, wins: [], rivalAfter: null }, PHONE);
  const over = await until(page, RESULT, 40_000);
  const list = await seen();
  check(has(list, "wait", /Marlowe has \d+ seconds If they don’t make it, nobody scores this round/), "a rival who doesn't come: the seconds they have, and what happens then");
  const text = over ? await page.locator("[data-rally-result]").innerText() : "";
  check(/didn’t connect/.test(text) && /Nobody scores this round/.test(text), "and then that nobody scores");
  await context.close();
}

async function extra(): Promise<void> {
  const { page, context, seen } = await open({ seed: 120, wins: ["me", "them"], decider: true, returns: 1 }, SMALL);
  // Nobody misses after one each, so 60 seconds end level.
  await until(page, `window.__seen.some((s) => /\\+[1-9]/.test(s.headText))`, 85_000);
  const list = await seen();
  check(list.some((s) => /\+[1-9]/.test(s.headText)) && has(list, "play", /Next point wins/), "a last round level at 60 seconds: extra time is counted up, and the next point wins");
  await context.close();
}

async function intro(size: Size): Promise<void> {
  const { page, context, errors } = await openRally(browser, bench.origin, { seed: 120, wins: [], from: "intro" }, size);
  await page.waitForSelector(".round-intro-time, [data-round-intro], canvas", { timeout: 20_000 });
  await page.waitForTimeout(1_500);
  const text = (await page.evaluate(() => document.body.innerText)).replace(/\s+/g, " ");
  check(/First to five points\./.test(text) && /Get it past theirs for a point/.test(text) && /60 s/.test(text), `${size.w}: the intro is the live game's own`);
  check(!/Normal|Hard|Gold|brick/i.test(text) && errors.length === 0, `${size.w}: with nothing of Practice's game in it`);
  await context.close();
}

/** An ordinary Rally in the same room, from the same build: where its court is. */
async function ordinary(size: Size): Promise<void> {
  const plain = withSeededRandom(41, () => generatePuzzle("rally")) as PuzzleData;
  const box = async (over: PuzzleData | null) => {
    const it = await openRally(browser, bench.origin, { seed: 120, wins: [], rivalAfter: null }, size, over ? { puzzle: over } : {});
    await it.page.waitForSelector("canvas.puzzle-board", { timeout: 30_000 });
    await it.page.waitForTimeout(1_500);
    const r = await it.page.evaluate(() => { const b = document.querySelector("canvas.puzzle-board")!.getBoundingClientRect(); return [b.x, b.y, b.width, b.height].map(Math.round); });
    await it.context.close();
    return r;
  };
  const [a, b] = await Promise.all([box(null), box(plain)]);
  check(same(a, b), `${size.w}: the court is where an ordinary Rally's is, at its size (${a.join(" ")} and ${b.join(" ")})`);
}

try {
  // Once, so what follows isn't timed against the first build of the page.
  await (await openRally(browser, bench.origin, { seed: 1, wins: [], rivalAfter: null }, PHONE)).context.close();
  const jobs: (() => Promise<void>)[] = [
    () => extra(),
    () => whole(PHONE, "Marlowe", ["me", "them", "me", "me", "them", "me", "me"]),
    () => whole(SMALL, "AlexandriaRiver1", ["them", "me", "them", "them", "them", "them"]),
    () => lines(PHONE),
    () => never(),
    () => ordinary(PHONE),
    () => ordinary(SMALL),
    () => intro(PHONE),
    () => intro(SMALL),
  ];
  const mine = partOf(jobs, process.argv.slice(2));
  const next = async (): Promise<void> => {
    for (let job = mine.shift(); job; job = mine.shift()) {
      const from = Date.now();
      await job();
      if (process.env["SAY_TIMES"]) console.log(String(job).slice(6), `${Date.now() - from} ms`);
    }
  };
  await Promise.all([next(), next(), next(), next()]);
} catch (error) {
  check(false, `threw ${error instanceof Error ? error.stack?.split("\n").slice(0, 3).join(" | ") : String(error)}`);
} finally {
  await browser.close();
  await bench.close();
}
check.report();
process.exit(0);
