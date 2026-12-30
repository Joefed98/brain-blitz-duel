/** One control for the entire arena. The stage records edges, never frame
 * samples, so a press and release between frames still become two ticks. */
import { useMemo, useRef } from "react";
import { ArcadeCanvasStage, type PointerPayload } from "@/components/puzzles/ArcadeCanvasStage";
import { ArtStill } from "@/components/puzzles/ArtStill";
import {
  HP_PRESS, HP_RELEASE, hoverPitchCheckpoint, hoverPitchGameFor, type HoverPitchState,
} from "@/lib/arcade/hoverPitch";
import { HR_CHECKPOINT_INTERVAL, HR_INPUT, HR_WORLD_H, HR_WORLD_W } from "@/lib/arcade/hoverRace";
import { drawHoverRace, hoverRaceFill } from "@/lib/arcade/hoverRace.renderer";
import type { CanvasSize } from "@/lib/arcade/engine";
import { retroFinishHoldMs } from "@/lib/arcade/retroFx.renderer";
import { encodeHoverPitchRun } from "@/lib/duel/hoverPitch";
import type { HoverPuzzleData } from "@/lib/duel/types";
import { hoverSounds } from "@/lib/fx/gameSounds";
import { COURSE_GHOSTS } from "@/lib/live/courseGhosts";
import type { PuzzleStageProps } from "./types";

const button = (down: boolean) => ({ k: HR_INPUT, a: down ? HP_PRESS : HP_RELEASE, b: 0, c: 0, d: 0 });

/** Still for when the staged film is unavailable. Seed 5, over the lip
 * of the first gate, pitching towards a falling arrow. */
export function HoverPitchIntroExample() {
  const game = useMemo(() => ({ ...hoverPitchGameFor("normal"), draw: drawHoverRace }), []);
  return (
    <ArtStill
      game={game}
      worldW={HR_WORLD_W}
      worldH={HR_WORLD_H}
      seed={5}
      ticks={143}
      input={(s: HoverPitchState) => {
        const t = s.tick + 1;
        return [23, 53, 83, 113].includes(t) ? { t, ...button(!s.pressed) } : null;
      }}
      caption="Hold to climb. Release to dive through the next gate."
    />
  );
}

export function HoverPitchStage({ data, stage }: { data: HoverPuzzleData; stage: PuzzleStageProps }) {
  const sky = useRef<HTMLCanvasElement | null>(null);
  const game = useMemo(() => ({
    ...hoverPitchGameFor(data.level),
    draw: (ctx: CanvasRenderingContext2D, s: HoverPitchState, size: CanvasSize) =>
      drawHoverRace(ctx, s, { ...size, skyBehind: !!sky.current?.isConnected }),
  }), [data.level]);
  const controls = useMemo(() => {
    const held = new Set<string>();
    const pending: PointerPayload[] = [];
    function edge(source: string, down: boolean) {
      const was = held.size;
      if (down) held.add(source);
      else held.delete(source);
      if (Boolean(was) !== Boolean(held.size)) {
        // An exceptional burst may coalesce, but its final release must survive.
        if (pending.length >= 4) pending.splice(2, 2);
        pending.push(button(held.size > 0));
      }
    }
    return { edge, read: () => pending.shift() ?? null };
  }, []);
  return (
    <ArcadeCanvasStage
      diagKey="hover"
      label="Hover. Hold to climb, release to dive."
      background="transparent"
      fitWorld
      renderAtCanvasSize
      fillSlot
      wholeSlot
      scene={(ctx, view) => {
        hoverRaceFill(ctx, view);
        sky.current = ctx.canvas;
      }}
      sounds={hoverSounds as unknown as () => { frame: (state: HoverPitchState, running: boolean) => void; stop: () => void }}
      ghost={(s: HoverPitchState) => COURSE_GHOSTS.hover.read(s)}
      endHoldMs={(state: HoverPitchState) => state.ended ? retroFinishHoldMs("hover") : 0}
      seed={data.seed}
      enabled
      locked={stage.locked}
      worldW={HR_WORLD_W}
      worldH={HR_WORLD_H}
      game={game}
      checkpoint={hoverPitchCheckpoint}
      interval={HR_CHECKPOINT_INTERVAL}
      encodeRun={encodeHoverPitchRun}
      inputKind={HR_INPUT}
      discrete
      discreteTick={controls.read}
      pointer={(kind) => {
        if (kind !== "move") controls.edge("pointer", kind === "down");
        return null;
      }}
      cancelPointer={() => controls.edge("pointer", false)}
      keys={(kind, key) => {
        if (![" ", "ArrowUp", "w"].includes(key)) return false;
        controls.edge(key, kind === "down");
        return true;
      }}
      onSubmit={(answer) => stage.onSubmit(answer)}
      onDraftAnswer={stage.onDraftAnswer}
    />
  );
}
