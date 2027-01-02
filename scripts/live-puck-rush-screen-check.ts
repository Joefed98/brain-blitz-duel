/**
 * live-puck-rush-screen-check (docs/live/next-live, p-01 to p-20): a live Puck Rush round on the room's own screens in Chromium,
 * with the switches of a joulz.uk build made for the rooms Joe hosts, at 390 x 844 and 375 x 667. The live server runs in the
 * page (live-puck-rush-harness.tsx), a scripted rival plays, and matches are played in real time.
 *
 *  - The table is as wide as the phone at both sizes, under a header 52 px high, and never moves; the 3D hall draws it, and the
 *    2D one where there is no 3D.
 *  - Every state drawn: waiting, the count, playing, a goal scored and conceded, match point, a puck kept too long, a quiet rival
 *    and one who is back, this phone's own drop with the seconds left, extra time, a draw, the end; a rival who never comes.
 *  - The intro says the live game, not Practice's. The result says the stored score; the replay plays, moves, turns and closes.
 *  - Nothing is cut or spills, with the longest name too; no page error.
 *
 *  - The room's TV shows the match, each goal, the match point and the result, and nothing runs out of its place.
 *
 * Extra time and a draw are played for real: run its four parts at once.
 *
 *   bun scripts/live-puck-rush-screen-check.ts --part=1/4
 */
import { existsSync } from "node:fs";
import { chromium, type Page } from "playwright";
import type { TvView } from "../src/lib/tv/tv";
import { buildTvView } from "../src/lib/tv/tv.server";
import { checker } from "./live-field-prove";
import { livePuckRush, openPuck, PUCK_ENTRY } from "./live-puck-rush-bench";
import { startBench } from "./live-rally-bench";
import type { PuckRushScene } from "./live-puck-rush-harness";
import { CHROMIUM_PATHS, partOf } from "./theme-screens";

const check = checker("live-puck-rush-screen-check");
const PHONE = { w: 390, h: 844 };
const SMALL = { w: 375, h: 667 };
type Size = typeof PHONE & { reducedMotion?: boolean };
interface Now {
  tick: number;
  points: [number, number];
  done: boolean;
  mode: string | null;
  text: string;
  flash: string | null;
  head: { h: number; y: number; w: number } | null;
  hall: boolean;
  court: { x: number; y: number; w: number; h: number } | null;
}
/** What has been on screen, sampled every 50 ms in the page, each different one once. */
const WATCH = `(() => {
  const seen = (window.__seen = []);
  let last = "";
  setInterval(() => {
    const r = window.__puck, live = document.querySelector("[data-puck-live]");
    if (!live || !r?.points) return;
    const box = (n) => { const b = n && n.getBoundingClientRect(); return b ? { x: b.x, y: b.y, w: b.width, h: b.height } : null; };
    const head = document.querySelector(".rll-head");
    const now = { tick: r.tick, points: r.points, done: r.done, mode: live.dataset.puckLive, text: (live.innerText || "").replace(/\\s+/g, " ").trim(),
      flash: head?.querySelector("[data-flash]")?.dataset.side ?? null, head: box(head), court: box(live.querySelector("canvas.puzzle-board")), hall: !!live.querySelector("[data-three-shown]"), headText: (head?.innerText || "").replace(/\\s+/g, " ") };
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
    }).concat([...document.querySelectorAll<HTMLElement>(".rll-head *, [data-puck-live] :is(h2,p,b,small), .rll-page :is(h1,h3,p,span,b,button), .rll-replay :is(h1,small,p,span,button)")]
      .filter((n) => n.childElementCount === 0 && n.textContent?.trim())
      .filter((n) => {
        const b = n.getBoundingClientRect();
        return b.width > 0 && (n.scrollWidth > n.clientWidth + 1 || b.left < -1 || b.right > innerWidth + 1 || b.bottom > innerHeight + 1 || /…$/.test(n.textContent ?? "") || parseFloat(getComputedStyle(n).fontSize) < 10);
      })
      .map((n) => `${n.className || n.tagName}: ${n.textContent}`)));

const bench = await startBench(PUCK_ENTRY);
const browser = await chromium.launch({ executablePath: CHROMIUM_PATHS.find((p) => p && existsSync(p)) });
async function open(scene: PuckRushScene, size: Size, rival?: string) {
  const it = await openPuck(browser, bench.origin, scene, size, { ...(rival ? { rival } : {}), first: WATCH });
  return { ...it, seen: () => it.page.evaluate(() => (window as unknown as { __seen: (Now & { headText: string })[] }).__seen) };
}
const has = (list: Now[], mode: string, text: RegExp) => list.some((s) => s.mode === mode && text.test(s.text));
const until = (page: Page, cond: string, ms = 80_000) => page.waitForFunction(`(() => { const r = window.__puck; return ${cond}; })()`, null, { timeout: ms, polling: 50 }).then(() => true, () => false);
const RESULT = `!!document.querySelector("[data-puck-result]")`;

/** A whole match, its result and its replay. */
async function whole(size: Size, rival: string, wins: PuckRushScene["wins"]): Promise<void> {
  const at = `${size.w} x ${size.h}`;
  const { page, context, errors, seen } = await open({ seed: 120, wins, rivalAfter: 900 }, size, rival);
  const cut: string[] = [];
  const spy = setInterval(() => void spills(page).then((s) => cut.push(...s), () => {}), 700);
  const over = await until(page, RESULT);
  const list = await seen();
  check.note(`${at}: over at tick ${list.at(-1)?.tick}, ${list.at(-1)?.points.join("-")}`);
  const won = wins.filter((w) => w === "me").length > wins.length / 2;
  check(over && has(list, "wait", new RegExp(`${rival} is connecting`)) && has(list, "wait", /You’re in/), `${at}: it says the rival is connecting and this player is in`);
  check(["count", "play", "over"].every((m) => list.some((s) => s.mode === m)), `${at}: the count, the match and its end`);
  check(list.every((s) => s.head!.h === 52 && s.head!.y === 0 && Math.round(s.head!.w) === size.w), `${at}: its header is 52 px high and as wide as the phone`);
  check(new Set(list.map((s) => JSON.stringify(s.court))).size === 1 && list[0]!.court!.y === 52 && list[0]!.court!.x === 0 && list[0]!.court!.w === size.w, `${at}: and the table under it is as wide as the phone and never moves (${JSON.stringify(list[0]!.court)})`);
  check(list.some((s) => s.mode === "play" && s.flash === "me") && list.some((s) => s.mode === "play" && s.flash === "them"), `${at}: a goal lights its scorer's side`);
  check(has(list, "play", /Goal/) && has(list, "play", new RegExp(`${rival} scores`)), `${at}: and is said, whoever scores`);
  check(list.some((s) => s.hall), `${at}: in the 3D hall`);
  check(has(list, "play", won ? /Match point/ : new RegExp(`Match point ${rival}`)), `${at}: match point is said, and whose`);
  await page.waitForTimeout(500);
  const result = await page.evaluate(() => ({ text: document.querySelector<HTMLElement>("[data-puck-result]")!.innerText.replace(/\s+/g, " "), won: document.querySelector<HTMLElement>("[data-puck-result]")!.dataset["won"], points: (window as unknown as { __puck: { points: number[] } }).__puck.points, scores: (window as unknown as { __harness: { room: { results: { score: number }[] } } }).__harness.room.results.map((r) => r.score) }));
  check(result.won === (won ? "yes" : "no") && result.text.includes(won ? "You win" : `${rival} wins`) && result.scores.every((s) => result.text.includes(String(s))), `${at}: the result says who won and the stored scores (${result.scores.join(" and ")})`);
  cut.push(...(await spills(page)));
  await page.getByRole("button", { name: "Watch the replay" }).click();
  const tick = () => page.evaluate(() => Number(document.querySelector<HTMLElement>("[data-puck-replay]")?.dataset["tick"] ?? -1));
  await page.waitForTimeout(700);
  const t1 = await tick();
  await page.waitForTimeout(500);
  const t2 = await tick();
  check(t1 >= 0 && t2 > t1, `${at}: the replay plays (${t1}, ${t2})`);
  await page.getByRole("button", { name: "Pause" }).click();
  await page.getByRole("button", { name: "The next goal" }).click();
  await page.waitForTimeout(200);
  const [t3, held] = [await tick(), await page.locator("[data-puck-replay]").getAttribute("data-puck-replay")];
  await page.getByRole("button", { name: "Turn round" }).click();
  await page.waitForTimeout(200);
  check(t3 !== t2 && held === "paused" && (await tick()) === t3 && (await page.locator(".rll-replay-head").innerText()).includes(`From ${rival}’s end`), `${at}: it pauses, moves to a goal and turns round`);
  cut.push(...(await spills(page)));
  // The room goes on under it, and it stays until it's closed.
  await page.evaluate(() => (window as unknown as { __puckGo: (p: string) => void }).__puckGo("result"));
  await page.waitForTimeout(500);
  const stays = await page.locator("[data-puck-replay]").count();
  await page.keyboard.press("Escape");
  await page.waitForTimeout(200);
  check(stays === 1 && (await page.locator("[data-puck-replay]").count()) === 0, `${at}: it stays up over the room's next screen until it is closed`);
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
  const { page, context, seen } = await open({ seed: 7, wins: [], rivalAfter: null }, { ...PHONE, reducedMotion: true });
  const over = await until(page, RESULT, 40_000);
  const list = await seen();
  check(has(list, "wait", /Marlowe has \d+ seconds If they don’t make it, nobody scores this round/), "a rival who doesn't come: the seconds they have, and what happens then");
  const text = over ? await page.locator("[data-puck-result]").innerText() : "";
  check(/didn’t connect/.test(text) && /Nobody scores this round/.test(text), "and then that nobody scores");
  await context.close();
}

/** A last round nobody settles: one each, and then neither touches the puck. */
async function extra(size: Size): Promise<void> {
  const { page, context, seen } = await open({ seed: 120, wins: ["me", "them"], decider: true }, size);
  const cut: string[] = [];
  const spy = setInterval(() => void spills(page).then((s) => cut.push(...s), () => {}), 700);
  await until(page, `window.__seen.some((s) => /\\+[1-9]/.test(s.headText))`, 85_000);
  await page.waitForTimeout(400);
  clearInterval(spy);
  const list = await seen();
  check(has(list, "play", /Shoot or the puck goes to Marlowe/) && has(list, "play", /Marlowe must shoot or the puck comes to you/), `${size.w}: a puck kept too long is warned of, in either half`);
  check(list.some((s) => /\+[1-9]/.test(s.headText)) && has(list, "play", /Next goal wins/), `${size.w}: a last round level at 60 seconds: extra time is counted up, and the next goal wins`);
  check(cut.length === 0, `${size.w}: nothing is cut in either (${cut.slice(0, 3).join(" | ")})`);
  await context.close();
}

async function draw(): Promise<void> {
  const { page, context } = await open({ seed: 120, wins: ["me", "them"] }, { ...SMALL, reducedMotion: true });
  const over = await until(page, RESULT, 90_000);
  const text = over ? (await page.locator("[data-puck-result]").innerText()).replace(/\s+/g, " ") : "";
  check(/A draw One each after 60 seconds\./.test(text) && /40 40 for each goal 40/.test(text), `level at 60 seconds in any other round is a draw (${text.slice(0, 160)})`);
  await context.close();
}

/** Where there is no 3D (reduced motion, a battery saver, an old phone) the 2D table plays the same match. */
async function flat(): Promise<void> {
  const { page, context, errors, seen } = await open({ seed: 120, wins: ["me", "me", "me", "me", "me"] }, { ...PHONE, reducedMotion: true });
  await until(page, `window.__seen.some((s) => s.points[0] >= 2)`, 40_000);
  const colours = await page.evaluate(() => {
    const c = document.querySelector<HTMLCanvasElement>("[data-puck-live] canvas.puzzle-board")!;
    const d = c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data;
    const all = new Set<number>();
    for (let i = 0; i < d.length; i += 4 * 97) all.add((d[i]! >> 4) * 256 + (d[i + 1]! >> 4) * 16 + (d[i + 2]! >> 4));
    return all.size;
  });
  const list = await seen();
  check(list.every((s) => !s.hall) && has(list, "play", /Goal/) && colours > 150 && errors.length === 0, `with no 3D the 2D table is drawn and the match plays (${colours} colours; ${errors.slice(0, 2).join(" | ")})`);
  await context.close();
}

async function intro(size: Size): Promise<void> {
  const { page, context, errors } = await openPuck(browser, bench.origin, { seed: 120, wins: [], from: "intro" }, size);
  await page.waitForSelector(".round-intro-time, [data-round-intro], canvas", { timeout: 20_000 });
  await page.waitForTimeout(1_500);
  const text = (await page.evaluate(() => document.body.innerText)).replace(/\s+/g, " ");
  check(/First to five goals\./.test(text) && /strike the puck into their goal/.test(text) && /60 s/.test(text), `${size.w}: the intro is the live game's own`);
  check(!/Normal|Hard|keeper|lamp/i.test(text) && errors.length === 0, `${size.w}: with nothing of Practice's game in it`);
  await context.close();
}

let tvBench: ReturnType<typeof startBench> | undefined;
/** The room's TV, on the app's own screen for it (live-puck-rush-tv-harness.tsx). */
async function tv(name: string, size: { width: number; height: number }): Promise<void> {
  const iso = (ms: number) => new Date(ms).toISOString();
  const puzzle = livePuckRush(120);
  const seats = [name, "Sam"].map((display_name, i) => ({ id: `p${i + 1}`, duel_id: "d", player_slot: i + 1, display_name, user_id: `u${i + 1}`, public_id: `x${i + 1}`, status: "active", joined_at: iso(0), last_seen_at: iso(Date.now()), colour: i ? 10 : 27, icon: null, submitted_round: 0, ready_round: 0, intro_ready_round: 0 }));
  const view: TvView = { ...buildTvView({ id: "d0000000-0000-4000-8000-000000000001", room_code: "ZK4P", status: "in_progress", current_round: 5, round_count: 6, phase: "puzzle", phase_started_at: iso(Date.now()), disbanded_at: null, round_order: Array(6).fill("puckrush"), puzzles_public: Array(6).fill(puzzle), selected_categories: [] } as never, seats as never, [] as never, Date.now(), false), standings: [{ slot: 1, name, total: 503, position: 1 }, { slot: 2, name: "Sam", total: 481, position: 2 }], standingsThrough: 4 };
  const context = await browser.newContext({ viewport: size, deviceScaleFactor: 1 });
  const errors: string[] = [];
  const look = (avatarId: string, colour: number) => ({ avatarId, colour, gem: null, cardArt: "card-art.joulz-navy", frame: "frame.plain", nameColour: null, badges: [], title: "rookie" });
  const cards = { 1: { card: look("flightpath", 27), playerNumber: 42, tier: null }, 2: { card: look("captain-joulz", 10), playerNumber: 44, tier: null } };
  await context.addInitScript((s) => void ((window as unknown as { __tv: object }).__tv = { scene: s }), { view, cards, seed: 120, wins: [0, 1, ...Array(8).fill(0)] } as never);
  const page = await context.newPage();
  page.on("pageerror", (e) => errors.push(e.message));
  tvBench ??= startBench("live-puck-rush-tv-harness.tsx");
  await page.goto(`${(await tvBench).origin}/safe-area.html`);
  const LAYER = `[data-tv-layer]:not([data-tv-leaving])`;
  const out: string[] = [];
  /** Nothing on the screen runs out of it, and no words are under 28 px on a 1920 x 1080 TV. */
  const fits = async () => void out.push(...(await page.evaluate((small) => [...document.querySelectorAll<HTMLElement>("[data-tv-layer]:not([data-tv-leaving]) .tvv :is(.tvv-head > *, .tvv-total, .tvv-up, .tvv-name, .tvv-line, .tvv-disc, .tvv-title, .tvv-points, .tvv-key)")].filter((n) => {
    const r = n.getBoundingClientRect();
    return r.width > 0 && (r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1 || n.scrollWidth > n.clientWidth + 2 || (n.textContent !== "" && parseFloat(getComputedStyle(n).fontSize) < small && !n.matches(".tv-wordmark, .tvv-disc")));
  }).map((n) => `${n.className || n.tagName}: ${n.textContent}`), 28 * (size.width / 1920))));
  const line = () => page.evaluate(`document.querySelector("${LAYER} [data-tv-line]")?.textContent ?? ""`) as Promise<string>;
  const shot = async (n: string) => void (process.env["TV_SHOTS"] && (await page.screenshot({ path: `${process.env["TV_SHOTS"]}/${n}-${size.width}.png` })));
  const on = await until(page, `document.querySelector("${LAYER} [data-tv-versus]") && window.__tv.tick > 40`, 25_000);
  await shot("play");
  const goal = await until(page, `document.querySelector("${LAYER} [data-won]")`, 30_000);
  await shot("goal");
  check(on && goal, `TV ${size.width}: the match takes the round's place, and a goal lights the table`);
  const point = await until(page, `/^One more goal wins it for/.test(document.querySelector("${LAYER} [data-tv-line]")?.textContent ?? "")`, 60_000);
  await fits();
  await shot("point");
  check(point, `TV ${size.width}: match point is said (${await line()})`);
  const over = await until(page, `document.querySelector("${LAYER} [data-tv-versus-result]")`, 40_000);
  await page.waitForTimeout(900);
  await fits();
  await shot("result");
  const text = over ? (await page.locator("[data-tv-versus-result]").innerText()).replace(/\s+/g, " ") : "";
  check(text.toLowerCase().includes(`${name} wins`.toLowerCase()) && /5–\d/.test(text), `TV ${size.width}: and its result (${text.slice(0, 120)})`);
  check(out.length === 0 && errors.length === 0, `TV ${size.width}: nothing runs out of its place, and no page error (${[...out, ...errors].slice(0, 3).join(" | ")})`);
  await context.close();
}

try {
  // Once, so what follows isn't timed against the first build of the page.
  await (await openPuck(browser, bench.origin, { seed: 1, wins: [], rivalAfter: null }, PHONE)).context.close();
  // Software 3D is slow: the two whole matches are played in the 3D hall, in a part each and with nothing beside them, and the rest two at a time.
  const jobs: (() => Promise<void>)[] = [
    () => whole(PHONE, "Marlowe", ["them", ...Array<"me">(8).fill("me")]),
    () => whole(SMALL, "AlexandriaRiver1", ["me", ...Array<"them">(8).fill("them")]),
    () => extra({ ...SMALL, reducedMotion: true }),
    () => draw(),
    () => lines({ ...PHONE, reducedMotion: true }),
    () => never(),
    () => flat(),
    () => intro(PHONE),
    () => lines({ ...SMALL, reducedMotion: true }),
    () => intro(SMALL),
    () => tv("Priya", { width: 1920, height: 1080 }),
    () => tv("Maximilianaxxxxx", { width: 1280, height: 720 }),
  ];
  const mine = partOf(jobs, process.argv.slice(2));
  const next = async (): Promise<void> => {
    for (let job = mine.shift(); job; job = mine.shift()) {
      const from = Date.now();
      await job();
      if (process.env["SAY_TIMES"]) console.log(String(job).slice(6), `${Date.now() - from} ms`);
    }
  };
  const first = mine.findIndex((job) => String(job).includes("whole("));
  if (first >= 0) await mine.splice(first, 1)[0]!();
  await Promise.all([next(), next()]);
} catch (error) {
  check(false, `threw ${error instanceof Error ? error.stack?.split("\n").slice(0, 3).join(" | ") : String(error)}`);
} finally {
  await browser.close();
  await bench.close();
  await (await tvBench)?.close();
}
check.report();
process.exit(0);
