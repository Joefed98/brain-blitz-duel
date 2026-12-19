/**
 * Ball Tracker's reveal (btRev 11, comebacks build 2, 18 Dec 2026; the signed gallery's 06-reveal): the board filling
 * the reveal, after the run that solved it (every marble home, the cups lit) or, unsolved, after the solving start's run
 * (the answer), and a row of pills under it: "2 changes", "Par 2", "First Go". Display only: from the stored answer
 * and the stored puzzle, never a grade.
 */
import { useEffect, useMemo, useRef } from "react";

import { canvasRatio } from "@/lib/battery";
import { btlBoard, btlSimulate, replayBtl, type BtlDeal } from "@/lib/duel/ballTrackLogic";
import { btPose } from "@/lib/three/ballTrackBoard";
import { ballTrack3dWanted } from "@/lib/three/ballTrackGate";

import { BallTrackBoard } from "./BallTrackBoard";
import { useBallTrack3d, useBallTrackLayout } from "./BallTrackLogicStage";

export function BallTrackLogicReveal({ deal, answer, solution }: { deal: BtlDeal; answer: string; solution: readonly number[] | null }) {
  const board = btlBoard(deal.level);
  const arena = useRef<HTMLDivElement | null>(null);
  const layout = useBallTrackLayout(deal, arena, false, { w: 360, h: 520 });
  const replay = useMemo(() => replayBtl(deal, answer), [deal, answer]);
  const solvedGo = replay.solvedAt >= 0 ? replay.goes[replay.solvedAt] : undefined;
  // The run shown: the solving Go's start, else the stored solution's (the answer), else the last Go's.
  const cfg = useMemo(
    () => solvedGo?.cfg ?? (solution && solution.length === board.s.length ? solution.slice() : replay.goes[replay.goes.length - 1]?.cfg ?? deal.start.slice()),
    [solvedGo, solution, board, replay, deal.start],
  );
  const runs = useMemo(() => btlSimulate(board, cfg), [board, cfg]);
  const allHome = runs.every((r, k) => r.cup === deal.colours[k]);
  const pose = useMemo(
    () => btPose(board, layout, deal.colours, { cfg, changed: board.s.map(() => false), clock: { cfg: cfg.slice(), runs, t: runs.length + 1, dur: 1 }, cupsLit: allHome }),
    [board, layout, deal.colours, cfg, runs, allHome],
  );
  const three = useBallTrack3d(true);
  useEffect(() => {
    const view = three.view;
    if (!view) return;
    if (!ballTrack3dWanted()) {
      three.off();
      return;
    }
    view.draw(board, layout, pose, canvasRatio());
  }, [three, board, layout, pose]);
  const pills: string[] = [];
  if (solvedGo) {
    const n = replay.solveChanges ?? replay.changes;
    pills.push(`${n} change${n === 1 ? "" : "s"}`);
    pills.push(`Par ${deal.par}`);
    if (replay.solvedAt === 0) pills.push("First Go");
  } else {
    pills.push(`${replay.bestHome} of ${deal.colours.length} home`);
    pills.push(`Par ${deal.par}`);
    pills.push(replay.goes.length ? `${replay.goes.length} Go${replay.goes.length === 1 ? "" : "es"}` : "No Go");
  }
  return (
    <div className="bt-reveal" data-bt-reveal="">
      <div ref={arena} className="bt-reveal-board">
        <div className="bt-board-wrap" style={{ width: layout.width, height: layout.height }}>
          <canvas ref={three.canvas} className="bt-3d" aria-hidden="true" style={{ width: layout.width, height: layout.height, visibility: three.view ? "visible" : "hidden" }} />
          <BallTrackBoard board={board} layout={layout} pose={pose} artHidden={three.view !== null} ids="bt-reveal" />
        </div>
      </div>
      <div className="bt-pills" aria-label={pills.join(", ")}>
        {pills.map((p) => (
          <span key={p} className="bt-pill">
            {p}
          </span>
        ))}
      </div>
    </div>
  );
}
