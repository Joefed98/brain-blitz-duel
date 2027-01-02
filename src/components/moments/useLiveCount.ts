import { useEffect, useRef } from "react";

import { countFelt, goFelt } from "@/components/duel/RoundIntro";
import { useCelebrationsOn } from "@/components/fx/useCelebration";
import { useRichMoments } from "@/components/fx/useMomentEnter";
import { puzzleDef } from "@/lib/duel/catalogue";
import type { PuzzleType } from "@/lib/duel/types";
import { countdownStrike, goStrike } from "@/lib/fx/celebrations";
import { releaseGo } from "./goRelease";

/**
 * A live match's 3-2-1: RoundIntro's own sounds, strikes, haptics and GO!, on the live server's count instead of the phone's.
 * `count`: 3, 2, 1, then 0 as play begins. Nothing for one that was never counted here (a player who comes back mid-match).
 */
export function useLiveCount(count: number, final: boolean, type: PuzzleType = "rally"): void {
  const celebrate = useCelebrationsOn();
  const rich = useRichMoments();
  const last = useRef(0);
  useEffect(() => {
    const before = last.current;
    last.current = count;
    if (count === before) return;
    if (count > 0) {
      countFelt(Math.min(3, count), puzzleDef(type).theme);
      if (celebrate) countdownStrike(Math.min(3, count));
    } else if (before === 1) {
      goFelt((fn) => fn());
      if (celebrate) goStrike(final ? "final" : "go");
      if (rich) releaseGo({ final });
    }
  }, [count]); // eslint-disable-line react-hooks/exhaustive-deps
}
