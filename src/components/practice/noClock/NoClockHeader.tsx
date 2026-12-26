import type { ReactNode } from "react";

import { FitText } from "@/components/app/FitText";
import { GameMenu } from "@/components/duel/GameMenu";
import { GameMotif } from "@/design/components/GameMotif";
import type { PuzzleType } from "@/lib/duel/types";
import { hasMotif } from "@/lib/gameFrame/motif";

/** The pale header of a no-clock round: the motif, the name, "No clock, no score" always, then the round's one action and the menu. */
export function NoClockHeader({ type, name, action, onHelp, onLeave }: { type: PuzzleType; name: string; action: ReactNode; onHelp: () => void; onLeave: () => void }) {
  return (
    <div data-game-topbar="" data-round-heading="" data-no-clock-header="" data-skin="room" className="nc-head">
      <span aria-hidden="true" className="nc-head-motif">
        {hasMotif(type) ? <GameMotif type={type} size={28} /> : null}
      </span>
      <div className="nc-head-words">
        <FitText as="h1" data-frame-name="" className="nc-head-name">
          {name}
        </FitText>
        <FitText as="p" data-no-clock-line="" className="nc-head-line">
          No clock, no score
        </FitText>
      </div>
      {action}
      <GameMenu type={type} onHelp={onHelp} onLeave={onLeave} />
    </div>
  );
}
