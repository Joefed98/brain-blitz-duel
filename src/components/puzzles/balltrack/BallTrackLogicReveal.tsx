/**
 * Ball Tracker's reveal (btRev 11, comebacks build 2, 18 Dec 2026; the signed gallery's 06-reveal): the board filling
 * the reveal, after the run that solved it (every marble home, the cups lit) or, unsolved, after the solving start's run
 * (the answer), and a row of pills under it: "2 changes", "Par 2", "First Go". Display only: from the stored answer
 * and the stored puzzle, never a grade.
 */
import { useEffect, useMemo, useRef, useState } from "react";

import { canvasRatio } from "@/lib/battery";
import { btlBoard, btlSimulate, replayBtl, type BtlDeal } from "@/lib/duel/ballTrackLogic";
import { btFirstMiss, btMissSteps } from "@/lib/duel/agreed/ballTrack";
import { Button } from "@/design/components";
import { btPose, btRunPath } from "@/lib/three/ballTrackBoard";
import { ballTrack3dWanted } from "@/lib/three/ballTrackGate";

import { BallTrackBoard } from "./BallTrackBoard";
import { useBallTrack3d, useBallTrackLayout } from "./BallTrackLogicStage";

export function BallTrackLogicReveal({ deal, answer, solution, agreed = false }: { deal: BtlDeal; answer: string; solution: readonly number[] | null; agreed?: boolean }) {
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
  // btRev 12: the last Go that missed, stepped through its first wrong marble, a paddle at a time (null: not stepping).
  const miss = useMemo(() => {
    const missed = agreed ? replay.goes.filter((g) => !g.solved).at(-1) : undefined;
    const found = missed ? btFirstMiss(deal, missed.cfg) : null;
    return found && missed ? { ...found, cfg: missed.cfg, steps: btMissSteps(found) } : null;
  }, [agreed, replay, deal]);
  const [step, setStep] = useState<number | null>(null);
  const pose = useMemo(() => {
    if (miss && step !== null) {
      // The marble just past this step's paddle (btPose drops it into the cup over the last tenth), or in the cup.
      const at = btRunPath(layout, miss.run).passAt[step];
      const t = miss.marble + (at === undefined ? 1 : Math.min(0.89, at * 0.9 + 0.03));
      return btPose(board, layout, deal.colours, { cfg: miss.cfg, changed: board.s.map(() => false), clock: { cfg: miss.cfg.slice(), runs: miss.runs, t, dur: 1 } });
    }
    return btPose(board, layout, deal.colours, { cfg, changed: board.s.map(() => false), clock: { cfg: cfg.slice(), runs, t: runs.length + 1, dur: 1 }, cupsLit: allHome });
  }, [board, layout, deal.colours, cfg, runs, allHome, miss, step]);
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
    if (replay.solvedAt === 0 && !agreed) pills.push("First Go");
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
      {miss ? (
        <div className="flex flex-col items-center gap-2 pt-2" data-bt-miss={step ?? ""}>
          <p className="text-center text-sm text-foreground" aria-live="polite">
            {step === null ? `Your last miss: marble ${miss.marble + 1} was the first to go wrong.` : miss.steps[step]}
          </p>
          <div className="flex gap-2">
            {step === null ? (
              <Button size={44} onClick={() => setStep(0)}>
                Step through it
              </Button>
            ) : (
              <>
                <Button size={44} disabled={step === 0} onClick={() => setStep(step - 1)}>
                  Back
                </Button>
                <Button size={44} disabled={step >= miss.steps.length - 1} onClick={() => setStep(step + 1)}>
                  Next
                </Button>
                <Button size={44} onClick={() => setStep(null)}>
                  {solvedGo ? "Your solve" : "The answer"}
                </Button>
              </>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
