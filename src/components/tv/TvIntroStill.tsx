import { GameIntroExample } from "@/components/duel/GameParts";
import { FitHeight } from "@/components/replay/ReplayPanels";
import type { PuzzleType } from "@/lib/duel/types";

/** The still's height in the picture's box, stage px, and how far a phone's still may be scaled up to fill it. */
const STILL_PX = 744;
const STILL_MAX_SCALE = 3.6;

/** The game's still on the TV: drawn for a phone's intro, so it is measured and scaled up to fill the box (24 Dec 2026). */
export function TvIntroStill({ type, hidden }: { type: PuzzleType; hidden?: boolean }) {
  return (
    <div className="tv-intro-still-in" style={hidden ? { visibility: "hidden" } : undefined}>
      <FitHeight height={STILL_PX} maxScale={STILL_MAX_SCALE}>
        {/* Its own box: FitHeight measures again when something changes inside its child, and the still's code may come later. */}
        <div className="flex w-full flex-col items-center">
          <GameIntroExample type={type} />
        </div>
      </FitHeight>
    </div>
  );
}
