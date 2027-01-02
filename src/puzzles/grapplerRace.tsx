/**
 * Grappler's stage, intro still and reveal for swingRev 24, the race through the forest (docs/arcade-standard/swing.md "swingRev 24").
 * One thumb, anywhere on the picture:
 *  - hold in the air and he throws the rope to the lit ring as soon as it is in reach;
 *  - drag down and the rope comes in by as much as the thumb has moved (drag up and it goes out a little);
 *  - lift and he lets go;
 *  - with his feet on a trunk, a branch or the ground, a tap kicks or leaps.
 *  - keys: Space is the thumb, Down pulls in and Up lets out.
 * The pull is measured from where the thumb is at the catch, not where it came down, so a hold made early and a little unsteady
 * starts every swing at no pull.
 */
import { useEffect, useMemo, useRef } from "react";
import { ActionEdge } from "@/components/puzzles/ActionEdge";
import { ActionStill } from "@/components/puzzles/ActionStill";
import { ArcadeCanvasStage, type PointerPayload } from "@/components/puzzles/ArcadeCanvasStage";
import { preloadActionArt } from "@/lib/arcade/actionArt";
import { swingFillFor } from "@/lib/arcade/arenaFills.renderer";
import { grCourse } from "@/lib/arcade/grapplerCourse";
import { grLevelOf } from "@/lib/arcade/grapplerLevels";
import { setGrThumb } from "@/lib/arcade/grapplerRace.live";
import { grapplerRaceGame, grCheckpoint, grShare, GR_AIR, GR_CHECKPOINT_INTERVAL, GR_INPUT_KIND, GR_PULL, GR_ROPE, GR_RUN_TICKS, SWING_REV_FOREST, type GrState } from "@/lib/arcade/grapplerRace";
import { drawGrapplerRace, grFinishMs } from "@/lib/arcade/grapplerRaceEnd.renderer";
import { grIntroState } from "@/lib/arcade/grapplerRaceIntro";
import { directionOf } from "@/lib/desktop";
import { encodeGrapplerRun, replayGrapplerRun } from "@/lib/duel/grapplerRace";
import { gameDisplayName } from "@/lib/duel/gameNames";
import type { SwingPuzzleData } from "@/lib/duel/types";
import { grapplerRaceSounds } from "@/lib/fx/gameSounds";
import { COURSE_GHOSTS } from "@/lib/live/courseGhosts";
import { swing as rivalRead } from "@/lib/live/rival/reads";
import type { PuzzleStageProps } from "./types";

export const GR_WORLD_W = 390, GR_WORLD_H = 792;

/** The intro still: the Captain on a middle vine with his rope pulled in and the next ring lit, as the round draws it. */
export function GrapplerRaceIntroExample() {
  const still = useMemo(() => grIntroState(), []);
  return <ActionStill game="swing" width={GR_WORLD_W} height={GR_WORLD_H} draw={(ctx, size) => drawGrapplerRace(ctx, still, size, false)} caption="Hold to catch the lit ring. Drag down at the bottom of the swing to pull the rope in, then lift to fly." />;
}

/** How far the thumb drags for a full pull, and how far it may drift first (CSS px). Near the bottom edge a shorter drag is a full pull. */
const FULL = 64, DEAD = 7, LEAST = 34, EDGE = 14;
/** The pull moves on only once the thumb is this much past halfway to the next step, so a thumb at rest doesn't flicker. */
const STICKY = 0.62;

/** The thumb as the sim takes it. `tick` is asked before every tick, so the pull is always the newest, and a catch starts it from nothing. */
export function grControls() {
  const held = { on: false, count: 0, pull: 0 }, at = { x: 0, y: 0, from: 0, full: FULL }, size = { w: GR_WORLD_W, h: GR_WORLD_H };
  let ring = -1, touched = false, keyed = 0;
  const grip = (): void => {
    at.from = at.y;
    at.full = Math.max(LEAST, Math.min(FULL, size.h - at.y - EDGE));
  };
  const show = (): void => setGrThumb(held.on && !keyed ? { x: at.x, y: at.from, pull: Math.max(-1, Math.min(1, held.pull / GR_PULL)) } : null);
  return {
    held,
    size,
    press(x: number, y: number, byKey = false): void {
      if (held.on) return;
      at.x = x;
      at.y = y;
      grip();
      keyed = byKey ? 1 : 0;
      held.on = touched = true;
      held.count = (held.count + 1) & 3;
      held.pull = 0;
      show();
    },
    move(y: number): void {
      at.y = y;
      // Past a full pull the grip comes along with the thumb, so letting out again answers at once.
      const over = at.y - at.from - at.full;
      if (over > 0) at.from += over;
      else if (at.y < at.from - at.full) at.from = at.y + at.full;
    },
    lift(): void {
      held.on = false;
      held.pull = keyed = 0;
      show();
    },
    /** The keys' pull: -1, 0 or 1. */
    key(way: number): void {
      at.y = at.from + way * (at.full + 1);
    },
    tick(s: GrState): PointerPayload | null {
      if (!touched) return null;
      const now = s.mode === GR_ROPE ? s.ring : -1;
      if (now !== ring) {
        ring = now;
        if (now >= 0 && held.on && !keyed) grip();
      }
      if (held.on) {
        const d = at.y - at.from, far = Math.max(0, Math.abs(d) - DEAD) / Math.max(1, at.full - DEAD), want = s.mode === GR_AIR && !keyed ? 0 : Math.sign(d) * Math.min(1, far) * GR_PULL;
        if (Math.abs(want - held.pull) > STICKY || (Math.abs(want) === GR_PULL && held.pull !== want) || (!want && held.pull)) held.pull = Math.max(-GR_PULL, Math.min(GR_PULL, Math.round(want))) || 0;
      }
      show();
      return { k: GR_INPUT_KIND, a: held.on ? 1 : 0, b: held.pull, c: held.count };
    },
  };
}

export function GrapplerRaceStage({ data, stage }: { data: SwingPuzzleData; stage: PuzzleStageProps }) {
  const { locked, onSubmit, onDraftAnswer } = stage, level = grLevelOf(data.level);
  const controls = useRef(grControls()).current, keys = useRef(new Set<string>()).current;
  useEffect(() => {
    preloadActionArt("swing");
    return () => setGrThumb(null);
  }, []);
  const game = useMemo(() => {
    grCourse(data.seed, level);
    return grapplerRaceGame(level, data.best ?? GR_RUN_TICKS - 1, (ctx, state, size) => {
      controls.size.w = size.width;
      controls.size.h = size.height;
      drawGrapplerRace(ctx, state, size, true);
    });
  }, [data.seed, data.best, level, controls]);
  return (
    <ArcadeCanvasStage
      fingers="next"
      ghost={COURSE_GHOSTS.swing.read}
      rival={rivalRead}
      diagKey="swing"
      scene={swingFillFor(data.swingRev, () => ({ depth: 0 }))}
      label={`${gameDisplayName("swing")}: hold to catch the lit ring, drag down to pull the rope in, lift to let go, tap to kick or leap`}
      background="transparent"
      fitWorld
      fillSlot
      renderAtCanvasSize
      overlay={<ActionEdge />}
      sounds={grapplerRaceSounds}
      endHoldMs={grFinishMs}
      seed={data.seed}
      enabled
      locked={locked}
      worldW={GR_WORLD_W}
      worldH={GR_WORLD_H}
      game={game}
      checkpoint={grCheckpoint}
      interval={GR_CHECKPOINT_INTERVAL}
      encodeRun={encodeGrapplerRun}
      inputKind={GR_INPUT_KIND}
      pointer={(kind, x, y) => {
        const px = (x * controls.size.w) / GR_WORLD_W, py = (y * controls.size.h) / GR_WORLD_H;
        if (kind === "down") controls.press(px, py);
        else if (kind === "move") controls.move(py);
        else controls.lift();
        // What the sim hears is read each tick (tickInput); this only says the touch is ours.
        return { k: GR_INPUT_KIND, a: controls.held.on ? 1 : 0, b: controls.held.pull, c: controls.held.count };
      }}
      tickInput={controls.tick}
      keys={(kind, key, _send, _state, event) => {
        const down = kind === "down", dir = directionOf(key);
        if (key === " ") {
          if (down && !event.repeat) controls.press(controls.size.w / 2, controls.size.h / 2, true);
          else if (!down) controls.lift();
        } else if (dir === "down" || dir === "up") {
          if (down) keys.add(dir);
          else keys.delete(dir);
        } else return false;
        controls.key((keys.has("down") ? 1 : 0) - (keys.has("up") ? 1 : 0));
        return true;
      }}
      onSubmit={(answer) => onSubmit(answer)}
      onDraftAnswer={onDraftAnswer}
    />
  );
}

/** The time over the line, or how far. */
export const grapplerLine = (s: GrState): string => (s.done ? `Over the line in ${(Math.floor((s.done * 100) / 60) / 100).toFixed(2)} s` : `${grShare(s)} % of the course`);

export function GrapplerRaceReveal({ data, answer }: { data: SwingPuzzleData; answer: string }) {
  const r = useMemo(() => replayGrapplerRun(data.seed, answer, data.level, data.best), [data, answer]);
  return (
    <div className="flex min-h-0 w-full flex-1 flex-col items-center justify-start gap-3 overflow-y-auto">
      <p className="whitespace-normal break-words text-center font-mono text-base font-bold text-foreground">{grapplerLine(r.state)}</p>
    </div>
  );
}
export const isForestRace = (rev?: number | null): boolean => (rev ?? 0) >= SWING_REV_FOREST;
