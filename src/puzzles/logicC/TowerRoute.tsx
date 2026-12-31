import { ChevronLeft, ChevronRight } from "lucide-react";

import type { TowerMove } from "@/lib/duel/tower";
import { MovePicture } from "../logicReveal";
import { ringColour } from "./TowerBoard";

/** Operate on the server's route only. Null shows the board the player left. */
export function TowerRoute({ at, show, steps, ring }: {
  at: number | null;
  show: (at: number | null) => void;
  steps: readonly TowerMove[];
  ring: number;
}) {
  const move = steps[Math.max(0, (at ?? 0) - 1)]!;
  return (
    <div className="tw-route" data-move-strip="tower">
      <div className="tw-route-row">
        <button type="button" aria-pressed={at === null} onClick={() => show(null)}>Yours</button>
        <button type="button" aria-label="Previous move" disabled={at === null || at === 0} onClick={() => show((at ?? 1) - 1)}>
          <ChevronLeft size={18} aria-hidden />
        </button>
        <button type="button" aria-label="Show the start" onClick={() => show(0)}>
          {at === null ? "Par route" : `${at} / ${steps.length}`}
          <span className="logic-move-chip">
            <MovePicture colour={ringColour(ring)} from={move.from + 1} to={move.to + 1} />
          </span>
        </button>
        <button type="button" aria-label="Next move" disabled={at === steps.length} onClick={() => show((at ?? 0) + 1)}>
          <ChevronRight size={18} aria-hidden />
        </button>
      </div>
      <input
        type="range" min={0} max={steps.length} step={1}
        aria-label="Shortest route" aria-valuetext={at === null ? "Your board" : `Move ${at} of ${steps.length}`}
        value={at ?? 0} onChange={(e) => show(Number(e.target.value))}
        onPointerDown={() => { if (at === null) show(0); }}
      />
    </div>
  );
}
