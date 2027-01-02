/**
 * live-race-screen-check (docs/live/races.md): a live race on the phones and on the room's TV, in Chromium, with the live server
 * in the page and everybody playing a recorded run.
 *
 *  lists    Every list that names a race names the same eight; in the repo all are off; a build asked for some gets those and no others;
 *           the TV is told of a race while it is run and at its results, and never in a rated room, nor of a last round nobody may see.
 *  <game>   Each game at 390 x 844 with three racers: the grid, the race on the game's own stage, a 52 px header, nobody's copy differs.
 *  small    Sixteen at 375 x 667: everybody on the grid and on the line, nothing cut.
 *  drop     This phone cut off: it says so, claims no place, and comes back into the race where it is.
 *  finish   A whole race to the line, its finish, looking on, the result and the replay.
 *  again    A phone opened at the result: it asks the app for the race. Without one it still says its own place.
 *  tv       Sixteen on the TV, its own line dropping; then the result. It only ever says hello. No ticket: its usual screen.
 *
 *   bun scripts/live-race-screen-check.ts [item …] [--part=k/n]
 */
import { existsSync, readFileSync } from "node:fs";
import { chromium, type Page } from "playwright";
import { LIVE_RACES_ON } from "../src/config/liveRacesConfig";
import { puzzleDurationMs } from "../src/lib/duel/registry";
import { LIVE_GAME_NAME } from "../src/lib/live/match/dealing";
import { LIVE_STAGES } from "../src/lib/live/match/gate";
import { LIVE_RESULTS, LIVE_SCREENS, LIVE_STILLS, RACE_STILLS, RACE_TYPES } from "../src/lib/live/match/screens";
import { LIVE_WORDS } from "../src/lib/live/match/words";
import { RACE_LOOKS } from "../src/lib/live/games/race/looks";
import type { RaceExtra } from "../src/lib/live/games/race/app.server";
import { checker, same } from "./live-field-prove";
import { liveRacePuzzle, openRace, openRaceTv, paceTo, raceTvView, slowClock, startRaceBench, startRaceTvBench, type RaceShot } from "./live-race-bench";
import { NEWEST, raceFixture, raceRecordOf, raceRowsOf } from "./live-race-kit";
import { RACE_SWITCHES, racesAsked, racesSource } from "./live-races/plugin";
import { TEST_SWITCHES } from "./test-address/config";
import { CHROMIUM_PATHS, partOf } from "./theme-screens";

const check = checker("live-race-screen-check");
const PHONE = { w: 390, h: 844 };
const SMALL = { w: 375, h: 667 };
const SIXTEEN = [5, 0, 1, 2, 3, 4, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15];
/** Half speed: a machine with no graphics card then draws about as often a tick as a phone does. */
const SLOW = 2;

interface Now {
  tick: number;
  desyncs: number;
  asked: number;
  mode: string | undefined;
  eye: number;
  head: string;
  headH: number;
  place: string | null;
  dots: number;
  stage: { w: number; h: number } | null;
  text: string;
}
const read = (page: Page): Promise<Now> =>
  page.evaluate(() => {
    const r = (window as unknown as { __race: { tick: number; desyncs: number; asked: number } }).__race;
    const live = document.querySelector<HTMLElement>("[data-live-race]"), head = document.querySelector<HTMLElement>(".rcl-head"), canvas = live?.querySelector("canvas")?.getBoundingClientRect();
    const words = (n: HTMLElement | null | undefined) => (n?.innerText ?? "").replace(/\s+/g, " ").trim();
    return { tick: r.tick, desyncs: r.desyncs, asked: r.asked, mode: live?.dataset["liveRace"], eye: Number(live?.dataset["eye"]), head: words(head), headH: head?.getBoundingClientRect().height ?? 0, place: head?.querySelector(".rcl-place")?.getAttribute("aria-label") ?? null, dots: head?.querySelectorAll(".rcl-line i").length ?? 0, stage: canvas ? { w: canvas.width, h: canvas.height } : null, text: words(document.body) };
  });
/** Words that are cut, run out of the screen, or are smaller than `least`. */
const spills = (page: Page, where: string, least: number): Promise<string[]> =>
  page.evaluate(
    ([at, px]) =>
      [...document.querySelectorAll<HTMLElement>(at as string)]
        .filter((n) => n.childElementCount === 0 && n.textContent?.trim() && !n.closest(".sr-only"))
        .filter((n) => {
          const b = n.getBoundingClientRect(), css = getComputedStyle(n);
          return b.width > 0 && ((css.display !== "inline" && n.scrollWidth > n.clientWidth + 1) || b.left < -1 || b.right > innerWidth + 1 || b.bottom > innerHeight + 1 || /…$/.test(n.textContent ?? "") || parseFloat(css.fontSize) < (px as number));
        })
        .map((n) => `${n.className || n.tagName}: ${n.textContent} (${getComputedStyle(n).fontSize})`),
    [where, least] as const,
  );
const PHONE_WORDS = ".rcl-head *, [data-live-race] *, [data-race-result] *, .rll-replay *";
const until = (page: Page, cond: string, ms = 60_000) => page.waitForFunction(cond, null, { timeout: ms, polling: 50 }).then(() => true, () => false);
/** Watches the rivals' names on the game's own pictures: each in one place a frame (a picture may be painted again for its foot: retroFoot.renderer.ts), whole, and clear of the other. */
const NAMES_WATCHED = `(() => {
  const was = CanvasRenderingContext2D.prototype.fillText, out = (window.__names = { seen: 0, bad: [] });
  let frame = -1, drawn = [];
  CanvasRenderingContext2D.prototype.fillText = function (text, x, y, ...more) {
    was.call(this, text, x, y, ...more);
    if (!/^(Marlowe|Ines)/.test(text) || !this.canvas.isConnected) return;
    const at = document.timeline.currentTime, box = this.canvas.getBoundingClientRect(), m = this.getTransform(), k = box.width / this.canvas.width, t = this.measureText(text);
    if (at !== frame) [frame, drawn] = [at, []];
    const half = (t.width * m.a * k) / 2, cx = box.left + (m.a * x + m.e) * k, cy = box.top + (m.d * y + m.f) * k, tall = (11 / 2);
    const one = { text, x0: cx - half, x1: cx + half, y0: cy - tall, y1: cy + tall };
    out.seen++;
    const say = (why) => out.bad.length < 20 && out.bad.push(why + ": " + [text, ...[cx, cy, half * 2].map(Math.round)].join(" "));
    if (one.x0 < -1 || one.x1 > innerWidth + 1 || one.y0 < box.top - 1 || one.y1 > innerHeight + 1) say("cut");
    for (const d of drawn) if (d.text === text) { if (Math.abs(d.x0 - one.x0) > 2 || Math.abs(d.y0 - one.y0) > 2) say("twice"); } else if (d.x0 < one.x1 && one.x0 < d.x1 && d.y0 < one.y1 && one.y0 < d.y1) say("over " + d.text);
    drawn.push(one);
  };
})()`;
const LIVE = "document.querySelector('[data-live-race]')?.dataset.liveRace";

const browsing = async (run: (open: (shot: RaceShot, size?: typeof PHONE, slow?: number) => ReturnType<typeof openRace>) => Promise<void>): Promise<void> => {
  const bench = await startRaceBench();
  const browser = await chromium.launch({ executablePath: CHROMIUM_PATHS.find((p) => p && existsSync(p)) });
  try {
    await run((shot, size = PHONE, slow = SLOW) => openRace(browser, bench.origin, { arrive: shot.who.map((_, i) => 1_200 + i * 30), ...shot }, size, slowClock(slow)));
  } finally {
    await browser.close();
    await bench.close();
  }
};

function lists(): void {
  const names = NEWEST.map((r) => `${r.id}@${r.rev}`);
  const types = NEWEST.map((r) => r.type);
  check(same(Object.keys(RACE_TYPES), names) && same(Object.values(RACE_TYPES), types) && names.every((n) => LIVE_GAME_NAME.test(n)), "the phone's races are the live server's, by the same names");
  check(names.every((n) => n in LIVE_WORDS && n in RACE_STILLS && n in LIVE_RESULTS && !(n in LIVE_STILLS)) && types.every((t) => t in RACE_LOOKS), "each has its words, its picture, its result and its look");
  check(NEWEST.every((r) => LIVE_WORDS[`${r.id}@${r.rev}`]!.seconds === puzzleDurationMs(raceFixture(r.type).puzzle) / 1000 - 3), "the intro says as many seconds as the ordinary round's");
  check(!LIVE_RACES_ON.length && !names.some((n) => LIVE_STAGES.includes(n) || n in LIVE_SCREENS), "all are off in the repo: no phone says it can, and none is dealt");
  const file = "src/config/liveRacesConfig.ts";
  const text = readFileSync(file, "utf8");
  const on = (races: string[]) => [...racesSource(file, text, races).matchAll(/^export const (\w+): boolean = true;$/gm)].map((m) => m[1]);
  const all = racesAsked("all")!;
  check(all.length === NEWEST.length && same(on(all), Object.values(RACE_SWITCHES)) && same(on(racesAsked(" Hover, orbit,hover ")!), ["LIVE_RACE_HOVER_ENABLED", "LIVE_RACE_ORBIT_ENABLED"]), "a build gets the races it asks for and no others");
  check(racesAsked(undefined) === null && racesAsked(" ") === null && [() => racesAsked("hover,hoover"), () => racesSource(file, "", ["hover"])].every((f) => { try { f(); return false; } catch { return true; } }), "nothing asked, nothing on; a name it doesn't know, or a switch that has moved, stops the build");
  check(same([...TEST_SWITCHES[file]!], Object.values(RACE_SWITCHES)), "the test address has all of them");

  const fixture = raceFixture("hover");
  const live = liveRacePuzzle(fixture, 3);
  const told = (over: object = {}, match = false, puzzle = live) => raceTvView(puzzle, ["A", "B", "C"], over, match).race;
  check(told()?.game === "hoverlive" && told({ phase: "result" })?.rev === 1 && same(told()!.puzzle, live), "the TV is told of a race while it is run and at its results, with the course");
  check(["starting", "round_title", "intro", "reveal", "standings", "winner_reveal"].every((phase) => !told({ phase })) && !told({ status: "finished" }) && !told({}, false, fixture.puzzle), "and at no other time, nor of an ordinary round");
  check(!told({}, true) && !told({ current_round: 6 }) && !told({ current_round: 6, phase: "result" }), "nor in a rated or tournament room, nor of a last round nobody may see yet");
}

const stage = (type: string) => () =>
  browsing(async (open) => {
    const solo = NEWEST.find((r) => r.type === type)!;
    const { page, errors } = await open({ type, who: [1, 0, 3] });
    check(await until(page, `["count","race"].includes(${LIVE})`), `${type}: the grid fills and the count starts`);
    await page.evaluate(NAMES_WATCHED);
    const grid = await read(page);
    check(grid.mode !== "count" || ["You", "Marlowe", "Ines"].every((n) => grid.text.includes(n)), `${type}: everybody is on the grid (${grid.text.slice(0, 120)})`);
    if (type === "orbit") check((await page.locator("[data-orbit-checkpoint-hold]").count()) === 0, "orbit: no SET CHECKPOINT on the grid, which the game no longer has");
    await paceTo(page, "__race", solo.go + 200, SLOW, SLOW, 100_000);
    const at = await read(page);
    check(at.mode === "race" && at.headH === 52 && at.dots === 3, `${type}: racing under a 52 px header, everybody on the line (${JSON.stringify({ ...at, text: "" })})`);
    check(!!at.place && /^[123](st|nd|rd) of 3$/.test(at.place) && /Marlowe|Ines/.test(at.head), `${type}: a place and who is next to it (${at.place}: ${at.head})`);
    check(!!at.stage && at.stage.w >= 300 && at.stage.h >= 500, `${type}: the game's own stage fills the rest (${JSON.stringify(at.stage)})`);
    check(at.desyncs === 0 && !errors.length, `${type}: no copy differs, no page error (${at.desyncs}; ${errors.slice(0, 2).join(" / ")})`);
    const bad = await spills(page, PHONE_WORDS, 10);
    check(!bad.length, `${type}: nothing is cut (${bad.slice(0, 4).join("; ")})`);
    const names = await page.evaluate(() => (window as unknown as { __names: { seen: number; bad: string[] } }).__names);
    check(names.seen > 0 && !names.bad.length, `${type}: the rivals' names are in one place each, whole, and clear of one another (${names.seen} drawn; ${names.bad.slice(0, 4).join("; ")})`);
    if (type === "downhill") {
      // Its own split card counts the computer's skiers, who aren't in a live race.
      await page.evaluate(() => {
        const w = window as unknown as { __card: string[] }, card = document.querySelector<HTMLElement>("[data-downhill-split]")!;
        w.__card = [];
        new MutationObserver(() => !card.hidden && w.__card.push(card.innerText)).observe(card, { attributes: true, childList: true, subtree: true });
      });
      await paceTo(page, "__race", 1_200, SLOW, SLOW, 150_000);
      const card = await page.evaluate(() => (window as unknown as { __card: string[] }).__card);
      check(!card.length, `downhill: past its first split, no place among the computer's skiers (${card.join("; ").replace(/\s+/g, " ")})`);
    }
  });

const ITEMS: Record<string, () => void | Promise<void>> = {
  lists,
  ...Object.fromEntries(NEWEST.map((r) => [r.type, stage(r.type)])),
  small: () =>
    browsing(async (open) => {
      const { page, errors } = await open({ type: "hover", who: SIXTEEN }, SMALL);
      await until(page, `${LIVE} === "count"`);
      const grid = await read(page);
      check(["You", "Bartholomew", "Philippa", "Zuzanna"].every((n) => grid.text.includes(n)), `sixteen on the grid at 375 x 667 (${grid.text.slice(0, 200)})`);
      const cut = await spills(page, PHONE_WORDS, 10);
      check(!cut.length, `and no name is cut (${cut.slice(0, 4).join("; ")})`);
      await paceTo(page, "__race", 420, SLOW, SLOW, 100_000);
      const at = await read(page);
      check(at.dots === 16 && /^\d+(st|nd|rd|th) of 16$/.test(at.place ?? "") && at.headH === 52, `sixteen on the line (${at.place}, ${at.dots} dots)`);
      const bad = await spills(page, PHONE_WORDS, 10);
      check(!bad.length && at.desyncs === 0 && !errors.length, `nothing cut, no copy differs, no page error (${bad.slice(0, 4).join("; ")}; ${at.desyncs}; ${errors.slice(0, 2).join(" / ")})`);
    }),
  drop: () =>
    browsing(async (open) => {
      const { page, errors } = await open({ type: "ricochet", who: [1, 0, 2, 3], drops: [{ seat: 0, tick: 240, forMs: 2_500 }] });
      check(await until(page, `${LIVE} === "lost"`), "a phone that is cut off says so");
      const lost = await read(page);
      check(/Reconnecting/.test(lost.text) && /before your hands come off/.test(lost.text) && lost.place === "4 racing", `with the seconds left, and claims no place (${lost.place}: ${lost.text.slice(0, 160)})`);
      check(await until(page, `${LIVE} === "race"`) && (await until(page, `/You’re back/.test(document.querySelector('.rcl-word')?.textContent ?? '')`, 20_000)), "back in the race, and told so");
      await page.waitForTimeout(600);
      const back = await read(page);
      check(/ of 4$/.test(back.place ?? "") && back.desyncs === 0 && !errors.length, `with its place again (${back.place}; ${back.desyncs}; ${errors.slice(0, 2).join(" / ")})`);
    }),
  finish: () =>
    browsing(async (open) => {
      // The quickest run on this phone: it is home first, and looks on.
      const { page, errors } = await open({ type: "ricochet", who: [0, 5, 7] }, PHONE, 1);
      const words = `(window.__said ??= (() => { const s = []; setInterval(() => { const t = [...document.querySelectorAll('.rcl-word, .rcl-finish, .rcl-watch')].concat([...document.querySelectorAll('[data-live-race]')].length && /You.re done|Locked/.test(document.body.innerText) ? [{ innerText: 'THE WAITING PAGE' }] : []).map((n) => n.innerText.replace(/\\s+/g, ' ')).join(' | '); if (t && t !== s.at(-1)) s.push(t); }, 50); return s; })())`;
      await page.evaluate(words);
      const after = `(window.__after ??= (() => { const s = []; setInterval(() => { const t = ${LIVE} === 'over' && document.querySelector('.rcl-rows')?.textContent; if (t && !s.includes(t)) s.push(t); }, 20); return s; })())`;
      await page.evaluate(after);
      check(await until(page, `${LIVE} === "home"`, 80_000), "over the line");
      check(await until(page, `/Watching/.test(document.querySelector('.rcl-watch')?.textContent ?? '')`, 20_000), "then it looks on at somebody still out");
      check(await until(page, `!!document.querySelector('[data-race-result="played"]')`, 80_000), "the round's result");
      const said = ((await page.evaluate(words)) as string[]).join(" ~ ");
      check(["Last stretch", "¼|Quarter|quarter", "1st", "You win the race!"].every((w) => new RegExp(w).test(said)), `the quarters, the last stretch and the win were told (${said.slice(0, 400)})`);
      const ends = (await page.evaluate(after)) as string[];
      check(ends.length > 0 && ends.every((t) => /The race is over/.test(t)), `once it is over nobody is said to be still racing (${ends.join(" ~ ")})`);
      check(!said.includes("THE WAITING PAGE"), "and the ordinary waiting page never covered the race");
      const marks = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>(".rcl-splits dl > div")].map((n) => n.innerText.split(/\s+/)));
      const told = ["A quarter", "Halfway", "Three quarters"].map((name) => new RegExp(`${name}, ([\\d.]+) (First through|[\\d.]+ behind|Level)`).exec(said));
      check(told.every((t, k) => t && t[1] === marks[k]![1] && (t[2] === "First through") === (marks[k]![2] === "First")), `each quarter was told as the result has it (${told.map((t) => t?.[0]).join("; ")} / ${marks.map((m) => m.join(" ")).join("; ")})`);
      const out = await page.evaluate(() => ({ title: document.querySelector(".rll-title")?.textContent, rows: [...document.querySelectorAll<HTMLElement>(".rcl-table li")].map((n) => n.innerText.replace(/\s+/g, " ")), points: [...document.querySelectorAll("[data-round-points]")].map((n) => Number(n.textContent)) }));
      check(out.title === "You win!" && out.rows.length === 3 && /^1 .*You/.test(out.rows[0]!) && out.points.every((p, i, a) => p > 0 && p <= 200 && (!i || a[i - 1]! >= p)), `first, with everybody's time and points, nobody above one they finished behind (${JSON.stringify(out)})`);
      const now = await read(page);
      check(now.asked === 0 && now.desyncs === 0, `the phone that raced has the race already (asked ${now.asked} times)`);
      const bad = await spills(page, PHONE_WORDS, 10);
      check(!bad.length, `nothing is cut (${bad.slice(0, 4).join("; ")})`);
      await page.getByRole("button", { name: "Watch the race again" }).click();
      check(await until(page, `!!document.querySelector('.rll-replay canvas, .rcl-replay canvas')`, 20_000), "the race plays again");
      await page.keyboard.press("Escape");
      check(await until(page, `!document.querySelector('.rll-replay, .rcl-replay')`, 10_000) && !errors.length, `and closes; no page error (${errors.slice(0, 2).join(" / ")})`);
    }),
  again: () =>
    browsing(async (open) => {
      const who = [4, 0, 1, 2, 3, 5, 6, 7];
      const fixture = raceFixture("downhill");
      const puzzle = liveRacePuzzle(fixture, who.length);
      const rows = raceRowsOf(puzzle, raceRecordOf("downhill", who, puzzle)) as { player_slot: number; score: number; extra: { crowd: { place: number }; race: RaceExtra } }[];
      const first = await open({ type: "downhill", who, straight: true }, SMALL, 1);
      check(await until(first.page, `!!document.querySelector('[data-race-result="played"]')`, 40_000), "a phone opened at the result gets the race from the app");
      // The others' points come with the reveal, which is another answer from the app than the race is.
      await until(first.page, `[...document.querySelectorAll('[data-round-points]')].every((n) => n.textContent)`, 20_000);
      const shown = await first.page.evaluate(() => [...document.querySelectorAll<HTMLElement>(".rcl-table li")].map((n) => [Number(n.querySelector("b")!.textContent), Number(n.querySelector("em")!.dataset["roundPoints"]), Number(n.querySelector("em")!.textContent)]));
      const stored = rows.map((r) => [r.extra.crowd.place, r.player_slot, r.score]).sort((a, b) => a[0]! - b[0]! || a[1]! - b[1]!);
      check(same(shown, stored), `everybody's place and points are the stored ones (${JSON.stringify(shown)} / ${JSON.stringify(stored)})`);
      check((await read(first.page)).asked === 1, "it asked once");
      const bad = await spills(first.page, PHONE_WORDS, 10);
      check(!bad.length && !first.errors.length, `eight on the small phone, nothing cut, no page error (${bad.slice(0, 4).join("; ")}; ${first.errors.slice(0, 2).join(" / ")})`);
      await first.context.close();
      const bare = await open({ type: "downhill", who, straight: true, noRecord: true }, PHONE, 1);
      check(await until(bare.page, `!!document.querySelector('[data-race-result]') && !document.querySelector('[data-race-result="coming"]')`, 40_000), "with no race to be had it doesn't wait for ever");
      const own = rows.find((r) => r.player_slot === 1)!;
      const said = await bare.page.evaluate(() => document.querySelector<HTMLElement>("[data-race-result]")!.innerText);
      check(said.includes(`of ${who.length}`) && said.includes(String(own.extra.crowd.place)) && !/Nobody scores/.test(said) && !bare.errors.length, `and says its own place (${said.replace(/\s+/g, " ").slice(0, 160)})`);
    }),
  tv: async () => {
    const bench = await startRaceTvBench();
    const browser = await chromium.launch({ executablePath: CHROMIUM_PATHS.find((p) => p && existsSync(p)) });
    // As live-tv-match-check has it: the wordmark, and a letter inside a face, are pictures.
    const TV_WORDS = ":is([data-tv-race], [data-tv-race-result]) :not(.jz-wordmark-text, .jzcard-initial)";
    const board = (page: Page) => page.evaluate(() => ({ rows: [...document.querySelectorAll<HTMLElement>("[data-tv-racer]")].map((n) => ({ seat: Number(n.dataset["tvRacer"]), y: n.getBoundingClientRect().y, bottom: n.getBoundingClientRect().bottom })), sent: (window as unknown as { __raceTv: { sent: string[] } }).__raceTv.sent }));
    try {
      const race = await openRaceTv(browser, bench.origin, { type: "ricochet", who: SIXTEEN, drops: [{ who: "tv", tick: 200, forMs: 1_200 }] }, undefined, slowClock(SLOW));
      check(await until(race.page, `document.querySelectorAll('[data-tv-racer]').length === 16`, 50_000), "sixteen on the TV's board");
      const tails = `(window.__tails ??= (() => { const s = []; setInterval(() => { const t = [...document.querySelectorAll('[data-tv-racer]')].map((n) => [parseFloat(n.style.transform.slice(11)), n.querySelector('em').textContent]).sort((a, b) => a[0] - b[0]).map((x) => x[1]).join(' '); if (t && t !== s.at(-1)) s.push(t); }, 50); return s; })())`;
      await race.page.evaluate(tails);
      await paceTo(race.page, "__raceTv", 420, SLOW, SLOW, 90_000);
      const gaps = ((await race.page.evaluate(tails)) as string[]).filter((t) => t.includes("Leads"));
      const odd = gaps.filter((t) => [...t.matchAll(/Leads|Level|\+([\d.]+)/g)].map((m) => Number(m[1] ?? 0)).some((g, i, a) => i > 0 && g < a[i - 1]!));
      const now = await board(race.page);
      check(gaps.length >= 20 && !odd.length, `no row is ever further behind than the one under it (${gaps.length} boards; ${odd.slice(0, 3).join(" / ")})`);
      check(now.rows.length === 16 && now.rows.every((r) => r.y >= 0 && r.bottom <= 1080), "all of them on the screen, after its own line dropped and came back");
      check(now.sent.length >= 2 && now.sent.every((m) => m === "hello"), `the TV has only ever said hello (${now.sent.join()})`);
      const bad = await spills(race.page, TV_WORDS, 28);
      check(!bad.length && !race.errors.length, `nothing cut, nothing under 28 px, no page error (${bad.slice(0, 4).join("; ")}; ${race.errors.slice(0, 2).join(" / ")})`);
      await race.context.close();
      const end = await openRaceTv(browser, bench.origin, { type: "ricochet", who: [1, 0, 2, 3, 4], straight: true });
      check(await until(end.page, `!!document.querySelector('[data-tv-race-result]')`, 40_000), "the result on the TV");
      await end.page.waitForTimeout(1_500);
      const small = await spills(end.page, TV_WORDS, 28);
      check(!small.length && !end.errors.length, `nothing cut, nothing under 28 px, no page error (${small.slice(0, 4).join("; ")}; ${end.errors.slice(0, 2).join(" / ")})`);
      await end.context.close();
      const shut = await openRaceTv(browser, bench.origin, { type: "ricochet", who: [1, 0], refuse: true });
      await shut.page.waitForTimeout(4_000);
      check((await shut.page.evaluate(() => !document.querySelector("[data-tv-race]") && (document.body.innerText || "").trim().length > 0)) && !shut.errors.length, "no ticket: the TV shows its usual screen");
    } finally {
      await browser.close();
      await bench.close();
    }
  },
};

const asked = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const odd = asked.filter((a) => !(a in ITEMS));
if (odd.length) throw new Error(`no item called ${odd.join()}: ${Object.keys(ITEMS).join()}`);
for (const name of partOf(asked.length ? asked : Object.keys(ITEMS), process.argv)) {
  const from = Date.now();
  await ITEMS[name]!();
  console.log(`  ${name} ${((Date.now() - from) / 1000).toFixed(0)} s`);
}
check.report();
process.exit(0);
