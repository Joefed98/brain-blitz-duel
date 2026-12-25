/** Turntable's reveal from ringsRev 6: the deck as the player left it, lit as the round ended, with its stored figures under it. */
import { useMemo } from "react";

import { GEAR_COLOUR_NAMES, gearTrain, replayGear, type GearDeal } from "@/lib/duel/ringsGear";
import { TurntableBoard } from "./TurntableBoard";

export function TurntableReveal({ deal, answer, turns: asked }: { deal: GearDeal; answer: string; turns?: unknown }) {
  const train = gearTrain(deal.level), n = train.rings.length;
  const replay = useMemo(() => replayGear(deal, answer), [deal, answer]);
  const turns = `${replay.turns} turn${replay.turns === 1 ? "" : "s"}`;
  const pills = replay.solved
    ? // The round's time is the header's and the breakdown's (the server's clock): the last turn's own second read a little under it.
      [turns, `Par ${deal.par}`]
    : [`${replay.onMarks} of ${n} on their marks`, `Par ${deal.par}`, turns];
  // A no-clock round's answer (the server's own turns, in order): every jewel home, and the turns that take it there.
  if (typeof asked === "string" && !replay.solved)
    return (
      <div className="rg-reveal" data-rg-reveal="" data-rg-answer={asked}>
        <div className="rg-reveal-board tt-reveal">
          <TurntableBoard train={train} level={deal.level} pos={deal.start.map(() => 0)} ended="win" />
        </div>
        <ol className="rg-pills" aria-label="The turns, in order">
          {asked.split(",").map((turn, k) => (
            <li key={k} className="rg-pill">
              {k + 1}. {GEAR_COLOUR_NAMES[Number(turn[1])]} {turn[0] === "l" ? "left" : "right"}
            </li>
          ))}
        </ol>
      </div>
    );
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
