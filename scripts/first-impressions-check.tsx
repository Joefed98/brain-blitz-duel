/**
 * first-impressions-check (wave 1, first impressions, 10 Nov 2026; happy-dom, ~2 s): the welcome's rules,
 * the error boundary and the art the empty and error screens draw.
 *
 *  1. Captain Joulz's pictures (public/art/) are the approved art (docs/art/svg/) byte for byte.
 *  2. The first-time welcome's rules (src/lib/firstOpen.ts; docs/welcome.md), for the front door: a device with no history
 *     here is owed it; switched off, under automation, or for a device that knows this app in any way (Home opened, a game
 *     played, a name, an account, a player session) nothing shows, and it never does later.
 *  3. Links: a first open through any address that points somewhere (a room, an invite, a challenge, the Daily, a game, a
 *     shared ?ref=) goes there and that device never sees the welcome; advertising tags on the front door change nothing. With
 *     no connection it is still owed; once a game is dealt it is over. The keys it reads by name are the app's own.
 *  4. Nothing is left of the onboarding it replaced, and its screens load only on the open that shows them.
 *  5. The error boundary: a route that throws, under a root whose errorComponent draws RouteErrorScreen (as
 *     src/routes/__root.tsx's does), shows "That one’s on us" with Refresh and Back home, and records one
 *     error_shown with the short code page_error (chunk_load for a missing build file), never the error's text.
 *
 *   bun scripts/first-impressions-check.tsx
 */
import { existsSync, readFileSync } from "node:fs";

const failures: string[] = [];
let checks = 0;
const check = (ok: boolean, message: string) => {
  checks++;
  if (!ok) {
    failures.push(message);
    console.log(`FAIL ${message}`);
  }
};

/* ------------------------------------------------------------------ 1. the art */
for (const pose of ["ready", "win"] as const) {
  const approved = readFileSync(`docs/art/svg/captain-joulz-${pose}.svg`);
  const served = readFileSync(`public/art/captain-joulz-${pose}.svg`);
  check(approved.equals(served), `public/art/captain-joulz-${pose}.svg is the approved art byte for byte`);
}
const { CAPTAIN_ART } = await import("../src/design/art/Captain");
check(
  Object.entries(CAPTAIN_ART).every(([pose, url]) => url === `/art/captain-joulz-${pose}.svg`),
  "Captain draws only the approved files",
);

/* ------------------------------------------------------------------ the page */
const { Window } = await import("happy-dom");
const win = new Window({ url: "https://joulz.uk/" });
for (const key of ["window", "document", "navigator", "HTMLElement", "Element", "Node", "Event", "KeyboardEvent", "PointerEvent", "MouseEvent", "HTMLButtonElement", "HTMLAnchorElement", "getComputedStyle", "matchMedia", "requestAnimationFrame", "cancelAnimationFrame", "localStorage", "sessionStorage", "MutationObserver", "CustomEvent", "location", "history", "scrollTo"] as const) {
  const value = (win as unknown as Record<string, unknown>)[key];
  const bind = typeof value === "function" && !/^[A-Z]/.test(key);
  Object.defineProperty(globalThis, key, { configurable: true, writable: true, value: bind ? (value as (...a: unknown[]) => unknown).bind(win) : value });
}
// Analytics never sends from an automated browser (lib/analytics/clientEvents.ts): the queue is what we read.
Object.defineProperty(win.navigator, "webdriver", { configurable: true, value: true });
(globalThis as { ResizeObserver?: unknown }).ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
(win as unknown as { ResizeObserver: unknown }).ResizeObserver = (globalThis as { ResizeObserver?: unknown }).ResizeObserver;
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const React = await import("react");
const { act } = await import("react");
const { createRoot } = await import("react-dom/client");
const firstOpen = await import("../src/lib/firstOpen");
const { FIRST_GAME_ON_OPEN } = await import("../src/config/betaConfig");
const { ONBOARDING_KEY } = await import("../src/lib/onboarding");

const fresh = () => {
  localStorage.clear();
  sessionStorage.clear();
};
const setOn = (on: boolean | undefined) => {
  (window as unknown as { __DUELZ_FIRST_GAME__?: boolean }).__DUELZ_FIRST_GAME__ = on;
};
const at = (path: string) => {
  const [pathname, search = ""] = path.split("?");
  return { pathname: pathname!, search: search ? `?${search}` : "" };
};

/* ------------------------------------------------------------------ 2. who sees it, at the front door */
const rootSource = readFileSync("src/routes/__root.tsx", "utf8");
const { ACCOUNT_CACHE_KEY } = await import("../src/lib/account/accountApi");
const { setStoredName, getStoredName } = await import("../src/lib/duel/session");
const { notePracticePlayed } = await import("../src/lib/duel/practiceRecent");
const automated = (on: boolean) => Object.defineProperty(win.navigator, "webdriver", { configurable: true, value: on });
const online = (on: boolean) => Object.defineProperty(win.navigator, "onLine", { configurable: true, value: on });
// The module remembers what it decided (a phone with storage blocked), so each open runs in a fresh copy.
let opens = 0;
const open = async (path: string) => {
  const mod = (await import(`../src/lib/firstOpen.ts?case=${++opens}`)) as typeof firstOpen;
  return { shows: mod.decideWelcome(at(path)), mod };
};
/** A new device opens the app at `path`, then its own front door again. */
const first = async (path: string, before?: () => void) => {
  fresh();
  before?.();
  const one = await open(path);
  return { shows: one.shows, mod: one.mod, later: (await open("/")).shows };
};

check(FIRST_GAME_ON_OPEN === true, "the welcome is switched on (FIRST_GAME_ON_OPEN)");
setOn(undefined);
fresh();
check(!(await open("/")).shows && localStorage.length === 0 && sessionStorage.length === 0, "an automated browser sees nothing and nothing is written");
automated(false);
check((await first("/")).shows, "a device with no history here sees it, with no check's override");
setOn(false);
fresh();
check(!(await open("/")).shows && localStorage.length === 0, "switched off: nothing shows and nothing is written");
setOn(undefined);

const KNOWN: [string, () => void][] = [
  ["opened Home before", () => localStorage.setItem(ONBOARDING_KEY, "1")],
  ["kept a name", () => setStoredName("Swift Volt 48")],
  ["has an account here", () => localStorage.setItem(ACCOUNT_CACHE_KEY, JSON.stringify({ kind: "account" }))],
  ["has a player session", () => localStorage.setItem("sb-abc-auth-token", "{}")],
];
for (const [what, before] of KNOWN) {
  const { shows, later } = await first("/", before);
  check(!shows && !later, `a device that ${what} never sees it`);
}
fresh();
setStoredName("Swift Volt 48");
check(getStoredName() === "Swift Volt 48" && localStorage.getItem("duelz_display_name") === "Swift Volt 48", "the name's key, read by name in firstOpen.ts, is session.ts's own");
check(ACCOUNT_CACHE_KEY === "duelz-account:v1", "the account card's key, read by name in firstOpen.ts, is accountApi.ts's own");

/* ------------------------------------------------------------------ 3. links, no connection, once */
for (const path of ["/duel/ABCD", "/c/K7QM2X", "/challenge?code=K7QM2X", "/daily?kind=puzzle", "/practice?game=numhunt", "/practice", "/?ref=share&room=ABCD", "/?ref=share", "/tournaments", "/account", "/terms"]) {
  const { shows, later } = await first(path);
  check(!shows, `a first open through ${path} goes where it points`);
  // Changed 27 Dec 2026 (Joe: a dead or failed invitation does not use up the guided first game): an invitation leaves it owed.
  if (/^\/(duel|c)\/|^\/challenge|^\/\?ref=share/.test(path)) check(later, `after a first open through the invitation ${path}, the front door still offers it`);
  else check(!later, `after a first open through ${path}, the front door never shows it`);
}
check((await first("/?utm_source=a&gclid=b&fbclid=c")).shows, "an advert's tags on the front door change nothing");
{
  online(false);
  fresh();
  check(!(await open("/")).shows, "with no connection the app opens as it always has");
  online(true);
  check((await open("/")).shows, "and the welcome is still owed to the next open with one");
}
{
  const { shows, mod } = await first("/");
  check(shows && mod.welcomeOwed(), "shown and owed until a game is dealt");
  check((await open("/")).shows, "closed on the choice: the next open shows it again");
  check((await open("/practice?first=1")).shows, "a reload on the choice's own address shows it again");
  mod.markWelcomeDone();
  check(!mod.welcomeOwed() && !(await open("/")).shows && !(await open("/practice?first=1")).shows, "once a game has been dealt it never shows again");
}
{
  const { shows } = await first("/practice?first=1");
  check(!shows, "the choice's address on its own shows nothing to a device that isn't owed it");
}
{
  // Last: the games played are remembered in memory too, for the rest of this run.
  const { shows, later } = await first("/", () => notePracticePlayed("numhunt"));
  check(!shows && !later, "a device that played a practice game never sees it");
}
automated(true);

/* ------------------------------------------------------------------ 4. what it replaced */
for (const gone of ["src/components/app/FirstOpen.tsx", "src/polish-layout/first-open.css", "src/components/games/FirstGameWin.tsx"]) check(!existsSync(gone), `${gone} is gone with the onboarding the welcome replaced`);
check(
  /import\("\.\.\/components\/welcome\/welcomeScreens"\)/.test(rootSource) && !/^import .*components\/welcome/m.test(rootSource),
  "the welcome's screens are loaded only on the open that shows them (a dynamic import in the root)",
);
const $ = (sel: string) => document.querySelector(sel) as unknown as HTMLElement | null;
const click = async (el: HTMLElement | null) => act(async () => void el?.click());

/* ------------------------------------------------------------------ 5. the error boundary */
const { errorCodeFor, RouteErrorScreen } = await import("../src/components/app/AppErrorScreen");
check(errorCodeFor(new Error("x is not a function")) === "page_error", "a page error's code is page_error");
check(errorCodeFor(new TypeError("Failed to fetch dynamically imported module: https://joulz.uk/assets/a.js")) === "chunk_load", "a missing build file's code is chunk_load");
check(errorCodeFor("a string") === "page_error", "anything else thrown is page_error");
check(
  /errorComponent: ErrorComponent/.test(rootSource) && /<RouteErrorScreen/.test(rootSource) && /notFoundComponent: NotFoundComponent/.test(rootSource) && /<NotFoundPage \/>/.test(rootSource),
  "the root route's error boundary and 404 draw these screens",
);
{
  fresh();
  // TanStack's CatchBoundary: the boundary the router wraps every route in with its errorComponent (Match.js),
  // here with the root's own screen.
  const { CatchBoundary } = await import("@tanstack/react-router");
  const SECRET = "boom secret-player-name stack-marker";
  const Thrower = (): never => {
    throw new Error(SECRET);
  };
  const quietError = console.error;
  const quietWarn = console.warn;
  console.error = () => {};
  console.warn = () => {};
  let refreshed = 0;
  const host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host as unknown as HTMLElement);
  try {
    await act(async () => {
      root.render(
        React.createElement(
          CatchBoundary,
          {
            getResetKey: () => 0,
            errorComponent: ({ error }: { error: Error }) =>
              React.createElement(RouteErrorScreen, { error, onRefresh: () => void refreshed++ }),
          } as never,
          React.createElement(Thrower),
        ),
      );
    });
    // The analytics module is imported in an effect: give it a moment.
    for (let i = 0; i < 80 && !localStorage.getItem("duelz-analytics-queue:v1"); i++) await act(async () => new Promise((r) => setTimeout(r, 25)));
  } finally {
    console.error = quietError;
    console.warn = quietWarn;
  }
  const screen = $("[data-error-boundary]");
  check(!!screen, "the error boundary catches a thrown error and shows its screen");
  check(/That one’s on us/.test(screen?.textContent ?? ""), "its title: That one’s on us");
  check(/Something broke on our side\. Refresh, or head back home\./.test(screen?.textContent ?? ""), "its line: Something broke on our side. Refresh, or head back home.");
  check(!!$("[data-error-boundary] [data-error-refresh]"), "Refresh");
  check($("[data-error-boundary] [data-error-home]")?.getAttribute("href") === "/", "Back home leads to Play");
  check(!(screen?.textContent ?? "").includes("secret-player-name"), "the screen never shows the error's text");
  await click($("[data-error-refresh]"));
  check(refreshed === 1, "Refresh retries the route");
  const queue = JSON.parse(localStorage.getItem("duelz-analytics-queue:v1") ?? "[]") as { event: string; props?: Record<string, unknown> }[];
  const shown = queue.filter((e) => e.event === "error_shown");
  check(shown.length === 1, `one error_shown recorded (${shown.length})`);
  check(JSON.stringify(shown[0]?.props) === JSON.stringify({ code: "page_error" }), `error_shown carries the short code page_error only (${JSON.stringify(shown[0]?.props)})`);
  check(!JSON.stringify(queue).includes("secret") && !JSON.stringify(queue).includes("stack"), "no error text or stack is recorded");
  await act(async () => root.unmount());
  host.remove();
}

if (failures.length) {
  console.log(`FAIL: ${failures.length} of ${checks} first-impressions check(s)`);
  process.exit(1);
}
console.log(
  `PASS: ${checks} checks: Captain Joulz's pictures are the approved art; the first-time welcome is on, for a device with no history here at the app's own front door and nobody else, once; every link lands where it points; with no connection it waits; nothing is left of the onboarding it replaced; the error boundary shows "That one’s on us" with Refresh and Back home and records error_shown with a short code, never the error's text`,
);
process.exit(0);
