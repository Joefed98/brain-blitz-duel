/**
 * The TV's end of the show channel (docs/live/server-plan.md section 13): the room's view, and beside it a small store of what
 * is live now, for the TV's screens to read (`useSyncExternalStore`). While the line is up the TV doesn't ask every 2 seconds
 * (src/routes/tv.tsx); the moment it isn't, it does again and this store is empty. Pure but for the store.
 */
import type { TvAnswer } from "@/lib/tv/tv";
import { STALE_MS } from "../budget";
import type { ShowMoment, ShowRace, ShowServerMessage } from "./protocol";

export interface ShowNews {
  /** Counts up, so that the same thing twice is two things. */
  n: number;
  slot: number;
  what: { moment: ShowMoment } | { reaction: string };
}

export interface ShowFeed {
  /** The line works: the scores below are the TV's live scores, and Supabase's live topic isn't needed. */
  on: boolean;
  scores: Record<number, number>;
  risks: Record<number, number>;
  /** The room's match on one field, and the TV's ticket to watch it. */
  race: ShowRace | null;
  crowd: string | null;
  /** The last few moments and reactions, newest last. */
  news: readonly ShowNews[];
}

export const EMPTY_FEED: ShowFeed = { on: false, scores: {}, risks: {}, race: null, crowd: null, news: [] };
const NEWS_KEPT = 12;

let feed: ShowFeed = EMPTY_FEED;
let count = 0;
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
  if (!on) heard.clear();
  set(on ? { ...feed, on } : EMPTY_FEED);
}

const only = (all: Record<number, number>, keep: (slot: number) => boolean): Record<number, number> => Object.fromEntries(Object.entries(all).filter(([slot]) => keep(Number(slot))));

/** Takes one message. Returns the view (or the refusal) for the page to show, when it was one. */
export function takeShowMessage(msg: ShowServerMessage, now: number): TvAnswer | null {
  const news = (slot: number, what: ShowNews["what"]) => set({ ...feed, news: [...feed.news, { n: ++count, slot, what }].slice(-NEWS_KEPT) });
  switch (msg.m) {
    case "view": {
      const { view, crowd } = msg;
      // A player who has finished keeps their score to themselves until the results, as on the phones.
      const playing = new Set(view.live ? view.players.filter((p) => !p.finished).map((p) => p.slot) : []);
      const keep = (slot: number) => playing.has(slot);
      set({ ...feed, crowd, scores: only(feed.scores, keep), risks: only(feed.risks, keep), race: feed.race?.round === view.round ? feed.race : null });
      return view;
    }
    case "end":
      return { ok: false, reason: msg.reason };
    case "live": {
      for (const [slot] of msg.s) heard.set(slot, now);
      const fresh = (slot: number) => now - (heard.get(slot) ?? -Infinity) < STALE_MS;
      const risks = { ...feed.risks };
      for (const [slot, , rk] of msg.s) {
        if (rk === undefined) delete risks[slot];
        else risks[slot] = rk;
      }
      set({ ...feed, scores: only({ ...feed.scores, ...Object.fromEntries(msg.s.map(([slot, sc]) => [slot, sc])) }, fresh), risks: only(risks, fresh) });
      return null;
    }
    case "race": {
      const { v: _v, m: _m, ...race } = msg;
      set({ ...feed, race });
      return null;
    }
    case "moment":
      news(msg.slot, { moment: msg.mo });
      return null;
    case "react":
      news(msg.slot, { reaction: msg.code });
      return null;
    case "tv":
      return null;
  }
}
