/**
 * transitions-check (Lane D, 29 Nov 2026; src/components/transitions/): the light crossfade between the app's own browsing
 * screens, with its calm version under reduced motion. Part 1 needs no browser; part 2 plays the real app in headless
 * Chromium on its own dev server (~1 min).
 *
 *  1. The rules (no browser): which navigations get a transition (browsing screen to browsing screen, a new path or a
 *     game's page opening or closing; never the first screen, a chip or filter, a practice round, a room, a daily or
 *     challenge run, a rated match or a tournament), calm for reduced motion or Battery saver; the router's
 *     `defaultViewTransition` and html[data-vt] set per navigation from `onBeforeLoad` and the attribute dropped
 *     after the commit; nothing under automation, in a hidden tab or without `startViewTransition`.
 *  2. The CSS (no browser): a duration and an easing on the root's pseudo-elements from tokens only (--jz-dur-page, --jz-ease,
 *     --jz-dur-reduced), no keyframes of our own (nothing can end hidden), the reduced-motion rule.
 *  3. The real app (Chromium, 390×844 and 375×667): Home → Games runs one view transition (fade), Games → You
 *     one more, the page ends on the new screen with the chrome in place and html[data-vt] gone; under
 *     prefers-reduced-motion the same navigation is the calm one; opening a game's page and Back fade; opening a room
 *     (/duel/…) runs none; with automation and no flag nothing runs. (A chip, a search word and a hash are part 1's
 *     rules: they never reach `startViewTransition`.)
 *
 *   bun scripts/transitions-check.tsx [--url=<origin>]
 */
import { spawn, type ChildProcess } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";

import { Window } from "happy-dom";

const args = process.argv.slice(2);
const URL_ARG = args.find((a) => a.startsWith("--url="))?.slice(6);
const failures: string[] = [];
let passes = 0;
const check = (ok: boolean, what: string) => {
  if (ok) passes++;
  else failures.push(what);
};

/* ------------------------------------------------------------------ 1. the rules */
const win = new Window({ url: "https://joulz.uk/" });
for (const key of ["window", "document", "navigator", "HTMLElement", "Element", "Node", "Event", "CustomEvent", "localStorage", "sessionStorage", "location", "MutationObserver"]) {
  const value = (win as unknown as Record<string, unknown>)[key];
  const bind = typeof value === "function" && !/^[A-Z]/.test(key);
  Object.defineProperty(globalThis, key, { configurable: true, writable: true, value: bind ? (value as (...a: unknown[]) => unknown).bind(win) : value });
}
const T = await import("../src/components/transitions/routeTransitions");
const loc = (pathname: string, search: Record<string, string> = {}) => ({ pathname, search });
const mode = (from: ReturnType<typeof loc> | undefined, to: ReturnType<typeof loc>, calm = false) => T.transitionMode(from, to, calm);

check(mode(loc("/"), loc("/practice")) === "fade", "Home → Games fades");
check(mode(loc("/practice"), loc("/more")) === "fade", "Games → More fades");
check(mode(loc("/more"), loc("/profile")) === "fade", "More → Profile fades");
check(mode(loc("/"), loc("/practice"), true) === "calm", "calm when asked");
check(mode(undefined, loc("/practice")) === null, "the first screen has no transition");
check(mode(loc("/practice"), loc("/practice", { page: "tubes" })) === "fade", "a game's page opening fades");
check(mode(loc("/practice", { page: "tubes" }), loc("/practice")) === "fade", "a game's page closing fades");
check(mode(loc("/practice", { page: "tubes" }), loc("/practice", { page: "hanoi" })) === "fade", "one game's page to another fades");
check(mode(loc("/practice"), loc("/practice", { q: "word" })) === null, "a search word runs none");
check(mode(loc("/practice"), loc("/practice")) === null, "the same screen runs none (a filter, a chip, a hash)");
check(mode(loc("/practice", { page: "tubes" }), loc("/practice", { page: "tubes", q: "x" })) === null, "the same game page with a new search word runs none");
check(mode(loc("/practice"), loc("/practice", { game: "tubes" })) === null, "into a practice round: none");
check(mode(loc("/practice", { game: "tubes" }), loc("/practice")) === null, "out of a practice round: none");
for (const path of ["/duel/ABCD", "/rooms", "/rated", "/daily", "/challenge", "/tournament", "/replay-lab", "/terms", "/dev-design"]) {
  check(mode(loc("/"), loc(path)) === null, `Home → ${path}: none`);
  check(mode(loc(path), loc("/")) === null, `${path} → Home: none`);
}
check(mode(loc("/profile/"), loc("/more/")) === "fade", "a trailing slash is the same screen");
check(T.TRANSITION_SCREENS.every((p) => !/duel|rated|rooms|daily$|challenge$|tournament$/.test(p)), "no room, round, run, rated or tournament screen is on the list");

// The router wiring, with a fake router and a stand-in startViewTransition.
type Handler = (event: { fromLocation?: ReturnType<typeof loc>; toLocation: ReturnType<typeof loc> }) => void;
function fakeRouter() {
  const handlers: Record<string, Handler[]> = {};
  const router = {
    options: { defaultViewTransition: undefined as boolean | undefined },
    subscribe(type: string, fn: Handler) {
      (handlers[type] ??= []).push(fn);
      return () => void (handlers[type] = (handlers[type] ?? []).filter((h) => h !== fn));
    },
  };
  const emit = (type: string, event: Parameters<Handler>[0]) => (handlers[type] ?? []).forEach((h) => h(event));
  return { router, emit, handlers };
}
const docEl = (globalThis as unknown as { document: Document }).document;
const root = docEl.documentElement;
const d = docEl as unknown as { startViewTransition?: unknown; visibilityState: string };
Object.defineProperty(docEl, "visibilityState", { configurable: true, value: "visible" });
d.startViewTransition = () => ({});
(globalThis as unknown as { window: Record<string, unknown> }).window["__DUELZ_ALLOW_TRANSITIONS__"] = true;
const rm = { reduce: false };
(window as unknown as { matchMedia: (q: string) => { matches: boolean } }).matchMedia = (q: string) => ({ matches: /reduced-motion/.test(q) && rm.reduce });
{
  const { router, emit } = fakeRouter();
  const off = T.installRouteTransitions(router as never);
  emit("onBeforeLoad", { fromLocation: loc("/"), toLocation: loc("/practice") });
  check(router.options.defaultViewTransition === true && root.getAttribute("data-vt") === "fade", "onBeforeLoad: a browsing navigation turns the transition on and marks the page");
  emit("onBeforeLoad", { fromLocation: loc("/practice"), toLocation: loc("/duel/ABCD") });
  check(router.options.defaultViewTransition === false && !root.hasAttribute("data-vt"), "onBeforeLoad: a room navigation turns it off and clears the mark");
  rm.reduce = true;
  emit("onBeforeLoad", { fromLocation: loc("/"), toLocation: loc("/more") });
  check(root.getAttribute("data-vt") === "calm", "reduced motion: the calm mark");
  rm.reduce = false;
  emit("onBeforeLoad", { fromLocation: loc("/"), toLocation: loc("/more") });
  emit("onResolved", { toLocation: loc("/more") });
  check(root.getAttribute("data-vt") === "fade", "the mark stays through the commit (the animation runs after it)");
  await new Promise((r) => setTimeout(r, T.TRANSITION_HOLD_MS + 80));
  check(!root.hasAttribute("data-vt"), `the mark is gone ${T.TRANSITION_HOLD_MS} ms after the commit`);
  emit("onBeforeLoad", { fromLocation: loc("/"), toLocation: loc("/more") });
  emit("onBeforeLoad", { fromLocation: loc("/more"), toLocation: loc("/more") });
  check(router.options.defaultViewTransition === false, "a later load of the same screen (a refresh) is off again");
  off();
  check(!root.hasAttribute("data-vt"), "unsubscribing clears the mark");
}
{
  const { router, emit } = fakeRouter();
  T.installRouteTransitions(router as never);
  d.startViewTransition = undefined;
  emit("onBeforeLoad", { fromLocation: loc("/"), toLocation: loc("/practice") });
  check(router.options.defaultViewTransition === false, "a browser without startViewTransition: off");
  d.startViewTransition = () => ({});
  Object.defineProperty(docEl, "visibilityState", { configurable: true, value: "hidden" });
  emit("onBeforeLoad", { fromLocation: loc("/"), toLocation: loc("/practice") });
  check(router.options.defaultViewTransition === false, "a hidden tab: off");
  Object.defineProperty(docEl, "visibilityState", { configurable: true, value: "visible" });
  Object.defineProperty(navigator, "webdriver", { configurable: true, value: true });
  delete (window as unknown as Record<string, unknown>)["__DUELZ_ALLOW_TRANSITIONS__"];
  emit("onBeforeLoad", { fromLocation: loc("/"), toLocation: loc("/practice") });
  check(router.options.defaultViewTransition === false, "under automation with no flag: off");
  (window as unknown as Record<string, unknown>)["__DUELZ_ALLOW_TRANSITIONS__"] = true;
  emit("onBeforeLoad", { fromLocation: loc("/"), toLocation: loc("/practice") });
  check(router.options.defaultViewTransition === true, "under automation with the flag: on");
}
const router = readFileSync("src/router.tsx", "utf8");
check(/installRouteTransitions\(router\)/.test(router), "src/router.tsx installs the transitions on the router it creates");
check(!/defaultViewTransition/.test(router), "the router's option is set per navigation, never globally");

/* ------------------------------------------------------------------ 2. the CSS */
const css = readFileSync("src/components/transitions/transitions.css", "utf8");
check(!/@keyframes/.test(css), "no keyframes of our own (nothing can end hidden)");
check(!/#[0-9a-fA-F]{3,8}\b|rgba?\(|\b\d+ms\b/.test(css.replace(/\/\*[\s\S]*?\*\//g, "")), "tokens only: no colours and no raw durations");
check(/view-transition-old\(root\)/.test(css) && /view-transition-new\(root\)/.test(css) && /view-transition-group\(root\)/.test(css), "the root's three pseudo-elements are styled");
check(/animation-duration: var\(--jz-dur-page\)/.test(css) && /animation-timing-function: var\(--jz-ease\)/.test(css), "a normal fade takes --jz-dur-page and --jz-ease");
check(/data-vt="calm"[^{]*\{[^}]*--jz-dur-reduced/.test(css.replace(/\n/g, " ")), "calm takes --jz-dur-reduced");
check(/@media \(prefers-reduced-motion: reduce\)[\s\S]*--jz-dur-reduced/.test(css), "reduced motion is always the calm duration, whatever the script decided");
check(/translate|scale|rotate|transform/.test(css.replace(/\/\*[\s\S]*?\*\//g, "")) === false, "nothing moves: the root only fades");
const tokens = readFileSync("src/design/tokens.css", "utf8");
for (const t of ["--jz-dur-page", "--jz-ease", "--jz-dur-reduced"]) check(new RegExp(`${t}:`).test(tokens), `${t} is a design token`);

/* ------------------------------------------------------------------ 3. the real app */
const CHROMIUM = [process.env["PLAYWRIGHT_CHROMIUM"], "/opt/pw-browsers/chromium", "/usr/bin/chromium"].find((p): p is string => Boolean(p && existsSync(p)));
if (!CHROMIUM) {
  console.log("FAIL: environment: no Chromium (set PLAYWRIGHT_CHROMIUM)");
  process.exit(1);
}
const PORT = 5540 + Math.floor(Math.random() * 300);
async function startServer(): Promise<{ origin: string; proc: ChildProcess | null }> {
  if (URL_ARG) return { origin: URL_ARG.replace(/\/$/, ""), proc: null };
  const proc = spawn("npx", ["vite", "dev", "--port", String(PORT), "--host", "127.0.0.1", "--strictPort"], { stdio: "ignore", detached: true });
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

/** Counts document.startViewTransition calls (with the page's data-vt at the call), and ends each. */
const INIT = (allow: boolean) => () => {
  (window as unknown as Record<string, unknown>)["__vt"] = [] as string[];
  if (typeof document.startViewTransition === "function") {
    const real = document.startViewTransition.bind(document);
    (document as unknown as { startViewTransition: unknown }).startViewTransition = (arg: unknown) => {
      ((window as unknown as Record<string, string[]>)["__vt"] as string[]).push(document.documentElement.getAttribute("data-vt") ?? "");
      return real(arg as never);
    };
  }
  void allow;
};
const vtCalls = (page: import("playwright").Page) => page.evaluate(() => (window as unknown as Record<string, string[]>)["__vt"] ?? []);
const hydrated = (page: import("playwright").Page, selector: string) =>
  page.waitForFunction((sel) => {
    const el = document.querySelector(sel);
    return !!el && Object.keys(el).some((key) => key.startsWith("__react"));
  }, selector, { timeout: 120_000 });
const settle = (page: import("playwright").Page) => page.waitForTimeout(T.TRANSITION_HOLD_MS + 250);

try {
  for (const [w, h] of [[390, 844], [375, 667]] as const) {
    for (const reduced of [false, true]) {
      const label = `${w}×${h}${reduced ? " reduced motion" : ""}`;
      const context = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: reduced ? "reduce" : "no-preference" });
      const page = await context.newPage();
      await page.addInitScript(INIT(true));
      await page.addInitScript(() => {
        (window as unknown as Record<string, unknown>)["__DUELZ_ALLOW_TRANSITIONS__"] = true;
        (window as unknown as Record<string, unknown>)["__DUELZ_ALLOW_SPLASH__"] = false;
        try {
          localStorage.setItem("duelz-terms:v1", JSON.stringify({ at: "2026-11-01" }));
        } catch {
          /* none */
        }
      });
      await page.goto(`${origin}/`, { waitUntil: "load", timeout: 180_000 });
      await hydrated(page, "[data-app-tabbar] [data-tab='practice']");
      const tab = (id: string) => page.locator(`[data-app-tabbar] [data-tab='${id}']`).first();
      check((await vtCalls(page)).length === 0, `${label}: loading the first screen runs no transition`);
      await tab("practice").click();
      await page.waitForURL(/\/practice/, { timeout: 30_000 });
      // A cold dev server compiles the Games screen on its first visit: the transition starts when it is ready.
      await page.waitForSelector("[data-practice-game]", { timeout: 180_000 });
      await settle(page);
      let calls = await vtCalls(page);
      check(calls.length === 1 && calls[0] === (reduced ? "calm" : "fade"), `${label}: Home → Games runs one ${reduced ? "calm" : "fade"} transition (calls: ${calls.join(",") || "none"})`);
      check((await page.locator("html").getAttribute("data-vt")) === null, `${label}: html[data-vt] is gone after it`);
      check((await page.locator("[data-app-tabbar]").count()) === 1 && (await page.locator("[data-practice-game]").count()) > 0, `${label}: it ended on the Games screen with the tab bar in place`);
      const opacity = await page.evaluate(() => getComputedStyle(document.body).opacity);
      check(opacity === "1", `${label}: the page ends fully visible`);
      // Open a game's page and come back: two fades (the game's page is the same route with ?page=).
      await page.evaluate(() => ((window as unknown as Record<string, string[]>)["__vt"]!.length = 0));
      const tile = page.locator("[data-practice-game]").first();
      await hydrated(page, "[data-practice-game] button");
      await tile.locator("button").first().click();
      await page.waitForURL(/page=/, { timeout: 30_000 });
      await settle(page);
      calls = await vtCalls(page);
      check(calls.length === 1 && calls[0] === (reduced ? "calm" : "fade"), `${label}: opening a game's page runs one transition (calls: ${calls.join(",") || "none"})`);
      check((await page.locator("[data-game-page]").count()) === 1, `${label}: the game's page is on screen after it`);
      await page.locator("[data-game-page-back]").click();
      await page.waitForURL((u) => !u.searchParams.has("page"), { timeout: 30_000 });
      await settle(page);
      calls = await vtCalls(page);
      check(calls.length === 2, `${label}: Back from the game's page runs one more (calls: ${calls.length})`);
      check((await page.locator("[data-game-page]").count()) === 0 && (await page.locator("[data-practice-game]").count()) > 0, `${label}: Back ends on the catalogue`);
      // More, then Profile.
      await tab("you").click();
      await page.waitForURL(/\/(more|profile)/, { timeout: 30_000 });
      // The You screen is compiled on its first visit (a cold dev server): its transition starts when it is ready.
      await page.waitForFunction(() => ((window as unknown as Record<string, string[]>)["__vt"]?.length ?? 0) >= 3, undefined, { timeout: 180_000 });
      await settle(page);
      check((await vtCalls(page)).length === 3, `${label}: Games → You runs one more (calls: ${(await vtCalls(page)).length})`);
      await context.close();
    }
  }

  // Never into a room; nothing under automation with no flag.
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await context.newPage();
    await page.addInitScript(INIT(true));
    await page.addInitScript(() => ((window as unknown as Record<string, unknown>)["__DUELZ_ALLOW_TRANSITIONS__"] = true));
    await page.goto(`${origin}/`, { waitUntil: "load", timeout: 180_000 });
    await hydrated(page, "[data-app-tabbar] [data-tab='practice']");
    await page.evaluate(async () => {
      const w = window as unknown as { __TSR_ROUTER__?: { navigate: (o: unknown) => Promise<void> } };
      await w.__TSR_ROUTER__?.navigate({ to: "/duel/$code", params: { code: "ZZZZ" } });
    });
    await page.waitForTimeout(T.TRANSITION_HOLD_MS);
    const calls = await vtCalls(page);
    const routerFound = await page.evaluate(() => !!(window as unknown as { __TSR_ROUTER__?: unknown }).__TSR_ROUTER__);
    check(routerFound, "the dev app exposes its router (window.__TSR_ROUTER__), so the room navigation below is real");
    check(page.url().includes("/duel/ZZZZ"), "the room navigation happened");
    check(calls.length === 0, `Home → a room runs no transition (calls: ${calls.join(",") || "none"})`);
    await context.close();
  }
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await context.newPage();
    await page.addInitScript(INIT(false));
    await page.goto(`${origin}/`, { waitUntil: "load", timeout: 180_000 });
    await hydrated(page, "[data-app-tabbar] [data-tab='practice']");
    await page.locator("[data-app-tabbar] [data-tab='practice']").first().click();
    await page.waitForURL(/\/practice/, { timeout: 30_000 });
    await settle(page);
    check((await vtCalls(page)).length === 0, "automation with no flag: Home → Games runs no transition");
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
