/** Turntable's reveal from ringsRev 6: the deck as the player left it, lit as the round ended, with its stored figures under it. */
import { useMemo } from "react";

import { gearTrain, replayGear, type GearDeal } from "@/lib/duel/ringsGear";
import { TurntableBoard } from "./TurntableBoard";

export function TurntableReveal({ deal, answer }: { deal: GearDeal; answer: string }) {
  const train = gearTrain(deal.level), n = train.rings.length;
  const replay = useMemo(() => replayGear(deal, answer), [deal, answer]);
  const turns = `${replay.turns} turn${replay.turns === 1 ? "" : "s"}`;
  const pills = replay.solved
    ? [turns, `Par ${deal.par}`, ...(replay.solvedAtMs !== null ? [`${Math.round(replay.solvedAtMs / 1000)} s`] : [])]
    : [`${replay.onMarks} of ${n} on their marks`, `Par ${deal.par}`, turns];
  return (
    <div className="rg-reveal" data-rg-reveal="">
      <div className="rg-reveal-board tt-reveal">
        <TurntableBoard train={train} level={deal.level} pos={replay.pos} ended={replay.solved ? "win" : "loss"} />
      </div>
      <div className="rg-pills" aria-label={pills.join(", ")}>
        {pills.map((p) => (
          <span key={p} className="rg-pill">
            {p}
          </span>
        ))}
      </div>
    </div>
  );
}
