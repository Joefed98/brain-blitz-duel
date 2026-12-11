import { FitText } from "@/components/app/FitText";
import { FinalRoundTag } from "@/components/moments/FinalRoundTag";
import { useOvercharge } from "@/lib/feel/useOvercharge";
import { overchargeLine } from "@/lib/gameFrame/scoreBug";

import { RaceStripSlot } from "./RaceStrip";
import "./header-line.css";

/**
 * The header's round line (the header build, 30 Nov 2026; Joe's choice of version B): the row under the label, 18 px tall, taking no
 * height of its own (the header is 52 px and the line sits inside it). In the final round "FINAL ROUND" (lane B's tag) stands ahead of
 * the strip; in a room's arcade round the race strip fills the rest, at one width in every state (header-line.css), so it never
 * jumps when Overcharge starts. A puzzle has no strip: in its final round the tag alone. Nothing to show: nothing drawn.
 *
 * Overcharge (Joe, 4 Dec 2026; display only): during the 8 s window "Double points · 6s" stands centred in the strip's place, at the
 * score's size in gold, one line (never "…": too wide, it shrinks to 10 px, then takes two lines) (header-line.css; the score's sub-line no longer carries it in the header). In a room's arcade
 * round the strip keeps its width but is hidden for the whole window, its dots held where they were (RaceStripSlot); when the window
 * ends it comes back and the dots slide to their new places. In Practice and the Daily (no strip) the text stands in the same place.
 */
export function HeaderLine({ arcade, room, final }: { arcade: boolean; room: boolean; final: boolean }) {
  const overcharge = useOvercharge();
  const strip = arcade && room;
  const oc = overcharge.active;
  if (!strip && !final && !oc) return null;
  return (
    <div data-header-line className="game-frame-line">
      {final ? <FinalRoundTag /> : null}
      <div data-header-line-slot className="game-frame-line-slot">
        <RaceStripSlot arcade={arcade} room={room} final={final} />
        {oc ? (
          <FitText data-line-overcharge="" className="game-frame-line-oc">
            {overchargeLine(overcharge.msLeft)}
          </FitText>
        ) : null}
      </div>
    </div>
  );
}
