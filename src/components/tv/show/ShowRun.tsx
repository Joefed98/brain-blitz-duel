/**
 * A stretch of a stored run, for the best moment and the interval: read through and built out of sight, then it waits at its
 * first tick until it is told to play. `stills`: pictures of other ticks, taken on the way.
 */
import { useEffect, useMemo, useRef } from "react";
import { useRoundAnalysis, type RoundAnalysisState } from "@/components/replay/useRoundAnalysis";
import { useReducedMotion } from "@/lib/motion";
import type { ReplayRound } from "@/lib/replay/replay.server";
import { tickOf, type Clip } from "@/lib/tv/show/best";
import { GameCanvas, type Drawn, type Shown } from "./GameCanvas";

type Ready = Extract<RoundAnalysisState, { status: "ready" }>;
/** A game's camera eases to where it should be: a picture is taken once it has had this many frames to get there. */
const SETTLE = 10;

export interface Still {
  tick: number;
  into: React.RefObject<HTMLCanvasElement | null>;
}

export default function ShowRun({ round, clip: choose, since, stills = [], width, height, kept, label, onReady }: { round: ReplayRound; clip: (run: Ready) => Clip | null; /** ms it has been playing; null: wait at the first tick. */ since: number | null; stills?: readonly (Omit<Still, "tick"> & { at: "start" | "end" })[]; width: number; height: number; kept?: number; label: string; /** It is built and waiting, or (null) there is nothing to show. */ onReady: (clip: Clip | null) => void }) {
  const quiet = useReducedMotion();
  const winner = round.winner;
  const run = useRoundAnalysis(round.puzzle, winner?.answer ?? null, winner?.look);
  // A slow look through isn't held against it: what isn't there in time isn't shown, and a slow screen asks for none (TvShow.tsx).
  const ready = run.status === "ready" ? run : null;
  const clip = useMemo(() => (ready ? choose(ready) : null), [ready]); // eslint-disable-line react-hooks/exhaustive-deps
  const none = run.status === "none" || (run.status === "ready" && !clip);
  useEffect(() => {
    if (none) onReady(null);
  }, [none]); // eslint-disable-line react-hooks/exhaustive-deps
  const from = useRef<number | null>(null);
  if (since === null) from.current = null;
  else from.current ??= performance.now() - since;
  const step = useRef({ i: 0, frames: 0, said: false, tick: -1 });
  if (!ready || !clip) return null;
  const source = (): Shown => {
    const s = step.current;
    const still = stills[s.i];
    const tick = Math.floor(still ? (still.at === "start" ? clip.start : clip.end) : quiet ? clip.moment : from.current === null ? clip.start : tickOf(clip, performance.now() - from.current));
    const jumped = tick !== s.tick && tick !== s.tick + 1;
    s.tick = tick;
    return { state: ready.timeline.stateAt(tick), tick, jumped, there: true };
  };
  const onDrawn = (drawn: Drawn) => {
    const s = step.current;
    if (++s.frames < SETTLE) return;
    const still = stills[s.i];
    if (still) {
      if (still.into.current) copy(drawn, still.into.current);
      s.i++;
      s.frames = 0;
    } else if (!s.said) {
      s.said = true;
      onReady(clip);
    }
  };
  return <GameCanvas deal={round.puzzle} drawer={ready.drawer} state={ready.timeline.stateAt(clip.start)} source={source} width={width} height={height} {...(kept === undefined ? {} : { kept })} label={label} onDrawn={onDrawn} />;
}

/** The part that is seen, filling `into`. */
function copy({ layers, x, y, w, h }: Drawn, into: HTMLCanvasElement): void {
  const ctx = into.getContext("2d");
  if (!ctx) return;
  for (const layer of layers) {
    const [lw, lh] = [w * layer.width, h * layer.height];
    const scale = Math.max(into.width / lw, into.height / lh);
    const [sw, sh] = [into.width / scale, into.height / scale];
    ctx.drawImage(layer, x * layer.width + (lw - sw) / 2, y * layer.height + (lh - sh) / 2, sw, sh, 0, 0, into.width, into.height);
  }
}
