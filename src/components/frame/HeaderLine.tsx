import { FinalRoundTag } from "@/components/moments/FinalRoundTag";

import { RaceStripSlot } from "./RaceStrip";
import "./header-line.css";

/**
 * The header's round line (the header build, 30 Nov 2026; Joe's choice of version B): the row under the label, 18 px tall, taking no
 * height of its own (the header is 52 px and the line sits inside it). In the final round "FINAL ROUND" (lane B's tag) stands ahead of
 * the strip; in a room's arcade round the race strip fills the rest, at one width in every state (header-line.css), so it never
 * jumps when Overcharge starts. A puzzle has no strip: in its final round the tag alone. Nothing to show: nothing drawn.
 */
export function HeaderLine({ arcade, room, final }: { arcade: boolean; room: boolean; final: boolean }) {
  const strip = arcade && room;
  if (!strip && !final) return null;
  return (
    <div data-header-line className="game-frame-line">
      {final ? <FinalRoundTag /> : null}
      <RaceStripSlot arcade={arcade} room={room} final={final} />
    </div>
  );
}
