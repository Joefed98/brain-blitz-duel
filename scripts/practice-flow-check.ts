/**
 * Practice's flow round a game (the practice and countdown flow fixes, 24 Dec 2026), in the running app on two phones:
 * what is on screen frame by frame (scripts/round-flow/trace.ts) while the server's answers are held back.
 *
 *   start    Play (a 3D game): the loader stays until a full 3, 2, 1, about a second each, never the instructions or an empty screen; GO on the arena's first frame.
 *   calm     the same with Reduce Motion, with Battery saver, and in an installed app (its board is hidden while the phone settles).
 *   intro    the full intro: Ready starts at once, left alone it ends in the whole count; a first game opens straight on its board.
 *   stale    a deal that comes back after Back and another game changes nothing.
 *   loader   "Making a puzzle" offers Back and Try again, and both work.
 *   grade    a slow score is acknowledged at once, gives way to a result screen with a way out, then shows itself.
 *   back     the browser's Back leaves a finished game.
 *   offline  with nothing saved, Practice isn't promised and Play opens no loader.
 *   memory   round after round keeps no more elements or listeners than the second one did.
 *
 *   bun scripts/practice-flow-check.ts [--part=1/6] [--url=http://127.0.0.1:5301] [--only=start,stale] [--shots=<dir>] [--cpu=4]
 */
import { mkdirSync } from "node:fs";
import type { Browser, Page, Route } from "playwright";

import { hydrated, launch, openPhone, PHONES, type Phone, type PhoneOptions } from "./round-flow/session";
import { clearFlow, describe, flowFrames, printFlow, type FlowFrame } from "./round-flow/trace";
import { go, makeMove, newPhone, pick, toChoice } from "./round-flow/welcome";
import { startServer } from "./arcade-perf";

const arg = (n: string) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const only = arg("only")?.split(",");
const [part, parts] = (arg("part") ?? "1/1").split("/").map(Number) as [number, number];
const shots = arg("shots");
if (shots) mkdirSync(shots, { recursive: true });
/** Slows every scenario's page (the evidence runs); `start` always runs at both speeds. */
const cpuAll = Number(arg("cpu") ?? 1);
const failures: string[] = [];
let checks = 0;
const ok = (cond: boolean, msg: string, detail = "") => {
  checks++;
  if (!cond) failures.push(detail ? `${msg}\n${detail}` : msg);
};

const PAGE_GAME = "maze";
const OTHER_GAME = "snake";
const playButton = (game: string) => `[data-game-page-play="${game}"]`;
const RESULT = "[data-reveal-screen], [data-offline-result]";

/** Holds back the server functions whose name holds `fn` until the returned `release` is called (or lets them through at once after it). */
async function holdBack(page: Page, fn: string) {
  const held: Route[] = [];
  let open = false;
  await page.route("**/_serverFn/**", async (route) => {
    const id = route.request().url().split("_serverFn/")[1]?.split(/[?/]/)[0] ?? "";
    const name = Buffer.from(decodeURIComponent(id), "base64").toString();
    if (open || !name.includes(fn)) return route.fallback();
    held.push(route);
  });
  return {
    count: () => held.length,
    release: async () => {
      open = true;
      await Promise.all(held.splice(0).map((r) => r.continue().catch(() => undefined)));
    },
  };
}
const tap = (page: Page, sel: string) => page.evaluate((s) => document.querySelector<HTMLElement>(s)!.click(), sel);
/** The screen as the player has it at the moment that matters, for the evidence sheets. */
const shot = async (page: Page, tag: string, name: string) => {
  if (shots) await page.screenshot({ path: `${shots}/${tag.replace(/\s+/g, "-")}-${cpuAll}x-${name}.jpg`, type: "jpeg", quality: 80 });
};
const heading = (page: Page) => page.evaluate(() => document.body.innerText.replace(/\s+/g, " ").slice(0, 160));

let origin = "";
let browser: Browser;
async function phone(path: string, o: PhoneOptions): Promise<Phone> {
  const p = await openPhone(browser, `${origin}${path}`, o);
  // The app's wall clock can be moved on (a round's time runs out at once).
  return p;
}
const SKEW = () => {
  const real = Date.now.bind(Date);
  const w = window as unknown as { __skew: number };
  w.__skew = 0;
  Date.now = () => real() + w.__skew;
};
/** From the catalogue to the game's page by its tile, inside the app, so the browser's Back has the catalogue to go to. */
async function openTile(page: Page, game: string): Promise<void> {
  const tile = `[data-practice-game="${game}"] button, [data-personal-game="${game}"] button`;
  // Changed under Joe's rule of 24 Dec 2026 (the signed Games page, #894): the front shows moods and shelves, so a game that isn't on it is
  // opened from All, as a player would.
  await page.waitForSelector(`[data-games-all], [data-games-view='all'], ${tile}`, { state: "attached", timeout: 30_000 });
  if (!(await page.$(tile))) {
    // The page remembers its view: after Back it may already be on All.
    if (!(await page.$("[data-games-view='all']"))) {
      await hydrated(page, "[data-games-all]");
      await tap(page, "[data-games-all]");
    }
    await page.waitForSelector("[data-games-view='all'] [data-practice-game]", { state: "attached", timeout: 30_000 });
    if (!(await page.$(tile))) await tap(page, "[data-games-side-option]:not([aria-pressed='true'], [aria-selected='true'], [aria-checked='true'])");
  }
  await page.waitForSelector(tile, { state: "attached", timeout: 30_000 });
  await hydrated(page, tile);
  await tap(page, tile);
  await hydrated(page, playButton(game));
}
async function gamePage(game: string, o: PhoneOptions): Promise<Phone> {
  const p = await phone("/terms", o);
  await p.context.addInitScript(SKEW);
  await p.page.goto(`${origin}/practice`, { waitUntil: "load", timeout: 120_000 });
  await openTile(p.page, game);
  if (cpuAll > 1) await p.slow(cpuAll);
  return p;
}
/** Starts the game on its page and waits for the play screen to take taps. */
async function play(page: Page, game: string): Promise<void> {
  await tap(page, playButton(game));
  await page.waitForFunction(() => (window as never as { __flow: { frames: FlowFrame[] } }).__flow.frames.at(-1)?.takesInput === true, undefined, { timeout: 60_000 });
}
/** To the result screen, tapping on through the game's own finish and performance box where it has one. */
const toReveal = (page: Page) =>
  page.waitForFunction(
    () => {
      if (document.querySelector("[data-reveal-screen]")) return true;
      document.querySelector<HTMLElement>("[data-round-end-box] button:not([disabled])")?.click();
      return false;
    },
    undefined,
    { timeout: 30_000, polling: 100 },
  );
const timeUp = (page: Page) => page.evaluate(() => void ((window as unknown as { __skew: number }).__skew += 3_600_000));

/* ------------------------------------------------------------------ the scenarios */

function startFrames(frames: FlowFrame[], what: string, o: { word?: boolean; intro?: boolean; slowed?: boolean } = {}): void {
  const minDigit = 700;
  /** A number stuck while something heavy is built behind it (a 3D board) is as wrong as one skipped; a slowed CPU is only judged on the first. */
  const maxDigit = 1800;
  const dump = printFlow(frames);
  const span = (i: number) => (frames[i + 1]?.at ?? frames[i]!.at) - frames[i]!.at;
  ok(frames.some((f) => f.instructions) === Boolean(o.intro), o.intro ? `${what}: the full intro opens first` : `${what}: the instructions never show on a quick start`, dump);
  const from = frames.findIndex((f) => f.loader);
  const end = frames.findIndex((f) => f.takesInput);
  ok(from >= 0 && end > from, `${what}: the loader, then a round that takes taps`, dump);
  if (from < 0 || end < from) return;
  const empty = frames.slice(from, end).filter((f) => describe({ ...f, held: false }) === "(nothing)" || (f.play && !f.drawn));
  ok(empty.length === 0, `${what}: something is always on screen between Play and the game`, dump);
  const shown = new Map<string, number>();
  /** The last number's picture held over an arena still being drawn (startGate.ts) is the wait for the round, not the count. */
  const counting = new Map<string, number>();
  const order: string[] = [];
  for (let i = from; i < end; i++) {
    const d = frames[i]!.digit;
    if (!d) continue;
    shown.set(d, (shown.get(d) ?? 0) + span(i));
    if (!frames[i]!.held) counting.set(d, (counting.get(d) ?? 0) + span(i));
    if (order.at(-1) !== d) order.push(d);
  }
  ok(order.join() === "3,2,1", `${what}: 3, 2, 1 in order (${order.join(", ") || "none"})`, dump);
  for (const [d, ms] of shown) ok(ms >= minDigit, `${what}: ${d} is on screen long enough to read (${ms} ms)`, dump);
  if (!o.slowed) for (const [d, ms] of counting) ok(ms <= maxDigit, `${what}: ${d} doesn't stick (${ms} ms)`, dump);
  // Battery saver has no GO! word: the arena itself is the start.
  if (o.word === false) return ok(!frames.slice(0, end).some((f) => f.play && !f.drawn), `${what}: the round opens on a drawn arena`, dump);
  const go = frames.findIndex((f) => f.go);
  ok(go >= 0 && frames[go]!.takesInput && frames[go]!.drawn, `${what}: GO comes on a drawn arena that takes taps (${go < 0 ? "no GO" : describe(frames[go]!)})`, dump);
}

const scenarios: Record<string, (o: PhoneOptions, tag: string) => Promise<void>> = {
  async start(o, tag) {
    for (const cpu of [1, 4]) {
      const p = await phone("/practice?page=flip", o);
      await hydrated(p.page, playButton("flip"));
      await p.page.waitForTimeout(800);
      await p.slow(cpu);
      await clearFlow(p.page);
      await play(p.page, "flip");
      await p.page.waitForTimeout(2_000);
      const frames = await flowFrames(p.page);
      startFrames(frames, `${tag} CPU ${cpu}x`, { slowed: cpu > 1 });
      // A 3D scene is built before GO, never in the round's first seconds (the sim would run through them unseen).
      const go = frames.findIndex((f) => f.go);
      const stuck = Math.max(...frames.slice(go).map((f) => f.stuck));
      console.log(`  ${tag} CPU ${cpu}x: longest wait for a frame from GO on ${stuck} ms`);
      if (cpu === 1) ok(go >= 0 && stuck <= 500, `${tag} CPU ${cpu}x: the game keeps moving from GO on (stuck for ${stuck} ms)`, printFlow(frames));
      await p.context.close();
    }
  },
  /** The same promise in the calm modes, and in an installed app. */
  async calm(o, tag) {
    const modes: [string, string, PhoneOptions][] = [
      ["Reduce Motion", "chain", { reducedMotion: true }],
      ["Battery saver", "chain", { batterySaver: true }],
      ["installed app", PAGE_GAME, { installed: true }],
    ];
    for (const [what, game, mode] of modes) {
      const p = await phone(`/practice?page=${game}`, { ...o, ...mode });
      await hydrated(p.page, playButton(game));
      await p.page.waitForTimeout(500);
      await clearFlow(p.page);
      await play(p.page, game);
      await p.page.waitForTimeout(300);
      startFrames(await flowFrames(p.page), `${tag} ${what}`, { word: !mode.batterySaver });
      await p.context.close();
    }
  },
  async intro(o, tag) {
    const playing = (page: Page) => page.waitForFunction(() => (window as never as { __flow: { frames: FlowFrame[] } }).__flow.frames.at(-1)?.takesInput === true, undefined, { timeout: 90_000 });
    // Ready starts the round at once, as it always has in Practice: no count, and nothing empty on the way.
    const ready = async () => {
      const p = await phone("/practice?game=chain", o);
      const button = () => [...document.querySelectorAll<HTMLButtonElement>(".round-intro button")].find((b) => b.textContent?.trim() === "Ready" && !b.disabled);
      await p.page.waitForFunction(`!document.querySelector("[data-start-hold]") && Boolean((${button.toString()})())`, undefined, { timeout: 60_000 });
      await p.page.waitForTimeout(600);
      await p.page.evaluate(`(${button.toString()})().click()`);
      await playing(p.page);
      await p.page.waitForTimeout(300);
      const seen = await flowFrames(p.page);
      const dump = printFlow(seen);
      const from = seen.findIndex((x) => x.instructions);
      ok(from >= 0 && !seen.some((x) => x.digit || x.go), `${tag}: Ready starts the round with no part of a count`, dump);
      ok(!seen.slice(Math.max(0, from)).some((x) => describe({ ...x, held: false }) === "(nothing)" || (x.play && !x.drawn)), `${tag}: Ready goes from the intro to a drawn board with nothing between`, dump);
      await p.context.close();
    };
    // Left alone, the intro ends in the whole count and GO.
    const left = async () => {
      const p = await phone("/practice?game=chain", o);
      await playing(p.page);
      await p.page.waitForTimeout(300);
      startFrames(await flowFrames(p.page), `${tag} full intro left to run out`, { intro: true });
      await p.context.close();
    };
    await ready();
    await left();
    // A brand new phone's first game (the welcome, docs/welcome.md): its lesson's Go is all that starts it.
    const f = await newPhone(browser, { width: o.width, height: o.height, reducedMotion: Boolean(o.reducedMotion) });
    await toChoice(f, origin);
    await pick(f, "puzzle");
    await makeMove(f, "puzzle");
    await go(f);
    await f.waitForFunction(() => (window as never as { __flow: { frames: FlowFrame[] } }).__flow.frames.at(-1)?.takesInput === true, undefined, { timeout: 60_000 });
    const frames = await flowFrames(f);
    ok(!frames.some((x) => x.instructions || x.digit) && frames.at(-1)!.drawn, `${tag}: a phone's first game opens straight on its board`, printFlow(frames));
    await f.context().close();
  },
  async stale(o, tag) {
    const p = await gamePage(PAGE_GAME, o);
    const deal = await holdBack(p.page, "practiceGenerateFn");
    await tap(p.page, playButton(PAGE_GAME));
    await p.page.waitForFunction(() => /Making a puzzle/.test(document.body.innerText));
    await p.page.goBack();
    await p.page.waitForFunction(() => !/Making a puzzle/.test(document.body.innerText));
    await openTile(p.page, OTHER_GAME);
    await tap(p.page, playButton(OTHER_GAME));
    await p.page.waitForFunction(() => /Making a puzzle/.test(document.body.innerText));
    await p.page.waitForTimeout(200);
    ok(deal.count() === 2, `${tag}: both deals are held back (${deal.count()})`);
    await clearFlow(p.page);
    await deal.release();
    await p.page.waitForFunction(() => document.querySelector("[data-game-stage]") !== null, undefined, { timeout: 30_000 });
    const type = await p.page.evaluate(() => document.querySelector("[data-game-stage]")?.closest("[data-particle-shape]")?.textContent ?? "");
    await shot(p.page, tag, "late-deal-let-go");
    const frames = await flowFrames(p.page);
    const names = await p.page.evaluate(() => document.title + " " + document.body.innerText);
    ok(!/Labyrinth/.test(type + names), `${tag}: the cancelled game never takes the other one's screen (${(await heading(p.page)).slice(0, 80)})`, printFlow(frames));
    await p.context.close();
  },
  async loader(o, tag) {
    const p = await gamePage(PAGE_GAME, o);
    const deal = await holdBack(p.page, "practiceGenerateFn");
    await tap(p.page, playButton(PAGE_GAME));
    const out = await p.page.waitForSelector("[data-making-back]", { timeout: 6_000 }).then(() => true, () => false);
    await shot(p.page, tag, "deal-late-6s");
    ok(out && (await p.page.locator("[data-making-retry]").isVisible()), `${tag}: a slow deal offers Back and Try again within 6 s`);
    if (out) {
      const boxes = await p.page.evaluate(() => [...document.querySelectorAll("[data-making-back], [data-making-retry]")].map((b) => b.getBoundingClientRect()).map((b) => b.height >= 44 && b.left >= 0 && b.right <= innerWidth && b.bottom <= innerHeight));
      ok(boxes.length === 2 && boxes.every(Boolean), `${tag}: both are full-size and on screen`);
      await tap(p.page, "[data-making-retry]");
      await p.page.waitForTimeout(300);
      ok(deal.count() === 2 && /Making a puzzle/.test(await heading(p.page)), `${tag}: Try again asks for a new deal`);
      await p.page.waitForSelector("[data-making-back]", { timeout: 6_000 });
      await tap(p.page, "[data-making-back]");
      ok(await p.page.waitForSelector(playButton(PAGE_GAME), { timeout: 3_000 }).then(() => true, () => false), `${tag}: Back returns to the game's page`);
      await deal.release();
      await p.page.waitForTimeout(1_200);
      ok((await p.page.locator(".round-intro, [data-game-stage]").count()) === 0, `${tag}: a deal that comes after Back opens nothing`);
    }
    await p.context.close();
  },
  async grade(o, tag) {
    for (const game of [PAGE_GAME, "hover"]) {
      const p = await gamePage(game, o);
      const grade = await holdBack(p.page, "practiceGradeFn");
      await play(p.page, game);
      await p.page.waitForTimeout(500);
      const at = Date.now();
      await timeUp(p.page);
      const told = await p.page.waitForSelector('[data-practice-scoring], [data-round-end-box], [data-offline-result]', { timeout: 6_000 }).then(() => Date.now() - at, () => null);
      await shot(p.page, `${tag} ${game}`, "score-late-told");
      ok(told !== null, `${tag} ${game}: the finished board says its score is being checked (${told} ms)`);
      // A game with its own finish shows its box first: its button is the way on.
      const moveOn = await p.page
        .waitForFunction(
          () => {
            if (document.querySelector("[data-offline-result]")) return true;
            const next = document.querySelector<HTMLButtonElement>("[data-round-end-box] button:not([disabled])");
            next?.click();
            return false;
          },
          undefined,
          { timeout: 14_000, polling: 200 },
        )
        .then(() => Date.now() - at, () => null);
      await shot(p.page, `${tag} ${game}`, "score-late-result");
      ok(moveOn !== null, `${tag} ${game}: a score that is late gives way to a result screen (${moveOn} ms)`);
      if (moveOn !== null) {
        const text = await p.page.locator("[data-offline-result]").innerText();
        ok(/Still checking your score/.test(text) && !/back online/.test(text) && /Play again/.test(text), `${tag} ${game}: it says the score is still being checked, with a way on`, text);
      }
      await grade.release();
      ok(await p.page.waitForSelector("[data-reveal-screen]", { timeout: 15_000 }).then(() => true, () => false), `${tag} ${game}: the reveal follows as soon as the score is in`);
      await p.context.close();
    }
    // Gone before the score is in: it changes nothing on the next screen.
    const p = await gamePage(PAGE_GAME, o);
    const grade = await holdBack(p.page, "practiceGradeFn");
    await play(p.page, PAGE_GAME);
    await timeUp(p.page);
    await p.page.waitForTimeout(700);
    await p.page.goBack();
    await p.page.waitForFunction(() => !document.querySelector("[data-game-stage]"), undefined, { timeout: 5_000 });
    await grade.release();
    await p.page.waitForTimeout(1_500);
    ok((await p.page.locator(RESULT).count()) === 0, `${tag}: a score that comes after Back opens nothing`);
    await p.context.close();
  },
  async back(o, tag) {
    const p = await gamePage(PAGE_GAME, o);
    await play(p.page, PAGE_GAME);
    await timeUp(p.page);
    await toReveal(p.page);
    ok(!/First go/.test(await heading(p.page)), `${tag}: "First go" is never said of a player whose past isn't known`, await heading(p.page));
    await shot(p.page, tag, "reveal");
    const url = p.page.url();
    await p.page.goBack();
    await p.page.waitForFunction((u) => location.href !== u, url);
    const gone = await p.page.waitForFunction(() => !document.querySelector("[data-reveal-screen]"), undefined, { timeout: 3_000 }).then(() => true, () => false);
    await shot(p.page, tag, "after-browser-back");
    ok(gone, `${tag}: the browser's Back takes the finished game away with its address`, `${url} -> ${p.page.url()}`);
    await p.context.close();
  },
  async offline(o, tag) {
    const p = await gamePage(PAGE_GAME, o);
    await p.page.waitForTimeout(500);
    await p.context.setOffline(true);
    await p.page.locator("[data-offline-banner]").waitFor({ timeout: 10_000 });
    await p.page.waitForTimeout(500);
    await p.page.locator("[data-offline-banner][data-known]").waitFor({ timeout: 10_000 }).catch(() => undefined);
    const banner = await p.page.locator("[data-offline-banner]").innerText();
    const line = await p.page.evaluate(() => document.querySelector("[data-offline-banner] > span")!.getBoundingClientRect().height);
    ok(line < 24, `${tag}: the banner is one line (${line} px)`);
    ok(/You’re offline/.test(banner) && !/Practice still works/.test(banner), `${tag}: with nothing saved the banner doesn't promise Practice`, banner);
    await shot(p.page, tag, "banner");
    await clearFlow(p.page);
    await tap(p.page, playButton(PAGE_GAME));
    await p.page.waitForTimeout(700);
    const frames = await flowFrames(p.page);
    await shot(p.page, tag, "after-play");
    ok(!frames.some((f) => f.loader), `${tag}: Play opens no loader for a deal that can't come`, printFlow(frames));
    ok(/saved for offline play yet/.test(await p.page.evaluate(() => document.body.innerText)), `${tag}: …and says why`);
    await p.context.close();
    const rooms = await phone("/rooms", o);
    await hydrated(rooms.page, "button");
    await rooms.page.waitForTimeout(500);
    await rooms.context.setOffline(true);
    await rooms.page.waitForFunction(() => /No Practice games are saved/.test(document.querySelector("[data-offline-state]")?.textContent ?? ""), undefined, { timeout: 10_000 }).catch(() => undefined);
    const said = await rooms.page.evaluate(() => document.querySelector("[data-offline-state]")?.textContent ?? "");
    ok(/need a connection/.test(said) && /No Practice games are saved/.test(said) && !/still work/.test(said), `${tag}: an online-only screen doesn't promise it either`, said);
    await shot(rooms.page, tag, "rooms");
    await rooms.context.close();
  },
  async memory(o, tag) {
    if (o.width !== PHONES[0].width) return;
    // No element handle is kept by this script: one would hold the screen it came from, and count as a leak.
    const p = await gamePage(PAGE_GAME, o);
    await p.page.evaluate(() => void ((window as never as { __flow: { stop: boolean } }).__flow.stop = true));
    await p.cdp.send("Performance.enable");
    await p.cdp.send("HeapProfiler.enable");
    const counts: { nodes: number; listeners: number }[] = [];
    for (let round = 1; round <= 6; round++) {
      await p.page.evaluate((sel) => ([...document.querySelectorAll("button")].find((b) => b.textContent?.trim() === "Play again") ?? document.querySelector<HTMLElement>(sel)!).click(), playButton(PAGE_GAME));
      await p.page.waitForFunction(() => document.querySelector(".round-intro") !== null, undefined, { timeout: 30_000 });
      await p.page.waitForFunction(() => document.querySelector("[data-game-stage]") !== null && !document.querySelector("[data-start-hold], .round-intro"), undefined, { timeout: 30_000 });
      await p.page.waitForTimeout(300);
      await timeUp(p.page);
      await toReveal(p.page);
      await p.page.waitForTimeout(1_500);
      for (let i = 0; i < 3; i++) await p.cdp.send("HeapProfiler.collectGarbage");
      const { metrics } = await p.cdp.send("Performance.getMetrics");
      const read = (name: string) => metrics.find((m) => m.name === name)?.value ?? 0;
      counts.push({ nodes: read("Nodes"), listeners: read("JSEventListeners") });
    }
    // Deals differ in size, so a little either way; a kept screen is hundreds an extra round.
    const [from, to] = [counts[1]!, counts.at(-1)!];
    ok(to.nodes - from.nodes < 150 && to.listeners - from.listeners < 10, `${tag}: four more rounds keep nothing (nodes ${counts.map((c) => c.nodes).join(", ")}; listeners ${counts.map((c) => c.listeners).join(", ")})`);
    await p.context.close();
  },
};

/** The games each scenario opens (warmed before it, and no others: Practice's page alone takes the dev server near 4 GB). */
const GAMES: Record<string, string[]> = { start: ["flip"], calm: ["chain", PAGE_GAME], intro: ["chain", "numhunt"], stale: [PAGE_GAME, OTHER_GAME], grade: [PAGE_GAME, "hover"] };
/** In the order that keeps the parts (every n-th) even; every scenario is here once. In sixths since 2 Jan 2027: "intro" and "memory" each have a
 *  part to themselves. */
const ORDER = ["start", "grade", "calm", "intro", "memory", "stale", "offline", "loader", "back"];
ok(ORDER.length === Object.keys(scenarios).length && ORDER.every((n) => scenarios[n]), "every scenario is in a part");
const chosen = ORDER.filter((name, i) => (only ? only.includes(name) : i % parts === part - 1)).map((name) => [name, scenarios[name]!] as const);
const server = await startServer(arg("url"), 5317, 6144);
origin = server.origin;
browser = await launch();
try {
  // The dev server compiles each game's screens on first use: once here, so no phone waits for that.
  if (server.proc) for (const game of new Set(chosen.flatMap(([name]) => GAMES[name] ?? [PAGE_GAME]))) {
    const p = await phone(`/practice?page=${game}`, PHONES[0]);
    await hydrated(p.page, playButton(game));
    await play(p.page, game).catch(() => undefined);
    await p.context.close();
  }
  for (const [name, run] of chosen) {
    const from = Date.now();
    // The frame-by-frame ones have the machine to itself.
    const jobs = PHONES.map((o) => () => run(o, `${name} ${o.width}x${o.height}`).catch((e: Error) => ok(false, `${name} ${o.width}x${o.height}: ${e.message.split("\n").slice(0, 3).join(" ")}`)));
    if (["start", "calm", "intro"].includes(name)) for (const job of jobs) await job();
    else await Promise.all(jobs.map((job) => job()));
    console.log(`  ${name}: ${Math.round((Date.now() - from) / 1000)} s`);
  }
} finally {
  await browser.close();
  if (server.proc) {
    ok(server.proc.exitCode === null && server.proc.signalCode === null, `the dev server lasted the check (exit ${server.proc.exitCode}, ${server.proc.signalCode})`);
    if (server.proc.pid) try { process.kill(-server.proc.pid); } catch { /* gone */ }
  }
}
console.log(`practice-flow-check: ${checks - failures.length} passed, ${failures.length} failed`);
for (const f of failures) console.log(`  FAIL ${f}`);
process.exit(failures.length ? 1 : 0);
