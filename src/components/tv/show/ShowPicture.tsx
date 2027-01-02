/**
 * One player's game as they play it, in their frame (signed: the "live" sheets): rebuilt here from the deal and their own
 * inputs, a moment behind, and drawn as on a phone: in 3D where the game has it and this screen keeps up, else by its 2D
 * renderer. Their figures are left out: the stacks beside it say them.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { THREE_BUILD_WAIT_MS, useArenaThreeView } from "@/components/puzzles/useArenaThreeView";
import { withHudInWorld } from "@/lib/arcade/hudPlacement";
import { arenaFrame, cancelArenaFrame } from "@/lib/battery";
import type { PuzzleData } from "@/lib/duel/types";
import { arcadeCanvasRatio, watchArcadeFrames } from "@/lib/fx/lowEnd";
import { FollowSim } from "@/lib/live/follow/watch";
import { readPics } from "@/lib/live/show/picsFeed";
import { makePlaybackDrawer } from "@/lib/replay/playback.renderer";
import { threeConditionsHold, threeViewWanted } from "@/lib/three/gate";
import { playOn } from "@/lib/tv/show/pictures";

/** Where the player is, down their screen: what a picture too short for all of it is trimmed about. */
const MIDDLE: Readonly<Record<string, number>> = { beat: 0.72, storm: 0.5, bastion: 0.45, chargebank: 0.5, hover: 0.5, flip: 0.66, swing: 0.45, ricochet: 0.55, orbit: 0.55, vertigo: 0.6, downhill: 0.5, slipstream: 0.6, racing: 0.6 };
/** A game keeps at least this much of its height; one that is taller still is shown whole, with the slate beside it. */
const KEPT = 0.45;
/** Thirty pictures a second is all a television is asked for. */
const FRAME_MS = 30;
/** …and this much of each for catching up. */
const STEP_MS = 8;

export default function ShowPicture({ round, slot, deal, width, height, label, onReady }: { round: number; slot: number; deal: PuzzleData; width: number; height: number; label: string; /** Whether there is something in it to look at. */ onReady: (slot: number, on: boolean) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const drawer = useMemo(() => makePlaybackDrawer(deal), [deal]);
  const [sim] = useState(() => FollowSim.for(deal));
  const state = useRef<unknown>(sim?.state);
  const three = useArenaThreeView<unknown>(deal.type, !!sim && !!drawer, state);
  const threeRef = useRef(three);
  threeRef.current = three;
  useEffect(() => watchArcadeFrames(), []);
  useEffect(() => {
    const el = canvas.current;
    if (!el || !drawer || !sim) return;
    const began = performance.now();
    let frame = 0;
    let taken = 0;
    let at = sim.ticks;
    let last = 0;
    let there = false;
    const drawn = () => {
      el.dataset["tick"] = String(sim.ticks);
      if (!there) onReady(slot, (there = true));
    };
    const loop: FrameRequestCallback = (time) => {
      frame = arenaFrame(loop);
      if (last && time - last < FRAME_MS) return;
      const dt = last ? Math.min(250, time - last) : 0;
      last = time;
      const run = readPics(round).get(slot);
      if (!run) return;
      for (; taken < run.pieces.length; taken++) sim.buffer.accept({ k: String(slot), t: 0, ...run.pieces[taken]! });
      at = playOn(at, sim.buffer.tick, dt);
      // As much of the way as this frame has time for: a run that is joined late is played from its beginning.
      const goal = Math.floor(at);
      const until = performance.now() + STEP_MS;
      let stepped = 0;
      do stepped += sim.advanceTo(goal);
      while (sim.ticks < Math.min(goal, sim.buffer.tick) && !sim.over && performance.now() < until);
      state.current = sim.state;
      const ctx = el.getContext("2d");
      const box = { width: el.clientWidth, height: el.clientHeight };
      if (!ctx || !box.width) return;
      const ratio = arcadeCanvasRatio() * (el.getBoundingClientRect().width / box.width || 1);
      const cw = Math.max(1, Math.round(box.width * ratio));
      const ch = Math.max(1, Math.round(box.height * ratio));
      if (el.width !== cw || el.height !== ch) Object.assign(el, { width: cw, height: ch });
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, cw, ch);
      // Still on its way from the beginning to where the player is, or its picture still being made: nothing until it is there.
      const { view, settled, fallback } = threeRef.current;
      const coming = !settled.current && threeViewWanted(deal.type) && time - began < THREE_BUILD_WAIT_MS;
      if (coming || (!sim.over && sim.ticks < goal - 30)) return;
      if (view.current && !threeConditionsHold()) fallback();
      if (view.current) {
        try {
          view.current.draw(sim.state, box, ratio, time);
          ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
          withHudInWorld(false, () => view.current!.overlay(ctx, sim.state, box));
          return drawn();
        } catch {
          fallback();
        }
      }
      ctx.setTransform(cw / drawer.worldW, 0, 0, ch / drawer.worldH, 0, 0);
      withHudInWorld(false, () => drawer.draw(ctx, sim.state, stepped > 30));
      drawn();
    };
    frame = arenaFrame(loop);
    return () => {
      cancelArenaFrame(loop, frame);
      onReady(slot, false);
    };
  }, [drawer, sim, deal, round, slot, onReady]);
  if (!drawer) return null;
  const { worldW, worldH } = drawer;
  // To the frame's width, trimmed above and below; one a little too short for the frame fills it, a sliver off each side.
  const [across, down] = [width / worldW, height / worldH];
  const scale = down > across && down < across * 1.1 ? down : Math.min(across, height / (worldH * KEPT));
  const [w, h] = [worldW * scale, worldH * scale];
  const top = h > height ? Math.min(0, Math.max(height - h, height / 2 - h * (MIDDLE[deal.type] ?? 0.5))) : (height - h) / 2;
  const whole = { position: "absolute", left: 0, top: 0, width: "100%", height: "100%", display: "block" } as const;
  return (
    <div style={{ position: "relative", overflow: "hidden", width, height }}>
      <div style={{ position: "absolute", left: (width - w) / 2, top, width: w, height: h }}>
        {three.canvas ? <canvas ref={three.canvas} aria-hidden="true" data-three-view={deal.type} style={{ ...whole, visibility: three.shown ? undefined : "hidden" }} /> : null}
        <canvas ref={canvas} role="img" aria-label={label} style={whole} />
      </div>
    </div>
  );
}
