/** The round winner's run beside the board (signed: the "reveal" sheet): the game alone, filling its frame, with their name under it. */
import { useMemo, useState } from "react";
import { ReplayCanvas, ReplayStill } from "@/components/replay/ReplayCanvas";
import { PuzzleFinalBoard } from "@/components/replay/ReplayPanels";
import { useRoundAnalysis } from "@/components/replay/useRoundAnalysis";
import { HIGHLIGHT_BUDGET_S, planHighlight, finalMomentsClip } from "@/lib/replay/pick";
import { pickMoments } from "@/lib/replay/moments";
import type { ReplayRound } from "@/lib/replay/replay.server";
import { canReplay } from "@/lib/replay/steppers";

/** A puzzle's board is drawn for a phone, and may be made this much larger to fill the frame. */
const BOARD_MOST = 3;
const CONTROLS = { playing: true, speed: 1 } as const;

/** Whether there is anything to show. */
export const hasRun = (round: ReplayRound | null): round is ReplayRound => !!round?.winner?.answer;

export default function ShowReplay({ round, secondsLeft, width, height }: { round: ReplayRound; secondsLeft: number; width: number; height: number }) {
  const winner = round.winner!;
  return canReplay(round.puzzle.type) ? <Run round={round} secondsLeft={secondsLeft} width={width} height={height} /> : <Final round={round} width={width} height={height} answer={winner.answer ?? ""} />;
}

function Final({ round, answer, width, height }: { round: ReplayRound; answer: string; width: number; height: number }) {
  return (
    <div className="tvs-run" style={{ width, height }} data-skin-off="" data-tvs-run="board">
      <div className="tvs-run-board" style={{ width: width - 24 }}>
        <PuzzleFinalBoard puzzle={round.puzzle} answer={answer} isCorrect={round.winner!.isCorrect} height={height - 40} score={round.winner!.score} maxScale={BOARD_MOST} />
      </div>
    </div>
  );
}

function Run({ round, secondsLeft, width, height }: { round: ReplayRound; secondsLeft: number; width: number; height: number }) {
  const winner = round.winner!;
  const analysis = useRoundAnalysis(round.puzzle, winner.answer, winner.look);
  const [budget] = useState(() => Math.max(1, Math.min(HIGHLIGHT_BUDGET_S, secondsLeft - 0.6)));
  const [slow, setSlow] = useState(false);
  const clips = useMemo(() => {
    if (analysis.status !== "ready") return [];
    const picked = pickMoments(analysis.moments, 1);
    if (picked.length) return planHighlight(picked, analysis.timeline.endTick, budget);
    const end = finalMomentsClip(analysis.timeline.endTick, round.puzzle.type, "", budget);
    return end ? [end] : [];
  }, [analysis, round.puzzle.type, budget]);
  const plan = useMemo(() => ({ kind: "clips" as const, clips }), [clips]);
  const ready = analysis.status === "ready" && clips.length > 0 ? analysis : null;
  // A tall game fills the frame and is trimmed top and bottom alike; a wide one is shown whole.
  const shape = ready ? ready.drawer.worldW / ready.drawer.worldH : 1;
  const w = shape < width / height ? Math.min(width, height * shape * 1.3) : width;
  const label = `${winner.name}’s run`;
  return (
    <div className="tvs-run" style={{ width, height }} data-skin-off="" data-tvs-run={ready ? "playing" : analysis.status}>
      {ready ? (
        <div style={{ flex: "none", width: w, height: w / shape }}>
          {slow || ready.slow ? (
            <ReplayStill timeline={ready.timeline} drawer={ready.drawer} tick={clips[0]!.moment.tick} label={label} />
          ) : (
            <ReplayCanvas timeline={ready.timeline} drawer={ready.drawer} plan={plan} controls={CONTROLS} label={label} onSlow={() => setSlow(true)} />
          )}
        </div>
      ) : null}
    </div>
  );
}
