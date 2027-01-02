/**
 * Hover's stage and intro example for hoverRev 17 (docs/arcade-standard/hover.md "hoverRev 17"): an engine under each thumb.
 *  - the left half of the screen, held, runs the left engine; the right half the right one; both together, both. Each finger
 *    keeps the engine it came down on, so a thumb that drifts over the middle never swaps sides;
 *  - keys: ← or A the left engine, → or D the right one, Space, ↑ or W both.
 * What is held goes into the run's log only when it changes (kind 10, the sim's own input format). A press too short for a tick
 * to see still counts for one.
 */
import { useEffect, useMemo, useRef } from "react";
import { ArtStill } from "@/components/puzzles/ArtStill";
import { ArcadeCanvasStage, type PointerPayload } from "@/components/puzzles/ArcadeCanvasStage";
import { hover as rivalRead } from "@/lib/live/rival/reads";
import type { ArcadeGame, ArcadeInputEvent } from "@/lib/arcade/engine";
import { hoverSkimCheckpoint, HOVER_REV_LEVELS, HK_BOTH, HK_CHECKPOINT_INTERVAL, HK_INPUT, HK_LEFT, HK_RIGHT, HK_WORLD_H, HK_WORLD_W, type HoverSkimState } from "@/lib/arcade/hoverSkim";
import { drawHoverSkim, hoverSkimArtGame, hoverSkimFill } from "@/lib/arcade/hoverSkim.renderer";
import { retroFoot } from "@/lib/arcade/retroFoot.renderer";
import { retroFinishHoldMs } from "@/lib/arcade/retroFx.renderer";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { encodeHoverSkimRun } from "@/lib/duel/hoverSkim";
import type { HoverPuzzleData } from "@/lib/duel/types";
import { hoverSounds } from "@/lib/fx/gameSounds";
import { COURSE_GHOSTS } from "@/lib/live/courseGhosts";
import type { PuzzleStageProps } from "./types";

/** The intro still: a run of the computer player's (tick, engines), drawn as it skips (a picture only, never a run). */
const INTRO = {
  seed: 3,
  ticks: 527,
  acts: [
    [183, 3], [188, 0], [208, 1], [228, 3], [233, 1], [253, 3], [263, 1], [293, 3], [298, 1], [323, 3], [328, 1], [338, 3], [343, 1], [363, 0], [368, 2], [373, 1], [383, 2],
    [388, 0], [393, 3], [398, 1], [428, 3], [433, 1], [443, 0], [458, 1], [493, 0], [503, 2], [508, 3], [518, 0], [523, 1],
  ] as readonly (readonly [number, number])[],
};
const introActs = new Map(INTRO.acts);
const introInput = (s: HoverSkimState): ArcadeInputEvent | null => {
  const a = introActs.get(s.tick + 1);
  return a === undefined ? null : { t: s.tick + 1, k: HK_INPUT, a, b: 0, c: 0, d: 0 };
};

export function HoverSkimIntroExample() {
  const game = useMemo(() => hoverSkimArtGame("normal", null, HOVER_REV_LEVELS), []);
  return (
    <ArtStill
      game={game}
      worldW={HK_WORLD_W}
      worldH={HK_WORLD_H}
      seed={INTRO.seed}
      ticks={INTRO.ticks}
      input={introInput}
      caption="An engine under each thumb. Skip off the glowing ledges like a stone, and roll for speed."
    />
  );
}

/** What each finger and key holds now, and what has been pressed since the last tick. */
interface Held {
  fingers: Map<number, number>;
  keys: Map<string, number>;
  tapped: number;
}
const heldNow = (h: Held): number => {
  let a = 0;
  for (const v of h.fingers.values()) a |= v;
  for (const v of h.keys.values()) a |= v;
  return a;
};
const KEYS: Readonly<Record<string, number>> = { arrowleft: HK_LEFT, a: HK_LEFT, arrowright: HK_RIGHT, d: HK_RIGHT, " ": HK_BOTH, arrowup: HK_BOTH, w: HK_BOTH };

/** One thumb's half of the screen (nothing is drawn here: the engine it runs shows its flame). */
function Thumb({ side, held }: { side: typeof HK_LEFT | typeof HK_RIGHT; held: Held }) {
  const off = (e: React.PointerEvent) => void held.fingers.delete(e.pointerId);
  return (
    <div
      data-hover-engine={side === HK_LEFT ? "left" : "right"}
      role="button"
      aria-label={side === HK_LEFT ? "Left engine" : "Right engine"}
      className="absolute inset-y-0"
      style={{ width: "50%", [side === HK_LEFT ? "left" : "right"]: 0, touchAction: "none" }}
      onContextMenu={(e) => e.preventDefault()}
      onPointerDown={(e) => {
        e.preventDefault();
        e.currentTarget.setPointerCapture?.(e.pointerId);
        held.fingers.set(e.pointerId, side);
        held.tapped |= side;
      }}
      onPointerUp={off}
      onPointerCancel={off}
      onLostPointerCapture={off}
    />
  );
}

export function HoverSkimStage({ data, stage }: { data: HoverPuzzleData; stage: PuzzleStageProps }) {
  const { locked, onSubmit, onDraftAnswer } = stage;
  const level = data.level ?? null;
  const best = data.raceBest ?? null;
  const rev = data.hoverRev;
  // The race draws every one of its own moments, so the shared success layer (pops, borders) is not laid over it.
  const foot = useMemo(() => retroFoot(drawHoverSkim), []);
  const game = useMemo((): ArcadeGame<HoverSkimState, ArcadeInputEvent | null> => ({ ...hoverSkimArtGame(level, best, rev), draw: foot.draw }), [level, best, rev, foot]);
  const held = useRef<Held>({ fingers: new Map(), keys: new Map(), tapped: 0 }).current;
  // Both engines go off when the page loses the player: a key or finger let go elsewhere is never heard of.
  useEffect(() => {
    const drop = () => {
      held.fingers.clear();
      held.keys.clear();
    };
    window.addEventListener("blur", drop);
    document.addEventListener("visibilitychange", drop);
    return () => {
      window.removeEventListener("blur", drop);
      document.removeEventListener("visibilitychange", drop);
    };
  }, [held]);
  const tickInput = (): PointerPayload => {
    const a = heldNow(held) | held.tapped;
    held.tapped = 0;
    return { k: HK_INPUT, a, b: 0, c: 0 };
  };
  return (
    <ArcadeCanvasStage
      diagKey="hover"
      rival={rivalRead}
      label={`${gameDisplayName("hover")}: hold the left or right of the screen for that engine, both to climb`}
      background="#000000"
      fitWorld
      renderAtCanvasSize
      fillSlot
      scene={(ctx, view) => {
        hoverSkimFill(ctx, view);
        foot.attach(ctx, view);
      }}
      sounds={hoverSounds as unknown as () => { frame: (state: HoverSkimState, running: boolean) => void; stop: () => void }}
      ghost={(s: HoverSkimState) => COURSE_GHOSTS.hover.read(s)}
      endHoldMs={(state: HoverSkimState) => (state.ended ? retroFinishHoldMs("hover") : 0)}
      seed={data.seed}
      enabled
      locked={locked}
      worldW={HK_WORLD_W}
      worldH={HK_WORLD_H}
      game={game}
      checkpoint={hoverSkimCheckpoint}
      interval={HK_CHECKPOINT_INTERVAL}
      encodeRun={encodeHoverSkimRun}
      inputKind={HK_INPUT}
      tickInput={tickInput}
      pointer={() => null}
      keys={(kind, key) => {
        const name = key.toLowerCase();
        const a = KEYS[name];
        if (!a) return false;
        if (kind === "down") {
          if (!held.keys.has(name)) held.tapped |= a;
          held.keys.set(name, a);
        } else held.keys.delete(name);
        return true;
      }}
      overlay={
        <>
          <Thumb side={HK_LEFT} held={held} />
          <Thumb side={HK_RIGHT} held={held} />
        </>
      }
      onSubmit={(answer) => onSubmit(answer)}
      onDraftAnswer={onDraftAnswer}
    />
  );
}
