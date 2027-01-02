/**
 * live-storm-screen-check (docs/live/games/storm.md): a live Storm round on the room's own screens in Chromium, with its switch on, at
 * 390 x 844 and 375 x 667. The live server runs in the page (live-storm-harness.tsx), two scripted players play, this one by
 * dragging on the page, and matches are played in real time.
 *
 *  - The arena is where an ordinary Storm's is in the same room, at its size, under a header 52 px high, and never moves.
 *  - Every state: waiting, the count, playing, sent, coming, taken off, marked, hit by theirs, hitting them, out and back, the rival
 *    out, out for good and watching, a quiet rival and one who is back, this phone's own drop, the end; a rival who never comes.
 *  - The intro says the live game. The result says the stored scores; the replay plays, pauses, moves, turns and closes.
 *  - Nothing is cut or spills, with the longest name too; no page error.
 *
 * About a hundred seconds a third (a match is a minute and a half).   bun scripts/live-storm-screen-check.ts [@k/n]
 */
import { existsSync } from "node:fs";
import { chromium, type Page } from "playwright";
import { generateStorm } from "../src/lib/duel/storm.server";
import type { PuzzleData } from "../src/lib/duel/types";
import { checker, same } from "./live-field-prove";
import { openStorm, startStormBench } from "./live-storm-bench";
import type { StormScene, StormTag } from "./live-storm-harness";
import { CHROMIUM_PATHS, partOf } from "./theme-screens";

const check = checker("live-storm-screen-check");
const PHONE = { w: 390, h: 844 };
const SMALL = { w: 375, h: 667 };
type Size = typeof PHONE;
interface Now {
  mode: string;
  watching: boolean;
  text: string;
  flash: string | null;
  headText: string;
  head: { x: number; y: number; w: number; h: number };
  arena: { x: number; y: number; w: number; h: number };
}
/** What has been on screen, sampled every 50 ms in the page, each different one once. */
const WATCH = `(() => {
  const seen = (window.__seen = []);
  let last = "";
  setInterval(() => {
    const live = document.querySelector("[data-storm-live]"), head = document.querySelector(".rll-head"), arena = live?.querySelector("canvas.puzzle-board");
    if (!live || !head || !arena) return;
    const box = (n) => { const b = n.getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height }; };
    const now = { mode: live.dataset.stormLive, watching: "watching" in live.dataset, text: (live.innerText || "").replace(/\\s+/g, " ").trim(),
      flash: head.querySelector("[data-flash]")?.dataset.side ?? null, headText: (head.innerText || "").replace(/\\s+/g, " "), head: box(head), arena: box(arena) };
    const key = JSON.stringify([now.mode, now.text, now.flash, now.headText, now.arena]);
    if (key !== last) { last = key; seen.push(now); }
  }, 50);
})()`;
/** Text that is cut off, too small or runs out of the screen; a score that touches what stands beside it. */
const spills = (page: Page): Promise<string[]> =>
  page.evaluate(() =>
    [...document.querySelectorAll(".rll-side")].flatMap((side) => {
      const score = side.querySelector(".rll-score")?.getBoundingClientRect(), by = side.querySelector(".rll-lights, .rll-out, .rll-quiet")?.getBoundingClientRect();
      return score && by && score.left < by.right && by.left < score.right ? [`the score touches ${side.textContent}`] : [];
    }).concat([...document.querySelectorAll<HTMLElement>(".rll-head *, [data-storm-live] :is(h2,p,b,small), .rll-page :is(h1,h3,p,span,b,button), .rll-replay :is(h1,small,p,span,button)")]
      .filter((n) => n.childElementCount === 0 && n.textContent?.trim())
      .filter((n) => {
        const b = n.getBoundingClientRect();
        return b.width > 0 && (n.scrollWidth > n.clientWidth + 1 || b.left < -1 || b.right > innerWidth + 1 || b.bottom > innerHeight + 1 || /…$/.test(n.textContent ?? "") || parseFloat(getComputedStyle(n).fontSize) < 10);
      })
      .map((n) => `${n.closest("[class*=rll-]")?.className || n.tagName}: ${n.textContent} ${n.scrollWidth}/${n.clientWidth} ${[n.getBoundingClientRect().left, n.getBoundingClientRect().right, n.getBoundingClientRect().bottom].map(Math.round).join(" ")} ${getComputedStyle(n).fontSize}`))
      .concat([...document.querySelectorAll(".rll-page .rll-disc")].filter((n) => n.getBoundingClientRect().right > innerWidth).map(() => "a face runs out of the screen")));

const bench = await startStormBench();
const browser = await chromium.launch({ executablePath: CHROMIUM_PATHS.find((p) => p && existsSync(p)) });
const NEAR = { skill: "near" } as const;
async function open(scene: StormScene, size: Size, rival?: string) {
  const it = await openStorm(browser, bench.origin, scene, size, { ...(rival ? { rival } : {}), first: WATCH });
  const cut: string[] = [];
  const spy = setInterval(() => void spills(it.page).then((s) => cut.push(...s), () => {}), 700);
  return {
    ...it,
    seen: () => it.page.evaluate(() => (window as unknown as { __seen: Now[] }).__seen),
    tags: () => it.page.evaluate(() => (window as unknown as { __storm: { see?: Partial<Record<StormTag, number>> } }).__storm.see ?? {}),
    async close(at: string) {
      clearInterval(spy);
      cut.push(...(await spills(it.page)));
      check(cut.length === 0, `${at}: nothing is cut or spills (${[...new Set(cut)].slice(0, 3).join(" | ")})`);
      check(it.errors.length === 0, `${at}: no page error (${it.errors.slice(0, 2).join(" | ")})`);
      await it.context.close();
    },
  };
}
const has = (list: Now[], mode: string, text: RegExp) => list.some((s) => s.mode === mode && text.test(s.text));
const until = (page: Page, cond: string, ms = 125_000) => page.waitForFunction(cond, null, { timeout: ms, polling: 50 }).then(() => true, () => false);
const RESULT = `!!document.querySelector("[data-storm-result]")`;

/** A whole match, its result and its replay. */
async function whole(size: Size, rival: string): Promise<void> {
  const at = `${size.w} x ${size.h}`;
  const it = await open({ seed: 1000, me: NEAR, them: NEAR, rivalAfter: 900 }, size, rival);
  const { page } = it;
  const over = await until(page, RESULT);
  const list = await it.seen();
  const tags = await it.tags();
  check(over && has(list, "wait", new RegExp(`${rival} is connecting`)) && has(list, "wait", /You’re in/), `${at}: it says the rival is connecting and this player is in`);
  check(["count", "play"].every((m) => list.some((s) => s.mode === m)), `${at}: the count and the match`);
  check(list.every((s) => s.head.h === 52 && s.head.y === 0 && Math.round(s.head.w) === size.w), `${at}: its header is 52 px high and as wide as the phone`);
  check(new Set(list.map((s) => JSON.stringify(s.arena))).size === 1 && list[0]!.arena.y === 52, `${at}: and the arena under it never moves`);
  check((["sent", "off", "coming", "marked", "strikes"] as const).every((t) => tags[t]), `${at}: the dragged spark takes gold, sends, takes off, and has strikes land (${Object.keys(tags).join(", ")})`);
  check(has(list, "play", /\d strikes? in \d Gold takes it off/) && has(list, "play", new RegExp(`${rival}’s lightning Get out of the orange`)), `${at}: what is coming and what is marked are said`);
  await page.waitForTimeout(500);
  const result = await page.evaluate(() => ({ text: document.querySelector<HTMLElement>("[data-storm-result]")!.innerText.replace(/\s+/g, " "), won: document.querySelector<HTMLElement>("[data-storm-result]")!.dataset["won"], scores: (window as unknown as { __harness: { room: { results: { score: number }[] } } }).__harness.room.results.map((r) => r.score) }));
  const [mine, theirs] = result.scores as [number, number];
  check(result.won === (mine > theirs ? "yes" : mine < theirs ? "no" : result.won) && result.scores.every((s) => s > 60 && result.text.includes(String(s))) && /You sent \d+/.test(result.text), `${at}: the result says who won, the stored scores (${result.scores.join(" and ")}) and what each sent`);
  await page.getByRole("button", { name: "Watch the replay" }).click();
  const tick = () => page.evaluate(() => Number(document.querySelector<HTMLElement>("[data-storm-replay]")?.dataset["tick"] ?? -1));
  await page.waitForTimeout(700);
  const t1 = await tick();
  await page.waitForTimeout(500);
  const t2 = await tick();
  check(t1 >= 0 && t2 > t1, `${at}: the replay plays (${t1}, ${t2})`);
  await page.getByRole("button", { name: "Pause" }).click();
  await page.getByRole("button", { name: "The next moment" }).click();
  await page.waitForTimeout(200);
  const [t3, held] = [await tick(), await page.locator("[data-storm-replay]").getAttribute("data-storm-replay")];
  await page.getByRole("button", { name: "Turn round" }).click();
  await page.waitForTimeout(200);
  check(t3 !== t2 && held === "paused" && (await tick()) === t3 && (await page.locator(".rll-replay-head").innerText()).includes(`From ${rival}’s end`), `${at}: it pauses, moves to a moment and turns round`);
  await page.keyboard.press("Escape");
  await page.waitForTimeout(200);
  check((await page.locator("[data-storm-replay]").count()) === 0, `${at}: and closes`);
  await it.close(at);
}

/** Hit by theirs, the last hit, the rival out and back, and out for good. */
async function hits(size: Size): Promise<void> {
  const it = await open({ seed: 1037, me: { ...NEAR, walksIn: true, leaves: true, falls: [[3_640, 5_400]] }, them: { ...NEAR, falls: [[2_900, 3_600]] } }, size);
  await until(it.page, `!!document.querySelector("[data-watching]")`);
  await it.page.waitForTimeout(600);
  const list = await it.seen();
  const tags = await it.tags();
  check(Boolean(tags.struck) && (has(list, "play", /Marlowe’s lightning hit you/) && list.some((s) => s.flash === "them")), `${size.w}: hit by theirs, it says so and lights their side`);
  check(Boolean(tags.spared) && has(list, "play", /Your last hit is safe/), `${size.w}: and with one hit left, that it is safe (${Object.keys(tags).join(", ")})`);
  check(has(list, "play", /Marlowe’s out of this storm/) && list.some((s) => /Out, \d+ s/.test(s.headText)) && has(list, "play", /Marlowe’s back in/), `${size.w}: the rival out is said, counted in the header, and said to be back`);
  check(list.some((s) => s.watching && /You’re out\. Watching Marlowe/.test(s.text)) && list.some((s) => /You Out(?!,)/.test(s.headText)), `${size.w}: out of the last storm, it shows the rival's arena and says so`);
  await it.close(`${size.w}, hits`);
}
async function theirs(size: Size): Promise<void> {
  // Whether they are caught in one is theirs to play: another match if this one went by without.
  for (const seed of [1037, 1040, 1046]) {
    const it = await open({ seed, me: NEAR, them: { ...NEAR, walksIn: true, leaves: true } }, size);
    await until(it.page, `window.__seen.some((s) => s.text.includes("You hit Marlowe")) || ${RESULT}`);
    const hit = has(await it.seen(), "play", /You hit Marlowe/);
    if (!hit && !(await it.tags()).hitThem && seed !== 1046) {
      await it.close(`${size.w}, a match without a hit`);
      continue;
    }
    check(hit && (await it.seen()).some((s) => s.flash === "me"), `${size.w}: hitting them, it says so and lights this side`);
    return it.close(`${size.w}, hitting them`);
  }
}
async function back(size: Size): Promise<void> {
  const it = await open({ seed: 1074, me: { ...NEAR, falls: [[1, 1_800]] }, them: NEAR }, size);
  await until(it.page, `window.__seen.some((s) => s.text.includes("You’re back in"))`, 60_000);
  const list = await it.seen();
  check(has(list, "play", /You’re out of this storm You’re back for the next one/) && has(list, "play", /You’re back in/), `${size.w}: out of a storm and back in with the next are said`);
  await it.close(`${size.w}, out and back`);
}

async function lines(size: Size): Promise<void> {
  const it = await open({ seed: 1111, me: NEAR, them: NEAR, drops: [{ who: "them", tick: 60, forMs: 5_000 }, { who: "me", tick: 560, forMs: 6_500 }] }, size);
  await until(it.page, `window.__seen.some((s) => /You’re back(?! in)/.test(s.text))`, 50_000);
  const list = await it.seen();
  const quiet = [...new Set(list.flatMap((s) => /Quiet, (\d+) s/.exec(s.headText)?.[1] ?? []))].map(Number);
  check(has(list, "play", /Marlowe’s gone quiet Play on/) && quiet.length >= 3 && quiet.every((n, i) => !i || n < quiet[i - 1]!) && has(list, "play", /Marlowe’s back/), `${size.w}: a quiet rival is said, with their seconds, and that they are back (${quiet.join(", ")})`);
  const left = [...new Set(list.flatMap((s) => (s.mode === "lost" ? (/You have (\d+) second/.exec(s.text)?.[1] ?? []) : [])))].map(Number);
  check(left.length >= 3 && left.every((n, i) => !i || n < left[i - 1]!) && has(list, "play", /You’re back/), `${size.w}: this phone's own drop, with its seconds, and back (${left.join(", ")})`);
  await it.close(`${size.w}, lines`);
}

async function never(): Promise<void> {
  const it = await open({ seed: 7, me: NEAR, them: NEAR, rivalAfter: null }, PHONE);
  const over = await until(it.page, RESULT, 40_000);
  check(has(await it.seen(), "wait", /Marlowe has \d+ seconds If they don’t make it, nobody scores this round/), "a rival who doesn't come: the seconds they have, and what happens then");
  const text = over ? await it.page.locator("[data-storm-result]").innerText() : "";
  check(/didn’t connect/.test(text) && /Nobody scores this round/.test(text), "and then that nobody scores");
  await it.close("nobody came");
}

async function intro(size: Size): Promise<void> {
  const { page, context, errors } = await openStorm(browser, bench.origin, { seed: 120, me: NEAR, them: NEAR, from: "intro" }, size);
  await page.waitForSelector(".round-intro-time, [data-round-intro], canvas", { timeout: 20_000 });
  await page.waitForTimeout(1_500);
  const text = (await page.evaluate(() => document.body.innerText)).replace(/\s+/g, " ");
  check(/send lightning to the other player/.test(text) && /Dodge the storm and take the gold/.test(text) && /90 s/.test(text) && errors.length === 0, `${size.w}: the intro is the live game's own`);
  await context.close();
}

/** An ordinary Storm in the same room, from the same build: where its arena is. */
async function ordinary(size: Size): Promise<void> {
  const plain = generateStorm(41, "normal") as PuzzleData;
  const box = async (over: PuzzleData | null) => {
    const it = await openStorm(browser, bench.origin, { seed: 120, me: NEAR, them: NEAR, rivalAfter: null }, size, over ? { puzzle: over } : {});
    await it.page.waitForSelector("[data-game-arena] canvas", { timeout: 30_000 });
    await it.page.waitForTimeout(1_500);
    const r = await it.page.evaluate(() => { const b = document.querySelector("[data-game-arena] canvas")!.getBoundingClientRect(); return [b.x, b.y, b.width, b.height].map(Math.round); });
    await it.context.close();
    return r;
  };
  const [a, b] = await Promise.all([box(null), box(plain)]);
  check(same(a, b), `${size.w}: the arena is where an ordinary Storm's is, at its size (${a.join(" ")} and ${b.join(" ")})`);
}

try {
  // Once, so what follows isn't timed against the first build of the page, which a busy machine may not finish in time. which on a busy machine takes longer than a page may.
  await openStorm(browser, bench.origin, { seed: 1, me: NEAR, them: NEAR, rivalAfter: null }, PHONE).then((w) => w.context.close(), () => {});
  const jobs: (() => Promise<void>)[] = [
    () => whole(PHONE, "Marlowe"),
    () => whole(SMALL, "AlexandriaRiver1"),
    () => hits(SMALL),
    () => hits(PHONE),
    () => lines(PHONE),
    () => lines(SMALL),
    () => back(SMALL),
    () => back(PHONE),
    () => theirs(PHONE),
    () => theirs(SMALL),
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
