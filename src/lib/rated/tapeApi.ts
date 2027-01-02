/**
 * The phone's read of the tale of the tape (before.functions.ts), asked for the moment both players are in, so the page has
 * its figures as it opens, and kept for that match. A check or a picture stands in with `window.__DUELZ_TAPE__` (never read in
 * a production build); a browser under automation with no stand-in asks nothing.
 */
import { useEffect, useState } from "react";

import { checkOverride } from "@/lib/checkOverride";

import type { RatedMatch } from "./backend";
import { backendNow } from "./ratedApi";
import type { Tape } from "./tape";

interface Held {
  match: RatedMatch | null;
  tape: Tape | null;
}
let held: { id: string; now: Held; asking: Promise<Held> } | null = null;

/** Asks for a match's tape once; `match` when this phone already holds its cards. */
export function readyTape(matchId: string, match: RatedMatch | null = null): Promise<Held> {
  if (held?.id === matchId) return held.asking;
  const mine = { id: matchId, now: { match, tape: null } as Held, asking: null as unknown as Promise<Held> };
  const stand = checkOverride<Tape>("__DUELZ_TAPE__");
  const quiet = typeof navigator !== "undefined" && navigator.webdriver === true;
  const figures = stand ? Promise.resolve(stand) : quiet ? Promise.resolve(null) : import("./before.functions").then((f) => f.ratedTapeFn({ data: { matchId } })).catch(() => null);
  const cards = match ? Promise.resolve(match) : backendNow().then((b) => b?.match(matchId) ?? null).catch(() => null);
  void cards.then((m) => (mine.now = { ...mine.now, match: m }));
  void figures.then((t) => (mine.now = { ...mine.now, tape: t }));
  mine.asking = Promise.all([cards, figures]).then(() => mine.now);
  held = mine;
  return mine.asking;
}

/** What is known of a match's tape so far: the cards and the figures, each as it arrives. */
export function useTape(matchId: string | null): Held {
  const [now, setNow] = useState<Held>(() => (matchId && held?.id === matchId ? held.now : { match: null, tape: null }));
  useEffect(() => {
    if (!matchId) return;
    let live = true;
    void readyTape(matchId).then((h) => live && setNow(h));
    return () => {
      live = false;
    };
  }, [matchId]);
  return now;
}
