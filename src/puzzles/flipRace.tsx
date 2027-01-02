/**
 * Roofbound's stage and intro still for flipRev 19, the lava sprint (docs/arcade-standard/flip.md "flipRev 19"). One finger:
 *  - touch a surface and the Captain leaps to it: the surface is the wedge of the screen the finger comes down in, and it counts as the
 *    finger comes down, never as it lifts;
 *  - keep it down on the surface he is on and he slides, for as long as it is down. With two fingers down the newer one counts.
 *  - keys: Z A Q and E D C are the six surfaces as they stand on the screen, the arrows leap that way, and Space slides.
 * The picture is flipRace.renderer.ts, flat; it only reads the sim.
 */
import { useEffect, useMemo, useRef } from "react";
import { ActionEdge } from "@/components/puzzles/ActionEdge";
import { ActionStill } from "@/components/puzzles/ActionStill";
import { ArcadeCanvasStage, type PointerPayload } from "@/components/puzzles/ArcadeCanvasStage";
import { drawFr, FR_END_MS, frNewView, frTapped, warmFr, type FrView } from "@/lib/arcade/flipRace.renderer";
import { FR_CHECKPOINT_INTERVAL, FR_INPUT_KIND, FR_RUN_TICKS, flipRaceGame, frCheckpoint, frInit, frStep, type FrState } from "@/lib/arcade/flipRace";
import { FR_M } from "@/lib/arcade/flipRaceCourse";
import { FR_LEVELS, frLevelOf } from "@/lib/arcade/flipRaceLevels";
import { frLaneAt } from "@/lib/arcade/flipRaceView";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { encodeFlipRaceRun } from "@/lib/duel/flipRace";
import type { FlipPuzzleData } from "@/lib/duel/types";
import { flipRaceSounds } from "@/lib/fx/gameSounds";
import { PROGRESS_MAX } from "@/lib/live/packet";
import { scoreInHeader } from "@/lib/rated/liveScore";
import type { PuzzleStageProps } from "./types";

const BOX_W = 390,
  BOX_H = 792;
/** The cave the intro still shows, and how far into it (ticks). */
export const FLIP_RACE_STILL = { seed: 2039765270, ticks: 96 } as const;

export function FlipRaceIntroExample() {
  const view = useRef(frNewView(true)).current;
  const still = useMemo(() => {
    const s = frInit(FLIP_RACE_STILL.seed, "normal");
    for (let i = 0; i < FLIP_RACE_STILL.ticks; i++) frStep(s, null);
    return s;
  }, []);
  return (
    <ActionStill
      game="roofbound"
      width={BOX_W}
      height={BOX_H}
      draw={(ctx, size) => drawFr(ctx, still, size, view, 0)}
      caption="Touch a surface to leap to it, as late as you dare. Hold your own to slide. Crystal charges you up to smash cracked rock."
    />
  );
}

type Send = (p: PointerPayload) => void;
const down = (lane: number): PointerPayload => ({ k: FR_INPUT_KIND, a: lane, b: 1, c: 0 }),
  up = (lane: number): PointerPayload => ({ k: FR_INPUT_KIND, a: lane, b: 0, c: 0 });
/** The fingers (and keys) that are down, oldest first, each with the surface it came down on. */
type Hand = { id: number | string; lane: number }[];

function Cave({ view, hand, send, live }: { view: FrView; hand: Hand; send: Send; live: boolean }) {
  const lift = (id: number): void => {
    const at = hand.findIndex((f) => f.id === id);
    if (at < 0) return;
    const newest = at === hand.length - 1,
      [f] = hand.splice(at, 1);
    if (newest) send(up(f!.lane));
  };
  return (
    <div
      data-flip-cave=""
      role="application"
      aria-label="Touch a surface of the cave to leap to it; hold your own to slide"
      className="absolute inset-0"
      style={{ touchAction: "none", WebkitUserSelect: "none", userSelect: "none" }}
      onPointerDown={(e) => {
        e.preventDefault();
        if (!live || (e.pointerType === "mouse" && e.button !== 0)) return;
        const b = e.currentTarget.getBoundingClientRect(),
          x = ((e.clientX - b.left) * view.size.width) / (b.width || 1),
          y = ((e.clientY - b.top) * view.size.height) / (b.height || 1),
          lane = frLaneAt(view.size, x, y);
        e.currentTarget.setPointerCapture?.(e.pointerId);
        hand.push({ id: e.pointerId, lane });
        frTapped(view, x, y);
        send(down(lane));
      }}
      onPointerUp={(e) => lift(e.pointerId)}
      onPointerCancel={(e) => lift(e.pointerId)}
      onLostPointerCapture={(e) => lift(e.pointerId)}
      onContextMenu={(e) => e.preventDefault()}
    />
  );
}

/** The six surfaces by the letters that stand on a keyboard as they stand on the screen. */
const LETTERS = "zaqedc";
/** Where each arrow goes from each surface; to his own surface is a slide. */
const ARROWS: Readonly<Record<string, readonly number[]>> = {
  ArrowLeft: [1, 1, 1, 2, 1, 0],
  ArrowRight: [5, 4, 3, 4, 4, 4],
  ArrowUp: [2, 2, 2, 3, 3, 3],
  ArrowDown: [0, 0, 0, 5, 5, 5],
};
export function frKeyLane(key: string, s: Pick<FrState, "lane" | "to">): number {
  const on = s.to >= 0 ? s.to : s.lane;
  if (key === " ") return on;
  return ARROWS[key]?.[on] ?? LETTERS.indexOf(key.length === 1 ? key.toLowerCase() : "?");
}

const progress = (state: unknown) => {
  const s = state as FrState;
  return { gx: 0, gy: 0, pr: s.done ? PROGRESS_MAX : Math.min(PROGRESS_MAX, Math.round((PROGRESS_MAX * s.z) / FR_M / lengthOf(s))) };
};
const lengthOf = (s: FrState): number => FR_LEVELS[s.level].length;

export function FlipRaceStage({ data, stage }: { data: FlipPuzzleData; stage: PuzzleStageProps }) {
  const { locked, onSubmit, onDraftAnswer } = stage,
    level = frLevelOf(data.level),
    view = useRef(frNewView()).current,
    hand = useRef<Hand>([]).current;
  useEffect(() => {
    warmFr();
    // The cave's own number is his speed, so the score so far stands in the header.
    return scoreInHeader();
  }, []);
  const game = useMemo(() => flipRaceGame(level, data.best ?? FR_RUN_TICKS - 1, (ctx, state, size) => drawFr(ctx, state, size, view)), [level, data.best, view]);
  return (
    <ArcadeCanvasStage
      diagKey="flip"
      label={`${gameDisplayName("flip")}: touch a surface to leap to it, hold your own to slide`}
      background="#2A0B06"
      fitWorld
      fillSlot
      renderAtCanvasSize
      ghost={progress}
      sounds={flipRaceSounds}
      endHoldMs={(state) => (state.done ? FR_END_MS.win : FR_END_MS.loss)}
      seed={data.seed}
      enabled
      locked={locked}
      worldW={BOX_W}
      worldH={BOX_H}
      game={game}
      checkpoint={frCheckpoint}
      interval={FR_CHECKPOINT_INTERVAL}
      encodeRun={encodeFlipRaceRun}
      discrete
      // No finger down and the run still thinks there is one (the lift was lost with the page): let go for it.
      discreteTick={(state: FrState) => (state.held >= 0 && !hand.length && state.tick % 6 === 0 ? up(state.held) : null)}
      inputKind={FR_INPUT_KIND}
      pointer={() => null}
      overlay={(send) => (
        <>
          <Cave view={view} hand={hand} send={send} live={!locked} />
          <ActionEdge />
        </>
      )}
      keys={(kind, key, send, state: FrState, event) => {
        const lane = frKeyLane(key, state);
        if (lane < 0) return false;
        if (kind === "down") {
          if (event.repeat) return true;
          view.keys = true;
          hand.push({ id: key, lane });
          send(down(lane));
        } else {
          const at = hand.findIndex((f) => f.id === key);
          if (at < 0) return true;
          const newest = at === hand.length - 1,
            [f] = hand.splice(at, 1);
          if (newest) send(up(f!.lane));
        }
        return true;
      }}
      onSubmit={(answer) => onSubmit(answer)}
      onDraftAnswer={onDraftAnswer}
    />
  );
}
