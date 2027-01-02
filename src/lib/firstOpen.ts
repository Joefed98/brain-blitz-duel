/**
 * The first-time welcome's rules (signed by Joe, 25 Dec 2026; docs/welcome.md; the screens are src/components/welcome/).
 * A brand new player's app opens to one choice, a puzzle (Ascend) or an arcade game (Blockzone), both on Easy; the game's
 * own first move, with no clock; an ordinary practice round; and only then a name and "What next?". It takes the place of
 * the three swipeable screens (wave 1, never switched on) and the straight-into-Ascend first game (P2, never switched on).
 *
 * Who sees it:
 * - only a device with no history here: never opened Home before (onboarding.ts), no practice played, no name kept, no
 *   account and no player session;
 * - only on the app's own front door ("/") with nothing but advertising tags in the address. Any link that points somewhere
 *   (a room, an invite, a challenge, the Daily, a game, a shared ?ref=) goes there, and that device has had its first open: it
 *   never sees the welcome later either;
 * - but someone's invitation (a room, a challenge, a shared ?ref=) uses nothing up by itself (27 Dec 2026): the welcome is
 *   still owed at the front door until a game has really started here, so a dead or failed link costs a new player nothing;
 * - never with no connection at that moment (an Easy deal comes from the server): the app opens as it always has, and the
 *   welcome is still owed to the next open;
 * - never under automation (`navigator.webdriver`), unless a check's page sets `window.__DUELZ_FIRST_GAME__ = true`.
 *
 * Remembered on the device under one key: "open" while it is owed, "1" from the moment a game starts here (a practice deal, a
 * room's first round, a Daily, a challenge), the player taps Skip, or for a device that never gets it. Presentation and
 * device storage only.
 */
import { FIRST_GAME_ON_OPEN } from "@/config/betaConfig";
import { checkOverride } from "@/lib/checkOverride";
import { recentPracticeTypes } from "@/lib/duel/practiceRecent";
import { onboardingSeen } from "@/lib/onboarding";
import { isShareRef } from "@/lib/share/shareRef";

export const FIRST_GAME_KEY = "duelz-first-game:v1";
/** The two first games, by the card that opens them. */
export const WELCOME_GAMES = { puzzle: "numhunt", arcade: "blockfall" } as const;
export type WelcomeKind = keyof typeof WELCOME_GAMES;
/** Both are dealt on Easy. */
export const WELCOME_LEVEL = "easy" as const;

/** On <html> while the opening waits for the choice to be drawn (LaunchSplash holds for it). */
export const WELCOME_PENDING_ATTR = "data-welcome-pending";
/** The longest the opening waits for the choice on a slow first load; then it gives way to whatever is there. */
export const WELCOME_PENDING_MS = 12_000;

/** What the device remembers: null (never decided), "open" (owed), "1" (had it, or never gets it). */
type Mark = "open" | "1" | null;
let inMemory: Mark = null;
/** This page load shows the welcome, until a game has been dealt. */
let showing = false;
/** This page load has decided (`decideWelcome`), and its own code hasn't failed to come. */
let decided = false;

/** Is the welcome switched on (the config, or a check's own page)? */
export function firstGameOn(): boolean {
  const override = checkOverride("__DUELZ_FIRST_GAME__");
  if (typeof override === "boolean") return override;
  return FIRST_GAME_ON_OPEN;
}

const stores: (() => Storage)[] = [() => window.localStorage, () => window.sessionStorage];

function readMark(): Mark {
  if (inMemory) return inMemory;
  for (const store of stores) {
    try {
      const value = store().getItem(FIRST_GAME_KEY);
      if (value === "1" || value === "open") return value;
    } catch {
      /* blocked: the next one, then memory */
    }
  }
  return null;
}

function writeMark(mark: "open" | "1"): void {
  inMemory = mark;
  for (const store of stores) {
    try {
      store().setItem(FIRST_GAME_KEY, mark);
      return;
    } catch {
      /* blocked: the next one, then memory */
    }
  }
}

/** Advertising tags a front-door address may carry; anything else in it is a link that points somewhere. */
const AD_TAG = /^(utm_\w+|gclid|gbraid|wbraid|fbclid|msclkid|ttclid|twclid|igshid|_gl)$/;

const plain = (search: string, also: readonly string[] = []) =>
  [...new URLSearchParams(search).keys()].every((key) => AD_TAG.test(key) || also.includes(key));

/**
 * A player this device already knows by name: a kept guest name (session.ts) or a signed-in account's card (accountApi.ts).
 * The keys are read here by name, so the app's first script never carries the accounts code (first-impressions-check holds them equal).
 */
function named(): boolean {
  try {
    return Boolean((window.localStorage.getItem("duelz_display_name") ?? "").trim()) || signedIn();
  } catch {
    return false;
  }
}

/** Signed in here. Once the welcome is owed only this makes a player known: a name is typed before a join that may fail. */
function signedIn(): boolean {
  try {
    return Boolean(window.localStorage.getItem("duelz-account:v1"));
  } catch {
    return false;
  }
}

const automated = () => navigator.webdriver && checkOverride("__DUELZ_FIRST_GAME__") !== true;
/** Someone's invitation: a room link, a one-game or friend challenge, a shared result or room (?ref=share). */
const invitation = (path: string, search: string) => /^\/(duel|c)\/|^\/challenge$/.test(path) || (path === "/" && isShareRef(search));
const pathOf = (pathname: string) => pathname.replace(/\/+$/, "") || "/";

/** A player session from an earlier visit (Supabase keeps it as sb-<project>-auth-token). */
function hasSession(): boolean {
  try {
    return Object.keys(window.localStorage).some((key) => /^sb-.+-auth-token/.test(key));
  } catch {
    return false;
  }
}

/**
 * Decides, once, on the app's first render in the browser (before any page marks the device as having seen the app),
 * whether this open shows the welcome. Off, or under automation: false, with nothing written.
 */
export function decideWelcome(location: { pathname: string; search: string }): boolean {
  showing = false;
  if (typeof window === "undefined" || !firstGameOn()) return false;
  if (automated()) return false;
  decided = true;
  const mark = readMark();
  if (mark === "1") return false;
  const path = pathOf(location.pathname);
  // Owed already: the choice's own address (a reload on it) counts as the front door.
  const door = path === "/" ? plain(location.search) : mark === "open" && path === "/practice" && plain(location.search, ["first"]);
  const known = mark === null ? named() || onboardingSeen() || recentPracticeTypes().length > 0 || hasSession() : signedIn();
  if (known || (mark === null && !door && !invitation(path, location.search))) {
    writeMark("1");
    return false;
  }
  writeMark("open");
  if (!door || navigator.onLine === false) return false;
  showing = true;
  return true;
}

/** This open is the welcome's, and no game has been dealt yet. */
export function welcomeOwed(): boolean {
  return showing && !signedIn();
}

/**
 * The front door reached again inside the same page load (Home from a dead invitation, or from Rooms): the welcome, if it is
 * still owed. Asked by Home's route as it opens and by the choice's own address; true makes this page load the welcome's.
 */
export function welcomeAtDoor(location: { pathname: string; search: string }): boolean {
  if (typeof window === "undefined" || !decided || !firstGameOn() || automated()) return false;
  if (pathOf(location.pathname) !== "/" || !plain(location.search)) return false;
  if (readMark() !== "open" || signedIn() || navigator.onLine === false) return false;
  showing = true;
  return true;
}

/** The welcome's own code didn't come: this page load goes on without it, and it is still owed to the next. */
export function welcomePutOff(): void {
  showing = false;
  decided = false;
}

/** A game has started on this device, or the player skipped: the welcome is over for good. */
export function markWelcomeDone(): void {
  if (typeof window === "undefined" || !firstGameOn()) return;
  showing = false;
  if (readMark() !== "1") writeMark("1");
}

let homeUp = false;
let afterHome: (() => void) | null = null;

/** Home has started in the browser (its own first effect). */
export function homeStarted(): void {
  homeUp = true;
  const run = afterHome;
  afterHome = null;
  run?.();
}

/**
 * Goes on to the choice once the page the server drew has started (2 Jan 2027, docs/fault-hunt-jan2): leaving Home while
 * React is still starting it takes the page away under it ("reading 'routeId'" of nothing), and React then throws the whole
 * app away and draws it again, seconds on a slow phone. The opening covers the wait.
 */
export function whenHomeStarted(pathname: string, run: () => void): void {
  if (homeUp || pathOf(pathname) !== "/") run();
  else afterHome = run;
}

let release: (() => void) | null = null;

/** The opening stays up until the choice is drawn (`welcomeDrawn`), or WELCOME_PENDING_MS at most. */
export function holdOpeningForWelcome(): void {
  document.documentElement.setAttribute(WELCOME_PENDING_ATTR, "");
  const timer = window.setTimeout(() => release?.(), WELCOME_PENDING_MS);
  release = () => {
    window.clearTimeout(timer);
    release = null;
    document.documentElement.removeAttribute(WELCOME_PENDING_ATTR);
  };
}

export function welcomeDrawn(): void {
  release?.();
}
