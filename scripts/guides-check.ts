/**
 * guides-check (2 Jan 2027): the intro guides (docs/intro-guides/README.md; Joe: "the transitions between steps must be smooth",
 * "every step must be clear at a glance").
 *
 *  1. Every guide's file is what its spec builds today (the builder refuses too long a step, a cut word, a wrong order of
 *     steps), its index line is its own, and its score's parts add up to 200. A guide whose game has moved on to a new stamp
 *     is never shown (the older intro is) and is listed here, not failed: `bun scripts/guides.ts <type>` makes it again.
 *     So is a live game that has none yet.
 *  2. On the app's own intro in Chromium, every game at 375x667 and 390x844: every step comes up with its title on one line,
 *     its words on two at most and whole, nothing under Ready, and the picture is never empty from one step to the next.
 *  3. In a room: nothing a player does moves it, a phone that comes late is on the step the room is on, and the count starts
 *     when the intro's own time is up: no round loses any.
 *  4. Reduce Motion: a still a step, and it waits for the player.
 *
 *   bun scripts/guides-check.ts [--part=k/n] [type ...]      (parts: the games of 2; 1, 3 and 4 in the first)
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import type { Page } from "playwright";

import { dealtSignature, playStamps, stampSignature } from "../src/lib/duel/dealSignature";
import { isRetired, PUZZLE_TYPES } from "../src/lib/duel/catalogue";
import { gameDisplayName } from "../src/lib/duel/gameNames";
import { INTRO_COUNTDOWN_MS, INTRO_MS, type PuzzleType } from "../src/lib/duel/types";
import { GUIDES } from "../src/lib/guides/index.data";
import { stepAt, type Guide } from "../src/lib/guides/types";
import { hash } from "./guides/bake";
import { buildGuide, specPath, type Baked } from "./guides/build";
import type { GuideSpec } from "./guides/lib";
import { openGuide, SIZES, startPages, type Opener } from "./guides/page";

const args = process.argv.slice(2);
const [part, parts] = (args.find((a) => a.startsWith("--part="))?.slice(7) ?? "1/1").split("/").map(Number) as [number, number];
const named = args.filter((a) => !a.startsWith("--")) as PuzzleType[];

let passed = 0;
const failures: string[] = [];
const ok = (cond: unknown, line: string) => {
  if (cond) passed++;
  else {
    failures.push(line);
    console.log(`FAIL ${line}`);
  }
};
const guideOf = (type: string) => JSON.parse(readFileSync(`public/guides/${type}.json`, "utf8")) as Guide;
const all = Object.keys(GUIDES) as PuzzleType[];
const current = all.filter((t) => playStamps(GUIDES[t]![0]) === playStamps(dealtSignature(t)));

/* ------------------------------------------------------------------------------------------------- 1. the files themselves */

/** The boards a puzzle's clips start from are played on the real screen as it is built (bake.ts): all but those is compared. */
const bare = (guide: Guide) => JSON.stringify({ ...guide, poster: undefined, log: { ...guide.log, clips: guide.log.clips.map(({ state: _s, pre: _p, at: _a, moves: _m, ...c }) => c) } });
const anyBoard = new Proxy(new Map<string, Baked>(), { get: (m, k) => (k === "get" ? () => ({ state: '{"x":1}', at: 0, used: { words: 0, moves: 0 } }) : k === "has" ? () => true : Reflect.get(m, k))});
async function files(): Promise<void> {
  const built = readdirSync("public/guides").filter((f) => f.endsWith(".json")).map((f) => f.replace(/\.json$/, ""));
  ok(built.sort().join() === [...all].sort().join(), `the index has every built guide and no other (${built.filter((t) => !GUIDES[t]).join(", ")} | ${all.filter((t) => !built.includes(t)).join(", ")})`);
  for (const type of all) {
    const text = readFileSync(`public/guides/${type}.json`, "utf8").trimEnd();
    const guide = JSON.parse(text) as Guide;
    ok(GUIDES[type]![1] === hash(text) && GUIDES[type]![0] === stampSignature(guide.puzzle), `${type}: its index line is its file's (bun scripts/guides.ts ${type})`);
    ok(!isRetired(type), `${type}: a live game`);
    ok(guide.score.reduce((s, r) => s + r.points, 0) === 200 && guide.score.some((r) => r.master), `${type}: its score adds up to 200, the last step's part marked`);
    ok(Boolean(guide.poster) === existsSync(`public/guides/${type}.webp`), `${type}: its first picture is there when it is asked for, and only then`);
    if (!current.includes(type)) continue;
    try {
      const { default: spec } = (await import(`../${specPath(type)}`)) as { default: GuideSpec };
      ok(bare(buildGuide(type, spec, anyBoard)) === bare(guide), `${type}: its file is what its spec builds (bun scripts/guides.ts ${type})`);
    } catch (e) {
      ok(false, `${type}: its spec builds (${e instanceof Error ? e.message : String(e)})`);
    }
  }
}

/* ------------------------------------------------------------------------------------------------------ 2. every game's steps */

interface Watch {
  __bare: string[];
}
const at = (page: Page) => page.evaluate(() => document.querySelector("[data-guide-at]")?.getAttribute("data-guide-at") ?? "");
const waiting = (page: Page, step: number, timeout = 60_000) =>
  page.waitForFunction((n) => {
    const [where, , up] = (document.querySelector("[data-guide-at]")?.getAttribute("data-guide-at") ?? "-1:0/0:0").split(":");
    return Number(where!.split(".")[0]) === n && up === "1";
  }, step, { timeout, polling: 40 });
/** From now on, every frame in which the picture has nothing in it is noted. */
const watch = (page: Page) =>
  page.evaluate(() => {
    const w = window as unknown as Watch;
    w.__bare = [];
    let n = 0;
    const look = () => {
      const film = document.querySelector<HTMLElement>(".guide-film");
      const up = film?.getAttribute("data-guide-at")?.endsWith(":1");
      const step = document.querySelector("[data-guide]")?.getAttribute("data-guide-step");
      if (!film || (!up && !film.querySelector("[data-guide-ghost]"))) w.__bare.push(`step ${step}, frame ${n}`);
      if (!document.querySelector(".guide-line:not([data-gone]) .guide-title")?.textContent) w.__bare.push(`no words at step ${step}`);
      n++;
      requestAnimationFrame(look);
    };
    look();
  });
const said = (page: Page) =>
  page.evaluate(() => {
    const line = document.querySelector<HTMLElement>(".guide-line:not([data-gone])")!;
    const lines = (sel: string) => {
      const el = line.querySelector<HTMLElement>(sel)!;
      const cs = getComputedStyle(el);
      return { text: el.textContent ?? "", lines: Math.round(el.getBoundingClientRect().height / parseFloat(cs.lineHeight)), size: parseFloat(cs.fontSize), cut: cs.textOverflow === "ellipsis" || el.scrollWidth > el.clientWidth + 1 };
    };
    const ready = [...document.querySelectorAll<HTMLElement>(".round-intro button")].find((b) => b.textContent?.trim() === "Ready")!.getBoundingClientRect();
    const words = document.querySelector(".guide-words")!.getBoundingClientRect();
    const picture = document.querySelector(".guide-picture")!.getBoundingClientRect();
    const last = line.querySelector(".guide-say")!.getBoundingClientRect();
    const rows = [...document.querySelectorAll<HTMLElement>(".guide-score[data-open] .guide-name, .guide-score[data-open] .guide-how")].map((el) => {
      const r = el.getBoundingClientRect();
      return r.top >= picture.top - 0.5 && r.bottom <= picture.bottom + 0.5 && r.right <= picture.right + 0.5 && el.scrollWidth <= el.clientWidth + 1;
    });
    return { title: lines(".guide-title"), say: lines(".guide-say"), inWords: last.bottom <= words.bottom + 0.5, order: words.bottom <= picture.top + 0.5 && picture.bottom <= ready.top + 0.5 && ready.bottom <= innerHeight, tall: picture.height, wide: picture.width, rows: rows.every(Boolean) };
  });
/** Goes to a step with the arrows, as a player does, and waits for its picture (a slow machine's guide has played on meanwhile). */
async function turnTo(page: Page, step: number, film: boolean): Promise<void> {
  const until = Date.now() + 60_000;
  const here = () => page.evaluate(() => Number(document.querySelector("[data-guide]")?.getAttribute("data-guide-step")));
  for (;;) {
    const now = await here();
    if (now !== step) {
      await page.getByRole("button", { name: now < step ? "Next step" : "Back a step" }).click();
      continue;
    }
    if (!film || (await waiting(page, step, 1_500).then(() => true, () => false))) return;
    if (Date.now() > until) throw new Error(`step ${step + 1} did not come up`);
  }
}
async function steps(pages: Opener, type: PuzzleType, size: readonly [number, number]): Promise<void> {
  const tag = `${gameDisplayName(type)} ${size.join("x")}`;
  const guide = guideOf(type);
  const { page, errors } = await openGuide(pages, guide, { size });
  try {
    await page.locator("[data-guide='alone']").waitFor({ timeout: 90_000 });
    await waiting(page, 0);
    await watch(page);
    for (const [i, step] of guide.steps.entries()) {
      await turnTo(page, i, step.parts.length > 0);
      await page.waitForTimeout(step.parts.length ? 420 : 900);
      let now = await said(page);
      if (now.title.text !== step.title) {
        await turnTo(page, i, step.parts.length > 0);
        await page.waitForTimeout(420);
        now = await said(page);
      }
      ok(now.title.text === step.title && now.say.text === step.words, `${tag}: step ${i + 1} says its own words (${now.title.text})`);
      ok(now.title.lines === 1 && now.say.lines <= 2 && !now.title.cut && !now.say.cut && now.inWords && now.say.size >= 13, `${tag}: "${step.title}" on one line, its words whole on two at most (${JSON.stringify(now)})`);
      ok(now.order && now.tall >= 120, `${tag}: step ${i + 1}: the words, the picture, then Ready, nothing over anything (${Math.round(now.wide)}x${Math.round(now.tall)})`);
      if (!step.parts.length) ok(now.rows, `${tag}: every row of the score is whole`);
    }
    const bareFrames = await page.evaluate(() => (window as unknown as Watch).__bare);
    ok(!bareFrames.length, `${tag}: never an empty picture from step to step (${bareFrames.slice(0, 4).join("; ")})`);
    const missed = await page.evaluate(() => document.querySelector("[data-guide-missed]")?.getAttribute("data-guide-missed") ?? "");
    ok(!missed, `${tag}: every press lands on something (${missed})`);
    ok(!errors.length, `${tag}: no error (${errors.join("; ")})`);
  } catch (e) {
    ok(false, `${tag}: stopped (${e instanceof Error ? e.message.split("\n")[0] : String(e)})`);
  } finally {
    await page.context().close();
  }
}

/* ------------------------------------------------------------------------------------------------------- 3. a room, and 4. calm */

function roomOf(guide: Guide) {
  const type = guide.puzzle.type;
  const now = new Date().toISOString();
  const player = (slot: number, name: string) => ({ id: `p${slot}`, duel_id: "duel-guide", player_slot: slot, display_name: name, user_id: `u${slot}`, ready_round: 0, intro_ready_round: 0, muted_by_host: false, last_reaction_at: null, last_seen_at: now, status: "active", joined_at: now });
  return {
    duel: {
      id: "duel-guide", room_code: "SAFE", status: "in_progress", selected_categories: [], tournament_history: [], disbanded_at: null, host_user_id: "u1", max_players: 10, round_count: 6,
      round_order: Array(6).fill(type), no_maths: false, puzzles_public: Array(6).fill(guide.puzzle), current_round: 1, phase: "intro", phase_started_at: now, round_started_at: now, next_duel_id: null, created_at: now,
    },
    players: [player(1, "Ali"), player(2, "Jo")],
    results: [],
  };
}
interface RoomWindow {
  __harness: { update: (f: (r: { duel: Record<string, unknown> }) => void) => void };
  __count: number;
  __steps: Set<string>;
}
/** The room's intro began `ago` ms before now. */
const began = (page: Page, ago: number) =>
  page.evaluate((ms) => {
    const when = new Date(Date.now() - ms).toISOString();
    (window as unknown as RoomWindow).__harness.update((r) => Object.assign(r.duel, { phase: "intro", phase_started_at: when, round_started_at: when }));
  }, ago);
const stepNow = (page: Page) => page.evaluate(() => Number(document.querySelector("[data-guide]")?.getAttribute("data-guide-step")));
/** The phone shows `step` while that step is still on by the room's clock (a busy machine draws it a little late). */
const onStep = (page: Page, step: number, within: number) =>
  page.waitForFunction((n) => document.querySelector("[data-guide]")?.getAttribute("data-guide-step") === String(n), step, { polling: 30, timeout: within }).then(() => true, () => false);
/** The page draws steadily: a 3D game's view has been made (drawn in software here, that alone holds a page up for seconds). */
const steady = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<void>((done) => {
        const from = performance.now();
        let last = from;
        let since = from;
        const look = () => {
          const now = performance.now();
          if (now - last > 200) since = now;
          last = now;
          if (now - since > 800 || now - from > 20_000) done();
          else requestAnimationFrame(look);
        };
        look();
      }),
  );
async function aRoom(pages: Opener, type: PuzzleType, size: readonly [number, number]): Promise<void> {
  const tag = `a room, ${gameDisplayName(type)} ${size.join("x")}`;
  const guide = guideOf(type);
  const open = async () => {
    const { page } = await openGuide(pages, guide, { size, mode: "room", harness: { room: roomOf(guide) } });
    await page.locator("[data-guide='shared']").waitFor({ timeout: 90_000 });
    return page;
  };
  const [page, late] = await Promise.all([open(), open()]);
  await Promise.all([began(page, 0), began(late, 0)]);
  await Promise.all([steady(page), steady(late)]);
  await Promise.all([began(page, 0), began(late, 0)]);
  ok(await onStep(page, 0, 2_000), `${tag}: it opens on the first step`);
  ok((await page.locator("[data-guide-touch], .guide-arrow").count()) === 0, `${tag}: nobody can move it on`);
  const box = (await page.locator(".guide-picture").boundingBox())!;
  // (Its first step from the start again, and every step it shows from the tap on, until well before that step is over.)
  await began(page, 0);
  await onStep(page, 0, 2_000);
  await page.evaluate(() => {
    const seen = new Set<string>();
    const guide = document.querySelector("[data-guide]")!;
    const until = performance.now() + 1_000;
    const look = () => {
      if (performance.now() < until) seen.add(guide.getAttribute("data-guide-step") ?? "none");
      requestAnimationFrame(look);
    };
    look();
    (window as unknown as RoomWindow).__steps = seen;
  });
  await page.touchscreen.tap(box.x + box.width * 0.8, box.y + box.height / 2);
  await page.waitForTimeout(1_000);
  const tapped = await page.evaluate(() => [...(window as unknown as RoomWindow).__steps]);
  ok(tapped.join() === "0", `${tag}: a tap changes nothing (${tapped.join(", ")})`);
  // Half way through each later step: the phone that was there and one that has just come in are both on it.
  for (let i = 1; i < guide.steps.length; i++) {
    let ms = 0;
    while (stepAt(guide, ms).step < i) ms += 50;
    await Promise.all([began(page, ms + 900), began(late, ms + 900)]);
    const both = await Promise.all([page, late].map((p) => onStep(p, i, 2_000)));
    ok(both.every(Boolean), `${tag}: ${ms + 900} ms in, every phone is on step ${i + 1} (${(await Promise.all([stepNow(page), stepNow(late)])).map((s) => s + 1).join(", ")})`);
  }
  await page.evaluate(() => {
    const w = window as unknown as RoomWindow;
    w.__count = 0;
    new MutationObserver(() => void (!w.__count && document.querySelector(".intro-count:not([data-held])") && (w.__count = Date.now()))).observe(document, { childList: true, subtree: true, attributes: true });
  });
  const from = Date.now();
  await began(page, INTRO_MS - INTRO_COUNTDOWN_MS - 1_200);
  ok(await onStep(page, guide.steps.length - 1, 1_000), `${tag}: it rests on the master's skill until the count`);
  await page.waitForFunction(() => (window as unknown as RoomWindow).__count > 0, undefined, { timeout: 15_000 }).catch(() => undefined);
  const count = (await page.evaluate(() => (window as unknown as RoomWindow).__count)) - from - 1_200;
  ok(count > -250 && count < 2_000, `${tag}: the count starts when the intro's own time is up (${count} ms from it)`);
  await Promise.all([page.context().close(), late.context().close()]);
}
async function calm(pages: Opener, type: PuzzleType): Promise<void> {
  const tag = `Reduce Motion, ${gameDisplayName(type)}`;
  const guide = guideOf(type);
  const { page } = await openGuide(pages, guide, { calm: true, size: SIZES[0] });
  await page.locator("[data-guide='alone']").waitFor({ timeout: 90_000 });
  await waiting(page, 0);
  await page.waitForTimeout(600);
  const shot = () => page.locator(".guide-picture").screenshot();
  // (The same twice running: art that is still coming in has come.)
  let a = await shot();
  for (let n = 0; n < 8; n++) {
    await page.waitForTimeout(300);
    const b = await shot();
    if (a.equals(b)) break;
    a = b;
  }
  const was = await at(page);
  await page.waitForTimeout(700);
  ok(a.equals(await shot()) && (await at(page)) === was, `${tag}: a still picture`);
  await page.getByRole("button", { name: "Next step" }).click();
  await waiting(page, 1);
  ok((await stepNow(page)) === 1, `${tag}: and a tap goes on`);
  await page.context().close();
}

const only = named.length ? named : current;
if (part === 1 && !named.length) await files();
const pages = await startPages("guides-check");
try {
  const first = only[0];
  if (first) {
    // (Warms the dev server.)
    const warm = await openGuide(pages, guideOf(first));
    await warm.page.locator("[data-guide]").waitFor({ timeout: 120_000 });
    await warm.page.context().close();
  }
  const jobs: (() => Promise<void>)[] = only.flatMap((type, i) => (i % parts === part - 1 ? SIZES.map((size) => () => steps(pages, type, size)) : []));
  if (part === 1 && first) {
    const arcade = only.find((t) => guideOf(t).log.runs) ?? first;
    const puzzle = only.find((t) => !guideOf(t).log.runs) ?? first;
    jobs.push(() => aRoom(pages, arcade, SIZES[0]), () => aRoom(pages, puzzle, SIZES[1]), () => calm(pages, arcade), () => calm(pages, puzzle));
  }
  const lane = async () => {
    for (let job = jobs.shift(); job; job = jobs.shift()) await job().catch((e: Error) => ok(false, `stopped: ${e.message.split("\n")[0]}`));
  };
  await Promise.all([lane(), lane(), lane()]);
} finally {
  await pages.close();
}
const stale = all.filter((t) => !current.includes(t));
const none = PUZZLE_TYPES.filter((t) => !isRetired(t) && !GUIDES[t]);
const note = (stale.length ? `; on an older stamp, so not shown until made again: ${stale.join(", ")}` : "") + (none.length ? `; live, with no guide yet: ${none.join(", ")}` : "");
if (failures.length) {
  console.log(`FAIL guides-check: ${failures.length} failed, ${passed} passed${note}\n${failures.join("\n")}`);
  process.exit(1);
}
console.log(`PASS guides-check: ${passed} checks, ${current.length} games${note}`);
process.exit(0);
