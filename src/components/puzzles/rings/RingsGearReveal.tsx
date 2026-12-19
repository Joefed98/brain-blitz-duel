/**
 * Turntable's reveal (ringsRev 5, comebacks build 2, 18 Dec 2026; the signed gallery's 06-reveal): the plate filling the
 * reveal, lined up when solved, else as the player left it (the strays' marks red), and a row of pills under it: turns,
 * par and time. Display only: from the stored answer and the stored puzzle, never a grade.
 */
import { useMemo, useRef } from "react";

import { gearTrain, replayGear, type GearDeal } from "@/lib/duel/ringsGear";
import { gearPose } from "@/lib/three/ringsGearBoard";

import { RingsGearPlate } from "./RingsGearPlate";
import { useDraw3d, useGearLayout, useRingsGear3d } from "./RingsGearStage";

export function RingsGearReveal({ deal, answer }: { deal: GearDeal; answer: string }) {
  const train = gearTrain(deal.level);
  const arena = useRef<HTMLDivElement | null>(null);
  const three = useRingsGear3d(true);
  const layout = useGearLayout(train, arena, false, three.view !== null, { w: 360, h: 520 });
  const replay = useMemo(() => replayGear(deal, answer), [deal, answer]);
  const pose = useMemo(() => gearPose(train, replay.pos, { picked: -1, finish: replay.solved ? "win" : "loss" }), [train, replay]);
  useDraw3d(three, train, layout, pose);
  const n = train.rings.length;
  const pills = replay.solved
    ? [`${replay.turns} turn${replay.turns === 1 ? "" : "s"}`, `Par ${deal.par}`, ...(replay.solvedAtMs !== null ? [`${Math.round(replay.solvedAtMs / 1000)} s`] : [])]
    : [`${replay.onMarks} of ${n} on their marks`, `Par ${deal.par}`, `${replay.turns} turn${replay.turns === 1 ? "" : "s"}`];
  return (
    <div className="rg-reveal" data-rg-reveal="">
      <div ref={arena} className="rg-reveal-board">
        <div className="rg-plate-wrap" style={{ width: layout.width, height: layout.height }}>
          <canvas ref={three.canvas} className="rg-3d" aria-hidden="true" style={{ width: layout.width, height: layout.height, visibility: three.view ? "visible" : "hidden" }} />
          <RingsGearPlate train={train} layout={layout} pose={pose} artHidden={three.view !== null} tags={[]} ids="rg-reveal" />
        </div>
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
