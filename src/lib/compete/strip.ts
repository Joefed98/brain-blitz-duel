/**
 * Compete's Tournaments section and the tier's wash (stage 10 PR 10.4, Joe 3–4 Dec 2026; docs/stage10-tab-pages/README.md,
 * the gallery's Compete band). Pure: the phone draws what these answer; nothing here asks a server.
 *
 *   - The strip: the live and coming tournaments (Compete lists the first three as rows, 24 Dec 2026), live first (the soonest to end first),
 *     then the rest soonest first, each with its UK time; finished and called-off events are left out, and so are the
 *     Category Cup and the Championship while their switches are off. At most STRIP_MAX cards; "All n" shows the
 *     week's schedule.
 *   - The calm card: while tournaments aren't open to the player (question 22), one card naming those that run, plus any
 *     scheduled public game the page already lists.
 *   - The wash: the tier the page is washed in (a placed player's tier), or none (placement, or ranked play not open).
 */
import { TOURNAMENT_KINDS_ON } from "@/config/tournamentConfig";
import { ukDayKey } from "@/lib/duel/daily";
import { ukDateParts, ukTime } from "@/lib/publicSchedule";
import { isBigKind } from "@/lib/tournaments/eventRules";
import type { TournamentEventView, TournamentHub } from "@/lib/tournaments/types";

/** The most cards the strip holds (a phone shows two and a half). */
export const STRIP_MAX = 6;

export interface StripItem {
  id: string;
  live: boolean;
  /** The big line on a coming card: "8:00 pm", "All day", "Tomorrow", "Saturday". Null on a live card (its tag). */
  when: string | null;
  title: string;
  /** "Mixed, free" / "Strategy, 50 coins"; a coming event on a later day leads with its time ("7:00 pm, Logic, 150 coins"). */
  sub: string;
  /** A live event's close: "Ends 1:45 pm" or "Ends at midnight" (null on a coming card). */
  ends: string | null;
}

/** Whether a kind is shown (the Category Cup and the Championship only while their switches are on). */
export function stripKindShown(kind: TournamentEventView["kind"]): boolean {
  return !isBigKind(kind) || Boolean((TOURNAMENT_KINDS_ON as Record<string, boolean>)[kind]);
}

/** "50 coins" or "Free" (the coin price; a ticket-only event reads as free on the card, its page says the rest). */
export function entryText(ev: Pick<TournamentEventView, "entryOptions">): string {
  const coins = ev.entryOptions.find((o) => o.entry === "coins")?.coins ?? 0;
  return coins > 0 ? `${coins.toLocaleString("en-GB")} coins` : "Free";
}

/** "Today", "Tomorrow" or the UK weekday's full name ("Saturday") of a moment, from `now`. */
export function dayWord(ms: number, now: number): string {
  const day = ukDayKey(ms);
  if (day === ukDayKey(now)) return "Today";
  if (day === ukDayKey(now + 86_400_000)) return "Tomorrow";
  return FULL_DAY[ukDateParts(ms).weekday] ?? ukDateParts(ms).weekday;
}
const FULL_DAY: Record<string, string> = {
  Mon: "Monday",
  Tue: "Tuesday",
  Wed: "Wednesday",
  Thu: "Thursday",
  Fri: "Friday",
  Sat: "Saturday",
  Sun: "Sunday",
};

/** A live event's close: "Ends 3:18 pm", or "Ends at midnight" (the day's Score Attack). */
export function endsLine(ms: number): string {
  const time = ukTime(ms);
  return time === "12:00 am" ? "Ends at midnight" : `Ends ${time}`;
}

/** One event as a strip card. */
export function stripItem(ev: TournamentEventView, now: number): StripItem {
  const lower = (s: string) => (s === "Free" ? "free" : s);
  const pickEntry = `${ev.pickLabel}, ${lower(entryText(ev))}`;
  if (ev.status === "live") return { id: ev.id, live: true, when: null, title: ev.title, sub: pickEntry, ends: endsLine(ev.endsAt) };
  const allDay = ev.kind === "score_attack";
  const day = dayWord(ev.startsAt, now);
  if (day === "Today") return { id: ev.id, live: false, when: allDay ? "All day" : ukTime(ev.startsAt), title: ev.title, sub: pickEntry, ends: null };
  return { id: ev.id, live: false, when: day, title: ev.title, sub: allDay ? pickEntry : `${ukTime(ev.startsAt)}, ${pickEntry}`, ends: null };
}

/** A row's second line on Compete: "Mixed · Free · Ends 3:18 pm" (each part of the card's words, a capital first). */
export function stripRowLine(item: Pick<StripItem, "sub" | "ends">): string {
  const parts = item.sub.split(", ").map((part) => part.charAt(0).toUpperCase() + part.slice(1));
  return [...parts, ...(item.ends ? [item.ends.replace("Ends at midnight", "Ends midnight")] : [])].join(" · ");
}

/** The strip's events: live first (soonest to end first), then the rest soonest first, at most STRIP_MAX. */
export function stripEvents(hub: Pick<TournamentHub, "live" | "week">): TournamentEventView[] {
  const byId = new Map<string, TournamentEventView>();
  for (const ev of [...hub.live, ...hub.week]) if (!byId.has(ev.id)) byId.set(ev.id, ev);
  const shown = [...byId.values()].filter((ev) => stripKindShown(ev.kind) && (ev.status === "live" || ev.status === "scheduled"));
  const live = shown.filter((ev) => ev.status === "live").sort((a, b) => a.endsAt - b.endsAt || a.id.localeCompare(b.id));
  const coming = shown.filter((ev) => ev.status !== "live").sort((a, b) => a.startsAt - b.startsAt || a.id.localeCompare(b.id));
  return [...live, ...coming].slice(0, STRIP_MAX);
}

/** The strip's cards, in order. */
export function stripItems(hub: Pick<TournamentHub, "live" | "week" | "now">): StripItem[] {
  return stripEvents(hub).map((ev) => stripItem(ev, hub.now));
}

/** The week's schedule rows "All n" counts (what the hub lists by day: every shown kind, called-off ones included). */
export function scheduleCount(hub: Pick<TournamentHub, "week">): number {
  return hub.week.filter((ev) => stripKindShown(ev.kind)).length;
}

/** The calm card's words (question 22): the tournaments that run, and what they give; a public game shows under it. The
 *  Category Cup is named only while its switch is on (Joe, 25 Dec 2026). */
export const CALM_TITLE = "Tournaments open soon";
export function calmBody(categoryCupOn: boolean): string {
  const events = categoryCupOn ? "The Arena, Score Attack and the Category Cup" : "The Arena and Score Attack";
  return `${events}, with coins and trophies to win. A public game shows here when one is scheduled.`;
}
export const CALM_BODY = calmBody(TOURNAMENT_KINDS_ON.category_cup);

/**
 * What the Tournaments section draws: the hub (with its strip) for a player tournaments are open to once it answers,
 * the calm card for a player they aren't open to, and the public games alone while an open player's hub loads.
 */
export type TournamentsSection = "hub" | "calm" | "public";
export function tournamentsSection(open: boolean, hubAnswered: boolean): TournamentsSection {
  if (!open) return "calm";
  return hubAnswered ? "hub" : "public";
}

/** The tiers a wash can take (the art's tiers; Top 500 wears Lightning's). */
export const WASH_TIERS = ["spark", "charge", "volt", "surge", "storm", "lightning"] as const;
export type WashTier = (typeof WASH_TIERS)[number];

/** The page's wash: a placed player's tier (Top 500 as Lightning), else none. */
export function washTier(standing: { state: "placement" } | { state: "placed"; rank: { tier: string } } | null | undefined): WashTier | null {
  if (!standing || standing.state !== "placed") return null;
  const tier = standing.rank.tier === "top500" ? "lightning" : standing.rank.tier;
  return (WASH_TIERS as readonly string[]).includes(tier) ? (tier as WashTier) : null;
}
