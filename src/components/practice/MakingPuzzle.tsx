import { useEffect, useLayoutEffect, useRef, useState } from "react";

import { PhoneShell } from "@/components/duel/PhoneShell";
import { armStart } from "@/components/moments/startGate";
import { Button, LoadingLine } from "@/design/components";

/** After this long the wait for a deal offers a way out. The deal is still taken if it comes. */
export const LOAD_ESCAPE_MS = 4_000;

/** "Making a puzzle": the wait for a practice deal and the round's own screens. */
export function MakingPuzzle({ onBack, onRetry }: { onBack?: () => void; onRetry?: () => void }) {
  const [slow, setSlow] = useState(false);
  const canLeave = Boolean(onBack && onRetry);
  useEffect(() => {
    if (!canLeave) return;
    const timer = window.setTimeout(() => setSlow(true), LOAD_ESCAPE_MS);
    return () => window.clearTimeout(timer);
  }, [canLeave]);
  return (
    <PhoneShell>
      <div className="pr-making" data-making-puzzle={slow ? "slow" : ""}>
        <LoadingLine label="Making a puzzle" />
        {slow && canLeave ? (
          <div className="pr-making-out">
            <p role="status" className="jz-meta-line pr-making-note">
              This is taking longer than usual.
            </p>
            <div className="pr-making-actions">
              <Button variant="secondary" size={50} onClick={onBack} className="flex-1" data-making-back="">
                Back
              </Button>
              <Button variant="gold" size={50} onClick={onRetry} className="flex-1" data-making-retry="">
                Try again
              </Button>
            </div>
          </div>
        ) : null}
      </div>
    </PhoneShell>
  );
}

/**
 * The first game's start: begins the round once, as soon as the deal is in (no intro, no countdown). The loading line stays
 * over the board until it has drawn (startGate.ts), and there is no GO.
 */
export function FirstRunStart({ arena, onStart }: { arena: boolean; onStart: () => void }) {
  const started = useRef(false);
  const root = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    onStart();
  }, [onStart]);
  useLayoutEffect(
    () => () => {
      if (root.current) armStart(root.current, { arena, counted: false });
    },
    [arena],
  );
  return (
    <PhoneShell>
      <div ref={root} className="pr-making">
        <LoadingLine label="Making a puzzle" />
      </div>
    </PhoneShell>
  );
}
