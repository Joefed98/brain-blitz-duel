import { useEffect, useState } from "react";

import { GameMotif } from "@/design/components/GameMotif";
import { puzzleName } from "@/lib/duel/catalogue";
import type { PuzzleType } from "@/lib/duel/types";
import { PhoneShell } from "@/components/duel/PhoneShell";
import { Button, LoadingLine } from "@/design/components";

/** After this long the wait for a deal offers a way out. The deal is still taken if it comes. */
export const LOAD_ESCAPE_MS = 4_000;

/** "Making a puzzle": the wait for a practice deal and the round's own screens. */
export function MakingPuzzle({ game, onBack, onRetry }: { game?: PuzzleType | null; onBack?: () => void; onRetry?: () => void }) {
  const [slow, setSlow] = useState(false);
  const canLeave = Boolean(onBack && onRetry);
  useEffect(() => {
    if (!canLeave) return;
    const timer = window.setTimeout(() => setSlow(true), LOAD_ESCAPE_MS);
    return () => window.clearTimeout(timer);
  }, [canLeave]);
  return (
    <PhoneShell skin="practice">
      <div className="pr-making" data-making-puzzle={slow ? "slow" : ""}>
        {game ? (
          <div className="pr-making-game">
            <GameMotif type={game} size={28} />
            <span>{puzzleName(game)}</span>
          </div>
        ) : null}
        <LoadingLine label="Making a puzzle" />
        {slow && canLeave ? (
          <div className="pr-making-out">
            <p role="status" className="jz-meta-line pr-making-note">
              This is taking longer than usual.
            </p>
            <div className="pr-making-actions">
              <Button variant="secondary" size={52} onClick={onBack} className="flex-1" data-making-back="">
                Back
              </Button>
              <Button variant="gold" size={52} onClick={onRetry} className="flex-1" data-making-retry="">
                Try again
              </Button>
            </div>
          </div>
        ) : null}
      </div>
    </PhoneShell>
  );
}
