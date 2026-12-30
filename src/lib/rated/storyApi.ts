/**
 * The phone's reads of Ranked story (story.functions.ts). The whole story is read once and kept for a minute, shared by
 * Home, the career page and its pages; a match played reads it again. A check or a picture stands in for the server with
 * `window.__DUELZ_STORY__` (never read in a production build); a browser under automation with no stand-in asks nothing.
 */
import { useCallback, useEffect, useState } from "react";

import { checkOverride } from "@/lib/checkOverride";

import { useRatedPlayOpen } from "./ratedApi";
import type { MatchStory, Moment, MomentDetail, MyStory, SharedMoment, StoryAnswer } from "./story";

export interface StoryStand {
  story?: StoryAnswer;
  match?: MatchStory;
  moment?: MomentDetail | null;
  shared?: SharedMoment | null;
}
const stand = (): StoryStand | null => checkOverride<StoryStand>("__DUELZ_STORY__") ?? null;
const automated = (): boolean => typeof navigator !== "undefined" && navigator.webdriver === true;
const fns = () => import("./story.functions");

const KEEP_MS = 60_000;
let kept: { answer: StoryAnswer; at: number } | null = null;
let asking: Promise<StoryAnswer> | null = null;
const listeners = new Set<(a: StoryAnswer) => void>();

async function readStory(): Promise<StoryAnswer> {
  const s = stand();
  if (s) return s.story ?? { ok: false, reason: "closed" };
  if (automated()) return { ok: false, reason: "closed" };
  try {
    return await (await fns()).storyFn();
  } catch {
    return { ok: false, reason: "error" };
  }
}
function ask(): Promise<StoryAnswer> {
  return (asking ??= readStory().then((answer) => {
    asking = null;
    // A failed read never replaces a good one.
    if (answer.ok || !kept?.answer.ok) kept = { answer, at: Date.now() };
    for (const tell of listeners) tell(kept!.answer);
    return kept!.answer;
  }));
}

/** The next look reads the server again (a match was played, a season's story was shown). */
export function staleStory(): void {
  if (kept) kept = { ...kept, at: 0 };
}

/** The player's story: null until the server answers. `on` false asks nothing (Ranked isn't open to them). */
export function useStory(on = true): { answer: StoryAnswer | null; retry: () => void } {
  const [answer, setAnswer] = useState<StoryAnswer | null>(on ? (kept?.answer ?? null) : null);
  useEffect(() => {
    if (!on) return setAnswer(null);
    listeners.add(setAnswer);
    if (kept) setAnswer(kept.answer);
    if (!kept || Date.now() - kept.at > KEEP_MS || stand()) void ask();
    return () => void listeners.delete(setAnswer);
  }, [on]);
  return { answer, retry: useCallback(() => void ask(), []) };
}
/** The story where Ranked is open to this player; null otherwise, or until it is known. */
export function useOpenStory(): MyStory | null {
  const { answer } = useStory(useRatedPlayOpen());
  return answer?.ok ? answer.story : null;
}

/** A match's own story: undefined until answered. */
export function useMatchStory(matchId: string | null): MatchStory | undefined {
  const [story, setStory] = useState<MatchStory | undefined>(undefined);
  useEffect(() => {
    if (!matchId) return;
    let live = true;
    setStory(undefined);
    void (async () => {
      const none: MatchStory = { rival: null, moment: null, stars: {} };
      const s = stand();
      if (s || automated()) return live && setStory(s?.match ?? none);
      const answer = await fns().then((f) => f.matchStoryFn({ data: { matchId } })).catch(() => none);
      if (live) setStory(answer);
      // The match just played is part of the story now.
      staleStory();
      if (listeners.size) void ask();
    })();
    return () => {
      live = false;
    };
  }, [matchId]);
  return story;
}

/** One of the player's moments with its round: undefined until answered, null when it can't be had. */
export function useMoment(id: string | null): MomentDetail | null | undefined {
  const [detail, setDetail] = useState<MomentDetail | null | undefined>(undefined);
  useEffect(() => {
    if (!id) return;
    let live = true;
    setDetail(undefined);
    void (async () => {
      const s = stand();
      if (s || automated()) return live && setDetail(s?.moment ?? null);
      const answer = await fns().then((f) => f.momentFn({ data: { id } })).catch(() => null);
      if (live) setDetail(answer);
    })();
    return () => {
      live = false;
    };
  }, [id]);
  return detail;
}

/** A shared moment by its code, for anyone. */
export async function openShared(code: string): Promise<{ found: SharedMoment | null; busy?: true }> {
  const s = stand();
  if (s || automated()) return { found: s?.shared ?? null };
  try {
    return await (await fns()).sharedMomentFn({ data: { code } });
  } catch {
    return { found: null, busy: true };
  }
}

const patch = (id: string, change: Partial<Moment>) => {
  if (!kept?.answer.ok) return;
  const { story } = kept.answer;
  kept = { ...kept, answer: { ok: true, story: { ...story, moments: story.moments.map((m) => (m.id === id ? { ...m, ...change } : m)) } } };
  for (const tell of listeners) tell(kept.answer);
};
/** Saves a moment to the front of the collection (or takes it off): shown at once, put back when it couldn't be kept. */
export async function saveMoment(id: string, pinned: boolean): Promise<boolean> {
  patch(id, { pinned });
  if (stand()) return true;
  const ok = await fns().then((f) => f.pinMomentFn({ data: { id, pinned } })).then((r) => r.ok).catch(() => false);
  if (!ok) patch(id, { pinned: !pinned });
  return ok;
}
export async function momentLink(q: { id: string; showName: boolean; pick: number }): Promise<{ ok: true; code: string } | { ok: false; message: string }> {
  if (stand()) return { ok: true, code: "abcdefgh2345" };
  return fns().then((f) => f.shareMomentFn({ data: q })).catch(() => ({ ok: false as const, message: "That didn’t work. Try again." }));
}
export async function momentLinksOff(id: string): Promise<boolean> {
  if (stand()) return true;
  return fns().then((f) => f.unshareMomentFn({ data: { id } })).then((r) => r.ok).catch(() => false);
}
export async function storySeen(season: string, startMs: number): Promise<void> {
  // Seen on this phone at once: Home opens an unseen one, and mustn't open it again on the way back.
  if (kept?.answer.ok) {
    const { story } = kept.answer;
    kept = { at: 0, answer: { ok: true, story: { ...story, finishes: story.finishes.map((f) => (f.id === season && f.startMs === startMs ? { ...f, seen: true } : f)) } } };
    for (const tell of listeners) tell(kept.answer);
  }
  if (stand() || automated()) return;
  await fns().then((f) => f.seasonStorySeenFn({ data: { season, startMs } })).catch(() => undefined);
}
