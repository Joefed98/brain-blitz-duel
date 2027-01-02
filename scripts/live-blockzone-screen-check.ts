/**
 * live-blockzone-screen-check (docs/live/games/blockzone.md "Trade"; docs/live/next-live/built/blockzone.md): a live Blockzone round
 * on the room's own screens in Chromium, with the switches a build for Joe's rooms has on, at 390 x 844 and 375 x 667. The live
 * server runs in the page (live-blockzone-harness.tsx), a scripted rival plays, and matches run at three times their speed.
 *
 *  - The well is where an ordinary Blockzone's is in the same room, under a header 52 px high, and a finger plays it.
 *  - Every state drawn: waiting, the count, rows sent, coming (and on the walls), cancelled and landed, a full well of either's, a
 *    quiet rival and one who is back, this phone's own drop, extra time, the end; a rival who never comes.
 *  - The intro says the live game, not Practice's. The result says the stored score; the replay plays, moves, opens one well, closes.
 *  - Nothing is cut or spills, with the longest name too; no page error.
 *
 * About a minute a part of three.   bun scripts/live-blockzone-screen-check.ts [@k/n]
 */
import { existsSync } from "node:fs";
import { chromium, type Page } from "playwright";
import { blockzoneLayout } from "../src/lib/arcade/blockzoneNeon.renderer";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { withSeededRandom } from "../src/lib/duel/random";
import type { PuzzleData } from "../src/lib/duel/types";
import { gateOf } from "../src/lib/live/games/blockzone/wells.renderer";
import type { BlockzoneScene } from "./live-blockzone-harness";
import { liveBlockzone } from "./live-blockzone-page";
import { checker, same } from "./live-field-prove";
import { pageClock } from "./live-page-clock";
import { openLive, startBench } from "./live-rally-bench";
import { CHROMIUM_PATHS, partOf } from "./theme-screens";

const check = checker("live-blockzone-screen-check");
const PHONE = { w: 390, h: 844 };
const SMALL = { w: 375, h: 667 };
type Size = typeof PHONE;
interface Now {
  tick: number;
  points: [number, number];
  mode: string | null;
  text: string;
  headText: string;
  flash: string | null;
  full: string | null;
  head: { h: number; y: number; w: number };
  court: { x: number; y: number; w: number; h: number };
  /** The left wall's colour by its foot. */
  wall: [number, number, number];
}
/** What has been on screen, sampled every 40 ms in the page, each different one once. */
const watch = (size: Size): string => `(() => {
  const seen = (window.__seen = []);
  let last = "", spot = null;
  window.__spot = (x, y) => (spot = [x, y]);
  setInterval(() => {
    const r = window.__blockzone, live = document.querySelector("[data-blockzone-live]"), canvas = live?.querySelector("canvas.puzzle-board"), head = document.querySelector(".rll-head");
    if (!canvas || !head || !r?.points) return;
    const box = (n) => { const b = n.getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height }; };
    const court = box(canvas), k = canvas.width / court.w;
    const px = spot ? [...canvas.getContext("2d").getImageData(Math.round(spot[0] * k), Math.round(spot[1] * k), 1, 1).data].slice(0, 3) : [0, 0, 0];
    const now = { tick: r.tick, points: r.points, mode: live.dataset.blockzoneLive, text: (live.innerText || "").replace(/\\s+/g, " ").trim(), flash: head.querySelector("[data-flash]")?.dataset.side ?? null,
      full: live.querySelector("[data-well-full]")?.dataset.wellFull ?? null, head: box(head), court, headText: (head.innerText || "").replace(/\\s+/g, " "), wall: px };
    const key = JSON.stringify([now.mode, now.text, now.flash, now.headText, now.full]);
    if (key !== last) { last = key; seen.push(now); }
  }, 40);
})()/* ${size.w} */`;
/** Text that is cut off, runs out of the screen or runs into what is beside it. */
const spills = (page: Page): Promise<string[]> =>
  page.evaluate(() => {
    const shown = (n: Element | null) => n?.getBoundingClientRect() ?? null;
    const apart: string[] = [];
    for (const side of document.querySelectorAll(".rll-head .rll-side")) {
      const clock = shown(document.querySelector(".bzl-mid"));
      for (const n of side.querySelectorAll(".bzl-sum, .rll-name, .rll-quiet")) {
        const b = shown(n)!;
        if (clock && b.left < clock.right - 1 && clock.left < b.right - 1) apart.push(`${n.textContent} touches the clock`);
      }
    }
    return apart.concat([...document.querySelectorAll<HTMLElement>(".rll-head *, [data-blockzone-live] :is(h2,p,b,small,span), .rll-page :is(h1,h3,p,span,b,button), .rll-replay :is(h1,small,p,span,button)")]
      .filter((n) => n.childElementCount === 0 && n.textContent?.trim())
      .filter((n) => {
        const b = n.getBoundingClientRect();
        return b.width > 0 && (n.scrollWidth > n.clientWidth + 1 || b.left < -1 || b.right > innerWidth + 1 || b.bottom > innerHeight + 1 || /…$/.test(n.textContent ?? "") || parseFloat(getComputedStyle(n).fontSize) < 10);
      })
      .map((n) => `${n.className || n.tagName}: ${n.textContent}`));
  });

const bench = await startBench("live-blockzone-harness.tsx");
const browser = await chromium.launch({ executablePath: CHROMIUM_PATHS.find((p) => p && existsSync(p)) });
async function open(scene: BlockzoneScene, size: Size, { rival, rate = 3, puzzle }: { rival?: string; rate?: number; puzzle?: PuzzleData } = {}) {
  const it = await openLive(browser, bench.origin, "__blockzone", scene, puzzle ?? liveBlockzone(scene.seed), size, { ...(rival ? { rival } : {}), first: `${rate === 1 ? "" : pageClock(rate)};${watch(size)}` });
  return { ...it, seen: () => it.page.evaluate(() => (window as unknown as { __seen: Now[] }).__seen) };
}
type Mark = BlockzoneScene & { tick: number; piece: { x: number; turn: number; pieces: number; held: number }; lane: { sent: number; answered: number; landed: number } };
const mark = (page: Page): Promise<Mark> => page.evaluate(() => (window as unknown as { __blockzone: Mark }).__blockzone);
const has = (list: Now[], mode: string, text: RegExp) => list.some((s) => s.mode === mode && text.test(s.text));
/** Asked from here: the page's own clock is not the real one. */
async function until(page: Page, cond: string, ms = 80_000): Promise<boolean> {
  for (const end = Date.now() + ms; Date.now() < end; await Bun.sleep(50)) if (await page.evaluate(`(() => { const r = window.__blockzone; return !!(${cond}); })()`).catch(() => false)) return true;
  return false;
}
const RESULT = `document.querySelector("[data-blockzone-result]")`;
/** Where the left wall is by its foot, in the court's own px. */
async function spot(page: Page): Promise<void> {
  await until(page, `document.querySelector("[data-blockzone-live] canvas.puzzle-board")`, 20_000);
  const box = await page.evaluate(() => { const b = document.querySelector("[data-blockzone-live] canvas.puzzle-board")!.getBoundingClientRect(); return [b.width, b.height] as const; });
  const g = gateOf(blockzoneLayout(...box));
  await page.evaluate(([x, y]) => (window as unknown as { __spot(x: number, y: number): void }).__spot(x!, y!), [g.left, g.foot - g.unit * 0.5]);
}

/** A whole match, its result and its replay. */
async function whole(size: Size, rival: string, scene: BlockzoneScene, full: "me" | "them" | null): Promise<void> {
  const at = `${size.w} x ${size.h}`;
  const { page, context, errors, seen } = await open({ rivalAfter: 1_500, ...scene }, size, { rival });
  await spot(page);
  const cut: string[] = [];
  const spy = setInterval(() => void spills(page).then((s) => cut.push(...s), () => {}), 500);
  const over = await until(page, RESULT);
  const list = await seen();
  check(over && has(list, "wait", new RegExp(`${rival} is connecting`)) && has(list, "wait", /You’re in/), `${at}: it says the rival is connecting and this player is in`);
  check(["count", "play", "over"].every((m) => list.some((s) => s.mode === m)), `${at}: the count, the match and its end`);
  check(list.every((s) => s.head.h === 52 && s.head.y === 0 && Math.round(s.head.w) === size.w), `${at}: its header is 52 px high and as wide as the phone`);
  check(new Set(list.map((s) => JSON.stringify(s.court))).size === 1 && list[0]!.court.y === 52, `${at}: and the well under it never moves`);
  if (full) check(list.some((s) => s.full === full && s.text.includes(full === "me" ? "Your well is full" : `${rival}’s well is full`)), `${at}: a full well is said, and whose`);
  else {
    const small = size === SMALL;
    check(has(list, "play", small ? /\d rows? to/ : new RegExp(`\\d rows? to ${rival}`)) && has(list, "play", new RegExp(`\\d coming from ${rival}`)) && has(list, "play", small ? /\d rows? in [123]/ : /\d rows? in [123] Clear 2 to cancel/), `${at}: rows sent, and rows coming with the seconds they have`);
    check(has(list, "play", small ? /\d off/ : /\d cancelled/) && has(list, "play", /\d landed from/), `${at}: rows cancelled, and rows landed`);
    check(list.some((s) => s.flash === "me") && list.some((s) => s.flash === "them"), `${at}: the header lights on the side that has just hit`);
    const play = list.filter((s) => s.mode === "play");
    const coming = play.filter((s) => /\d rows? in [12]/.test(s.text));
    const calm = play.filter((s) => !/\d/.test(s.text));
    const warm = (s: Now) => s.wall[0] > s.wall[2];
    check(coming.length > 4 && coming.filter(warm).length >= 0.8 * coming.length && calm.length > 4 && calm.filter((s) => !warm(s)).length >= 0.8 * calm.length, `${at}: the walls are orange while rows are coming (${coming.filter(warm).length} of ${coming.length}) and this player's own colour when not (${calm.filter((s) => !warm(s)).length} of ${calm.length})`);
  }
  await Bun.sleep(600);
  const result = await page.evaluate(() => {
    const node = document.querySelector<HTMLElement>("[data-blockzone-result]")!;
    return { text: node.innerText.replace(/\s+/g, " "), won: node.dataset["won"], scores: (window as unknown as { __harness: { room: { results: { score: number }[] } } }).__harness.room.results.map((r) => r.score) };
  });
  // Level at 200 each, the lower stack wins it.
  const won = result.scores[0] === result.scores[1] ? result.won === "yes" : result.scores[0]! > result.scores[1]!;
  check(result.scores.every((s) => s > 0) && (full ? won === (full === "them") : true) && (!full && result.won === "draw" ? result.scores[0] === result.scores[1] : result.won === (won ? "yes" : "no")) && result.text.includes(!full && result.won === "draw" ? "A draw" : won ? "You win" : `${rival} wins`) && result.scores.every((s) => result.text.includes(String(s))) && result.text.includes("Rows sent"), `${at}: the result says who won and the stored scores (${result.scores.join(" and ")})`);
  cut.push(...(await spills(page)));
  await page.getByRole("button", { name: "Watch the replay" }).click();
  const replay = page.locator("[data-blockzone-replay]");
  const tick = async () => Number(await replay.getAttribute("data-tick"));
  await Bun.sleep(400);
  const t1 = await tick();
  await Bun.sleep(400);
  const t2 = await tick();
  check(t2 > t1, `${at}: the replay plays (${t1}, ${t2})`);
  await page.getByRole("button", { name: "Pause" }).click();
  await page.getByRole("button", { name: "The next attack" }).click();
  await Bun.sleep(150);
  const t3 = await tick();
  const pair = await page.locator(".bzl-pair > button").count();
  await page.getByRole("button", { name: `${rival}’s well, full size` }).click();
  await Bun.sleep(150);
  const one = await page.locator(".bzl-pair > button").allInnerTexts();
  await page.getByRole("button", { name: "Both wells" }).first().click();
  await Bun.sleep(150);
  check(t3 !== t2 && (await replay.getAttribute("data-blockzone-replay")) === "paused" && pair === 2 && same(one.map((t) => t.trim()), [rival]) && (await page.locator(".bzl-pair > button").count()) === 2, `${at}: it pauses, moves to an attack, and a tap on a well opens it alone`);
  cut.push(...(await spills(page)));
  await page.evaluate(() => (window as unknown as { __blockzoneGo: (p: string) => void }).__blockzoneGo("result"));
  await Bun.sleep(400);
  const stays = await replay.count();
  await page.keyboard.press("Escape");
  await Bun.sleep(200);
  check(stays === 1 && (await replay.count()) === 0, `${at}: it stays up over the room's next screen until it is closed`);
  clearInterval(spy);
  check(cut.length === 0, `${at}: nothing is cut or spills (${[...new Set(cut)].slice(0, 3).join(" | ")})`);
  check(errors.length === 0, `${at}: no page error (${errors.slice(0, 2).join(" | ")})`);
  await context.close();
}

async function lines(size: Size): Promise<void> {
  const { page, context, seen } = await open({ seed: 7, me: "steady", them: "steady", drops: [{ who: "them", tick: 120, forMs: 5_000 }, { who: "me", tick: 700, forMs: 5_000 }] }, size, { rate: 1.5 });
  const cut: string[] = [];
  const spy = setInterval(() => void spills(page).then((s) => cut.push(...s), () => {}), 500);
  await until(page, `window.__seen.some((s) => s.text.includes("You’re back"))`, 50_000);
  clearInterval(spy);
  const list = await seen();
  const quiet = [...new Set(list.flatMap((s) => /Quiet, (\d+) s/.exec(s.headText)?.[1] ?? []))].map(Number);
  check(has(list, "play", /Quiet Play on/) && quiet.length >= 3 && quiet.every((n, i) => !i || n < quiet[i - 1]!), `${size.w}: a quiet rival is said, with the seconds they have (${quiet.join(", ")})`);
  check(has(list, "play", /Marlowe is back/), `${size.w}: and that they are back`);
  const left = [...new Set(list.flatMap((s) => (s.mode === "lost" ? (/You have (\d+) second/.exec(s.text)?.[1] ?? []) : [])))].map(Number);
  check(left.length >= 3 && left.every((n, i) => !i || n < left[i - 1]!) && has(list, "lost", /Connection lost Reconnecting The match is still going/) && has(list, "play", /You’re back/), `${size.w}: this phone's own drop, with its seconds, and back (${left.join(", ")})`);
  check(cut.length === 0, `${size.w}: nothing is cut in either (${[...new Set(cut)].slice(0, 3).join(" | ")})`);
  await context.close();
}

async function never(): Promise<void> {
  const { page, context, seen } = await open({ seed: 7, me: "none", them: "none", rivalAfter: null }, PHONE, { rate: 2 });
  const over = await until(page, RESULT, 40_000);
  const list = await seen();
  check(has(list, "wait", /Marlowe has \d+ seconds If they don’t make it, nobody scores this round/), "a rival who doesn't come: the seconds they have, and what happens then");
  const text = over ? await page.locator("[data-blockzone-result]").innerText() : "";
  check(/didn’t connect/.test(text) && /Nobody scores this round/.test(text), "and then that nobody scores");
  await context.close();
}

async function extra(): Promise<void> {
  const { page, context, seen } = await open({ seed: 8, me: "level", them: "level", decider: true, seconds: 12 }, SMALL);
  await until(page, RESULT, 60_000);
  const list = await seen();
  check(list.some((s) => /\+[1-9]/.test(s.headText)) && has(list, "play", /Next row wins/), `a last round level at the buzzer: extra time is counted up, and the next row wins (${list.slice(-3).map((s) => `${s.headText} ${s.text}`).join(" | ")})`);
  check(/so the next row won it/.test(await page.locator("[data-blockzone-result]").innerText().catch(() => "")), "and the result says so");
  await context.close();
}

/** A finger on the well itself: drag, tap, flick, hold, in this phone's own size. */
async function finger(size: Size): Promise<void> {
  const { page, context } = await open({ seed: 5, me: "none", them: "none" }, size, { rate: 1 });
  await until(page, `r.tick > 20`, 20_000);
  const box = (await page.locator("canvas.puzzle-board").boundingBox())!;
  const L = blockzoneLayout(box.width, box.height);
  const settle = () => Bun.sleep(800);
  const [x, y] = [box.x + L.x + L.s * 5, box.y + L.y + L.s * 10];
  const was = (await mark(page)).piece;
  await page.mouse.move(x, y);
  await page.mouse.down();
  for (let i = 1; i <= 10; i++) await page.mouse.move(x - (L.s * 2.3 * i) / 10, y);
  await page.mouse.up();
  await settle();
  const moved = (await mark(page)).piece;
  await page.mouse.click(x, y);
  await settle();
  const turned = (await mark(page)).piece;
  await page.mouse.click(box.x + L.back.x, box.y + L.back.y);
  await settle();
  const back = (await mark(page)).piece;
  await page.mouse.click(box.x + L.hold.x + L.hold.w / 2, box.y + L.hold.y + L.hold.h / 2);
  await settle();
  const held = (await mark(page)).piece;
  // A flick is known by its speed, which a busy machine can spoil: up to four goes at it.
  let dropped = held;
  for (let go = 0; go < 4 && dropped.pieces === held.pieces; go++) {
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x, y + 90, { steps: 2 });
    await page.mouse.up();
    await settle();
    dropped = (await mark(page)).piece;
  }
  check(moved.x === was.x - 2 && turned.turn !== moved.turn && back.turn === moved.turn && held.held > was.held && dropped.pieces === was.pieces + 1, `${size.w}: a finger drags it two columns, a tap turns it, the mark turns it back, the box holds it and a flick drops it (${[was, moved, turned, back, held, dropped].map((p) => `${p.x}/${p.turn}/${p.held}/${p.pieces}`).join(" ")})`);
  await context.close();
}

async function intro(size: Size): Promise<void> {
  const { page, context, errors } = await open({ seed: 7, me: "none", them: "none", from: "intro" }, size, { rate: 1 });
  await page.waitForSelector(".round-intro-time, [data-round-intro], canvas", { timeout: 20_000 });
  await Bun.sleep(1_500);
  const text = (await page.evaluate(() => document.body.innerText)).replace(/\s+/g, " ");
  const out = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
  check(/Clear rows together to send rows to your rival\./.test(text) && /Clear 2, 3 or 4 rows at once/.test(text) && /90 s/.test(text), `${size.w}: the intro is the live game's own (${text.slice(0, 260)})`);
  check(!/Normal|Hard|Gold/i.test(text) && !out && errors.length === 0, `${size.w}: with nothing of Practice's game in it (${errors[0] ?? "no error"})`);
  await context.close();
}

/** An ordinary Blockzone in the same room, from the same build: where its well is. */
async function ordinary(size: Size): Promise<void> {
  const plain = withSeededRandom(41, () => generatePuzzle("blockfall")) as PuzzleData;
  const box = async (over: PuzzleData | null) => {
    const it = await open({ seed: 7, me: "none", them: "none", rivalAfter: null }, size, { rate: 1, ...(over ? { puzzle: over } : {}) });
    await it.page.waitForSelector("canvas.puzzle-board", { timeout: 30_000 });
    await Bun.sleep(1_500);
    const r = await it.page.evaluate(() => { const b = document.querySelector("canvas.puzzle-board")!.getBoundingClientRect(); return [b.x, b.y, b.width, b.height].map(Math.round); });
    await it.context.close();
    return r;
  };
  const [a, b] = await Promise.all([box(null), box(plain)]);
  check(same(a, b), `${size.w}: the well is where an ordinary Blockzone's is, at its size (${a.join(" ")} and ${b.join(" ")})`);
}

try {
  // Once, so what follows isn't timed against the first build of the page.
  await (await open({ seed: 1, me: "none", them: "none", rivalAfter: null }, PHONE)).context.close();
  const LONG = "AlexandriaRiver1";
  const jobs: (() => Promise<void>)[] = [
    () => whole(PHONE, "Marlowe", { seed: 3, me: "sharp", them: "sharp" }, null),
    () => whole(SMALL, LONG, { seed: 11, me: "sharp", them: "sharp" }, null),
    () => extra(),
    () => whole(PHONE, LONG, { seed: 3, me: "steady", them: "stack", stackFrom: 600 }, "them"),
    () => whole(SMALL, "Marlowe", { seed: 3, me: "stack", them: "steady", stackFrom: 600 }, "me"),
    () => lines(SMALL),
    () => finger(PHONE),
    () => finger(SMALL),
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
  await Promise.all([next(), next()]);
} catch (error) {
  check(false, `threw ${error instanceof Error ? error.stack?.split("\n").slice(0, 3).join(" | ") : String(error)}`);
} finally {
  await browser.close();
  await bench.close();
}
check.report();
process.exit(0);
