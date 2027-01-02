/**
 * live-cueball-screen-check (docs/live/next-live, c-01 to c-26): a live Cue Ball round on the room's own screens in Chromium, with
 * the live switches on in the page alone, at 390 x 844 and 375 x 667. The live server runs in the page
 * (live-cueball-harness.tsx), a scripted rival plays, and this phone's shots are made with a finger on the table.
 *
 *  - Every state drawn is reached and says what it should: the wait, the count, the lag and who breaks, a shot lined up, drawn
 *    back and running, a pot, the rival's cue, a foul, the last seconds to shoot, the black for each, a quiet rival and one who
 *    is back, this phone's own drop, the last of the clock, extra time, a win, a loss, a draw, and a rival who never came.
 *  - The result says the stored scores; the replay plays, steps, goes above the table and closes.
 *  - The intro is the live game's own. The TV shows the match, who shoots and the result.
 *  - Nothing is cut or spills, with the longest name too, and no page error.
 *
 *   bun scripts/live-cueball-screen-check.ts [--part=k/n]     --shots=<dir> keeps a picture of every state (the compare sheets)
 */
import { existsSync, mkdirSync } from "node:fs";
import { chromium, type Page } from "playwright";
import { buildTvView } from "../src/lib/tv/tv.server";
import { liveCue, openCue, startCueBench } from "./live-cueball-bench";
import type { CueScene } from "./live-cueball-harness";
import type { CueTvScene } from "./live-cueball-tv-harness";
import { checker } from "./live-field-prove";
import { startBench } from "./live-rally-bench";
import { CHROMIUM_PATHS, partOf } from "./theme-screens";

const check = checker("live-cueball-screen-check");
const shots = process.argv.find((a) => a.startsWith("--shots="))?.slice(8);
const only = process.argv.find((a) => a.startsWith("--only="))?.slice(7).split(",");
const PHONE = { w: 390, h: 844 };
const SMALL = { w: 375, h: 667 };
type Size = typeof PHONE;
/** The longest name the app takes. */
const LONG = "AlexandriaRiver1";

interface Now {
  tick: number;
  mode: string | null;
  turn: string | null;
  shot: string | null;
  title: string;
  small: string;
  head: string;
  text: string;
  controls: boolean;
  edge: boolean;
  headH: number;
  above: boolean;
  result: string | null;
  won: string | null;
  page: string;
}
/** What the page shows now. It runs in the page. */
const LOOK = (): Now => {
  const q = <T extends HTMLElement>(s: string) => document.querySelector<T>(s);
  const live = q("[data-cueball-live]");
  const result = q("[data-cueball-result]");
  const say = (n: HTMLElement | null) => (n?.innerText ?? "").replace(/\s+/g, " ").trim();
  return {
    tick: (window as unknown as { __cue?: { tick?: number } }).__cue?.tick ?? -1, mode: live?.dataset["cueballLive"] ?? null, turn: q(".cbl-head")?.dataset["turn"] ?? null, shot: q(".cbl-head")?.dataset["shot"] ?? null,
    title: say(q(".cbl-title")), small: say(q(".cbl-words small")), head: say(q(".rll-head")), text: say(live), controls: !!q("[data-pool-view]"), edge: !!q(".cbl-edge path"), headH: q(".rll-head")?.getBoundingClientRect().height ?? 0,
    above: q("[data-pool-view]")?.dataset["view"] === "above", result: result?.dataset["cueballResult"] ?? null, won: result?.dataset["won"] ?? null, page: say(result),
  };
};
interface Watcher {
  left: string[];
  /** The state the clock is held on. */
  held: string | null;
  heights: number[];
  go(): void;
}
/** Watches the page from inside, and holds its clock on each state it is waiting for, so a busy machine misses none. It runs in the page. */
const WATCH = (look: () => Now, states: [string, (s: Now, rival: string) => boolean, number][], rival: string, warps: [number, number][]): void => {
  const w = window as unknown as { __warp: (n: number) => void; __watch: Watcher };
  let speed = 1;
  const since = new Map<string, number>();
  const me: Watcher = (w.__watch = { left: states.map(([id]) => id), held: null, heights: [], go: () => ((me.left = me.left.filter((id) => id !== me.held)), (me.held = null), w.__warp(speed)) });
  setInterval(() => {
    if (me.held) return;
    const s = look();
    if (s.headH && !me.heights.includes(s.headH)) me.heights.push(s.headH);
    if (warps[0] && s.tick >= warps[0][0]) w.__warp((speed = warps.shift()![1]));
    for (const [id, test, settle] of states) {
      if (!me.left.includes(id)) continue;
      if (!test(s, rival)) {
        // One that was over before it had settled was still on the screen.
        if (since.has(id)) me.left = me.left.filter((x) => x !== id);
        continue;
      }
      if (!since.has(id)) since.set(id, Date.now());
      if (Date.now() - since.get(id)! < settle) continue;
      w.__warp(0);
      me.held = id;
      return;
    }
  }, 30);
};
/** Every state of the signed sheets, and what shows that it is on the screen. */
const STATES: Record<string, [string, (s: Now, rival: string) => boolean]> = {
  "c-01": ["waiting for the rival", (s, r) => s.mode === "wait" && s.text.includes(`${r} is connecting`) && /You’re in/.test(s.text)],
  "c-02": ["still waiting: their seconds", (s, r) => s.mode === "wait" && new RegExp(`${r} has \\d+ second`).test(s.text) && /nobody scores/i.test(s.text)],
  "c-03": ["3, 2, 1", (s) => s.mode === "count" && s.small === "Any four of yours, then the black"],
  "c-04": ["who breaks", (s) => s.mode === "play" && s.title === "Who breaks?" && /nearest the foot/.test(s.small)],
  "c-05": ["this player breaks", (s) => s.title === "You break" && s.turn === "me"],
  "c-05b": ["the rival breaks", (s, r) => s.title === `${r} breaks` && s.turn === "them"],
  "c-06": ["this player's shot", (s) => s.title === "Your shot" && s.turn === "me" && s.controls && s.shot !== null && !s.above],
  "c-07": ["the cue drawn back", (s) => s.title === "Push to shoot" && s.controls],
  "c-08": ["their shot running, from above", (s) => s.turn === "me" && s.shot === null && !s.controls && s.title === "Your shot"],
  "c-09": ["in, and on again", (s) => s.title === "In. You go again"],
  "c-10": ["the rival's shot", (s, r) => s.title === `${r}’s shot` && s.shot === "on" && !s.controls],
  "c-11": ["the rival's shot, running", (s, r) => s.title === `${r}’s shot` && s.shot === null],
  "c-12": ["the rival pots one", (s, r) => s.title === `${r} pots one` && /They go again/.test(s.small)],
  "c-13": ["a foul of this player's: the rival places the white", (s, r) => s.title === `${r} places the white` && /^Your foul/.test(s.small)],
  "c-13b": ["a foul of the rival's: ball in hand", (s) => s.title === "Ball in hand" && /^Their foul/.test(s.small) && s.controls],
  "c-14": ["the last seconds to shoot, in red round the table", (s, r) => s.shot === "hot" && s.edge && /^(\d seconds?|Now!)$/.test(s.title) && s.small === `Shoot, or it’s ${r}’s turn`],
  "c-15": ["for the match, this player on the black", (s) => s.title === "For the match" && s.shot !== null && s.small === "Pot the black to win"],
  "c-16": ["for the match, the rival on the black", (s, r) => s.title === "For the match" && s.shot !== null && s.small === `${r} is on the black`],
  "c-17": ["a quiet rival", (s, r) => s.title === `${r}’s gone quiet` && /Quiet, \d+ s/.test(s.head)],
  "c-18": ["the rival is back", (s, r) => s.title === `${r}’s back`],
  "c-19": ["this phone's line drops", (s) => s.mode === "lost" && /You have \d+ second/.test(s.text)],
  "c-20": ["the last of the clock", (s) => /^\d+ seconds? left$/.test(s.title) && s.small === "Level. A pot puts you ahead"],
  "c-21": ["extra time", (s) => s.title === "Next lead wins" && /\+\d/.test(s.head)],
  "c-22": ["won", (s) => s.won === "yes" && /You win/.test(s.page)],
  "c-23": ["lost", (s, r) => s.won === "no" && s.page.includes(`${r} wins`)],
  "c-24": ["a draw", (s) => s.won === "draw" && /A draw/.test(s.page) && /Level on points when the time ran out/.test(s.page)],
  "c-26": ["they never came", (s, r) => s.result === "never" && s.page.includes(`${r} didn’t connect`)],
};
/** A state is looked at this long after it begins, ms: the camera has arrived, the cue is out. */
const SETTLE: Record<string, number> = { "c-06": 800, "c-10": 900, "c-05": 300, "c-13": 800, "c-22": 700, "c-23": 700, "c-24": 700, "c-15": 700, "c-16": 700 };

/** Text that is cut off or runs out of the screen. */
const spills = (page: Page): Promise<string[]> =>
  page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>(".rll-head *, [data-cueball-live] :is(h2,p,b,small,.cbl-title), .rll-page :is(h1,h3,p,span,b,button), .rll-replay :is(h1,small,p,span,button)")]
      .filter((n) => n.childElementCount === 0 && n.textContent?.trim())
      .filter((n) => {
        const b = n.getBoundingClientRect();
        return b.width > 0 && (n.scrollWidth > n.clientWidth + 1 || b.left < -1 || b.right > innerWidth + 1 || b.bottom > innerHeight + 1 || /…$/.test(n.textContent ?? "") || parseFloat(getComputedStyle(n).fontSize) < 10);
      })
      .map((n) => `${n.className || n.tagName}: ${n.textContent}`)
      .concat(
        [...document.querySelectorAll(".rll-side")].flatMap((side) => {
          const clock = document.querySelector(".cbl-clock")?.getBoundingClientRect();
          const row = side.querySelector(".cbl-row")?.getBoundingClientRect();
          return clock && row && row.right > clock.left + 1 && row.left < clock.right - 1 ? ["a row of balls touches the clock"] : [];
        }),
      ),
  );

const bench = await startCueBench();
const browser = await chromium.launch({ executablePath: CHROMIUM_PATHS.find((p) => p && existsSync(p)) });
if (shots) mkdirSync(shots, { recursive: true });
interface Plan {
  scene: CueScene;
  rival?: string;
  ids: string[];
  /** The page's clock runs this fast from a tick on. */
  warps?: [tick: number, k: number][];
  ms?: number;
}
/** One match at one size, until every state it is to show has been seen. */
async function match(size: Size, { scene, rival = "Marlowe", ids, warps = [], ms = 200_000 }: Plan, after?: (page: Page, at: string, cut: string[]) => Promise<void>): Promise<void> {
  const at = `${size.w} x ${size.h}`;
  const { page, context, errors } = await openCue(browser, bench.origin, scene, size, { rival });
  const cut: string[] = [];
  await page.evaluate(`(${WATCH})(${LOOK}, [${ids.map((id) => `["${id}", ${STATES[id]![1]}, ${SETTLE[id] ?? 0}]`).join()}], ${JSON.stringify(rival)}, ${JSON.stringify(warps)})`);
  const end = Date.now() + ms;
  let left = ids;
  let last = 0;
  while (left.length && Date.now() < end) {
    const held = await page.evaluate(() => (window as unknown as { __watch: Watcher }).__watch.held);
    if (held) {
      await page.waitForTimeout(120);
      if (shots) await page.screenshot({ path: `${shots}/${held}.png` });
      cut.push(...(await spills(page)));
      await page.evaluate(() => (window as unknown as { __watch: Watcher }).__watch.go());
    } else if (Date.now() - last > 900) {
      last = Date.now();
      cut.push(...(await spills(page)));
    } else await page.waitForTimeout(40);
    left = await page.evaluate(() => (window as unknown as { __watch: Watcher }).__watch.left);
  }
  const heights = await page.evaluate(() => (window as unknown as { __watch: Watcher }).__watch.heights);
  for (const id of ids) check(!left.includes(id), `${at}: ${STATES[id]![0]}${left.includes(id) ? ` (never seen; last: ${JSON.stringify(await page.evaluate(LOOK)).slice(0, 220)}; played ${await page.evaluate(() => (window as unknown as { __did: string[] }).__did.slice(-6).join(" / "))})` : ""}`);
  if (process.env["SAY_TIMES"]) console.log((await page.evaluate(() => (window as unknown as { __did: string[] }).__did)).join("\n"));
  if (left.length && shots) await page.screenshot({ path: `${shots}/last-${left[0]}.png` });
  if (heights.length) check(heights.join() === "52", `${at}: the header is 52 px high all through (${heights.join()})`);
  if (!left.length) await after?.(page, at, cut);
  check(cut.length === 0, `${at}: nothing is cut or spills (${[...new Set(cut)].slice(0, 3).join(" | ")})`);
  check(errors.length === 0, `${at}: no page error (${errors.slice(0, 2).join(" | ")})`);
  await context.close();
}

/** The result's numbers and the replay, once a match is over. */
async function again(page: Page, at: string, cut: string[]): Promise<void> {
  const result = await page.evaluate(() => ({ text: document.querySelector<HTMLElement>("[data-cueball-result]")!.innerText.replace(/\s+/g, " "), scores: (window as unknown as { __harness: { room: { results: { score: number }[] } } }).__harness.room.results.map((r) => r.score), beats: document.querySelectorAll("[data-cueball-result] [data-beat]").length }));
  check(result.scores.length === 2 && result.scores.every((s) => result.text.includes(String(s))) && result.beats > 3, `${at}: the result has the stored scores (${result.scores.join(" and ")}) and every shot (${result.beats})`);
  await page.getByRole("button", { name: "Watch the replay" }).click();
  const tick = () => page.evaluate(() => Number(document.querySelector<HTMLElement>("[data-cueball-replay]")?.dataset["tick"] ?? -1));
  await page.waitForTimeout(700);
  const t1 = await tick();
  await page.waitForTimeout(600);
  const t2 = await tick();
  check(t1 >= 0 && t2 > t1, `${at}: the replay plays (${t1}, ${t2})`);
  await page.getByRole("button", { name: "Pause" }).click();
  const head = await page.locator(".rll-replay-head").innerText();
  for (let i = 0; i < 4; i++) await page.getByRole("button", { name: "The next shot" }).click();
  await page.waitForTimeout(700);
  const t3 = await tick();
  const moment = await page.locator(".rll-moment").innerText();
  check(t3 > t2 && /^Shot \d/.test(moment), `${at}: it pauses and steps from shot to shot (${moment.replace(/\s+/g, " ")})`);
  if (shots) {
    await page.evaluate(() => { const r = document.querySelector<HTMLInputElement>(".rll-scrub input")!; Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(r, String(Number(r.max))); r.dispatchEvent(new Event("input", { bubbles: true })); });
    await page.getByRole("button", { name: "The shot before" }).click();
    await page.evaluate(() => { const r = document.querySelector<HTMLInputElement>(".rll-scrub input")!; Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(r, String(Number(r.value) + 70)); r.dispatchEvent(new Event("input", { bubbles: true })); });
    await page.waitForTimeout(1200);
    await page.screenshot({ path: `${shots}/c-25.png` });
  }
  await page.getByRole("button", { name: "From above" }).click();
  await page.waitForTimeout(300);
  check((await page.getByRole("button", { name: "From above" }).getAttribute("aria-pressed")) === "true" && (await page.locator(".rll-replay-head").innerText()) === head && (await page.locator(".rll-plate").count()) === 0, `${at}: and goes above the table, which has no ends to turn round`);
  cut.push(...(await spills(page)));
  await page.evaluate(() => (window as unknown as { __cueGo: (p: string) => void }).__cueGo("result"));
  await page.waitForTimeout(500);
  const stays = await page.locator("[data-cueball-replay]").count();
  await page.keyboard.press("Escape");
  await page.waitForTimeout(200);
  check(stays === 1 && (await page.locator("[data-cueball-replay]").count()) === 0, `${at}: it stays up over the room's next screen until it is closed`);
}

const win: Plan = { scene: { seed: 12, me: ["good", "pots"], them: ["good", "foul"], lag: [600, 300], rivalAfter: 2_500 }, ids: ["c-01", "c-03", "c-04", "c-05", "c-07", "c-08", "c-09", "c-13b", "c-15", "c-22"] };
const lose: Plan = { scene: { seed: 14, me: ["foul"], them: ["good", "foul", "pots"], lag: [300, 600] }, ids: ["c-05b", "c-12", "c-13", "c-16", "c-23"] };
const drop: Plan = { scene: { seed: 7, me: ["none"], them: ["good", "none"], lag: [300, 600], drops: [{ who: "them", tick: 1_950, forMs: 3_800 }, { who: "me", tick: 2_700, forMs: 5_500 }] }, ids: ["c-06", "c-10", "c-11", "c-14", "c-17", "c-18", "c-19"] };
const level: Plan = { scene: { seed: 7, me: ["none"], them: ["good", "none"], lag: [300, 600] }, ids: ["c-20", "c-24"], warps: [[300, 3]] };
const extra: Plan = { scene: { seed: 7, me: ["none"], them: ["good", "none"], lag: [300, 600], decider: true }, ids: ["c-21"], warps: [[300, 3], [8_640, 1]] };
const never: Plan = { scene: { seed: 7, me: [], them: [], rivalAfter: null }, ids: ["c-02", "c-26"] };

async function intro(size: Size): Promise<void> {
  const { page, context, errors } = await openCue(browser, bench.origin, { seed: 120, me: [], them: [], from: "intro" }, size);
  await page.waitForSelector(".round-intro-time, [data-round-intro], canvas", { timeout: 30_000 });
  await page.waitForTimeout(1_500);
  if (shots) await page.screenshot({ path: `${shots}/intro.png` });
  const text = (await page.evaluate(() => document.body.innerText)).replace(/\s+/g, " ");
  check(/Pot any four of yours, then the black\./.test(text) && /Strike first/.test(text) && /180 s|3 min|3:00/.test(text), `${size.w}: the intro is the live game's own (${text.slice(0, 160)})`);
  check(errors.length === 0, `${size.w}: and has no page error (${errors[0] ?? "none"})`);
  await context.close();
}

/** The TV's own screen on the same round. */
async function tv(scene: Omit<CueTvScene, "view" | "cards">, want: "quiet" | "result"): Promise<void> {
  const { origin, close } = await startBench("live-cueball-tv-harness.tsx");
  const live = liveCue(scene.seed);
  const iso = (t: number) => new Date(t).toISOString();
  const seats = ["Priya", "Sam"].map((name, i) => ({ id: `p${i + 1}`, duel_id: "d", player_slot: i + 1, display_name: name, user_id: `u${i + 1}`, public_id: `x${i + 1}`, status: "active", joined_at: iso(0), last_seen_at: iso(Date.now()), colour: i ? 10 : 27, icon: null, submitted_round: 0, ready_round: 0, intro_ready_round: 0 }));
  const built = buildTvView({ id: "d0000000-0000-4000-8000-000000000001", room_code: "ZK4P", status: "in_progress", current_round: 5, round_count: 6, phase: "puzzle", phase_started_at: iso(Date.now()), disbanded_at: null, round_order: Array(6).fill("pool"), puzzles_public: Array(6).fill(live), selected_categories: [] } as never, seats as never, [] as never, Date.now(), false);
  const card = (avatarId: string, colour: number) => ({ card: { avatarId, colour, gem: null, cardArt: "card-art.joulz-navy", frame: "frame.plain", nameColour: null, badges: [], title: "rookie" }, playerNumber: 42, tier: null });
  const full: CueTvScene = { ...scene, view: { ...built, standings: [{ slot: 1, name: "Priya", total: 503, position: 1 }, { slot: 2, name: "Sam", total: 481, position: 2 }], standingsThrough: 4 }, cards: { 1: card("flightpath", 27), 2: card("captain-joulz", 10) } as never };
  const context = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
  const errors: string[] = [];
  await context.addInitScript((s) => void ((window as unknown as { __cuetv: object }).__cuetv = { scene: s }), full as never);
  const page = await context.newPage();
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(`${origin}/safe-area.html`);
  const state = () => page.evaluate(() => {
    const q = (s: string) => document.querySelector(`[data-tv-layer]:not([data-tv-leaving]) ${s}`);
    const b = (window as unknown as { __cuetv: { tick: number; points: number[]; sent: string[] } }).__cuetv;
    return { tick: b.tick, points: b.points, sent: b.sent, match: !!q("[data-tv-versus]"), line: q("[data-tv-line]")?.textContent ?? "", clock: q("[data-tv-clock]")?.textContent ?? "", quiet: !!q("[data-quiet]"), label: q("[data-tv-versus]")?.getAttribute("aria-label") ?? "", result: q("[data-tv-versus-result]")?.textContent ?? "" };
  });
  const until = async (test: (s: Awaited<ReturnType<typeof state>>) => boolean, ms: number) => {
    const end = Date.now() + ms;
    let s = await state();
    while (!test(s) && Date.now() < end) {
      await page.waitForTimeout(60);
      s = await state();
    }
    return s;
  };
  const shot = async (name: string) => void (shots && (await page.screenshot({ path: `${shots}/${name}.png` })));
  if (want === "quiet") {
    const lag = await until((s) => s.match && /breaks/.test(s.line), 20_000);
    check(lag.match && lag.line.length > 8, `the TV shows who breaks (${lag.line})`);
    await shot("tv-lag");
    const quiet = await until((s) => s.quiet, 40_000);
    await shot("tv-quiet");
    check(quiet.quiet && /^Priya has \d+ seconds? to get back$/.test(quiet.line), `a player who goes quiet is greyed and counted (${quiet.line})`);
  } else {
    const on = await until((s) => s.match && /’s shot/.test(s.line), 30_000);
    check(on.match && /^\d:\d\d$/.test(on.clock), `the TV shows whose shot it is, with the clock (${on.line}, ${on.clock})`);
    await shot("tv-play");
    const black = await until((s) => /on the black/.test(s.line), 90_000);
    await page.waitForTimeout(600);
    await shot("tv-black");
    check(/on the black/.test(black.line), `and who is on the black (${black.line})`);
    const end = await until((s) => s.result !== "", 90_000);
    await page.waitForTimeout(900);
    await shot("tv-result");
    check(/wins/.test(end.result) && /Every shot, \w+ above and \w+ below/.test(end.result), `its result: ${end.result.replace(/\s+/g, " ").slice(0, 160)}`);
    check(end.sent.every((m) => m === "hello"), "the TV only ever said hello");
  }
  const out = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>("[data-tv-layer]:not([data-tv-leaving]) .tvv :is(.tvv-total, .tvv-name, .tvv-line, .tvv-title, .tvv-points, .tvv-key)")].filter((n) => { const r = n.getBoundingClientRect(); return r.width > 0 && (r.left < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1 || n.scrollWidth > n.clientWidth + 2); }).map((n) => n.textContent));
  check(out.length === 0, `nothing runs out of the TV (${out.join(" | ") || "all fits"})`);
  check(errors.length === 0, `no error on the TV's page (${errors[0] ?? "none"})`);
  await context.close();
  await close();
}

try {
  // Once, so what follows isn't timed against the first build of the page.
  await (await openCue(browser, bench.origin, { seed: 1, me: [], them: [], rivalAfter: null }, PHONE)).context.close();
  const size = process.argv.includes("--small") ? SMALL : PHONE;
  const jobs: [string, () => Promise<void>][] = shots
    ? [
        ["win", () => match(size, win, again)],
        ["lose", () => match(size, lose)],
        ["drop", () => match(size, drop)],
        ["level", () => match(size, level)],
        ["extra", () => match(size, extra)],
        ["never", () => match(size, never)],
        ["intro", () => intro(size)],
        ["tvquiet", () => tv({ seed: 5, think: 200, gone: 1_700 }, "quiet")],
        ["tv", () => tv({ seed: 5, think: 150 }, "result")],
      ]
    : [
        ["win", () => match(PHONE, win, again)],
        ["lose", () => match(SMALL, { ...lose, rival: LONG }, again)],
        ["tv", () => tv({ seed: 5, think: 90 }, "result")],
        ["drop", () => match(SMALL, { ...drop, rival: LONG })],
        ["never", () => match(PHONE, never)],
        ["extra", () => match(SMALL, { ...extra, rival: LONG })],
        ["tvquiet", () => tv({ seed: 5, think: 200, gone: 1_200 }, "quiet")],
        ["black", () => match(SMALL, { ...win, rival: LONG, ids: win.ids.filter((id) => id !== "c-22") })],
        ["never", () => match(SMALL, { ...never, rival: LONG })],
        ["intro", () => intro(PHONE)],
        ["intro", () => intro(SMALL)],
        ["level", () => match(PHONE, level)],
      ];
  const mine = partOf(jobs.filter(([name]) => !only || only.includes(name)), process.argv.slice(2));
  const next = async (): Promise<void> => {
    for (let job = mine.shift(); job; job = mine.shift()) {
      const from = Date.now();
      await job[1]();
      if (process.env["SAY_TIMES"]) console.log(job[0], `${Date.now() - from} ms`);
    }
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
