/**
 * The phone's read of a career (career.functions.ts). A check or a picture stands in for the server with
 * `window.__DUELZ_CAREER__` (never read in a production build); a browser under automation with no stand-in asks nothing.
 */
import { useCallback, useEffect, useState } from "react";

import { checkOverride } from "@/lib/checkOverride";

import type { CareerAnswer } from "./career";

async function ask(player: string | undefined): Promise<CareerAnswer> {
  const stand = checkOverride<CareerAnswer | ((player: string | undefined) => CareerAnswer)>("__DUELZ_CAREER__");
  if (stand) return typeof stand === "function" ? stand(player) : stand;
  if (typeof navigator !== "undefined" && navigator.webdriver) return { ok: false, reason: "error" };
  try {
    const { careerFn } = await import("./career.functions");
    return await careerFn({ data: player ? { player } : {} });
  } catch {
    return { ok: false, reason: "error" };
  }
}

/** A player's career (your own with no id): null until the server answers. */
export function useCareer(player: string | undefined): { answer: CareerAnswer | null; retry: () => void } {
  const [answer, setAnswer] = useState<CareerAnswer | null>(null);
  const [turn, setTurn] = useState(0);
  useEffect(() => {
    let live = true;
    setAnswer(null);
    void ask(player).then((a) => live && setAnswer(a));
    return () => {
      live = false;
    };
  }, [player, turn]);
  return { answer, retry: useCallback(() => setTurn((n) => n + 1), []) };
}
