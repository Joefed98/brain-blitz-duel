/**
 * A game on the television: in 3D where the game has it and this screen keeps up, else by its 2D renderer, filling its frame.
 * Their figures are left out: what stands beside it says them. What it shows at each frame is `source`'s.
 */
import { useEffect, useMemo, useRef } from "react";
import { THREE_BUILD_WAIT_MS, useArenaThreeView } from "@/components/puzzles/useArenaThreeView";
import { withHudInWorld } from "@/lib/arcade/hudPlacement";
import { arenaFrame, cancelArenaFrame } from "@/lib/battery";
import type { PuzzleData } from "@/lib/duel/types";
import { arcadeCanvasRatio, watchArcadeFrames } from "@/lib/fx/lowEnd";
import type { PlaybackDrawer } from "@/lib/replay/playback.renderer";
import { threeConditionsHold, threeViewWanted } from "@/lib/three/gate";

/** Where the player is, down their screen: what a picture too short for all of it is trimmed about. */
const MIDDLE: Readonly<Record<string, number>> = { beat: 0.72, storm: 0.5, bastion: 0.45, chargebank: 0.5, hover: 0.5, flip: 0.66, swing: 0.45, ricochet: 0.55, orbit: 0.55, vertigo: 0.6, downhill: 0.5, slipstream: 0.6, racing: 0.6 };
/** A game keeps at least this much of its height; one that is taller still is shown whole, with the slate beside it. */
const KEPT = 0.45;
/** Thirty pictures a second is all a television is asked for. */
const FRAME_MS = 30;
/** …and no more than a television's own picture of points, however much of a tall game is out of sight. */
const MOST_POINTS = 2_100_000;

export interface Shown {
  state: unknown;
  tick: number;
  /** The state is not the one after the last one drawn. */
  jumped: boolean;
  /** Worth drawing: not still on its way to where it should be. */
  there: boolean;
}
/** What has just been drawn, bottom first, and the part of it that is seen, as shares of its width and height: the layers need not be the same size. */
export interface Drawn {
  layers: HTMLCanvasElement[];
  x: number;
  y: number;
  w: number;
  h: number;
}

export function GameCanvas({ deal, drawer, state, source, width, height, kept = KEPT, label, onDrawn, onGone }: { deal: PuzzleData; drawer: PlaybackDrawer; /** Where it starts, for the 3D view to be built from. */ state: unknown; source: (dt: number) => Shown | null; width: number; height: number; kept?: number; label: string; onDrawn: (drawn: Drawn) => void; onGone?: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const now = useRef<unknown>(state);
  const three = useArenaThreeView<unknown>(deal.type, true, now);
  const { worldW, worldH } = drawer;
  // To the frame's width, trimmed above and below; one a little too short for the frame fills it, a sliver off each side.
  const box = useMemo(() => {
    const [across, down] = [width / worldW, height / worldH];
    const scale = down > across && down < across * 1.1 ? down : Math.min(across, height / (worldH * kept));
    const [w, h] = [worldW * scale, worldH * scale];
    return { w, h, left: (width - w) / 2, top: h > height ? Math.min(0, Math.max(height - h, height / 2 - h * (MIDDLE[deal.type] ?? 0.5))) : (height - h) / 2 };
  }, [width, height, worldW, worldH, kept, deal.type]);
  const live = useRef({ three, source, onDrawn, onGone, box });
  live.current = { three, source, onDrawn, onGone, box };
  useEffect(() => watchArcadeFrames(), []);
  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const began = performance.now();
    let frame = 0;
    let last = 0;
    const loop: FrameRequestCallback = (time) => {
      frame = arenaFrame(loop);
      if (last && time - last < FRAME_MS) return;
      const dt = last ? Math.min(250, time - last) : 0;
      last = time;
      const shown = live.current.source(dt);
      if (!shown) return;
      now.current = shown.state;
      const ctx = el.getContext("2d");
      const size = { width: el.clientWidth, height: el.clientHeight };
      if (!ctx || !size.width) return;
      const ratio = Math.min(arcadeCanvasRatio() * (el.getBoundingClientRect().width / size.width || 1), Math.sqrt(MOST_POINTS / (size.width * size.height)));
      const cw = Math.max(1, Math.round(size.width * ratio));
      const ch = Math.max(1, Math.round(size.height * ratio));
      if (el.width !== cw || el.height !== ch) Object.assign(el, { width: cw, height: ch });
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, cw, ch);
      const { view, settled, fallback, canvas: below } = live.current.three;
      const coming = !settled.current && threeViewWanted(deal.type) && time - began < THREE_BUILD_WAIT_MS;
      if (coming || !shown.there) return;
      const done = (layers: HTMLCanvasElement[]) => {
        el.dataset["tick"] = String(shown.tick);
        const { box: b } = live.current;
        live.current.onDrawn({ layers, x: Math.max(0, -b.left) / b.w, y: Math.max(0, -b.top) / b.h, w: Math.min(1, width / b.w), h: Math.min(1, height / b.h) });
      };
      if (view.current && !threeConditionsHold()) fallback();
      if (view.current) {
        try {
          view.current.draw(shown.state as object, size, ratio, time);
          ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
          withHudInWorld(false, () => view.current!.overlay(ctx, shown.state as object, size));
          return done(below?.current ? [below.current, el] : [el]);
        } catch {
          fallback();
        }
      }
      ctx.setTransform(cw / worldW, 0, 0, ch / worldH, 0, 0);
      withHudInWorld(false, () => drawer.draw(ctx, shown.state, shown.jumped));
      done([el]);
    };
    frame = arenaFrame(loop);
    return () => {
      cancelArenaFrame(loop, frame);
      live.current.onGone?.();
    };
  }, [drawer, deal, worldW, worldH, width, height]);
  const whole = { position: "absolute", left: 0, top: 0, width: "100%", height: "100%", display: "block" } as const;
  return (
    <div style={{ position: "relative", overflow: "hidden", width, height }}>
      <div style={{ position: "absolute", left: box.left, top: box.top, width: box.w, height: box.h }}>
        {three.canvas ? <canvas ref={three.canvas} aria-hidden="true" data-three-view={deal.type} style={{ ...whole, visibility: three.shown ? undefined : "hidden" }} /> : null}
        <canvas ref={canvas} role="img" aria-label={label} style={whole} />
      </div>
    </div>
  );
}
