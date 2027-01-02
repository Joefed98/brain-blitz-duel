/**
 * live-party-screen-check (docs/live/versus/room.md): Common Ground and Trio for a whole room, on the room's own screens in Chromium
 * with the live switches on, at 390 x 844 and 375 x 667, and on the room's TV. The live server runs in the page
 * (live-party-harness.tsx); everybody else is scripted, and this phone's player touches the table. Matches are real time.
 *
 *  - Waiting with the room's faces, the count, play with 3, 8 and 16, this phone's own drop, a player who is gone, two wrong claims,
 *    too few players, the end. The table never moves under the header and the strip.
 *  - A touch reaches the match. A face lands on what is taken, and the strip says who took it.
 *  - The intro's words are the live game's. The result has the stored score and the whole room; the replay plays, moves and closes.
 *  - The TV shows the same match, sends nothing but hello, and says who won.
 *  - Nothing is cut, spills or overlaps, with the longest name too; no page error.
 *
 *   bun scripts/live-party-screen-check.ts [commonground|trio] [--part=k/n] [--shots=<folder>]
 */
import { existsSync, mkdirSync } from "node:fs";
import { chromium, type Page } from "playwright";
import { gameDisplayName } from "../src/lib/duel/gameNames";
import { crowdFieldOf } from "../src/lib/live/crowd/round";
import { liveWordsOf } from "../src/lib/live/match/words";
import type { TvView } from "../src/lib/tv/tv";
import { checker } from "./live-field-prove";
import { openParty, partyPuzzle, PARTY_TYPES, PEOPLE, startParty, tvCards, type PartyType } from "./live-party-bench";
import type { PartyBenchState, PartyScene } from "./live-party-harness";
import { CHROMIUM_PATHS, partOf } from "./theme-screens";

const check = checker("live-party-screen-check");
const args = process.argv.slice(2);
const shots = args.find((a) => a.startsWith("--shots="))?.slice(8) ?? null;
if (shots) mkdirSync(shots, { recursive: true });
const asked = args.filter((a) => !/^(--|@)/.test(a));
const TYPES = (Object.keys(PARTY_TYPES) as PartyType[]).filter((t) => !asked.length || asked.includes(t));
const PHONE = { w: 390, h: 844 };
const SMALL = { w: 375, h: 667 };
type Size = typeof PHONE;
interface Now {
  tick: number;
  mode: string;
  text: string;
  line: string;
  order: string;
  lit: number;
  out: number;
  gone: number;
  spots: number;
  /** The line under the strip runs over, or takes a second line. */
  over: boolean;
  head: { h: number; w: number };
  table: { y: number; w: number; h: number };
}
/** What has been on screen, sampled every 50 ms in the page, each different one once. */
const WATCH = `(() => {
  const seen = (window.__seen = []);
  let last = "";
  setInterval(() => {
    const r = window.__party, live = document.querySelector("[data-party-live]"), head = document.querySelector(".rll-head");
    if (!live || !head || !r?.points) return;
    const box = (n) => { const b = n.getBoundingClientRect(); return { y: b.y, w: b.width, h: b.height }; };
    const strip = [...live.querySelectorAll(".pty-strip > li")];
    const now = { tick: r.tick, mode: live.dataset.partyLive, text: (live.innerText || "").replace(/\\s+/g, " ").trim(), line: (live.querySelector(".pty-line")?.innerText ?? "").replace(/\\s+/g, " "),
      order: strip.map((n) => n.dataset.seat).join(), lit: strip.filter((n) => n.dataset.up).length, out: strip.filter((n) => "out" in n.dataset).length, gone: strip.filter((n) => "gone" in n.dataset).length,
      spots: live.querySelectorAll(".pty-spot").length, over: [...live.querySelectorAll(".pty-said")].some((n) => n.dataset.fitLines || n.firstElementChild.getBoundingClientRect().right > Math.min(innerWidth, n.getBoundingClientRect().right) + 1), head: box(head), table: box(live.querySelector("canvas")) };
    const key = JSON.stringify({ ...now, tick: 0 });
    if (key !== last) { last = key; seen.push(now); }
  }, 50);
})()`;
/** Text that is cut off, runs out of the screen, or is smaller than 10 px. */
const spills = (page: Page): Promise<string[]> =>
  page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>(".rll-head *, [data-party-live] :is(h2,p,b,small,i,span), .rll-page :is(h1,h3,p,span,b,button,small), .rll-replay :is(h1,small,p,span,button,b), .tvv :is(b,small,i,span,p)")]
      .filter((n) => n.childElementCount === 0 && n.textContent?.trim())
      .filter((n) => {
        const b = n.getBoundingClientRect();
        return b.width > 0 && (n.scrollWidth > n.clientWidth + 1 || b.left < -1 || b.right > innerWidth + 1 || b.bottom > innerHeight + 1 || /…$/.test(n.textContent ?? "") || parseFloat(getComputedStyle(n).fontSize) < 10);
      })
      .map((n) => `${n.className || n.tagName}: ${n.textContent}`));

const bench = await startParty();
const browser = await chromium.launch({ executablePath: CHROMIUM_PATHS.find((p) => p && existsSync(p)) });
let shot0 = 0;
async function open(scene: PartyScene, size: Size) {
  const it = await openParty(browser, bench.origin, scene, { ...size, ...(shots ? { scale: 2 } : {}) }, { first: WATCH });
  return {
    ...it,
    seen: () => it.page.evaluate(() => (window as unknown as { __seen: Now[] }).__seen),
    shot: async (name: string) => (shots ? void (await it.page.screenshot({ path: `${shots}/${scene.type}-room${scene.players}-${size.w}-${String(shot0++).padStart(3, "0")}-${name}.png` })) : undefined),
  };
}
const until = (page: Page, cond: string, ms = 150_000) => page.waitForFunction(`(() => { const r = window.__party; return ${cond}; })()`, null, { timeout: ms, polling: 50 }).then(() => true, () => false);
const RESULT = `!!document.querySelector("[data-party-result]")`;
const mode = (m: string) => `document.querySelector("[data-party-live]")?.dataset.partyLive === "${m}"`;
const state = (page: Page) => page.evaluate(() => (window as unknown as { __party: PartyBenchState }).__party).then(({ tick, points, took, tvSent }) => ({ tick, points, took, tvSent }));

/** A whole match, its result and its replay. */
async function whole(type: PartyType, size: Size, players: number, rank: number, drops: PartyScene["drops"] = []): Promise<void> {
  const at = `${gameDisplayName(type)}, ${players} on ${size.w} x ${size.h}`;
  const { page, context, errors, seen, shot } = await open({ type, seed: 120 + players, players, rank, drops }, size);
  const cut: string[] = [];
  const spy = setInterval(() => void spills(page).then((s) => cut.push(...s), () => {}), 700);
  for (const m of ["wait", "count"]) if (await until(page, mode(m), 20_000)) await shot(m);
  if (await until(page, `document.querySelectorAll(".pty-spot[data-news]").length > 0`, 60_000)) await page.waitForTimeout(160).then(() => shot("take"));
  for (const s of [22, 50, 72]) if (await until(page, `r.tick >= ${s * 60} || ${RESULT}`)) if (!(await page.evaluate(RESULT))) await shot(`${s}s`);
  const over = await until(page, RESULT);
  const list = await seen();
  const play = list.filter((s) => s.mode === "play" && s.order);
  check(over && ["wait", "count", "play"].every((m) => list.some((s) => s.mode === m)) && list.some((s) => s.mode === "wait" && new RegExp(`\\d+ of ${players} are here`).test(s.text)), `${at}: the room's faces as they come, the count, and the match`);
  check(list.every((s) => s.head.h === 52 && Math.round(s.head.w) === size.w), `${at}: its header is 52 px high and as wide as the phone`);
  const top = 52 + (players > 8 ? 130 : 82);
  check(new Set(list.map((s) => JSON.stringify(s.table))).size === 1 && list[0]!.table.y === top && Math.round(list[0]!.table.w) === size.w && size.h - top - list[0]!.table.h <= 20, `${at}: the strip is ${top - 52} px, and the table under it fills the rest and never moves`);
  check(play.some((s) => s.order.split(",").length === players) && play.some((s) => s.lit > 0 && s.spots > 0), `${at}: everybody is in the strip; a take lights a face there and lands on the table`);
  check(!list.some((s) => s.over), `${at}: the line under the strip is always whole, on one line (${list.find((s) => s.over)?.line ?? ""})`);
  // The strip's order only changes when a deal is laid or done: never while one is played.
  const moves = play.filter((s, i) => i && s.order !== play[i - 1]!.order && !/(was|were) first|Nobody found|of \d+$/.test(s.line) && /left|Last|yours/.test(play[i - 1]!.line) && s.line.split(" ")[0] === play[i - 1]!.line.split(" ")[0]).length;
  check(moves === 0, `${at}: nobody changes place in the strip while a deal is played (${moves})`);
  const now = await state(page);
  check(now.took[0]! > 0, `${at}: a finger on this table takes things (${now.took[0]}; points ${now.points.join(" ")})`);
  if (drops.length) check(play.some((s) => s.gone > 0), `${at}: somebody who has gone is dim`);
  await page.waitForTimeout(700);
  await shot("result");
  const result = await page.evaluate(() => {
    const page_ = document.querySelector<HTMLElement>("[data-party-result]")!;
    const room = (window as unknown as { __harness: { room: { results: { player_slot: number; score: number; extra: { crowd: { place: number; points: number } } }[] } } }).__harness.room;
    return { text: page_.innerText.replace(/\s+/g, " "), won: page_.dataset["won"], shown: page_.querySelector("[data-round-points]")?.textContent, rows: page_.querySelectorAll(".pty-room li").length, foot: page_.querySelector(".rll-acts")!.getBoundingClientRect().bottom, deals: [...page_.querySelectorAll(".pty-room, .rll-acts")].map((n) => n.getBoundingClientRect().bottom), me: room.results.find((r) => r.player_slot === 1)! };
  });
  const { place, points } = result.me.extra.crowd;
  check((result.won === "yes") === (place === 1) && result.shown === String(result.me.score) && result.rows === players && result.text.includes(`${points} point`) && !/undefined|NaN|null/.test(result.text), `${at}: the result has the place, the whole room and the stored score (${place}, ${points} points, ${result.me.score})`);
  check(result.foot <= size.h + 1, `${at}: and all of it is on the screen (${Math.round(result.foot)} of ${size.h})`);
  cut.push(...(await spills(page)));
  await page.getByRole("button", { name: "Watch the replay" }).click();
  const tick = () => page.evaluate(() => Number(document.querySelector<HTMLElement>("[data-party-replay]")?.dataset["tick"] ?? -1));
  await page.waitForSelector("[data-party-replay]", { timeout: 15_000 });
  await page.waitForTimeout(700);
  const t1 = await tick();
  await page.waitForTimeout(500);
  const t2 = await tick();
  check(t1 >= 0 && t2 > t1, `${at}: the replay plays (${t1}, ${t2})`);
  await page.getByRole("button", { name: "Pause" }).click();
  for (let i = 0; i < 3; i++) await page.getByRole("button", { name: /^The next/ }).click();
  await page.waitForTimeout(900);
  const t3 = await tick();
  await shot("replay");
  check(t3 !== t2 && (await tick()) === t3 && (await page.locator(".rll-replay .pty-strip li").count()) === players, `${at}: it moves from take to take, with the room over the table`);
  cut.push(...(await spills(page)));
  await page.keyboard.press("Escape");
  await page.waitForTimeout(200);
  check((await page.locator("[data-party-replay]").count()) === 0, `${at}: and closes`);
  clearInterval(spy);
  check(cut.length === 0, `${at}: nothing is cut or spills (${[...new Set(cut)].slice(0, 3).join(" | ")})`);
  check(errors.length === 0, `${at}: no page error (${errors.slice(0, 2).join(" | ")})`);
  await context.close();
}

/** This phone's own drop, and a player who guesses. */
async function lines(type: PartyType, size: Size): Promise<void> {
  const at = `${gameDisplayName(type)} ${size.w}`;
  const { page, context, seen, shot } = await open({ type, seed: 31, players: 8, wild: true, drops: [{ seat: 0, tick: 1_300, forMs: 4_500 }] }, size);
  const cut: string[] = [];
  const spy = setInterval(() => void spills(page).then((s) => cut.push(...s), () => {}), 700);
  if (await until(page, `document.querySelector(".pty-strip [data-me][data-out]")`, 30_000)) await shot("out");
  if (await until(page, mode("lost"), 60_000)) await page.waitForTimeout(600).then(() => shot("lost"));
  await until(page, `window.__seen.some((s) => s.text.includes("You’re back"))`, 20_000);
  await shot("back");
  clearInterval(spy);
  const list = await seen();
  check(list.some((s) => /Two wrong: you’re out of this one/.test(s.line)), `${at}: two wrong claims and it says this one is over for you`);
  check(list.some((s) => s.mode === "lost" && /The match is still going/.test(s.text)) && list.some((s) => s.mode === "play" && /You’re back/.test(s.text)), `${at}: this phone's own drop is said, and that it is back`);
  check(cut.length === 0, `${at}: nothing is cut in either (${[...new Set(cut)].slice(0, 3).join(" | ")})`);
  await context.close();
}
async function never(type: PartyType): Promise<void> {
  const { page, context, seen } = await open({ type, seed: 7, players: 3, arrive: [0, null, null] }, PHONE);
  const over = await until(page, RESULT, 40_000);
  const text = over ? (await page.locator("[data-party-result]").innerText()).replace(/\s+/g, " ") : "";
  check((await seen()).some((s) => s.mode === "wait" && /You’re in 1 of 3 are here/.test(s.text)) && /Not enough players connected Nobody scores this round/.test(text), `${gameDisplayName(type)}: nobody else comes: it says so, and nobody scores (${text.slice(0, 80)})`);
  await context.close();
}
async function intro(type: PartyType, size: Size): Promise<void> {
  const { page, context, errors, shot } = await open({ type, seed: 120, players: 8, from: "intro" }, size);
  await page.waitForSelector(".round-intro-time, [data-round-intro], canvas", { timeout: 20_000 });
  await page.waitForTimeout(1_500);
  await shot("intro");
  const text = (await page.evaluate(() => document.body.innerText)).replace(/\s+/g, " ");
  const words = liveWordsOf(partyPuzzle(type, 1))!;
  check(text.includes(words.goal) && text.includes(words.how[0]!.action) && errors.length === 0, `${gameDisplayName(type)} ${size.w}: the intro is the live game's own (${errors.slice(0, 1).join()})`);
  await context.close();
}
/** The room's TV through a whole match. */
async function tv(type: PartyType, players: number): Promise<void> {
  const at = `${gameDisplayName(type)}, ${players} on the TV`;
  const puzzle = partyPuzzle(type, 300 + players);
  const stamp = crowdFieldOf(puzzle)!;
  const people = PEOPLE.slice(0, players);
  const view = {
    ok: true, roomCode: "BLTZ", status: "in_progress", phase: "puzzle", round: 2, roundCount: 6, game: { type, name: gameDisplayName(type) }, category: type === "trio" ? "pattern" : "attention", phaseStartedAtMs: Date.now(), phaseDueAtMs: null, timeLimitMs: 120_000, serverNowMs: Date.now(),
    players: people.map((name, i) => ({ slot: i + 1, name, colour: i * 2, icon: null, finished: false, away: false })), standings: people.map((name, i) => ({ slot: i + 1, name, total: 180 - i * 9, position: i + 1 })), standingsThrough: 1, previousStandings: [], picks: "Mixed", ending: null, roundScores: null, finalHeld: false, live: null,
    party: { game: stamp.id, rev: stamp.rev },
  } as unknown as TvView;
  const context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  const errors: string[] = [];
  const scene: PartyScene = { type, seed: (puzzle as unknown as { seed: number }).seed, players, tv: { view, cards: tvCards(players) }, drops: [{ seat: 1, tick: 900, forMs: 14_000 }] };
  await context.addInitScript((s) => void ((window as unknown as { __party: object }).__party = { scene: s }), scene as never);
  const page = await context.newPage();
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(`${bench.origin}/safe-area.html`);
  const look = () => page.evaluate(() => { const q = (s: string) => document.querySelector<HTMLElement>(s); return { on: !!q("[data-tv-party]"), line: q("[data-tv-line]")?.innerText ?? "", clock: q("[data-tv-clock]")?.innerText ?? "", faces: document.querySelectorAll(".tvp-side li").length, lit: document.querySelectorAll(".tvp-side li[data-up]").length, gone: document.querySelectorAll(".tvp-side li[data-gone]").length, spots: document.querySelectorAll(".tvp-faces .pty-spot").length, points: [...document.querySelectorAll<HTMLElement>(".tvp-side li")].map((n) => [Number(n.dataset["tvPlayer"]), Number(n.querySelector("b")!.textContent)]) }; });
  const began = await until(page, `!!document.querySelector("[data-tv-party]")`, 40_000);
  const list: Awaited<ReturnType<typeof look>>[] = [];
  const cut: string[] = [];
  let taken = 0;
  for (let i = 0; i < 400 && !(await page.evaluate(() => (window as unknown as { __party: PartyBenchState }).__party.done)); i++) {
    const now = await look();
    list.push(now);
    if (i % 8 === 0) cut.push(...(await spills(page)));
    if (shots && taken < 3 && now.spots > 0 && now.lit >= taken + 1 && i > 20 * taken) await page.screenshot({ path: `${shots}/${type}-tv${players}-${taken++}.png` });
    await page.waitForTimeout(330);
  }
  await page.waitForTimeout(900);
  const last = await look();
  if (shots) await page.screenshot({ path: `${shots}/${type}-tv${players}-over.png` });
  const end = await state(page);
  check(began && list.some((s) => s.faces === players && s.lit > 0 && s.spots > 0 && /^\d+$/.test(s.clock)), `${at}: the table, everybody beside it, a face on what was just taken, and the clock`);
  check(list.some((s) => s.gone > 0), `${at}: somebody who has gone is dim`);
  check(last.points.every(([slot, got]) => end.points[slot! - 1] === got) && / wins$| level at the top$/.test(last.line), `${at}: at the end its points are the match's, and it says who won (${last.line})`);
  check(!list.some((s) => /undefined|NaN|\b[Yy]ou\b/.test(s.line)) && end.tvSent.every((m) => m === "hello"), `${at}: it never says "you", and sends nothing but hello (${end.tvSent.join()})`);
  check(cut.length === 0 && errors.length === 0, `${at}: nothing is cut or spills, and no page error (${[...new Set(cut), ...errors].slice(0, 3).join(" | ")})`);
  await context.close();
}

try {
  // Once, so what follows isn't timed against the first build of the page.
  await (await open({ type: TYPES[0]!, seed: 1, players: 3, arrive: [0, null, null] }, PHONE)).context.close();
  const jobs = TYPES.flatMap((type): (() => Promise<void>)[] => [
    () => whole(type, SMALL, 16, 5, [{ seat: 3, tick: 900, forMs: 14_000 }]),
    () => whole(type, PHONE, 8, 0),
    () => tv(type, 16),
    () => whole(type, PHONE, 16, 1),
    () => whole(type, SMALL, 3, 1),
    () => lines(type, SMALL),
    () => never(type),
    () => intro(type, PHONE),
    () => intro(type, SMALL),
    () => tv(type, 3),
  ]);
  const mine = partOf(jobs, args);
  const next = async (): Promise<void> => {
    for (let job = mine.shift(); job; job = mine.shift()) await job();
  };
  await Promise.all([next(), next(), next()]);
} catch (error) {
  check(false, `threw ${error instanceof Error ? error.stack?.split("\n").slice(0, 3).join(" | ") : String(error)}`);
} finally {
  await browser.close();
  await bench.close();
}
check.report();
process.exit(0);
