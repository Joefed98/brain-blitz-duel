/**
 * The board behind the 3-2-1 (app screens, 24 Dec 2026; src/components/moments/CountdownPreview.tsx) is a picture: nothing in
 * the countdown takes a tap, runs a clock, steps a sim, drafts, checks or sends, and GO is what it was. Proves, on the real
 * room screen (scripts/safe-area-harness.tsx, a phone at 390x844), for EVERY live game:
 *  - well before the count the picture is there, the screen it was copied from is gone, and it is inert, hidden from
 *    screen readers, unseen before the count and at 10 % during it;
 *  - real taps, a drag and keys through the whole count reach nothing: no answer, no draft, no word or move check, no server
 *    call beyond the intro's own, and the picture's canvases do not change;
 *  - the arcade clock reads tick 0 all the way to GO, and after GO no more ticks than the time since GO allows;
 *  - at GO the picture is gone and one live stage is up;
 * and, for sample games with the page's clock held, that the live screen after GO is the same with the picture as without it:
 * the same sim tick and the same elements, at GO and a second into play. From the source: the clock, phase and input code
 * never imports it.
 *
 *   bun scripts/countdown-preview-check.ts [--part=1/2] [--only=swerve,cups] [--shots=<dir>] (the pictures at full strength)
 */
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { chromium, type Browser, type Page } from "playwright";

import { startSafeAreaServer } from "./safe-area-server";
import { DEVICE_INIT } from "./device-emulation";
import { ONBOARDING_KEY } from "../src/lib/onboarding";
import { isLiveType } from "../src/lib/duel/catalogue";
import { GAME_DISPLAY_NAMES } from "../src/lib/duel/gameNames";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { withSeededRandom } from "../src/lib/duel/random";
import { splitPuzzle } from "../src/lib/duel/secrets";
import type { PuzzleData, PuzzleType } from "../src/lib/duel/types";
import { COUNTDOWN_PREVIEW_HELD } from "../src/lib/duel/countdownPreviewHeld";

const arg = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const [part, parts] = (arg("part") ?? "1/1").split("/").map(Number) as [number, number];
const only = arg("only")?.split(",");
const shots = arg("shots");
if (shots) mkdirSync(shots, { recursive: true });
const PAGES = 3;
const HELD_AT = Date.UTC(2026, 11, 24, 12);
const LIVE = (Object.keys(GAME_DISPLAY_NAMES) as PuzzleType[]).filter(isLiveType);
const TYPES = LIVE.filter((t, i) => (only ? only.includes(t) : i % parts === part - 1));
/** Drawn twice, with and without the picture (a sim on the shared loop, one with its own, a word game, a logic grid, a Speed game). */
const SAME = (["swerve", "chargebank", "wordhunt", "shikaku", "chain"] as PuzzleType[]).filter((t, i) => (only ? only.includes(t) : i % parts === part - 1));

let passed = 0;
const failures: string[] = [];
const ok = (cond: unknown, msg: string) => {
  if (cond) passed++;
  else {
    failures.push(msg);
    console.log(`FAIL ${msg}`);
  }
};

/* ------------------------------------------------------------------ source */
for (const file of ["src/lib/duel/clock.ts", "src/lib/arcade/clock.ts", "src/lib/duel/useDuel.ts", "src/lib/duel/phases.ts", "src/routes/duel.$code.tsx", "src/routes/practice.tsx"])
  if (existsSync(file)) ok(!/CountdownPreview/.test(readFileSync(file, "utf8")), `${file} knows nothing of the picture`);

/* ------------------------------------------------------------------ the room */
const deal = (type: PuzzleType) => splitPuzzle(withSeededRandom(41, () => generatePuzzle(type))).pub as PuzzleData;
const iso = (ms: number) => new Date(ms).toISOString();
function room(type: PuzzleType, puzzle: PuzzleData) {
  const now = Date.now();
  const player = (slot: number, name: string) => ({
    id: `p${slot}`, duel_id: "duel-count", player_slot: slot, display_name: name, user_id: `u${slot}`, ready_round: 0, intro_ready_round: 0,
    muted_by_host: false, last_reaction_at: null, last_seen_at: iso(now), status: "active", joined_at: iso(now - 60_000),
  });
  return {
    duel: {
      id: "duel-count", room_code: "SAFE", status: "in_progress", selected_categories: [], tournament_history: [], disbanded_at: null, host_user_id: "u1",
      max_players: 10, round_count: 6, round_order: Array(6).fill(type), no_maths: false, puzzles_public: Array(6).fill(puzzle), current_round: 1,
      phase: "intro", phase_started_at: iso(now), round_started_at: iso(now), next_duel_id: null, created_at: iso(now - 60_000),
    },
    players: [player(1, "Ali"), player(2, "Jo")],
    results: [],
  };
}
interface Harness {
  submissions: unknown[];
  calls?: string[];
  room: ReturnType<typeof room>;
  update: (f: (r: ReturnType<typeof room>) => void) => void;
}
type W = Window & { __harness: Harness; __ticks: number[]; __clock: { arcadeMsRemaining: (ms: number) => number } };

async function open(browser: Browser, origin: string, type: PuzzleType, puzzle: PuzzleData, preview: boolean): Promise<Page> {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
  await context.addInitScript(DEVICE_INIT);
  await context.addInitScript(
    (r) => {
      if (r.preview) Object.assign(window, { __DUELZ_ALLOW_COUNTDOWN_PREVIEW__: true });
      Object.assign(window, { __harness: { puzzles: {}, verdict: { isCorrect: true, score: 150 }, latencyMs: 50, submissions: [], verdictAt: null, room: r.room, demos: {}, demoDelayMs: 100 } });
      localStorage.setItem(r.key, "1");
    },
    { room: room(type, puzzle), key: ONBOARDING_KEY, preview },
  );
  const page = await context.newPage();
  page.on("pageerror", (e) => failures.push(`${type}: page error ${e.message.split("\n")[0]}`));
  await page.goto(`${origin}/safe-area.html?mode=room`, { timeout: 120_000 });
  await page.locator(".round-intro").waitFor({ timeout: 60_000 });
  // The app's own clock module (the dev server hands back the same instance).
  await page.evaluate(async () => {
    (window as unknown as W).__clock = await import(/* @vite-ignore */ "/src/lib/arcade/clock.ts" as string);
  });
  return page;
}
const introAt = (page: Page, ago: number, type?: PuzzleType, puzzle?: PuzzleData) =>
  page.evaluate(
    ([ms, t, p]) => {
      const h = (window as unknown as W).__harness;
      if (t) {
        h.submissions.length = 0;
        h.calls = [];
      }
      h.update((r) => {
        const d = r.duel;
        if (t && p) {
          d.round_order = Array(6).fill(t) as never;
          d.puzzles_public = Array(6).fill(p) as never;
          d.current_round = d.current_round === 1 ? 2 : 1;
        }
        d.phase = "intro";
        d.phase_started_at = d.round_started_at = new Date(Date.now() - ms).toISOString();
      });
    },
    [ago, type, puzzle] as const,
  );
const go = (page: Page) =>
  page.evaluate(() => {
    (window as unknown as W).__harness.update((r) => {
      r.duel.phase = "puzzle";
      r.duel.phase_started_at = r.duel.round_started_at = new Date(Date.now()).toISOString();
    });
    return performance.now();
  });
const canvases = (page: Page) =>
  page.evaluate(() => [...document.querySelectorAll<HTMLCanvasElement>("[data-preview-still] canvas")].map((c) => c.width && c.toDataURL().length + c.toDataURL().slice(-400)).join("|"));

/** One game's countdown, tapped, dragged and typed at throughout. "late": its picture wasn't ready in three intros beside two other
 *  pages, so it has its turn again alone, when the rest are done; there it must pass everything. */
async function count(page: Page, type: PuzzleType, puzzle: PuzzleData, alone = false): Promise<"late" | void> {
  /** Reads the arcade clock from the first intro on (this game's own: the last game's run has gone). */
  const sample = () => page.evaluate(() => {
    const w = window as unknown as W & { __sampling?: number };
    w.__ticks = [];
    clearInterval(w.__sampling);
    w.__sampling = window.setInterval(() => w.__ticks.push(Math.round((1e6 - w.__clock.arcadeMsRemaining(1e6)) / (1000 / 60))), 16);
  });
  const held = COUNTDOWN_PREVIEW_HELD.has(type);
  // Input while the screen is being drawn and copied, then on the picture.
  const poke = async (n: number) => {
    await page.touchscreen.tap(120 + n * 40, 300 + n * 45);
    await page.mouse.move(200, 420);
    await page.mouse.down();
    await page.mouse.move(260, 520, { steps: 2 });
    await page.mouse.up();
    for (const key of ["a", "ArrowLeft", " ", "Enter"]) await page.keyboard.press(key);
  };
  // A screen that isn't ready GIVE_UP_MS after it starts being drawn has no picture, by design (CountdownPreview.tsx): a slow phone, or
  // here a busy machine whose dev server is still compiling the game's first use. Then the intro is opened afresh, three times at most;
  // one that never comes, or comes empty with its game's code in, still fails below. 20 s are left before the count, so a slow
  // picture is never met by the count itself (it was 10 s until 2 Jan 2027: that read as "nothing shows before the count").
  const leaks = () =>
    page.evaluate(() => {
      const h = (window as unknown as W).__harness;
      return { sent: h.submissions.length, calls: (h.calls ?? []).filter((c) => /submit|check|draft|grade|moves|word/i.test(c)) };
    });
  /** What left the phone in an intro that was opened afresh: counted with the last one's. */
  const early = { sent: 0, calls: [] as string[] };
  let done = false;
  for (let turn = 0; turn < 3; turn++) {
    await introAt(page, 10_000, type, puzzle);
    if (turn === 0) await sample();
    const drawn = await page.waitForSelector("[data-preview-drawing]", { state: "attached", timeout: held ? 1_600 : 5_000 }).then(() => true, () => false);
    if (drawn) await poke(0);
    done = await page.waitForSelector('[data-countdown-preview="done"]', { state: "attached", timeout: held ? 100 : 8_000 }).then(() => true, () => false);
    if (held || (done && (await page.evaluate(() => Boolean(document.querySelector("[data-preview-still]")?.childElementCount))))) break;
    if (turn === 2 && alone) break;
    const l = await leaks();
    early.sent += l.sent;
    early.calls.push(...l.calls);
  }
  if (!held && !alone && !(await page.evaluate(() => Boolean(document.querySelector("[data-preview-still]")?.childElementCount)))) {
    ok(early.sent === 0 && early.calls.length === 0, `${type}: no answer, draft or check leaves the phone (${early.sent}, ${early.calls.join(" ")})`);
    return "late";
  }
  const before = await page.evaluate(() => {
    const s = document.querySelector("[data-preview-still]");
    return s ? getComputedStyle(s).visibility : "hidden";
  });
  ok(before === "hidden", `${type}: nothing shows before the count`);
  await introAt(page, 30_050);
  await page.locator(".intro-countdown-number").waitFor({ timeout: 5_000 });
  if (held) ok(!done, `${type}: held back, so no picture`);
  else {
    ok(done, `${type}: the picture is taken`);
    const s = await page.evaluate(() => {
      const root = document.querySelector("[data-countdown-preview]");
      const still = root?.querySelector("[data-preview-still]");
      const under = [[60, 200], [195, 420], [195, 600], [330, 790]].some(([x, y]) => root?.contains(document.elementFromPoint(x!, y!)));
      return {
        inert: root?.hasAttribute("inert") && root.getAttribute("aria-hidden") === "true",
        opacity: still ? getComputedStyle(still).opacity : "",
        seen: still ? getComputedStyle(still).visibility : "",
        screens: still?.querySelectorAll("[data-game-stage]").length ?? 0,
        drawing: document.querySelectorAll("[data-preview-drawing]").length,
        under,
      };
    });
    ok(s.inert && !s.under, `${type}: the picture is inert, read by nobody and never under a finger`);
    ok(s.opacity === "0.1" && s.seen === "visible", `${type}: it shows at 10 % (${s.opacity}, ${s.seen})`);
    ok(s.screens === 1 && s.drawing === 0, `${type}: one still screen, the drawn one gone (${s.screens}, ${s.drawing})`);
    const a = await canvases(page);
    await poke(1);
    await page.waitForTimeout(150);
    ok(a === (await canvases(page)), `${type}: its canvases never change`);
    if (shots) {
      await page.addStyleTag({ content: '[data-preview-still]{opacity:1!important;z-index:99}.round-intro>:not(.screen-background){}' });
      await page.evaluate(() => document.querySelectorAll<HTMLElement>(".countdown-block").forEach((e) => (e.style.visibility = "hidden")));
      await page.screenshot({ path: `${shots}/${type}.png` });
      await page.evaluate(() => document.head.lastElementChild?.remove());
    }
  }
  const ticked = await page.evaluate(() => {
    const w = window as unknown as W;
    return { ticks: Math.max(0, ...w.__ticks), samples: w.__ticks.length };
  });
  const last = await leaks();
  const quiet = { sent: early.sent + last.sent, calls: [...early.calls, ...last.calls], ...ticked };
  ok(quiet.sent === 0 && quiet.calls.length === 0, `${type}: no answer, draft or check leaves the phone (${quiet.sent}, ${quiet.calls.join(" ")})`);
  ok(quiet.ticks === 0 && quiet.samples > 5, `${type}: the sim stands at tick 0 until GO (${quiet.ticks})`);
  const at = await go(page);
  await page.waitForSelector(".round-intro", { state: "detached", timeout: 5_000 }).catch(() => undefined);
  await page.waitForTimeout(120);
  const live = await page.evaluate((from) => {
    const w = window as unknown as W;
    const tick = Math.round((1e6 - w.__clock.arcadeMsRemaining(1e6)) / (1000 / 60));
    return { pictures: document.querySelectorAll("[data-countdown-preview]").length, stages: document.querySelectorAll("[data-game-stage]").length, tick, most: ((performance.now() - from) * 60) / 1000 + 2 };
  }, at);
  ok(live.pictures === 0 && live.stages === 1, `${type}: at GO the picture is gone and one live stage is up (${live.pictures}, ${live.stages})`);
  ok(live.tick <= live.most, `${type}: the run starts at GO (tick ${live.tick}, at most ${live.most.toFixed(0)})`);
}

/**
 * Waits, in real time, until the held page has drawn what it was told: React commits and sizes are measured on real time, so on a busy
 * machine the page could be read, or its clock moved on, before it had (2 Jan 2027: Swerve still locked at tick 0 in one of the two).
 */
async function settle(page: Page): Promise<void> {
  let last = "";
  for (let same = 0, n = 0; same < 3 && n < 100; n++) {
    const now = await page.evaluate(() => document.body.innerHTML);
    same = now === last ? same + 1 : 0;
    last = now;
    await page.waitForTimeout(40);
  }
}

/** The live screen after GO with the page's clock held: the same with the picture as without it. */
async function after(browser: Browser, origin: string, type: PuzzleType, preview: boolean) {
  const page = await open(browser, origin, type, deal(type), preview);
  await introAt(page, 28_000);
  if (preview) await page.waitForSelector('[data-countdown-preview="done"]', { state: "attached", timeout: 8_000 });
  // The same clock reading in both runs, so nothing drawn from the time can differ by a frame's phase.
  await page.clock.install({ time: HELD_AT });
  await page.clock.pauseAt(HELD_AT + 5_000);
  await introAt(page, 32_900);
  await settle(page);
  await page.clock.runFor(200);
  await settle(page);
  await go(page);
  await settle(page);
  const read = () =>
    page.evaluate(() => ({
      tick: Math.round((1e6 - (window as unknown as W).__clock.arcadeMsRemaining(1e6)) / (1000 / 60)),
      html: (document.querySelector("[data-game-stage]")?.outerHTML ?? "none").replace(/_r_[0-9a-z]+_/g, "_id_"),
    }));
  await page.clock.runFor(17);
  await settle(page);
  const first = await read();
  for (let n = 0; n < 10; n++) {
    await page.clock.runFor(100);
    await settle(page);
  }
  const second = await read();
  await page.context().close();
  return { first, second };
}

const server = await startSafeAreaServer({ cacheDir: `node_modules/.vite-countdown-preview-${part}`, buildId: "countdown-preview" });
const CHROMIUM = [process.env.PLAYWRIGHT_CHROMIUM, "/opt/pw-browsers/chromium", "/usr/bin/chromium"].find((p): p is string => Boolean(p && existsSync(p)));
const browser = await chromium.launch({ executablePath: CHROMIUM });
try {
  const queue = [...TYPES];
  const late: PuzzleType[] = [];
  const first = TYPES[0];
  if (first) await (await open(browser, server.origin, first, deal(first), true)).context().close(); // warms the dev server
  await Promise.all(
    Array.from({ length: Math.min(PAGES, queue.length) }, async () => {
      let page: Page | null = null;
      for (let type = queue.shift(); type; type = queue.shift()) {
        const puzzle = deal(type);
        page ??= await open(browser, server.origin, type, puzzle, true);
        if ((await count(page, type, puzzle)) === "late") late.push(type);
      }
      await page?.context().close();
    }),
  );
  for (const type of late) {
    const puzzle = deal(type);
    const page = await open(browser, server.origin, type, puzzle, true);
    await count(page, type, puzzle, true);
    await page.context().close();
  }
  await Promise.all(
    SAME.map(async (type) => {
      const [on, off] = await Promise.all([after(browser, server.origin, type, true), after(browser, server.origin, type, false)]);
      ok(on.first.tick === off.first.tick && on.second.tick === off.second.tick, `${type}: the same sim ticks after GO as without the picture (${on.first.tick}/${on.second.tick}, ${off.first.tick}/${off.second.tick})`);
      if (on.first.html !== off.first.html || on.second.html !== off.second.html) {
        const [a, b] = on.first.html !== off.first.html ? [on.first.html, off.first.html] : [on.second.html, off.second.html];
        const i = [...a].findIndex((c, k) => c !== b[k]);
        console.log(`  ${type} with:    …${a.slice(i - 80, i + 120)}\n  ${type} without: …${b.slice(i - 80, i + 120)}`);
      }
      ok(on.first.html === off.first.html && on.second.html === off.second.html, `${type}: the same live screen after GO as without the picture`);
      ok(on.first.html !== "none", `${type}: the live stage is up at GO`);
    }),
  );
} finally {
  await browser.close();
  await server.close();
}
console.log(`${failures.length ? "FAIL" : "PASS"} countdown-preview-check: ${TYPES.length} games, ${passed} checks passed, ${failures.length} failed`);
if (failures.length) console.log([...new Set(failures)].join("\n"));
process.exit(failures.length ? 1 : 0);
