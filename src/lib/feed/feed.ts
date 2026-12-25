/**
 * The event feed (Joe, 25 Dec 2026, direction A "the wire"; docs/event-feed.md): the rows as the server sends them, and
 * their words, order and filters. Pure and light: Home draws from this file. What may become a row is decided on the
 * server (feedRules.ts, supabase/migrations/20261225120000_event_feed.sql).
 */
import type { NameplateCard } from "@/design/identity/nameplate";
import type { TierId } from "@/lib/data/ratings";
import { ukDayKey } from "@/lib/duel/daily";
import { ukTime } from "@/lib/publicSchedule";

/** A player in the feed. Never an account id: `friend` is a friend's public id (their page on Friends), else missing. */
export interface FeedWho {
  name: string;
  colour: number | null;
  card: NameplateCard | null;
  me?: true;
  friend?: string;
}

interface Base {
  /** Steady for one happening, so a refresh never remounts its row. */
  id: string;
  /** Where it stands in the order (ISO). */
  at: string;
  /** The time may be told. False for a public row about someone else: only its day is used, for the order. */
  timed: boolean;
}

export type FeedRow = Base &
  (
    | { kind: "challenge"; who: FeedWho; code: string; one: boolean; game: string | null; score: number | null; rounds: number }
    | { kind: "live"; who: FeedWho }
    | { kind: "passed"; who: FeedWho; ahead: number; rating: number; tier: TierId }
    | { kind: "tier"; who: FeedWho; label: string; tier: TierId; rating: number; placed: boolean }
    | { kind: "result"; who: FeedWho; foe: string | null; foeMe: boolean; score: string | null; players: number }
    | { kind: "best"; who: FeedWho; game: string; score: number; mine: number | null; again: boolean }
    | { kind: "king"; who: FeedWho; game: string; score: number; mine: number | null }
    | { kind: "daily"; who: FeedWho; daily: "puzzle" | "arcade"; total: number; shared: number }
    | { kind: "near"; who: FeedWho; ahead: number; next: boolean; country: string | null; tier: TierId | null }
    | { kind: "event"; event: string; title: string; live: boolean; entered: boolean; allDay: boolean; startsAt: number; endsAt: number; entry: string; pick: string }
    | { kind: "badge"; who: FeedWho; badge: string; name: string; rule: string }
    | { kind: "mine"; who: FeedWho; game: string; score: number; level: string }
  );
export type FeedKind = FeedRow["kind"];

export interface Feed {
  rows: FeedRow[];
  /** The player has no friends yet: the page's first row is the way to add one. */
  noFriends: boolean;
  /** Ranked play is open to this player (the Ranked filter). */
  ranked: boolean;
}

/** The server function's answer; `feed` is null when the switch is off or there is nothing to say. */
export type FeedAnswer = { feed: Feed | null } | { busy: true };

/** Rows the page lists at most. */
export const FEED_MAX = 24;
/** Rows Compete's panel lists. */
export const FEED_PANEL = 4;
/** How far back a dated row may be. */
export const FEED_DAYS = 7;

export const FEED_FILTERS = ["all", "friends", "ranked", "events"] as const;
export type FeedFilter = (typeof FEED_FILTERS)[number];
export const FEED_FILTER_LABEL: Record<FeedFilter, string> = { all: "Everything", friends: "Friends", ranked: "Ranked", events: "Events" };

const RANKED: ReadonlySet<FeedKind> = new Set(["passed", "tier", "result", "near"]);

export const feedWho = (row: FeedRow): FeedWho | null => (row.kind === "event" ? null : row.who);

export function inFilter(row: FeedRow, filter: FeedFilter): boolean {
  if (filter === "all") return true;
  if (filter === "friends") return !!feedWho(row)?.friend;
  if (filter === "ranked") return RANKED.has(row.kind);
  return row.kind === "event" || row.kind === "daily";
}

/** At one moment, what asks something of the player goes first. */
const RANK: Record<FeedKind, number> = { challenge: 0, live: 1, passed: 2, event: 3, tier: 4, result: 5, near: 6, king: 7, best: 8, daily: 9, badge: 10, mine: 11 };

/** Newest first; level times by what asks something of the player, then steadily by id. */
export function orderFeed(rows: readonly FeedRow[]): FeedRow[] {
  return [...rows].sort((a, b) => Date.parse(b.at) - Date.parse(a.at) || RANK[a.kind] - RANK[b.kind] || a.id.localeCompare(b.id));
}

/** Home's one line: the newest that isn't about the player themselves, else the newest. */
export function wireRow(rows: readonly FeedRow[]): FeedRow | null {
  return rows.find((r) => !feedWho(r)?.me) ?? rows[0] ?? null;
}

/* ------------------------------------------------------------------ words */

const n = (v: number) => v.toLocaleString("en-GB");

/** "Just now", "2 min ago", "3 h ago", "Yesterday", "4 days ago" (UK days). */
export function agoWords(at: string, nowMs: number): string {
  const ms = Math.max(0, nowMs - Date.parse(at));
  const min = Math.floor(ms / 60_000);
  if (min < 1) return "Just now";
  if (min < 60) return `${min} min ago`;
  const days = Math.round((Date.parse(ukDayKey(nowMs)) - Date.parse(ukDayKey(Date.parse(at)))) / 86_400_000);
  if (days <= 0) return `${Math.floor(min / 60)} h ago`;
  return days === 1 ? "Yesterday" : `${days} days ago`;
}

const countryName = (code: string): string => {
  if (code === "GB") return "UK";
  if (code === "US") return "US";
  try {
    return new Intl.DisplayNames(["en-GB"], { type: "region" }).of(code) ?? code;
  } catch {
    return code;
  }
};

export interface FeedWords {
  /** The player's name (bold), or null for a row about no one. */
  name: string | null;
  /** The rest of the line; `b` is bold. */
  text: { t: string; b?: true }[];
  sub: string;
}

const LIVE_SUB = "Playing now";

/** A row's two lines. `gameName` names a game from its id (gameNames.ts through puzzleName). */
export function feedWords(row: FeedRow, nowMs: number, gameName: (type: string) => string): FeedWords {
  const who = feedWho(row);
  const me = !!who?.me;
  const name = who ? (me ? "You" : who.name) : null;
  const when = row.timed ? agoWords(row.at, nowMs) : null;
  const sub = (rest: string | null) => [when, rest].filter(Boolean).join(". ");
  switch (row.kind) {
    case "challenge":
      return row.one && row.game && row.score !== null
        ? { name, text: [{ t: "challenged you at " }, { t: gameName(row.game), b: true }], sub: sub(`Beat ${n(row.score)}`) }
        : { name, text: [{ t: "challenged you" }], sub: sub(`${row.rounds} ${row.rounds === 1 ? "round" : "rounds"}, your turn`) };
    case "live":
      return { name, text: [{ t: "is in a game" }], sub: LIVE_SUB };
    case "passed":
      return { name, text: [{ t: "passed you" }], sub: sub(`${n(row.ahead)} ahead, on ${n(row.rating)}`) };
    case "tier":
      return { name, text: [{ t: row.placed ? (me ? "were placed in " : "was placed in ") : "reached " }, { t: row.label, b: true }], sub: sub(`Now ${n(row.rating)}`) };
    case "result": {
      const text = row.players > 2 ? [{ t: `won a ranked match of ${row.players}` }] : row.foeMe ? [{ t: "beat you" }] : row.foe ? [{ t: `beat ${row.foe}` }] : [{ t: "won a ranked match" }];
      return { name, text, sub: sub(row.score ? `Ranked, ${row.score}` : row.players > 2 || (!row.foe && !row.foeMe) ? null : "Ranked") };
    }
    case "best":
      return {
        name,
        text: [{ t: row.again ? "set a new best at " : "is on the hill at " }, { t: gameName(row.game), b: true }],
        sub: sub(row.mine !== null ? `${n(row.score)}, you have ${n(row.mine)}` : `${n(row.score)} on this week’s hill`),
      };
    case "king":
      return {
        name,
        text: [{ t: me ? "are King of the Hill at " : "is King of the Hill at " }, { t: gameName(row.game), b: true }],
        sub: sub(me ? `${n(row.score)} on this week’s hill` : row.mine !== null ? `${n(row.score)} to beat, you have ${n(row.mine)}` : `${n(row.score)} to beat this week`),
      };
    case "daily":
      return {
        name,
        text: [{ t: "won yesterday’s " }, { t: row.daily === "arcade" ? "Daily Arcade" : "Daily Puzzle", b: true }],
        sub: row.shared > 1 ? "A shared first place" : "First place",
      };
    case "near":
      return {
        name,
        text: [{ t: "is " }, { t: `${n(row.ahead)} ahead`, b: true }, { t: " of you" }],
        sub: `${row.next ? "Next above you on" : "Above you on"} the ${row.country ? countryName(row.country) : "Global"} board`,
      };
    case "event": {
      const terms = `${row.entry}, ${row.pick}`;
      const time = row.live ? (ukTime(row.endsAt) === "12:00 am" ? "Ends at midnight" : `Ends ${ukTime(row.endsAt)}`) : startsLine(row, nowMs);
      return row.entered
        ? { name: "You", text: [{ t: "are in " }, { t: row.title, b: true }], sub: `${time}. ${row.pick}` }
        : { name: null, text: [{ t: row.title, b: true }, { t: row.live ? " is on now" : " is open for entries" }], sub: `${time}. ${terms}` };
    }
    case "badge":
      return { name, text: [{ t: "earned " }, { t: row.name, b: true }], sub: sub(row.rule.replace(/\.$/, "")) };
    case "mine":
      return { name, text: [{ t: "set your best at " }, { t: gameName(row.game), b: true }], sub: sub(`${n(row.score)} on ${row.level}`) };
  }
}

/** "Starts 8:00 pm", "Starts tomorrow, 1:00 pm", or "Starts at midnight" for an all-day event. */
function startsLine(row: { startsAt: number; allDay: boolean }, nowMs: number): string {
  if (row.allDay) return "Starts at midnight";
  return `Starts ${ukDayKey(row.startsAt) === ukDayKey(nowMs) ? "" : "tomorrow, "}${ukTime(row.startsAt)}`;
}

/** The line as one sentence, for a screen reader. */
export const feedSentence = (w: FeedWords): string => `${w.name ? `${w.name} ` : ""}${w.text.map((p) => p.t).join("")}. ${w.sub}`;

/** The page's last line. */
export function feedEnd(rows: readonly FeedRow[], nowMs: number): string {
  const today = ukDayKey(nowMs);
  return rows.every((r) => ukDayKey(Date.parse(r.at)) === today) ? "That’s everything from today." : "That’s everything from this week.";
}
