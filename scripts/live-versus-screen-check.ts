/**
 * live-versus-screen-check (docs/live/versus/README.md): every live game on the shared table, on the room's own screens in
 * Chromium with the live switches on, at 390 x 844 from the first seat and 375 x 667 from the second. The live server runs in the
 * page (live-versus-harness.tsx); both players are scripted, and this phone's plays by touching the table. Matches are real time.
 *
 *  - Waiting, the count, play, a point for each side, a rival who goes quiet and comes back, this phone's own drop with the
 *    seconds left, extra time, the end, and a rival who never comes. The table never moves under the header.
 *  - What a finger does reaches the match, from either seat.
 *  - The intro's words are the live game's. The result has the stored scores; the replay plays, moves, turns and closes.
 *  - Nothing is cut or spills, with the longest name too; no page error.
 *
 *   bun scripts/live-versus-screen-check.ts [game…] [--part=k/n] [--shots=<folder>]
 */
import { existsSync, mkdirSync } from "node:fs";
import { chromium, type Page } from "playwright";
import { gameDisplayName } from "../src/lib/duel/gameNames";
import { liveWordsOf } from "../src/lib/live/match/words";
import { checker } from "./live-field-prove";
import { openVersus, startVersus, versusPuzzle } from "./live-versus-bench";
import { VERSUS, type VersusKit } from "./live-versus-bots";
import type { VersusScene } from "./live-versus-harness";
import { VERSUS_SPECS } from "./live-versus-specs";
import { CHROMIUM_PATHS, partOf } from "./theme-screens";

const check = checker("live-versus-screen-check");
const args = process.argv.slice(2);
const shots = args.find((a) => a.startsWith("--shots="))?.slice(8) ?? null;
if (shots) mkdirSync(shots, { recursive: true });
const asked = args.filter((a) => !/^(--|@)/.test(a));
const KITS = VERSUS.filter((kit) => !asked.length || asked.includes(kit.type));
const PHONE = { w: 390, h: 844 };
const SMALL = { w: 375, h: 667 };
type Size = typeof PHONE;
interface Now {
  tick: number;
  points: [number, number];
  mode: string;
  text: string;
  flash: string | null;
  headText: string;
  head: { h: number; y: number; w: number };
  table: { x: number; y: number; w: number; h: number };
}
/** What has been on screen, sampled every 50 ms in the page, each different one once. */
const WATCH = `(() => {
  const seen = (window.__seen = []);
  let last = "";
  setInterval(() => {
    const r = window.__versus, live = document.querySelector("[data-versus-live]"), head = document.querySelector(".rll-head");
    if (!live || !head || !r?.points) return;
    const box = (n) => { const b = n.getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height }; };
    const now = { tick: r.tick, points: r.points, mode: live.dataset.versusLive, text: (live.innerText || "").replace(/\\s+/g, " ").trim(),
      flash: head.querySelector("[data-flash]")?.dataset.side ?? null, head: box(head), table: box(live.querySelector("canvas")), headText: (head.innerText || "").replace(/\\s+/g, " ") };
    const key = JSON.stringify([now.mode, now.text, now.flash, now.headText]);
    if (key !== last) { last = key; seen.push(now); }
  }, 50);
})()`;
/** Text that is cut off or runs out of the screen. */
const spills = (page: Page): Promise<string[]> =>
  page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>(".rll-head *, [data-versus-live] :is(h2,p,b,small), .rll-page :is(h1,h3,p,span,b,button,dd,dt), .rll-replay :is(h1,small,p,span,button)")]
      .filter((n) => n.childElementCount === 0 && n.textContent?.trim())
      .filter((n) => {
        const b = n.getBoundingClientRect();
        return b.width > 0 && (n.scrollWidth > n.clientWidth + 1 || b.left < -1 || b.right > innerWidth + 1 || b.bottom > innerHeight + 1 || /…$/.test(n.textContent ?? "") || parseFloat(getComputedStyle(n).fontSize) < 10);
      })
      .map((n) => `${n.className || n.tagName}: ${n.textContent}`));

const bench = await startVersus();
const browser = await chromium.launch({ executablePath: CHROMIUM_PATHS.find((p) => p && existsSync(p)) });
async function open(kit: VersusKit, scene: Omit<VersusScene, "key">, size: Size, rival?: string, rounds?: number) {
  const it = await openVersus(browser, bench.origin, { key: kit.key, ...scene }, { ...size, ...(shots ? { scale: 2 } : {}) }, { ...(rival ? { rival } : {}), ...(rounds ? { rounds } : {}), first: WATCH });
  let n = 0;
  return {
    ...it,
    seen: () => it.page.evaluate(() => (window as unknown as { __seen: Now[] }).__seen),
    shot: async (name: string) => (shots ? void (await it.page.screenshot({ path: `${shots}/${kit.type}-${size.w}-${String(n++).padStart(2, "0")}-${name}.png` })) : undefined),
  };
}
const has = (list: Now[], mode: string, text: RegExp) => list.some((s) => s.mode === mode && text.test(s.text));
const until = (page: Page, cond: string, ms = 110_000) => page.waitForFunction(`(() => { const r = window.__versus; return ${cond}; })()`, null, { timeout: ms, polling: 50 }).then(() => true, () => false);
/** The strip every game leaves at the foot of a phone. */
const over20 = (px: number): boolean => px >= 0 && px <= 20;
const RESULT = `!!document.querySelector("[data-versus-result]")`;

/** A whole match, its result and its replay. */
async function whole(kit: VersusKit, size: Size, rival: string, seat: 0 | 1, stronger: "me" | "them"): Promise<void> {
  const at = `${gameDisplayName(kit.type)} ${size.w} x ${size.h}`;
  const { page, context, errors, seen, shot } = await open(kit, { seed: kit.seed ?? 120, seat, stronger, rivalAfter: 2_400 }, size, rival);
  const cut: string[] = [];
  const spy = setInterval(() => void spills(page).then((s) => cut.push(...s), () => {}), 700);
  const mode = (m: string) => `document.querySelector("[data-versus-live]")?.dataset.versusLive === "${m}"`;
  for (const m of ["wait", "count"]) if (await until(page, mode(m), 20_000)) await shot(m);
  for (const s of [8, 18, 30]) {
    await until(page, `r.tick >= ${s * 60} || ${RESULT}`);
    if (!(await page.evaluate(RESULT))) await shot(`${s}s`);
  }
  if (size === PHONE) {
    const tv = await page.evaluate(() => (window as unknown as { __versusTv(): Promise<{ colours: number; line: string; clock: string; points: number[] }> }).__versusTv());
    check(tv.colours > 24 && /^\d:\d\d$|^\+\d+$/.test(tv.clock) && tv.line.length > 0 && !/undefined|NaN|\byou\b/i.test(tv.line), `${at}: the TV draws the same match (${tv.points.join("–")}, ${tv.clock}, ${tv.line})`);
    if (shots) await page.locator("#versus-tv").screenshot({ path: `${shots}/${kit.type}-tv.png` });
    await page.evaluate(() => document.getElementById("versus-tv")!.remove());
  }
  const over = await until(page, RESULT);
  const list = await seen();
  check(over && has(list, "wait", new RegExp(`${rival} is connecting`)) && has(list, "wait", /You’re in/), `${at}: it says the rival is connecting and this player is in`);
  check(["count", "play", "over"].every((m) => list.some((s) => s.mode === m)), `${at}: the count, the match and its end`);
  check(list.every((s) => s.head.h === 52 && s.head.y === 0 && Math.round(s.head.w) === size.w), `${at}: its header is 52 px high and as wide as the phone`);
  check(new Set(list.map((s) => JSON.stringify(s.table))).size === 1 && list[0]!.table.y === 52 && Math.round(list[0]!.table.w) === size.w && over20(size.h - 52 - list[0]!.table.h), `${at}: and the table fills the rest, but for the strip over the home bar, and never moves`);
  const last = list.at(-1)!;
  check(last.points[0] > 0 && last.points[1] > 0 && ["me", "them"].every((side) => list.some((s) => s.mode === "play" && s.flash === side)), `${at}: a finger on this table plays, the rival plays, and each one's score lights their side (${last.points.join("–")})`);
  await page.waitForTimeout(700);
  await shot("result");
  const result = await page.evaluate(() => ({ text: document.querySelector<HTMLElement>("[data-versus-result]")!.innerText.replace(/\s+/g, " "), won: document.querySelector<HTMLElement>("[data-versus-result]")!.dataset["won"], scores: (window as unknown as { __harness: { room: { results: { score: number }[] } } }).__harness.room.results.map((r) => r.score) }));
  const won = result.scores[0]! > result.scores[1]! ? "yes" : "no";
  check(result.won === won && result.text.includes(won === "yes" ? "You win" : `${rival} wins`) && result.scores.every((s) => result.text.includes(String(s))) && !/undefined|NaN|null/.test(result.text), `${at}: the result says who won and the stored scores (${result.scores.join(" and ")})`);
  const big = await page.evaluate(() => { const [a, b] = [document.querySelector(".rll-big")!, document.querySelector("[data-versus-result]")!].map((n) => n.getBoundingClientRect()); const row = [...document.querySelectorAll("[data-versus-result] .rll-big, .rll-big ~ *, .rll-big")].map((n) => n.getBoundingClientRect()); return { in: row.every((r) => r.left >= b!.left - 1 && r.right <= b!.right + 1), w: a!.width }; });
  check(big.in, `${at}: the two faces and the big score fit across it`);
  cut.push(...(await spills(page)));
  await page.getByRole("button", { name: "Watch the replay" }).click();
  const tick = () => page.evaluate(() => Number(document.querySelector<HTMLElement>("[data-versus-replay]")?.dataset["tick"] ?? -1));
  await page.waitForTimeout(700);
  const t1 = await tick();
  await page.waitForTimeout(500);
  const t2 = await tick();
  check(t1 >= 0 && t2 > t1, `${at}: the replay plays (${t1}, ${t2})`);
  await page.getByRole("button", { name: "Pause" }).click();
  for (let i = 0; i < 3; i++) await page.getByRole("button", { name: "The next moment" }).click();
  await page.waitForTimeout(250);
  const [t3, held] = [await tick(), await page.locator("[data-versus-replay]").getAttribute("data-versus-replay")];
  await shot("replay");
  check(t3 !== t2 && held === "paused" && (await tick()) === t3, `${at}: it pauses and moves to a moment`);
  const turn = page.getByRole("button", { name: "Turn round" });
  if (VERSUS_SPECS[kit.key]!.turns === false) check((await turn.count()) === 0, `${at}: a table both see alike has no other end to turn to`);
  else {
    await turn.click();
    await page.waitForTimeout(250);
    await shot("turned");
    check((await tick()) === t3 && (await page.locator(".rll-replay-head").innerText()).includes(`From ${rival}’s end`), `${at}: it turns round`);
  }
  cut.push(...(await spills(page)));
  await page.evaluate(() => (window as unknown as { __versusGo: (p: string) => void }).__versusGo("result"));
  await page.waitForTimeout(500);
  const stays = await page.locator("[data-versus-replay]").count();
  await page.keyboard.press("Escape");
  await page.waitForTimeout(200);
  check(stays === 1 && (await page.locator("[data-versus-replay]").count()) === 0, `${at}: it stays up over the room's next screen until it is closed`);
  clearInterval(spy);
  check(cut.length === 0, `${at}: nothing is cut or spills (${[...new Set(cut)].slice(0, 3).join(" | ")})`);
  check(errors.length === 0, `${at}: no page error (${errors.slice(0, 2).join(" | ")})`);
  await context.close();
}

async function lines(kit: VersusKit, size: Size): Promise<void> {
  const at = `${gameDisplayName(kit.type)} ${size.w}`;
  const { page, context, seen, shot } = await open(kit, { seed: 7, drops: [{ who: "them", tick: 60, forMs: 5_000 }, { who: "me", tick: 560, forMs: 6_500 }] }, size);
  const cut: string[] = [];
  const spy = setInterval(() => void spills(page).then((s) => cut.push(...s), () => {}), 700);
  if (await until(page, `window.__seen.some((s) => /Quiet, \\d+ s/.test(s.headText))`, 30_000)) await shot("quiet");
  if (await until(page, `window.__seen.some((s) => s.mode === "lost")`, 30_000)) await shot("lost");
  await until(page, `window.__seen.some((s) => s.text.includes("You’re back"))`, 30_000);
  clearInterval(spy);
  const list = await seen();
  const quiet = [...new Set(list.flatMap((s) => /Quiet, (\d+) s/.exec(s.headText)?.[1] ?? []))].map(Number);
  check(has(list, "play", /Marlowe’s gone quiet Play on/) && quiet.length >= 3 && quiet.every((n, i) => !i || n < quiet[i - 1]!) && has(list, "play", /Marlowe’s back/), `${at}: a quiet rival is said, with the seconds they have, and that they are back (${quiet.join(", ")})`);
  const left = [...new Set(list.flatMap((s) => (s.mode === "lost" ? (/You have (\d+) second/.exec(s.text)?.[1] ?? []) : [])))].map(Number);
  check(left.length >= 3 && left.every((n, i) => !i || n < left[i - 1]!) && has(list, "play", /You’re back/), `${at}: this phone's own drop, with its seconds, and back (${left.join(", ")})`);
  check(cut.length === 0, `${at}: nothing is cut in either (${cut.slice(0, 3).join(" | ")})`);
  await context.close();
}

async function never(kit: VersusKit): Promise<void> {
  const { page, context, seen } = await open(kit, { seed: 7, rivalAfter: null }, PHONE);
  const over = await until(page, RESULT, 40_000);
  const text = over ? await page.locator("[data-versus-result]").innerText() : "";
  check(has(await seen(), "wait", /Marlowe has \d+ seconds If they don’t make it, nobody scores this round/) && /didn’t connect/.test(text) && /Nobody scores this round/.test(text), `${gameDisplayName(kit.type)}: a rival who doesn't come: the seconds they have, and then that nobody scores`);
  await context.close();
}

async function extra(kit: VersusKit): Promise<void> {
  const spec = VERSUS_SPECS[kit.key]!;
  const { page, context, seen, shot } = await open(kit, { seed: 120, idle: true, decider: true }, SMALL);
  await until(page, `window.__seen.some((s) => /\\+[1-9]/.test(s.headText))`, (spec.seconds + 25) * 1000);
  await shot("extra");
  const list = await seen();
  check(list.some((s) => /\+[1-9]/.test(s.headText)) && has(list, "play", new RegExp(spec.extra)), `${gameDisplayName(kit.type)}: a last round level at ${spec.seconds} seconds: extra time is counted up, and what wins it is said (${spec.extra})`);
  await context.close();
}

async function intro(kit: VersusKit, size: Size): Promise<void> {
  const { page, context, errors, shot } = await open(kit, { seed: kit.seed ?? 120, from: "intro" }, size);
  await page.waitForSelector(".round-intro-time, [data-round-intro], canvas", { timeout: 20_000 });
  await page.waitForTimeout(1_500);
  await shot("intro");
  const text = (await page.evaluate(() => document.body.innerText)).replace(/\s+/g, " ");
  const words = liveWordsOf(versusPuzzle(kit.key, 1))!;
  check(text.includes(words.goal) && text.includes(words.how[0]!.action) && text.includes(`${words.seconds} s`) && errors.length === 0, `${gameDisplayName(kit.type)} ${size.w}: the intro is the live game's own`);
  await context.close();
}

try {
  // Once, so what follows isn't timed against the first build of the page.
  await (await open(KITS[0]!, { seed: 1, rivalAfter: null }, PHONE)).context.close();
  const jobs = KITS.flatMap((kit): (() => Promise<void>)[] => [
    () => extra(kit),
    () => whole(kit, PHONE, "Marlowe", 0, "me"),
    () => whole(kit, SMALL, "AlexandriaRiver1", 1, "them"),
    () => lines(kit, PHONE),
    () => never(kit),
    () => intro(kit, PHONE),
    () => intro(kit, SMALL),
  ]);
  const mine = partOf(jobs, args);
  const next = async (): Promise<void> => {
    for (let job = mine.shift(); job; job = mine.shift()) await job();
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
