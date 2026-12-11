import { useCallback, useEffect, useState, type ReactNode } from "react";

import { PhoneShell } from "@/components/duel/PhoneShell";
import { EmptyState } from "@/design/components";
import { LEASE_BEAT_MS, claimLease, heldElsewhere, releaseLease } from "@/lib/duel/runLease";

/**
 * Plays a round in one tab only (journeys fixes, B16; src/lib/duel/runLease.ts). The tab that holds the round shows it;
 * another tab that opens the same round says it is open elsewhere and offers "Play here instead", which moves the round to
 * this tab (the other one then says the same). `leave` is the page's own way out, so the tab is never stuck.
 */
export function RunLeaseGate({ roomId, leave, children }: { roomId: string; leave: () => void; children: ReactNode }) {
  // Decided before the first paint of the run: a second tab must never start the round and then step aside.
  const [elsewhere, setElsewhere] = useState(() => heldElsewhere(roomId));
  const check = useCallback(() => {
    const held = heldElsewhere(roomId);
    setElsewhere(held);
    if (!held) claimLease(roomId);
  }, [roomId]);
  useEffect(() => {
    if (!heldElsewhere(roomId)) claimLease(roomId);
    const timer = window.setInterval(check, LEASE_BEAT_MS);
    const onStorage = () => check();
    const onLeave = () => releaseLease(roomId);
    window.addEventListener("storage", onStorage);
    window.addEventListener("pagehide", onLeave);
    document.addEventListener("visibilitychange", onStorage);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("pagehide", onLeave);
      document.removeEventListener("visibilitychange", onStorage);
      releaseLease(roomId);
    };
  }, [roomId, check]);
  if (!elsewhere) return <>{children}</>;
  return (
    <PhoneShell skin="play">
      <EmptyState
        data-run-elsewhere
        heading={1}
        pose="ready"
        tone="cool"
        title="Open in another tab"
        body="This round is being played in another tab or window. Play it here instead, or go back."
        action={{
          label: "Play here instead",
          onClick: () => {
            claimLease(roomId);
            setElsewhere(false);
          },
          data: { "data-run-here": "" },
        }}
        secondary={{ label: "Back", onClick: leave, data: { "data-run-back": "" } }}
      />
    </PhoneShell>
  );
}

