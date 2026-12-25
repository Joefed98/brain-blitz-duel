import { useEffect } from "react";

import { releaseGo } from "./goRelease";
import { onGo } from "./startGate";

/**
 * GO's word and burst (lane B, 29 Nov 2026). Since 24 Dec 2026 they are not timed: while the 3-2-1 is on screen this names
 * them as something GO does, and the start gate (startGate.ts) releases GO on the first frame the round can be played,
 * with RoundIntro's strike and haptic. `final` (the room's last round, PR 4) gives the same GO a bigger bolt burst; no
 * round has a full-screen surge.
 */
export function useGoRelease(counting: boolean, startedAt: number, on: boolean, final = false): void {
  useEffect(() => (counting && on ? onGo(() => releaseGo({ final })) : undefined), [counting, startedAt, on, final]);
}
