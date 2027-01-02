/**
 * The phone's read of its Ranked roster (gameRatings.functions.ts). A check or a picture stands in for the server with
 * `window.__DUELZ_RANKED_ROSTER__` (never read in a production build); a browser under automation with no stand-in asks
 * nothing.
 */
import { useCallback, useEffect, useState } from "react";

import { checkOverride } from "@/lib/checkOverride";

import type { RosterAnswer } from "./gameRatings";

async function ask(): Promise<RosterAnswer> {
  const stand = checkOverride<RosterAnswer>("__DUELZ_RANKED_ROSTER__");
  if (stand) return stand;
  if (typeof navigator !== "undefined" && navigator.webdriver) return { ok: false, reason: "error" };
  try {
    const { myRankedRosterFn } = await import("./gameRatings.functions");
    return await myRankedRosterFn();
  } catch {
    return { ok: false, reason: "error" };
  }
}

/** Your own roster: null until the server answers. */
export function useRankedRoster(): { answer: RosterAnswer | null; retry: () => void } {
  const [answer, setAnswer] = useState<RosterAnswer | null>(null);
  const [turn, setTurn] = useState(0);
  useEffect(() => {
    let live = true;
    setAnswer(null);
    void ask().then((a) => live && setAnswer(a));
    return () => {
      live = false;
    };
  }, [turn]);
  return { answer, retry: useCallback(() => setTurn((n) => n + 1), []) };
}
