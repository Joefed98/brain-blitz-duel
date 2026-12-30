/**
 * The Play tab without jumps (22 Oct 2026, presentation and device storage only). Cards that depend on
 * the server (Daily challenge, Challenge a friend, Rejoin your last room) or on device storage (the
 * share welcome card, the name row) used to appear a moment after the page and push everything below
 * them down. Now:
 *
 *  - Before the first paint, PLAY_CARDS_BOOT (an inline script in the root's <head>, the same as a
 *    theme script) reads device storage and marks <html data-play-cards="…"> with the cards this visit
 *    should reserve and whether a name is stored. The page's markup always carries every slot; CSS
 *    (polish-layout/app-shell.css) hides the ones not marked, so the server-rendered page and the
 *    first client render are identical and the first frame already has the final layout.
 *  - A reserved card draws straight away from its last known status (this file's cache: "Daily
 *    Puzzle 694 4TH", the rejoin room's code and players), then updates in place when the server
 *    answers (same height: every card's lines are single lines).
 *  - If the server says a reserved card shouldn't show (a migration not applied, the room closed),
 *    it collapses smoothly (PlaySlot) and the cache remembers, so the next visit doesn't reserve it.
 *  - A card that wasn't reserved never pops in on this visit; the cache makes the next visit reserve it.
 *
 * scripts/play-tab-shift-check.ts proves the layout holds within 2 px from the first frame at 414x896.
 */
import { PUBLIC_GAMES, type PublicGameConfig } from "@/config/publicGames";
import type { DailyStatus } from "@/lib/duel/daily";
import type { PuzzleType } from "@/lib/duel/types";
import { scheduledGames } from "@/lib/publicSchedule";

// The iPhone Safari test lives in its own module (no game imports), so the push client can use it too (B2).
import { IPHONE_UA, NOT_SAFARI_UA, iphoneSafari, type BootDevice } from "./iphoneSafari";
export { IPHONE_UA, NOT_SAFARI_UA, iphoneSafari, type BootDevice };

export const PLAY_CARDS_KEY = "duelz-play-cards:v1";
/** The keys the boot script reads (kept in step with session.ts, deviceHistory.ts and shareRef.ts by the check). */
export const NAME_KEY = "duelz_display_name";
export const LAST_ROOM_KEY = "duelz-last-room:v1";
export const ARRIVAL_KEY = "duelz-share-arrival:v1";
/** The first-time intro's once-per-device flag (lib/onboarding.ts; sessionStorage when localStorage fails). */
export const ONBOARDING_SEEN_KEY = "duelz_onboarding_seen";
/** The Add to Home Screen hint's once-per-device flag (lib/beta/homeScreenHint.ts). */
export const HOME_HINT_KEY = "duelz-home-hint:v1";

/**
 * The Next public game card's height on the Play tab (px, 414 wide) for a device with no height of its
 * own cached yet: a titled game's card has one more line. The schedule is static (publicGames.ts), so
 * the server-rendered page can't draw the card (it depends on the phone's clock) but the boot script
 * can reserve it: each configured game's start (UTC ms) and its card's height, soonest first.
 */
export const PUBLIC_CARD_H = { titled: 220, plain: 220 } as const;
export const publicCardStarts = (games: readonly PublicGameConfig[]): [number, number][] =>
  scheduledGames(games).map((g) => [g.startsAt, g.title ? PUBLIC_CARD_H.titled : PUBLIC_CARD_H.plain]);
export const PUBLIC_CARD_STARTS: [number, number][] = publicCardStarts(PUBLIC_GAMES);

export type PlaySlotId = "daily" | "challenge" | "rejoin" | "welcome" | "homescreen" | "intro" | "chips" | "rival" | "feed" | "story";

/**
 * Home's player banner as it was last drawn (P1, 21 Nov 2026; plan section 3.3): the banner draws this from the first
 * frame and updates in place when rated play's status answers (its three states share one height, so nothing moves),
 * and the boot script reserves the two rating chips under it ("chips") when it was placed. Stage 10 PR 10.2 (3 Dec
 * 2026, src/lib/home/heroPriority.ts) adds the adaptive hero's other states, the same height: a room playing, a
 * friend's challenge, a live event entered, pick up where you left off, a new player's first game. "off" (Play now on
 * the game of the day) is only an older record's, drawn until the hero settles.
 */
export type CachedHero =
  | { state: "off" }
  | { state: "room"; code: string; players: number; round: number; rounds: number }
  | { state: "challenge"; code: string; from: { username: string; colour: number; look?: unknown }; expiresAt: number }
  | { state: "event"; id: string; kind: string; title: string; endsAt: number }
  | { state: "back"; type: PuzzleType }
  | { state: "new"; type: PuzzleType }
  | { state: "placement"; played: number }
  | {
      state: "placed";
      rating: number;
      /** The tier view's own words and emblem (W3a's TierView), as divisionBar drew them. */
      tier: string;
      division: "I" | "II" | "III" | null;
      rank: number | null;
      label: string;
      fraction: number;
      next: string;
      puzzles: number | null;
      arcade: number | null;
    };


export interface CachedRejoin {
  code: string;
  /** What the card last showed; null: the server said there was nothing to rejoin. A playing room's round, of its rounds. */
  open: { code: string; players: number; lobby: boolean; round?: number; rounds?: number } | null;
}

export interface PlayCardsCache {
  daily?: DailyStatus;
  challenges?: boolean;
  rejoin?: CachedRejoin;
  /** The Next public game card's last height, px (0: there was none); the schedule is read on the phone. */
  publicH?: number;
  /** Home's player banner, last drawn. */
  hero?: CachedHero;
  /** Home's rival line (stage 10 PR 10.7): whether the last answer had a line (only that: never who it named). */
  rival?: boolean;
  /** Home's event feed line (25 Dec 2026): whether the last answer had one (only that: never what it said). */
  feed?: boolean;
  /** Home's Ranked strip (30 Dec 2026, docs/rated/story.md): whether the last answer had one (only that). */
  story?: boolean;
}

function storage(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

export function readPlayCards(): PlayCardsCache {
  try {
    const raw = JSON.parse(storage()?.getItem(PLAY_CARDS_KEY) ?? "null") as PlayCardsCache | null;
    return raw && typeof raw === "object" ? raw : {};
  } catch {
    return {};
  }
}

export function writePlayCards(patch: PlayCardsCache): void {
  try {
    storage()?.setItem(PLAY_CARDS_KEY, JSON.stringify({ ...readPlayCards(), ...patch }));
  } catch {
    /* the next visit just reserves by default */
  }
}

/**
 * The tokens for <html data-play-cards>: which slots to reserve, and "named" when a display name is
 * stored. The inline boot script (PLAY_CARDS_BOOT) is the same logic as a fixed string.
 */
export function playCardTokens(
  store: Pick<Storage, "getItem"> | null,
  search: string,
  device: BootDevice | null = null,
  starts: readonly [number, number][] = PUBLIC_CARD_STARTS,
  now: number = Date.now(),
  session: Pick<Storage, "getItem"> | null = null,
): string[] {
  const read = (key: string): unknown => {
    try {
      return JSON.parse((store && store.getItem(key)) || "null");
    } catch {
      return null;
    }
  };
  const tokens: string[] = [];
  let name = "";
  try {
    name = ((store && store.getItem("duelz_display_name")) || "").trim();
  } catch {
    name = "";
  }
  if (name) tokens.push("named");
  const cache = (read("duelz-play-cards:v1") || {}) as {
    daily?: { available?: boolean };
    challenges?: boolean;
    rejoin?: { code?: string; open?: unknown };
    publicH?: number;
    hero?: { state?: string };
    rival?: boolean;
    feed?: boolean;
    story?: boolean;
  };
  if (!cache.daily || cache.daily.available !== false) tokens.push("daily");
  if (cache.challenges !== false) tokens.push("challenge");
  const last = read("duelz-last-room:v1") as { code?: unknown } | null;
  if (last && typeof last.code === "string" && /^[A-Z0-9]{4}$/.test(last.code))
    if (!(cache.rejoin && cache.rejoin.code === last.code && cache.rejoin.open === null)) tokens.push("rejoin");
  if (/[?&]ref=share(&|$)/.test(search) && !read("duelz-share-arrival:v1")) tokens.push("welcome");
  // The first-time intro card (tab pages refresh): a device that hasn't seen it, unless a shared link
  // brought it (the share welcome card stands in for it).
  let introSeen = true;
  try {
    introSeen = !!store && store.getItem("duelz_onboarding_seen") === "1";
  } catch {
    introSeen = false;
  }
  if (!introSeen && !(session && session.getItem("duelz_onboarding_seen") === "1") && !/[?&]ref=share(&|$)/.test(search)) tokens.push("intro");
  let hinted = true;
  try {
    hinted = !store || store.getItem("duelz-home-hint:v1") !== null;
  } catch {
    hinted = true;
  }
  if (!hinted && iphoneSafari(device)) tokens.push("homescreen");
  // Home's two rating chips: the banner was last drawn placed.
  if (cache.hero && cache.hero.state === "placed") tokens.push("chips");
  // Home's rival line: the last answer had one.
  if (cache.rival === true) tokens.push("rival");
  // Home's event feed line: the last answer had one.
  if (cache.feed === true) tokens.push("feed");
  // Home's Ranked strip: the last answer had one.
  if (cache.story === true) tokens.push("story");
  // The card's last height; else, while a configured game is still to come, its default height.
  const next = starts.find((g) => g[0] > now);
  if (typeof cache.publicH === "number" && cache.publicH > 0 && cache.publicH < 600) tokens.push("public:" + Math.round(cache.publicH));
  else if (next) tokens.push("public:" + next[1]);
  return tokens;
}

/**
 * The inline script for the root's <head>: marks <html data-play-cards> (and --play-public-h) before the
 * first paint. A fixed string, the same text on the server and in the browser (a function's toString
 * differs between the two builds and broke hydration); play-tab-shift-check proves it gives the same
 * tokens as playCardTokens and applyTokens for every case.
 */
export const PLAY_CARDS_BOOT =
  '(function(){try{var s=window.localStorage,q=location.search;' +
  'var r=function(k){try{return JSON.parse(s.getItem(k)||"null")}catch(e){return null}};' +
  'var t=[];var n="";try{n=(s.getItem("duelz_display_name")||"").trim()}catch(e){}' +
  'if(n)t.push("named");var c=r("duelz-play-cards:v1")||{};' +
  'if(!c.daily||c.daily.available!==false)t.push("daily");' +
  'if(c.challenges!==false)t.push("challenge");' +
  'var l=r("duelz-last-room:v1");' +
  'if(l&&typeof l.code==="string"&&/^[A-Z0-9]{4}$/.test(l.code)&&!(c.rejoin&&c.rejoin.code===l.code&&c.rejoin.open===null))t.push("rejoin");' +
  'if(/[?&]ref=share(&|$)/.test(q)&&!r("duelz-share-arrival:v1"))t.push("welcome");' +
  'var o=false;try{o=s.getItem("duelz_onboarding_seen")==="1"}catch(e){o=false}' +
  'var e2=false;try{e2=window.sessionStorage.getItem("duelz_onboarding_seen")==="1"}catch(e){}' +
  'if(!o&&!e2&&!/[?&]ref=share(&|$)/.test(q))t.push("intro");' +
  'var v=window.navigator,u=v&&v.userAgent||"",d=false;try{d=s.getItem("duelz-home-hint:v1")!==null}catch(e){d=true}' +
  'var a=!!v&&(v.standalone===true||!!(window.matchMedia&&window.matchMedia("(display-mode: standalone)").matches));' +
  'if(!d&&!a&&/iPhone|iPod/.test(u)&&/Safari\\//.test(u)&&/Version\\//.test(u)&&!/CriOS|FxiOS|EdgiOS|OPiOS|OPT\\/|GSA\\/|DuckDuckGo|FBAN|FBAV|Instagram|Line\\/|Snapchat|YaBrowser|Mercury/.test(u))t.push("homescreen");' +
  'if(c.hero&&c.hero.state==="placed")t.push("chips");' +
  'if(c.rival===true)t.push("rival");' +
  'if(c.feed===true)t.push("feed");' +
  'if(c.story===true)t.push("story");' +
  'var h=document.documentElement;' +
  "var g=" + JSON.stringify(PUBLIC_CARD_STARTS) + ",x=null,w=Date.now();for(var i=0;i<g.length;i++)if(g[i][0]>w){x=g[i];break}" +
  'if(typeof c.publicH==="number"&&c.publicH>0&&c.publicH<600){t.push("public");h.style.setProperty("--play-public-h",Math.round(c.publicH)+"px")}' +
  'else if(x){t.push("public");h.style.setProperty("--play-public-h",x[1]+"px")}' +
  'h.setAttribute("data-play-cards",t.join(" "))}catch(e){}})();';

/** Writes the tokens: the attribute, and the public card's height as --play-public-h ("public:<px>"). */
export function applyTokens(root: Pick<HTMLElement, "setAttribute"> & { style: Pick<CSSStyleDeclaration, "setProperty"> }, tokens: string[]): void {
  root.setAttribute("data-play-cards", tokens.map((t) => (t.indexOf("public:") === 0 ? "public" : t)).join(" "));
  for (const t of tokens) if (t.indexOf("public:") === 0) root.style.setProperty("--play-public-h", t.slice(7) + "px");
}

/** This browser, as the boot script reads it. */
export function bootDevice(): BootDevice | null {
  try {
    const nav = window.navigator as Navigator & { standalone?: boolean };
    return {
      ua: nav.userAgent || "",
      standalone: nav.standalone === true || !!window.matchMedia?.("(display-mode: standalone)").matches,
    };
  } catch {
    return null;
  }
}

/** Runs the boot where there is no root <head> (the screen harness, which passes its own schedule's starts). */
export function bootPlayCards(starts: readonly [number, number][] = PUBLIC_CARD_STARTS): void {
  try {
    let session: Storage | null = null;
    try {
      session = window.sessionStorage;
    } catch {
      session = null;
    }
    applyTokens(document.documentElement, playCardTokens(window.localStorage, location.search, bootDevice(), starts, Date.now(), session));
  } catch {
    /* nothing reserved */
  }
}

/** Drops a slot from this visit's reservations (the intro card once it has been seen and the page left). */
export function releaseSlot(id: PlaySlotId): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  const tokens = (root.getAttribute("data-play-cards") ?? "").split(" ").filter((t) => t && t !== id);
  root.setAttribute("data-play-cards", tokens.join(" "));
}

/** Whether this visit reserved a slot (read once the page is up; false before the boot ran). */
export function slotReserved(id: PlaySlotId | "named"): boolean {
  if (typeof document === "undefined") return false;
  return (document.documentElement.getAttribute("data-play-cards") ?? "").split(" ").includes(id);
}
