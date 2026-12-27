import { useCallback, useState, type ReactNode } from "react";

import { termsAgreed } from "@/lib/beta/terms";

import { TermsScreen } from "./TermsScreen";

/**
 * Ask for the beta terms at the tap that needs them, not before (journeys fixes, Dec 2026, B3): a link page first
 * says whether the room or challenge can be used, and only the tap to join, play or make one asks. `guard(go)` runs
 * `go` at once on a device that has agreed, else shows the terms (`screen`, which a page returns in place of itself)
 * and runs `go` after I agree; "Not now" puts the page back as it was and runs nothing.
 */
export function useTermsFirst(): { guard: (go: () => void) => void; ask: (go: () => void) => void; screen: ReactNode | null } {
  const [pending, setPending] = useState<{ go: () => void } | null>(null);
  /** Shows the terms now, whatever this device has agreed to (Practice decides for itself: practiceTermsDue). */
  const ask = useCallback((go: () => void) => setPending({ go }), []);
  const guard = useCallback((go: () => void) => {
    if (termsAgreed()) go();
    else setPending({ go });
  }, []);
  const screen = pending ? (
    <TermsScreen
      onAgree={() => {
        const { go } = pending;
        setPending(null);
        go();
      }}
      onDecline={() => setPending(null)}
    />
  ) : null;
  return { guard, ask, screen };
}
