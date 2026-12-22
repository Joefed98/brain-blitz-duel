import { FinalRoundTag } from "@/components/moments/FinalRoundTag";

import { RaceStripSlot } from "./RaceStrip";
import "./header-line.css";

/**
 * The header's round line (Hybrid A, signed Dec 2026; docs/mockups/game-header-dec-2026/final/README.md): under the game's name,
 * 22 px, inside the 52 px. In a room's arcade round the race strip (12 px rivals, your 16 px gold-ringed dot, the finish flag; exact
 * ties joined by "="); in the final round FINAL ahead of your own dot alone. A puzzle has no strip: in its final round the tag alone.
 * Overcharge no longer shows here: the header stays the same through the window (the event pill, OverchargeEvent, says it), so the
 * strip is never held or hidden in the header. Nothing to show: nothing drawn.
 */
export function HeaderLine({ arcade, room, final }: { arcade: boolean; room: boolean; final: boolean }) {
  const strip = arcade && room;
  if (!strip && !final) return null;
  return (
    <div data-header-line className="game-frame-line">
      {final ? <FinalRoundTag short /> : null}
      <div data-header-line-slot className="game-frame-line-slot">
        <RaceStripSlot arcade={arcade} room={room} final={final} hold={false} spread />
      </div>
    </div>
  );
}
