/**
 * transitions-check (Lane D, 29 Nov 2026, PR 5b; src/components/transitions/): the game tile's flight into its game page and
 * back, with the short crossfade under reduced motion, and NOTHING else animated: every other screen change stays instant.
 * Part 1 needs no browser; part 2 plays the real app in headless Chromium on its own dev server (~1.5 min).
 *
 *  1. The flight's rules (happy-dom): opening names the tapped tile's art (not another tile of the same game, not one off
 *     screen) and, the moment the page is in, its art; closing names the page's art and the tile it came from, only if that
 *     tile was on screen when the page opened; never two elements holding the name in one state; every name removed
 *     afterwards.
 *  2. The swap (happy-dom, a stand-in startViewTransition): the update runs once, inside the transition (after the old screen
 *     is captured) and flushed so the new screen is in the DOM at once; `html[data-vt]` for the transition's length only;
 *     calm names nothing; where transitions can't run (none, hidden tab, automation without the flag) or one is already
 *     running, the update just runs; a skipped callback or a throw still runs it once.
 *  3. The CSS and the code: tokens only, no keyframes of our own; the only `startViewTransition` in src/ is the swap's, and
 *     practice.tsx calls it for `openPage` and `closePage` only.
 *  4. The real app (Chromium, 390×844 and 375×667, normal and reduced motion): tapping a tile runs one view transition whose
 *     OLD screen is still the catalogue (so the fade is real), with exactly one `game-art` group flying from the tile's size to
 *     the page art's size in 280 ms while the root fades; Back flies it home with the old screen the page; under reduced motion
 *     the same two swaps are the plain crossfade (no group); Enter on a tile and on Back take the same path; the browser's own
 *     Back closes the page instantly; a tab change runs no transition at all; a page opened by link and closed flies nothing;
 *     no name or mark is left behind; automation without the flag runs none and the page still opens.
 *
 *   bun scripts/transitions-check.tsx [--url=<origin>]
 */
import { devServerEnv } from "./dev-server-env";
import { spawn, type ChildProcess } from "node:child_process";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

import { Window } from "happy-dom";

const args = process.argv.slice(2);
const URL_ARG = args.find((a) => a.startsWith("--url="))?.slice(6);
const failures: string[] = [];
let passes = 0;
const check = (ok: boolean, what: string) => {
  if (ok) passes++;
  else failures.push(what);
};

/* ------------------------------------------------------------------ 1. the flight's rules */
const win = new Window({ url: "https://joulz.uk/", width: 390, height: 844 });
for (const key of ["window", "document", "navigator", "HTMLElement", "Element", "Node", "Event", "CustomEvent", "MouseEvent", "localStorage", "sessionStorage", "location", "MutationObserver"]) {
  const value = (win as unknown as Record<string, unknown>)[key];
  const bind = typeof value === "function" && !/^[A-Z]/.test(key);
  Object.defineProperty(globalThis, key, { configurable: true, writable: true, value: bind ? (value as (...a: unknown[]) => unknown).bind(win) : value });
}
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const g = globalThis as unknown as { window: Record<string, unknown>; document: Document };
g.window["innerWidth"] = 390;
g.window["innerHeight"] = 844;
// happy-dom has no layout: an element's box is whatever its data-rect says ("left,top,width,height").
(win.HTMLElement.prototype as unknown as { getBoundingClientRect: () => unknown }).getBoundingClientRect = function (this: HTMLElement) {
  const [left = 0, top = 0, width = 0, height = 0] = (this.getAttribute("data-rect") ?? "").split(",").map(Number);
  return { left, top, width, height, right: left + width, bottom: top + height, x: left, y: top };
};
const S = await import("../src/components/transitions/sharedElement");
const doc = g.document;

check(S.onScreen({ left: 20, top: 100, width: 160, height: 160 }, { width: 390, height: 844 }), "onScreen: a tile in view");
check(!S.onScreen({ left: 20, top: 900, width: 160, height: 160 }, { width: 390, height: 844 }), "onScreen: a tile below the fold is not");
check(!S.onScreen({ left: 20, top: 100, width: 0, height: 0 }, { width: 390, height: 844 }), "onScreen: a box with no size is not");

const named = () => Array.from(doc.querySelectorAll<HTMLElement>("*")).filter((el) => el.style.getPropertyValue("view-transition-name") === S.SHARED_NAME);
const tick = () => new Promise<void>((resolve) => setTimeout(resolve, 5));
const catalogue = (tileRect = "20,100,160,160", heroRect = "20,20,60,60") => {
  doc.body.innerHTML = `
    <div id="hero"><button id="hero-btn"><span data-game-icon="tubes" data-rect="${heroRect}"></span></button></div>
    <div data-practice-game="tubes"><button id="tube-btn"><span data-game-icon="tubes" data-rect="${tileRect}"></span></button></div>
    <div data-practice-game="hanoi"><button id="hanoi-btn"><span data-game-icon="hanoi" data-rect="200,100,160,160"></span></button></div>`;
};
const pageOf = (id: string, rect = "16,50,64,64") => {
  doc.body.innerHTML = `<article data-game-page="${id}"><header><span data-game-icon="${id}" data-rect="${rect}"></span></header></article>`;
};

S.resetSharedMemory();
catalogue();
let r = S.prepareShared({ id: "tubes", direction: "open" }, doc.getElementById("tube-btn"));
check(r.source && named().length === 1 && !!named()[0]!.closest("[data-practice-game='tubes']"), "open: the tapped tile's art holds the name (not the hero's icon of the same game)");
pageOf("tubes");
await tick();
check(named().length === 1 && !!named()[0]!.closest("[data-game-page='tubes']"), "open: the page's art holds the name once the page is in, and the old tile is gone");
S.clearShared();
check(named().length === 0, "every name is removed afterwards");

S.resetSharedMemory();
catalogue();
r = S.prepareShared({ id: "tubes", direction: "open" }, doc.getElementById("hero-btn"));
check(r.source && named().length === 1 && named()[0]!.closest("#hero") !== null, "open from the hero's button: the hero's icon flies");
S.clearShared();
catalogue();
r = S.prepareShared({ id: "tubes", direction: "open" }, null);
check(r.source && named().length === 1, "open with no known tap (a keyboard or script): one tile on screen holds the name");
S.clearShared();

S.resetSharedMemory();
catalogue("20,1200,160,160", "20,1300,60,60");
r = S.prepareShared({ id: "tubes", direction: "open" }, doc.getElementById("tube-btn"));
check(!r.source && named().length === 0, "open: a tile that is off screen is not the source (the fade alone)");

// Closing: only to a tile that was on screen when the page opened.
S.resetSharedMemory();
catalogue();
S.prepareShared({ id: "tubes", direction: "open" }, doc.getElementById("tube-btn"));
S.clearShared();
pageOf("tubes");
r = S.prepareShared({ id: "tubes", direction: "close" });
check(r.source && named().length === 1 && !!named()[0]!.closest("[data-game-page]"), "close: the page's art holds the name");
catalogue();
await tick();
check(named().length === 1 && !!named()[0]!.closest("[data-practice-game='tubes']"), "close: the tile it came from holds the name once the catalogue is back");
S.clearShared();
S.resetSharedMemory();
pageOf("tubes");
r = S.prepareShared({ id: "tubes", direction: "close" });
check(!r.source && named().length === 0, "close: a page opened by link (no remembered tile) has no flight");
S.resetSharedMemory();
catalogue("20,1200,160,160", "20,1300,60,60");
S.prepareShared({ id: "tubes", direction: "open" }, null);
pageOf("tubes");
r = S.prepareShared({ id: "tubes", direction: "close" });
check(!r.source && named().length === 0, "close: a tile that was off screen is never flown back to");
S.resetSharedMemory();
catalogue();
S.prepareShared({ id: "tubes", direction: "open" }, doc.getElementById("tube-btn"));
S.clearShared();
pageOf("hanoi");
r = S.prepareShared({ id: "hanoi", direction: "close" });
check(!r.source && named().length === 0, "close: a different game's page than the one opened has no flight");
S.resetSharedMemory();

/* ------------------------------------------------------------------ 2. the swap */
const Swap = await import("../src/components/transitions/screenSwap");
const React = await import("react");
const { createRoot } = await import("react-dom/client");
const d = doc as unknown as { startViewTransition?: unknown };
const root = doc.documentElement;
Object.defineProperty(doc, "visibilityState", { configurable: true, value: "visible" });
g.window["__DUELZ_ALLOW_TRANSITIONS__"] = true;
const rm = { reduce: false };
(g.window as unknown as { matchMedia: (q: string) => { matches: boolean } })["matchMedia"] = (q: string) => ({ matches: /reduced-motion/.test(q) && rm.reduce });

interface Stub {
  calls: number;
  finish: () => void;
  callback: (() => Promise<void>) | null;
  runCallback: () => Promise<void>;
}
/** A stand-in startViewTransition: the callback is held until `runCallback` (the browser captures the old screen first). */
function stubTransitions(opts: { runCallback?: boolean; throws?: boolean } = {}): Stub {
  const stub: Stub = { calls: 0, finish: () => undefined, callback: null, runCallback: async () => stub.callback?.() };
  d.startViewTransition = (cb: () => Promise<void>) => {
    stub.calls++;
    if (opts.throws) throw new Error("InvalidStateError");
    if (opts.runCallback !== false) stub.callback = cb;
    const finished = new Promise<void>((resolve) => (stub.finish = resolve));
    return { finished, ready: Promise.resolve(), updateCallbackDone: Promise.resolve() };
  };
  return stub;
}
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

{
  // The update runs once, inside the transition, flushed into the DOM, with the mark up for its length.
  const host = doc.createElement("div");
  doc.body.innerHTML = "";
  doc.body.appendChild(host);
  const rootR = createRoot(host);
  let setText: (v: string) => void = () => undefined;
  function Probe() {
    const [text, set] = React.useState("catalogue");
    setText = set;
    return React.createElement("p", { id: "screen" }, text);
  }
  await React.act(async () => rootR.render(React.createElement(Probe)));
  const stub = stubTransitions();
  let updates = 0;
  Swap.swapScreen(() => {
    updates++;
    setText("page");
  }, { id: "tubes", direction: "open" });
  check(updates === 0 && stub.calls === 1, "swap: the update has not run when the transition starts (the browser captures the old screen first)");
  check(root.getAttribute("data-vt") === "fade" && Swap.swapActive(), "swap: html[data-vt] is 'fade' for the transition's length");
  let flushedAtOnce = false;
  await React.act(async () => {
    const cb = stub.runCallback();
    // flushSync has put the new screen in the DOM by the time the callback's first await is reached.
    flushedAtOnce = doc.getElementById("screen")!.textContent === "page";
    await cb;
  });
  check(updates === 1 && flushedAtOnce, "swap: the callback runs the update once, flushed into the DOM at once");
  await wait(20);
  check(updates === 1, "swap: and never again");
  stub.finish();
  await wait(10);
  check(!root.hasAttribute("data-vt") && !Swap.swapActive() && named().length === 0, "swap: when the transition is over the mark and any name are gone");
  await React.act(async () => rootR.unmount());
}
{
  // Calm: the short crossfade, nothing named.
  rm.reduce = true;
  catalogue();
  const stub = stubTransitions();
  let updates = 0;
  doc.getElementById("tube-btn")!.addEventListener("click", () => Swap.swapScreen(() => updates++, { id: "tubes", direction: "open" }));
  doc.getElementById("tube-btn")!.dispatchEvent(new (globalThis as unknown as { MouseEvent: typeof MouseEvent }).MouseEvent("click", { bubbles: true, detail: 1 }));
  check(root.getAttribute("data-vt") === "calm" && named().length === 0, "calm (reduced motion): the 'calm' mark and nothing named");
  await stub.runCallback();
  stub.finish();
  await wait(10);
  check(updates === 1 && !root.hasAttribute("data-vt"), "calm: the update runs once and the mark goes");
  rm.reduce = false;
}
{
  // Normal with a tap: the tapped tile is named before the transition starts (the old screen is still up).
  catalogue();
  const stub = stubTransitions();
  // Browsers hand the handler's event over as window.event (happy-dom doesn't): stand it in.
  doc.getElementById("tube-btn")!.addEventListener("click", (e) => {
    g.window["event"] = e;
    Swap.swapScreen(() => undefined, { id: "tubes", direction: "open" });
  });
  doc.getElementById("tube-btn")!.dispatchEvent(new (globalThis as unknown as { MouseEvent: typeof MouseEvent }).MouseEvent("click", { bubbles: true, detail: 1 }));
  check(named().length === 1 && !!named()[0]!.closest("[data-practice-game='tubes']"), "swap: the tapped tile is named when the transition starts");
  stub.finish();
  await wait(10);
  S.clearShared();
}
{
  // Where it can't run: the update just runs, once, at once.
  let updates = 0;
  d.startViewTransition = undefined;
  Swap.swapScreen(() => updates++, { id: "tubes", direction: "open" });
  check(updates === 1 && !root.hasAttribute("data-vt"), "no startViewTransition: the update runs at once, unmarked");
  stubTransitions();
  Object.defineProperty(doc, "visibilityState", { configurable: true, value: "hidden" });
  Swap.swapScreen(() => updates++, { id: "tubes", direction: "open" });
  check(updates === 2 && !root.hasAttribute("data-vt"), "a hidden tab: the update runs at once");
  Object.defineProperty(doc, "visibilityState", { configurable: true, value: "visible" });
  Object.defineProperty(g.window["navigator"] as object, "webdriver", { configurable: true, value: true });
  delete g.window["__DUELZ_ALLOW_TRANSITIONS__"];
  Swap.swapScreen(() => updates++, { id: "tubes", direction: "open" });
  check(updates === 3 && !root.hasAttribute("data-vt"), "automation without the flag: the update runs at once");
  g.window["__DUELZ_ALLOW_TRANSITIONS__"] = true;
}
{
  // One at a time; a skipped callback or a throw still runs the update once.
  const stub = stubTransitions();
  let a = 0;
  let b = 0;
  Swap.swapScreen(() => a++, { id: "tubes", direction: "open" });
  Swap.swapScreen(() => b++, { id: "tubes", direction: "close" });
  check(b === 1 && stub.calls === 1, "swap: a second swap while one runs just runs its update (no second transition)");
  await stub.runCallback();
  stub.finish();
  await wait(10);
  check(a === 1 && b === 1, "swap: each update ran exactly once");
  const skipped = stubTransitions({ runCallback: false });
  let c = 0;
  Swap.swapScreen(() => c++, { id: "tubes", direction: "open" });
  await wait(30);
  check(c === 1, "swap: a transition whose callback the browser never calls still runs the update, once");
  skipped.finish();
  await wait(10);
  stubTransitions({ throws: true });
  let t = 0;
  Swap.swapScreen(() => t++, { id: "tubes", direction: "open" });
  await wait(30);
  check(t === 1 && !Swap.swapActive() && !root.hasAttribute("data-vt"), "swap: a throw from startViewTransition runs the update once and leaves nothing marked");
}

/* ------------------------------------------------------------------ 3. the CSS and the code */
const css = readFileSync("src/components/transitions/transitions.css", "utf8");
const bare = css.replace(/\/\*[\s\S]*?\*\//g, "");
check(!/@keyframes/.test(bare), "CSS: no keyframes of our own (nothing can end hidden)");
check(!/#[0-9a-fA-F]{3,8}\b|rgba?\(|\b\d+ms\b/.test(bare), "CSS: tokens only, no colours and no raw durations");
check(/html\[data-vt\]::view-transition-old\(root\)/.test(bare) && /html\[data-vt\]::view-transition-new\(root\)/.test(bare), "CSS: the root fade applies only while html[data-vt] is set");
check(/animation-duration: var\(--jz-dur-page\)/.test(bare) && /animation-duration: var\(--jz-dur-sheet-in\)/.test(bare), "CSS: the fade takes --jz-dur-page and the flight --jz-dur-sheet-in");
check(/html\[data-vt="calm"\][^{]*\{[^}]*--jz-dur-reduced/.test(bare.replace(/\n/g, " ")), "CSS: calm takes --jz-dur-reduced");
check(/@media \(prefers-reduced-motion: reduce\)[\s\S]*game-art[\s\S]*--jz-dur-reduced/.test(bare), "CSS: reduced motion shortens the flight too, whatever the script decided");
check(/object-fit: cover/.test(bare), "CSS: the two images fill the group (never stretched)");
const tokens = readFileSync("src/design/tokens.css", "utf8");
for (const t of ["--jz-dur-page", "--jz-ease", "--jz-dur-reduced", "--jz-dur-sheet-in"]) check(new RegExp(`${t}:`).test(tokens), `${t} is a design token`);

const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : /\.(ts|tsx)$/.test(f) ? [p] : [];
  });
const users = walk("src").filter((f) => /\.startViewTransition\(/.test(readFileSync(f, "utf8")) && !/\.d\.ts$/.test(f));
check(users.length === 1 && users[0]!.endsWith("transitions/screenSwap.ts"), `the only call of startViewTransition in src/ is the swap's (${users.join(", ")})`);
const router = readFileSync("src/router.tsx", "utf8");
check(!/ViewTransition/.test(router), "src/router.tsx has no view transition: screen changes are instant");
const practice = readFileSync("src/routes/practice.tsx", "utf8");
check((practice.match(/swapScreen\(/g) ?? []).length === 2, "practice.tsx calls swapScreen twice: openPage and closePage");
check(/swapScreen\(\(\) => \{\s*setPageType\(next\);/.test(practice) && /swapScreen\(shutPage, \{ id: pageType, direction: "close" \}\)/.test(practice), "practice.tsx: the open wraps setPageType + navigate, the close wraps shutPage");

/* ------------------------------------------------------------------ 4. the real app */
const CHROMIUM = [process.env["PLAYWRIGHT_CHROMIUM"], "/opt/pw-browsers/chromium", "/usr/bin/chromium"].find((p): p is string => Boolean(p && existsSync(p)));
if (!CHROMIUM) {
  console.log("FAIL: environment: no Chromium (set PLAYWRIGHT_CHROMIUM)");
  process.exit(1);
}
const PORT = 5540 + Math.floor(Math.random() * 300);
async function startServer(): Promise<{ origin: string; proc: ChildProcess | null }> {
  if (URL_ARG) return { origin: URL_ARG.replace(/\/$/, ""), proc: null };
  const proc = spawn("npx", ["vite", "dev", "--port", String(PORT), "--host", "127.0.0.1", "--strictPort"], { stdio: "ignore", detached: true, env: devServerEnv() });
  const origin = `http://127.0.0.1:${PORT}`;
  for (let i = 0; i < 120; i++) {
    try {
      if ((await fetch(`${origin}/practice`)).ok) return { origin, proc };
    } catch {
      /* not up yet */
    }
    await new Promise((r) => setTimeout(r, 1000));
  }
  throw new Error("dev server did not start");
}
const { chromium } = await import("playwright");
const browser = await chromium.launch({ executablePath: CHROMIUM });
const { origin, proc } = await startServer();
type Page = import("playwright").Page;

/** Wraps startViewTransition: at each call the screen and the names; at ready the game-art group's animations. */
function INIT(allow: boolean): void {
  const w = window as unknown as Record<string, unknown>;
  if (allow) w["__DUELZ_ALLOW_TRANSITIONS__"] = true;
  w["__DUELZ_ALLOW_SPLASH__"] = false;
  try {
    localStorage.setItem("duelz-terms:v1", JSON.stringify({ at: "2026-11-01" }));
  } catch {
    /* none */
  }
  w["__sh"] = [] as unknown[];
  const real = document.startViewTransition?.bind(document);
  if (!real) return;
  const holders = () => Array.from(document.querySelectorAll<HTMLElement>("*")).filter((el) => el.style.getPropertyValue("view-transition-name") === "game-art").length;
  (document as unknown as { startViewTransition: unknown }).startViewTransition = (arg: unknown) => {
    const record: Record<string, unknown> = {
      oldHolders: holders(),
      pageAtCall: !!document.querySelector("[data-game-page]"),
      markAtCall: document.documentElement.getAttribute("data-vt"),
      groups: [],
    };
    (w["__sh"] as unknown[]).push(record);
    const t = real(arg as never);
    t.updateCallbackDone.then(() => {
      record["newHolders"] = holders();
      record["pageAfterUpdate"] = !!document.querySelector("[data-game-page]");
    }).catch(() => undefined);
    t.ready
      .then(() => {
        const groups = document
          .getAnimations()
          .filter((a) => (a.effect as unknown as { pseudoElement?: string })?.pseudoElement === "::view-transition-group(game-art)");
        record["groups"] = groups.map((a) => ({
          frames: (a.effect as KeyframeEffect).getKeyframes().map((k) => ({ w: String(k["width"] ?? ""), h: String(k["height"] ?? "") })),
          ms: (a.effect as KeyframeEffect).getTiming().duration,
        }));
        record["rootFade"] = document.getAnimations().some((a) => /view-transition-(old|new)\(root\)/.test(String((a.effect as unknown as { pseudoElement?: string })?.pseudoElement ?? "")));
        record["ready"] = true;
      })
      .catch(() => (record["skipped"] = true));
    return t;
  };
}
type Rec = { oldHolders: number; newHolders?: number; pageAtCall: boolean; pageAfterUpdate?: boolean; markAtCall: string | null; groups: { frames: { w: string; h: string }[]; ms: number }[]; rootFade?: boolean };
const records = (page: Page) => page.evaluate(() => (window as unknown as { __sh?: Record<string, unknown>[] }).__sh ?? []) as Promise<Rec[]>;
const hydrated = (page: Page, selector: string) =>
  page.waitForFunction((sel) => {
    const el = document.querySelector(sel);
    return !!el && Object.keys(el).some((key) => key.startsWith("__react"));
  }, selector, { timeout: 120_000 });
const waitRecords = (page: Page, n: number) =>
  page.waitForFunction((count) => {
    const list = (window as unknown as { __sh?: { ready?: boolean; skipped?: boolean }[] }).__sh ?? [];
    return list.length >= count && list.slice(0, count).every((r) => r.ready || r.skipped);
  }, n, { timeout: 180_000 });
const settle = (page: Page) => page.waitForTimeout(1000);
const px = (v: string) => Number.parseFloat(v);
const leftBehind = (page: Page) =>
  page.evaluate(() => ({
    names: Array.from(document.querySelectorAll<HTMLElement>("*")).filter((el) => el.style.getPropertyValue("view-transition-name") !== "").length,
    mark: document.documentElement.hasAttribute("data-vt"),
  }));

try {
  for (const [w, h] of [[390, 844], [375, 667]] as const) {
    for (const reduced of [false, true]) {
      const label = `${w}×${h}${reduced ? " reduced motion" : ""}`;
      const context = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: reduced ? "reduce" : "no-preference" });
      const page = await context.newPage();
      await page.addInitScript(INIT, true);
      await page.goto(`${origin}/practice`, { waitUntil: "load", timeout: 180_000 });
      await page.waitForSelector("[data-practice-game] button", { timeout: 180_000 });
      await hydrated(page, "[data-practice-game] button");
      const wrapper = page.locator("[data-practice-game]").first();
      const id = (await wrapper.getAttribute("data-practice-game"))!;
      const tileBox = (await wrapper.locator("[data-game-icon]").first().boundingBox())!;

      // Open by tap.
      await wrapper.locator("button").first().click();
      await waitRecords(page, 1);
      await page.waitForSelector("[data-game-page]", { timeout: 60_000 });
      await settle(page);
      let list = await records(page);
      const open = list[0]!;
      const pageBox = (await page.locator("[data-game-page] [data-game-icon]").first().boundingBox())!;
      check(list.length === 1, `${label}: opening ${id}: one view transition (${list.length})`);
      check(open.pageAtCall === false, `${label}: opening ${id}: the OLD screen is still the catalogue when the transition starts (the fade is real)`);
      check(open.markAtCall === (reduced ? "calm" : "fade"), `${label}: opening ${id}: marked '${reduced ? "calm" : "fade"}' (${open.markAtCall})`);
      check(open.rootFade === true, `${label}: opening ${id}: the screen cross-fades`);
      if (reduced) {
        check(open.oldHolders === 0 && (open.newHolders ?? 0) === 0 && open.groups.length === 0, `${label}: opening ${id}: nothing named, no flight (the plain crossfade)`);
      } else {
        check(open.oldHolders === 1 && (open.newHolders ?? 0) === 1, `${label}: opening ${id}: exactly one element holds the name in each state (${open.oldHolders}/${open.newHolders})`);
        check(open.groups.length === 1, `${label}: opening ${id}: one game-art group animates (${open.groups.length})`);
        const g0 = open.groups[0];
        const first = g0?.frames[0];
        const last = g0?.frames[g0.frames.length - 1];
        check(!!first && Math.abs(px(first.w) - tileBox.width) <= 3, `${label}: the flight starts at the tile's size (${first?.w} vs ${Math.round(tileBox.width)})`);
        check(!!last && Math.abs(px(last.w) - pageBox.width) <= 3, `${label}: the flight ends at the page art's size (${last?.w} vs ${Math.round(pageBox.width)})`);
        check(!!g0 && g0.ms >= 250 && g0.ms <= 320, `${label}: the flight takes the movement token's time (${g0?.ms} ms)`);
      }
      let left = await leftBehind(page);
      check(left.names === 0 && !left.mark, `${label}: nothing left named or marked after opening`);

      // Back by tap.
      await page.locator("[data-game-page-back]").click();
      await waitRecords(page, 2);
      await page.waitForSelector("[data-practice-game]", { timeout: 60_000 });
      await settle(page);
      list = await records(page);
      const back = list[1]!;
      check(list.length === 2 && back.pageAtCall === true, `${label}: Back: the OLD screen is the page when the transition starts (${list.length} transitions)`);
      check((await page.locator("[data-game-page]").count()) === 0 && (await page.locator("[data-practice-game]").count()) > 0, `${label}: Back ends on the catalogue`);
      if (reduced) check(back.groups.length === 0 && back.rootFade === true, `${label}: Back: the plain crossfade, no flight`);
      else {
        check(back.oldHolders === 1 && (back.newHolders ?? 0) === 1 && back.groups.length === 1, `${label}: Back: one name each side and one group (${back.oldHolders}/${back.newHolders}/${back.groups.length})`);
        const g1 = back.groups[0];
        const first = g1?.frames[0];
        const last = g1?.frames[g1.frames.length - 1];
        check(!!first && Math.abs(px(first.w) - pageBox.width) <= 3 && !!last && Math.abs(px(last.w) - tileBox.width) <= 3, `${label}: Back flies from the page art's size to the tile's (${first?.w} → ${last?.w})`);
      }
      left = await leftBehind(page);
      check(left.names === 0 && !left.mark, `${label}: nothing left named or marked after Back`);

      // The keyboard: Enter on the tile, Enter on Back.
      await wrapper.locator("button").first().focus();
      await page.keyboard.press("Enter");
      await waitRecords(page, 3);
      await page.waitForSelector("[data-game-page]", { timeout: 60_000 });
      await settle(page);
      list = await records(page);
      check(list.length === 3 && list[2]!.pageAtCall === false && (reduced ? list[2]!.groups.length === 0 : list[2]!.groups.length === 1), `${label}: Enter on a tile opens the page by the same path (${reduced ? "crossfade" : "flight"})`);
      await page.locator("[data-game-page-back]").focus();
      await page.keyboard.press("Enter");
      await waitRecords(page, 4);
      await page.waitForSelector("[data-practice-game]", { timeout: 60_000 });
      await settle(page);
      list = await records(page);
      check(list.length === 4 && list[3]!.pageAtCall === true && (await page.locator("[data-game-page]").count()) === 0, `${label}: Enter on Back closes it by the same path`);

      // The browser's own Back: the page closes at once, with no transition.
      await wrapper.locator("button").first().click();
      await waitRecords(page, 5);
      await page.waitForSelector("[data-game-page]", { timeout: 60_000 });
      await settle(page);
      await page.goBack();
      await page.waitForSelector("[data-practice-game]", { timeout: 60_000 });
      await settle(page);
      list = await records(page);
      check(list.length === 5 && (await page.locator("[data-game-page]").count()) === 0 && !page.url().includes("page="), `${label}: the browser's Back closes the page instantly, with no transition (${list.length} transitions)`);

      // A tab change is instant: no transition at all.
      await page.locator("[data-app-tabbar] [data-tab='play']").first().click();
      await page.waitForURL((u) => u.pathname === "/", { timeout: 60_000 });
      await settle(page);
      await page.locator("[data-app-tabbar] [data-tab='practice']").first().click();
      await page.waitForSelector("[data-practice-game]", { timeout: 120_000 });
      await settle(page);
      list = await records(page);
      check(list.length === 5, `${label}: tab changes (Games → Home → Games) run no transition (${list.length - 5} new)`);
      await context.close();
    }
  }

  // A page opened by link, then closed: no tile to return to, so nothing flies.
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await context.newPage();
    await page.addInitScript(INIT, true);
    await page.goto(`${origin}/practice?page=tubes`, { waitUntil: "load", timeout: 180_000 });
    await page.waitForSelector("[data-game-page-back]", { timeout: 180_000 });
    await hydrated(page, "[data-game-page-back]");
    await page.locator("[data-game-page-back]").click();
    await waitRecords(page, 1);
    await page.waitForSelector("[data-practice-game]", { timeout: 60_000 });
    await settle(page);
    const rec = (await records(page))[0]!;
    check(rec.oldHolders === 0 && rec.groups.length === 0, `a page opened by link, then closed: no flight (holders ${rec.oldHolders}, groups ${rec.groups.length})`);
    await context.close();
  }
  // Automation without the flag: nothing runs and the page still opens and closes.
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await context.newPage();
    await page.addInitScript(INIT, false);
    await page.goto(`${origin}/practice`, { waitUntil: "load", timeout: 180_000 });
    await page.waitForSelector("[data-practice-game] button", { timeout: 180_000 });
    await hydrated(page, "[data-practice-game] button");
    await page.locator("[data-practice-game] button").first().click();
    await page.waitForSelector("[data-game-page]", { timeout: 60_000 });
    await page.locator("[data-game-page-back]").click();
    await page.waitForSelector("[data-practice-game]", { timeout: 60_000 });
    await settle(page);
    check((await records(page)).length === 0, "automation without the flag: the page opens and closes with no transition");
    await context.close();
  }
} catch (err) {
  check(false, `the real app: threw ${err instanceof Error ? (err.stack ?? err.message).split("\n").slice(0, 3).join(" | ") : String(err)}`);
} finally {
  await browser.close();
  if (proc?.pid) {
    try {
      process.kill(-proc.pid, "SIGTERM");
    } catch {
      /* already gone */
    }
  }
}

if (failures.length) {
  console.error(`FAIL transitions-check: ${failures.length} failed (${passes} passed)`);
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}
console.log(`PASS transitions-check (${passes} assertions)`);
process.exit(0);
