import { useLayoutEffect, useMemo, useRef } from "react";
import type { RunSummaryProps } from "@/components/duel/runSummary";
import { drawReactorReveal } from "@/lib/arcade/reactor.renderer";
import { RC_REV_BET, RC_SYSTEM_NAMES } from "@/lib/arcade/reactor";
import { replayReactorRun } from "@/lib/duel/reactor";
import { levelOfPuzzle } from "@/lib/levels/levels";

/** The trace panel's width in css units (it is drawn at twice that and shown at the column's width, up to 384 px). */
const W = 360;
/** One lane's height and the panel's top (alarm marks) and foot (the time labels). */
const LANE = 66;
const EDGE = 58;
const SCALE = 2;

/**
 * The Reactor's run summary (reactorRev 1, 19 Dec 2026; the signed #745 B reveal): the strip "In band 84% · ×2 for 9 s
 * … Alarms 7/7" over the traces, one lane per system on the level (drawReactorReveal): each band shaded, the run's
 * trace in the system's colour with its time out of band in red, the turbine's moving demand, the reserve's low line
 * and refills, the backup's down time, each alarm ticked or crossed at the top. Display only: the player's own stored
 * log replayed on the phone through the server's replay.
 */
export default function ReactorSummary({ puzzle, myAnswer }: RunSummaryProps) {
  const run = useMemo(() => {
    if (puzzle.type !== "reactor" || !myAnswer) return null;
    try {
      return replayReactorRun(puzzle.seed, myAnswer, puzzle.reactorRev, levelOfPuzzle(puzzle) ?? "normal");
    } catch {
      return null;
    }
  }, [puzzle, myAnswer]);
  const h = run ? EDGE + LANE * run.systems : 0;
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (!ctx || !run) return;
    ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
    drawReactorReveal(ctx, run.state, { width: W, height: h });
  }, [run, h]);
  if (!run) return null;
  const ticks = Math.max(1, run.state.tick);
  const inBand = Math.round((100 * run.inBand.reduce((a, b) => a + b, 0)) / (ticks * run.systems));
  const odS = Math.round(run.od / 60);
  const names = RC_SYSTEM_NAMES.slice(0, run.systems).join(", ");
  return (
    <div data-reactor-summary="" className="flex w-full flex-col items-center gap-2">
      <div className="flex w-full max-w-sm items-center justify-between gap-3 rounded-xl bg-card px-4 py-2.5">
        <span data-summary-stat="In band" className="text-base font-bold tabular-nums text-foreground">
          In band {inBand}%{odS > 0 ? (run.state.rev === RC_REV_BET ? ` · in the gold ${odS} s` : ` · ×2 for ${odS} s`) : ""}
        </span>
        <span data-summary-stat="Alarms" className="text-base font-bold tabular-nums text-primary">
          Alarms {run.cleanAlarms}/{run.alarms}
        </span>
      </div>
      <div className="w-full max-w-sm overflow-hidden rounded-2xl" style={{ aspectRatio: `${W} / ${h}` }}>
        <canvas
          ref={ref}
          width={W * SCALE}
          height={h * SCALE}
          role="img"
          aria-label={`Your run's traces: ${names}; in band ${inBand}% of the time, ${run.cleanAlarms} of ${run.alarms} alarms clean${run.meltdown ? ", ended in a meltdown" : ""}`}
          className="block h-full w-full"
        />
      </div>
    </div>
  );
}
