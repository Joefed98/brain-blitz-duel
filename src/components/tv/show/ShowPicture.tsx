/**
 * One player's game as they play it, in their frame (signed: the "live" sheets): rebuilt here from the deal and their own
 * inputs, a moment behind (GameCanvas.tsx draws it).
 */
import { useEffect, useMemo, useRef, useState } from "react";
import type { PuzzleData } from "@/lib/duel/types";
import { FollowSim } from "@/lib/live/follow/watch";
import { readPics } from "@/lib/live/show/picsFeed";
import { makePlaybackDrawer } from "@/lib/replay/playback.renderer";
import { playOn } from "@/lib/tv/show/pictures";
import { GameCanvas, type Shown } from "./GameCanvas";

/** This much of a frame for catching up. */
const STEP_MS = 8;

export default function ShowPicture({ round, slot, deal, width, height, label, onReady }: { round: number; slot: number; deal: PuzzleData; width: number; height: number; label: string; /** Whether there is something in it to look at. */ onReady: (slot: number, on: boolean) => void }) {
  const drawer = useMemo(() => makePlaybackDrawer(deal), [deal]);
  const [sim] = useState(() => FollowSim.for(deal));
  const run = useRef({ taken: 0, at: 0, there: false });
  useEffect(() => () => onReady(slot, false), [slot, onReady]);
  if (!drawer || !sim) return null;
  const source = (dt: number): Shown | null => {
    const r = run.current;
    const pieces = readPics(round).get(slot)?.pieces;
    if (!pieces) return null;
    for (; r.taken < pieces.length; r.taken++) sim.buffer.accept({ k: String(slot), t: 0, ...pieces[r.taken]! });
    r.at = playOn(r.at, sim.buffer.tick, dt);
    // As much of the way as this frame has time for: a run that is joined late is played from its beginning.
    const goal = Math.floor(r.at);
    const until = performance.now() + STEP_MS;
    let stepped = 0;
    do stepped += sim.advanceTo(goal);
    while (sim.ticks < Math.min(goal, sim.buffer.tick) && !sim.over && performance.now() < until);
    return { state: sim.state, tick: sim.ticks, jumped: stepped > 30, there: sim.over || sim.ticks >= goal - 30 };
  };
  return <GameCanvas deal={deal} drawer={drawer} state={sim.state} source={source} width={width} height={height} label={label} onDrawn={() => !run.current.there && onReady(slot, (run.current.there = true))} />;
}
