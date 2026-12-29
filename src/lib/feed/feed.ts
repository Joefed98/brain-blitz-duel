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

/** A row's words, the thing first (Joe, 25 Dec 2026): the name, what it is in as few words as say it, a figure, and when. */
export interface FeedWords {
  /** Whose row it is ("You" for the player), or a tournament's title. */
  name: string;
  /** "Gemstone challenge", "Surge III promotion", "Ranked win over Priya_P". */
  line: string;
  /** The one figure that goes with it, at the right: the score to beat, a best, "2–1". */
  figure: string | null;
  /** "2 min", under the figure; null where the time may not be told. */
  when: string | null;
}

/** "2 min ago" without its "ago", for the row. */
const short = (ago: string): string => ago.replace(/ ago$/, "");

/** A row's words. `gameName` names a game from its id (gameNames.ts through puzzleName). */
export function feedWords(row: FeedRow, nowMs: number, gameName: (type: string) => string): FeedWords {
  const who = feedWho(row);
  const name = who ? (who.me ? "You" : who.name) : "";
  const when = row.timed && row.kind !== "live" ? short(agoWords(row.at, nowMs)) : null;
  const say = (line: string, figure: string | number | null = null, at: string | null = when): FeedWords => ({ name, line, figure: typeof figure === "number" ? n(figure) : figure, when: at });
  switch (row.kind) {
    case "challenge":
      return row.one && row.game && row.score !== null ? say(`${gameName(row.game)} challenge`, row.score) : say(`${row.rounds}-round challenge`);
    case "live":
      return say("In a game");
    case "passed":
      return say(`Passed you, ${n(row.ahead)} ahead`);
    case "tier":
      return say(`${row.label} ${row.placed ? "placement" : "promotion"}`);
    case "result":
      return say(row.players > 2 ? `Ranked win, ${row.players} players` : row.foeMe ? "Ranked win over you" : row.foe ? `Ranked win over ${row.foe}` : "Ranked win", row.score);
    case "best":
      return say(`${gameName(row.game)} ${row.again ? "best" : "hill score"}`, row.score);
    case "king":
      return say(`${gameName(row.game)} King of the Hill`, row.score);
    case "daily":
      return say(`Daily ${row.daily === "arcade" ? "Arcade" : "Puzzle"} ${row.shared > 1 ? "joint win" : "win"}`, row.total, "Yesterday");
    case "near":
      return say(`${row.country ? countryName(row.country) : "Global"} board, ${n(row.ahead)} ahead`);
    case "event": {
      const ends = ukTime(row.endsAt) === "12:00 am" ? "midnight" : ukTime(row.endsAt);
      const time = row.live ? `On now until ${ends}` : startsLine(row, nowMs);
      return { ...say(row.entered ? `You’re in. ${time}` : `${time}, ${row.entry === "Free" ? "free" : row.entry}`), name: row.title };
    }
    case "badge":
      return say(`${row.name} badge`);
    case "mine":
      return say(`${gameName(row.game)} best on ${row.level}`, row.score);
  }
}

/** "Starts 8:00 pm", "Starts tomorrow 1:00 pm", or "Starts at midnight" for an all-day event. */
function startsLine(row: { startsAt: number; allDay: boolean }, nowMs: number): string {
  if (row.allDay) return "Starts at midnight";
  return `Starts ${ukDayKey(row.startsAt) === ukDayKey(nowMs) ? "" : "tomorrow "}${ukTime(row.startsAt)}`;
}

/** The row as one sentence, for a screen reader. */
export const feedSentence = (w: FeedWords): string => `${w.name}. ${w.line}${w.figure ? `, ${w.figure}` : ""}${w.when ? `. ${w.when}` : ""}`;

/** The page's last line. */
export function feedEnd(rows: readonly FeedRow[], nowMs: number): string {
  const today = ukDayKey(nowMs);
  return rows.every((r) => ukDayKey(Date.parse(r.at)) === today) ? "That’s everything from today." : "That’s everything from this week.";
}
