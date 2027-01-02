/**
 * Hover's stage and intro example for hoverRev 16 (docs/arcade-standard/hover.md "hoverRev 16"), drawn as the signed
 * December 2026 pictures (hoverRace.renderer.ts). The controls (kind 10, one event a tick, the sim's own input format):
 *  - a tap on the flight kicks the saucer up (1);
 *  - a swipe right along the energy bar uses the stored boost (2). The bar takes its own finger, so the other thumb
 *    keeps tapping and the swipe never lifts the saucer;
 *  - keys: Space, ↑ or W to tap; → or D to boost. A held key taps once.
 */
import { useMemo, useRef } from "react";
import { ArtStill } from "@/components/puzzles/ArtStill";
import { ArcadeCanvasStage, type PointerPayload } from "@/components/puzzles/ArcadeCanvasStage";
import { hover as rivalRead } from "@/lib/live/rival/reads";
import type { ArcadeGame, ArcadeInputEvent } from "@/lib/arcade/engine";
import {
  hoverRaceCheckpoint, hrPull, HR_BOOST, HR_CHECKPOINT_INTERVAL, HR_FLOOR, HR_INPUT, HR_START_TICKS, HR_TAP, HR_WORLD_H, HR_WORLD_W,
  type HoverRaceState,
} from "@/lib/arcade/hoverRace";
import { drawHoverRace, HOVER_FINISH_MS, hoverRaceArtGame, hoverRaceFill } from "@/lib/arcade/hoverRace.renderer";
import { retroFoot } from "@/lib/arcade/retroFoot.renderer";
import { retroFinishHoldMs } from "@/lib/arcade/retroFx.renderer";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { encodeHoverRaceRun } from "@/lib/duel/hoverRace";
import type { HoverSkimState } from "@/lib/arcade/hoverSkim";
import type { HoverPuzzleData } from "@/lib/duel/types";
import { hoverSounds } from "@/lib/fx/gameSounds";
import { COURSE_GHOSTS } from "@/lib/live/courseGhosts";
import { arcadeRoundEnd } from "@/lib/roundEnd/types";
import { HoverBox } from "./hoverBox";
import type { PuzzleStageProps } from "./types";

/** The end of a race: across the line, or short of it when the clock runs out (hoverRev 16 and 17). */
export const hoverRoundEnd = arcadeRoundEnd<HoverRaceState | HoverSkimState>({
  outcome: (s) => (!("race16" in s || "skim17" in s) ? null : s.ended === 1 ? { result: "win" } : { result: "loss", cause: "clock" }),
  finishMs: { win: HOVER_FINISH_MS, loss: HOVER_FINISH_MS },
  // The signed result lines, from the stored finish.
  line: ({ extra }) => (extra["finished"] === true ? "Finish line crossed" : extra["finished"] === false ? "Short of the line" : null),
  Box: HoverBox,
  marquee: true,
});

const send = (a: number): PointerPayload => ({ k: HR_INPUT, a, b: 0, c: 0 });

/** How far right the finger goes along the energy bar to boost (CSS px). */
const SWIPE_PX = 56;

/** The intro still: taps toward the next opening (a picture only, never a run). */
function introInput(s: HoverRaceState): ArcadeInputEvent | null {
  if (s.tick < HR_START_TICKS + 4) return null;
  const at = s.course.items[s.next];
  const want = at ? at.top + (at.h >> 1) + 30 * 256 : (HR_FLOOR * 256) >> 1;
  return s.vy + hrPull(s.course, s.distance) >= 0 && s.y > want ? { t: s.tick + 1, k: HR_INPUT, a: HR_TAP, b: 0, c: 0, d: 0 } : null;
}

export function HoverRaceIntroExample() {
  const game = useMemo(() => hoverRaceArtGame("normal"), []);
  return (
    <ArtStill
      game={game}
      worldW={HR_WORLD_W}
      worldH={HR_WORLD_H}
      seed={5}
      ticks={HR_START_TICKS + 330}
      input={introInput}
      caption="Race to the line. Cross each barrier rising, falling or level, as its arrow asks, to build speed."
    />
  );
}

/** The energy bar's own finger (the bar itself is drawn on the canvas, under this). */
function BoostSwipe({ push }: { push: (p: PointerPayload) => void }) {
  const from = useRef<{ id: number; x: number } | null>(null);
  return (
    <div
      data-hover-boost=""
      role="button"
      aria-label="Swipe right to boost"
      className="absolute inset-x-0 bottom-0"
      style={{ height: `${((HR_WORLD_H - HR_FLOOR) * 100) / HR_WORLD_H}%`, touchAction: "none" }}
      onContextMenu={(e) => e.preventDefault()}
      onPointerDown={(e) => {
        e.preventDefault();
        if (from.current) return;
        e.currentTarget.setPointerCapture?.(e.pointerId);
        from.current = { id: e.pointerId, x: e.clientX };
      }}
      onPointerMove={(e) => {
        const f = from.current;
        if (!f || f.id !== e.pointerId || e.clientX - f.x < SWIPE_PX) return;
        from.current = { id: f.id, x: Infinity };
        push(send(HR_BOOST));
      }}
      onPointerUp={(e) => {
        if (from.current?.id === e.pointerId) from.current = null;
      }}
      onPointerCancel={(e) => {
        if (from.current?.id === e.pointerId) from.current = null;
      }}
    />
  );
}

export function HoverRaceStage({ data, stage }: { data: HoverPuzzleData; stage: PuzzleStageProps }) {
  const { locked, onSubmit, onDraftAnswer } = stage;
  const level = data.level ?? null;
  // The signed look draws every one of its own moments, so the shared success layer (pops, borders) is not laid over it.
  const foot = useMemo(() => retroFoot(drawHoverRace), []);
  const game = useMemo((): ArcadeGame<HoverRaceState, ArcadeInputEvent | null> => ({ ...hoverRaceArtGame(level), draw: foot.draw }), [level, foot]);
  return (
    <ArcadeCanvasStage
      diagKey="hover"
      rival={rivalRead}
      label={`${gameDisplayName("hover")}: tap to rise, swipe right along the energy bar to boost`}
      background="#000000"
      fitWorld
      renderAtCanvasSize
      fillSlot
      scene={(ctx, view) => {
        hoverRaceFill(ctx, view);
        foot.attach(ctx, view);
      }}
      sounds={hoverSounds as unknown as () => { frame: (state: HoverRaceState, running: boolean) => void; stop: () => void }}
      ghost={(s: HoverRaceState) => COURSE_GHOSTS.hover.read(s)}
      endHoldMs={(state: HoverRaceState) => (state.ended ? retroFinishHoldMs("hover") : 0)}
      seed={data.seed}
      enabled
      locked={locked}
      worldW={HR_WORLD_W}
      worldH={HR_WORLD_H}
      game={game}
      checkpoint={hoverRaceCheckpoint}
      interval={HR_CHECKPOINT_INTERVAL}
      encodeRun={encodeHoverRaceRun}
      inputKind={HR_INPUT}
      discrete
      pointer={(kind) => (kind === "down" ? send(HR_TAP) : null)}
      keys={(kind, key, push, _state, event) => {
        const a = [" ", "ArrowUp", "w", "W"].includes(key) ? HR_TAP : ["ArrowRight", "d", "D"].includes(key) ? HR_BOOST : 0;
        if (!a) return false;
        if (kind === "down" && !event.repeat) push(send(a));
        return true;
      }}
      overlay={(push) => <BoostSwipe push={push} />}
      onSubmit={(answer) => onSubmit(answer)}
      onDraftAnswer={onDraftAnswer}
    />
  );
}
