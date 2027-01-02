/**
 * The TV's end of the show channel (docs/live/server-plan.md section 13): the room's view, and beside it a small store of what
 * is live now, for the TV's screens to read (`useSyncExternalStore`). While the line is up the TV doesn't ask every 2 seconds
 * (src/routes/tv.tsx); the moment it isn't, it does again and this store is empty. Pure but for the store.
 */
import type { TvAnswer } from "@/lib/tv/tv";
import { STALE_MS } from "../budget";
import { clearPics, takePics } from "./picsFeed";
import { SHOW_FAR_MAX, type ShowMoment, type ShowRace, type ShowServerMessage } from "./protocol";

export interface ShowNews {
  /** The event's own name: the same one told twice is one thing, and its sound is played under it (tvOnce.ts). */
  id: string;
  /** It came while the room was playing: drawn small, and never over a game. */
  small: boolean;
  slot: number;
  what: { moment: ShowMoment } | { reaction: string };
}

export interface ShowFeed {
  /** The line works: the scores below are the TV's live scores, and Supabase's live topic isn't needed. */
  on: boolean;
  scores: Record<number, number>;
  risks: Record<number, number>;
  /** In a puzzle, how far each player still playing is, 0 to 1: a bar, never a number. */
  far: Record<number, number>;
  /** The room's match on one field, and the TV's ticket to watch it. */
  race: ShowRace | null;
  crowd: string | null;
  /** The last few moments and reactions, newest last. */
  news: readonly ShowNews[];
}

export const EMPTY_FEED: ShowFeed = { on: false, scores: {}, risks: {}, far: {}, race: null, crowd: null, news: [] };
const NEWS_KEPT = 12;
/** How many events back one told again is still known. */
const TOLD_KEPT = 64;

let feed: ShowFeed = EMPTY_FEED;
let told: readonly string[] = [];
/** When the round's match last said how it stands: once a second while it is on. */
let racedAt = -Infinity;
/** Whether the round on the screen has live scores. */
let scored = false;
let seen: { round: number; playing: boolean } = { round: 0, playing: false };
const heard = new Map<number, number>();
const listeners = new Set<() => void>();
const set = (next: ShowFeed): void => {
  feed = next;
  for (const fn of listeners) fn();
};

export const readShowFeed = (): ShowFeed => feed;
export const onShowFeed = (fn: () => void): (() => void) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};

export function showFeedHealth(on: boolean): void {
  if (!on) {
    clearPics();
    heard.clear();
    if (sweeping) clearTimeout(sweeping);
    sweeping = null;
  }
  set(on ? { ...feed, on } : EMPTY_FEED);
}

/** The last word on a score may be the last there is, so what is old goes by itself, not when somebody else next speaks. */
let sweeping: ReturnType<typeof setTimeout> | null = null;
export function sweepShowFeed(now: number): void {
  const fresh = (slot: number) => now - (heard.get(slot) ?? -Infinity) < STALE_MS;
  const scores = only(feed.scores, fresh);
  const race = feed.race && !feed.race.over && now - racedAt >= STALE_MS ? null : feed.race;
  if (race !== feed.race || Object.keys(scores).length < Object.keys(feed.scores).length) set({ ...feed, race, scores, risks: only(feed.risks, fresh) });
}
function sweepIn(now: number): void {
  if (sweeping) clearTimeout(sweeping);
  sweeping = setTimeout(() => {
    sweeping = null;
    sweepShowFeed(now + STALE_MS);
  }, STALE_MS);
}

const only = (all: Record<number, number>, keep: (slot: number) => boolean): Record<number, number> => Object.fromEntries(Object.entries(all).filter(([slot]) => keep(Number(slot))));

/** Takes one message. Returns the view (or the refusal) for the page to show, when it was one. */
export function takeShowMessage(msg: ShowServerMessage, now: number): TvAnswer | null {
  const news = (id: string, slot: number, what: ShowNews["what"]) => {
    if (told.includes(id)) return;
    told = [...told, id].slice(-TOLD_KEPT);
    set({ ...feed, news: [...feed.news, { id, small: seen.playing, slot, what }].slice(-NEWS_KEPT) });
  };
  switch (msg.m) {
    case "view": {
      const { view, crowd } = msg;
      // A player who has finished keeps their score to themselves until the results, as on the phones.
      const playing = new Set(view.live ? view.players.filter((p) => !p.finished).map((p) => p.slot) : []);
      const keep = (slot: number) => playing.has(slot);
      const puzzling = view.phase === "puzzle" && view.round === seen.round ? new Set(view.players.filter((p) => !p.finished).map((p) => p.slot)) : new Set<number>();
      scored = !!view.live;
      if (view.phase !== "puzzle" || view.round !== seen.round) clearPics(view.round);
      seen = { round: view.round, playing: view.phase === "puzzle" };
      set({ ...feed, crowd, far: only(feed.far, (slot) => puzzling.has(slot)), scores: only(feed.scores, keep), risks: only(feed.risks, keep), race: feed.race?.round === view.round ? feed.race : null });
      return view;
    }
    case "end":
      return { ok: false, reason: msg.reason };
    case "live": {
      // Not after the round it was about: only a round being played has live scores.
      if (!scored) return null;
      for (const [slot] of msg.s) heard.set(slot, now);
      const fresh = (slot: number) => now - (heard.get(slot) ?? -Infinity) < STALE_MS;
      const risks = { ...feed.risks };
      for (const [slot, , rk] of msg.s) {
        if (rk === undefined) delete risks[slot];
        else risks[slot] = rk;
      }
      set({ ...feed, scores: only({ ...feed.scores, ...Object.fromEntries(msg.s.map(([slot, sc]) => [slot, sc])) }, fresh), risks: only(risks, fresh) });
      sweepIn(now);
      return null;
    }
    case "pics":
      if (seen.playing && msg.r === seen.round) takePics(msg.r, msg.s, now);
      return null;
    case "far":
      set({ ...feed, far: { ...feed.far, ...Object.fromEntries(msg.s.map(([slot, pr]) => [slot, pr / SHOW_FAR_MAX])) } });
      return null;
    case "race": {
      const { v: _v, m: _m, ...race } = msg;
      // Late, or from a round that is over: what is on the screen stands.
      if (!seen.playing || race.round !== seen.round) return null;
      const was = feed.race;
      if (was && was.gi === race.gi && was.round === race.round && (race.tick ?? 0) < (was.tick ?? 0)) return null;
      racedAt = now;
      set({ ...feed, race });
      sweepIn(now);
      return null;
    }
    case "moment":
      news(msg.id, msg.slot, { moment: msg.mo });
      return null;
    case "react":
      news(msg.id, msg.slot, { reaction: msg.code });
      return null;
    case "tv":
      return null;
  }
}
