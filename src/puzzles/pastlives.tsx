/**
 * Past Lives' stage, reveal and intro example (pastRev 1, Action, 27 Dec 2026; docs/arcade-standard/pastlives.md).
 *
 * The control: a relative drag from anywhere on the play screen. The Captain's target moves by the finger's movement × 1.35, so
 * the thumb never covers him; the stage sends the target (kind 7, whole world px) only on ticks where it changes, and the sim
 * runs him toward it at his capped speed. On a computer the arrow keys (or W A S D) move the target.
 */
import { useMemo, useRef, useSyncExternalStore } from "react";
import { ArtStill } from "@/components/puzzles/ArtStill";
import { ArcadeCanvasStage, type PointerPayload } from "@/components/puzzles/ArcadeCanvasStage";
import { actionArtVersion, onActionArt } from "@/lib/arcade/actionLook.renderer";
import type { ArcadeInputEvent } from "@/lib/arcade/engine";
import { PAST_CHECKPOINT_INTERVAL, PAST_H, PAST_INPUT_TARGET, PAST_REV, PAST_START_X, PAST_START_Y, PAST_W, pastCheckpoint, pastClampTarget, type PastState } from "@/lib/arcade/pastlives";
import { PAST_BG, PAST_FINISH_LOSS_MS, PAST_FINISH_WIN_MS, pastArtGame, pastScene, pastSceneKey } from "@/lib/arcade/pastlives.renderer";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { encodePastRun, pastDealOf, PASTLIVES_TIME_MS, replayPastRun, type PastResult } from "@/lib/duel/pastlives";
import type { PastLivesPuzzleData } from "@/lib/duel/types";
import { pastSounds } from "@/lib/fx/gameSounds";
import { arcadeRoundEnd } from "@/lib/roundEnd/types";
import type { StoredRun } from "@/lib/roundEnd/storedRun";
import { PastLivesBox } from "./pastlivesBox";
import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";

/** The finger's movement is scaled by this onto the target. */
export const PAST_DRAG_GAIN = 1.35;
/** A held key moves the target this many world px a tick, a little over the Captain's fastest run. */
const KEY_STEP = 7;
const KEYS: Readonly<Record<string, readonly [number, number]>> = {
  ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], a: [-1, 0], d: [1, 0], w: [0, -1], s: [0, 1], A: [-1, 0], D: [1, 0], W: [0, -1], S: [0, 1],
};

/** The intro still's autopilot: straight for the nearest cell (for the picture only). */
function introInput(s: PastState): ArcadeInputEvent | null {
  let best: { x: number; y: number } | null = null;
  let far = Infinity;
  s.plan.lives[s.life]!.forEach((c, i) => {
    const d = (c.x - s.x / 256) ** 2 + (c.y - s.y / 256) ** 2;
    if (!(s.got & (1 << i)) && d < far) [best, far] = [c, d];
  });
  const to = best as { x: number; y: number } | null;
  return to && (to.x !== s.tx || to.y !== s.ty) ? { t: s.tick + 1, k: PAST_INPUT_TARGET, a: to.x, b: to.y, c: 0, d: 0 } : null;
}
const noArt = () => 0;

function PastLivesIntroExample() {
  const game = useMemo(() => pastArtGame("easy"), []);
  const art = useSyncExternalStore(onActionArt, actionArtVersion, noArt);
  return <ArtStill key={art} game={game} worldW={PAST_W} worldH={PAST_H} seed={11} ticks={860} input={introInput} caption="Drag to run and pick up every cell. Each life you finish runs again beside you as a ghost: don't touch one." />;
}

function PastLivesStage({ puzzle, locked, onSubmit, onDraftAnswer }: PuzzleStageProps) {
  const data = pastDealOf(puzzle);
  const level = data?.level ?? null;
  const game = useMemo(() => pastArtGame(level), [level]);
  const latest = useRef<PastState | null>(null);
  const target = useRef<{ x: number; y: number } | null>(null);
  const drag = useRef<{ fx: number; fy: number; bx: number; by: number } | null>(null);
  const held = useRef(new Set<string>());
  const currentTarget = () => target.current ?? (latest.current ? { x: latest.current.tx, y: latest.current.ty } : { x: PAST_START_X, y: PAST_START_Y });

  const pointer = (kind: "down" | "move" | "up", x: number, y: number): PointerPayload | null => {
    if (kind === "down") {
      const base = currentTarget();
      drag.current = { fx: x, fy: y, bx: base.x, by: base.y };
      return { k: PAST_INPUT_TARGET, a: base.x, b: base.y, c: 0 };
    }
    const d = drag.current;
    if (!d) return null;
    const wantX = Math.round(d.bx + (x - d.fx) * PAST_DRAG_GAIN);
    const wantY = Math.round(d.by + (y - d.fy) * PAST_DRAG_GAIN);
    const t = pastClampTarget(wantX, wantY);
    // Held at an edge: start the drag again from here, so the target leaves the edge as soon as the finger turns back.
    if (t.x !== wantX) d.fx = x - (t.x - d.bx) / PAST_DRAG_GAIN;
    if (t.y !== wantY) d.fy = y - (t.y - d.by) / PAST_DRAG_GAIN;
    target.current = t;
    if (kind === "up") drag.current = null;
    return { k: PAST_INPUT_TARGET, a: t.x, b: t.y, c: 0 };
  };

  const tickInput = (state: PastState): PointerPayload | null => {
    latest.current = state;
    if (!held.current.size) return null;
    const base = currentTarget();
    let [dx, dy] = [0, 0];
    for (const key of held.current) {
      dx += KEYS[key]![0];
      dy += KEYS[key]![1];
    }
    // The keys lead him by a fixed reach, so he stops where they are let go.
    const lead = 30;
    const x = Math.max(state.x / 256 - lead, Math.min(state.x / 256 + lead, base.x + Math.sign(dx) * KEY_STEP));
    const y = Math.max(state.y / 256 - lead, Math.min(state.y / 256 + lead, base.y + Math.sign(dy) * KEY_STEP));
    const t = pastClampTarget(Math.round(dx ? x : state.x / 256), Math.round(dy ? y : state.y / 256));
    target.current = t;
    return { k: PAST_INPUT_TARGET, a: t.x, b: t.y, c: 0 };
  };

  return (
    <ArcadeCanvasStage
      diagKey="pastlives"
      sounds={pastSounds}
      label={`${gameDisplayName("pastlives")}: drag anywhere to run; pick up every cell and keep clear of your own past lives`}
      background={PAST_BG}
      fitWorld
      wholeSlot
      scene={pastScene}
      sceneKey={pastSceneKey}
      seed={data?.seed ?? 1}
      enabled={data !== null}
      locked={locked}
      worldW={PAST_W}
      worldH={PAST_H}
      game={game}
      checkpoint={pastCheckpoint}
      interval={PAST_CHECKPOINT_INTERVAL}
      encodeRun={encodePastRun}
      pointer={pointer}
      tickInput={tickInput}
      keys={(kind, key) => {
        if (!(key in KEYS)) return false;
        if (kind === "down") held.current.add(key);
        else held.current.delete(key);
        return true;
      }}
      onSubmit={(answer) => onSubmit(answer)}
      onDraftAnswer={onDraftAnswer}
    />
  );
}

/** The reveal's headline for a replayed run. */
export function pastLine(r: Pick<PastResult, "finished" | "livesDone" | "lives" | "cells" | "cellsDealt" | "shields">): string {
  if (r.finished) return `All ${r.lives} lives lived · ${r.cells} cells · ${r.shields} shield${r.shields === 1 ? "" : "s"} left`;
  return `${r.livesDone} of ${r.lives} lives lived · ${r.cells} of ${r.cellsDealt} cells`;
}
function PastLivesReveal({ puzzle, myAnswer }: PuzzleRevealProps) {
  const data = pastDealOf(puzzle);
  const line = useMemo(() => (data && myAnswer ? pastLine(replayPastRun(data.seed, myAnswer, data.level ?? null)) : null), [data?.seed, data?.level, myAnswer]);
  return line ? <p className="text-center text-sm font-bold" style={{ color: "var(--jz-text-2)" }}>{line}</p> : null;
}

/** The box's line, said from the stored result. */
export function pastBoxLine({ extra }: StoredRun): string | null {
  const [cells, lives, done] = [extra["cells"], extra["lives"], extra["livesDone"]];
  if (typeof cells !== "number" || typeof lives !== "number" || typeof done !== "number") return null;
  return extra["finished"] === true ? `${cells} cells over ${lives} lives` : `${done} of ${lives} lives lived`;
}

/** The seed is dealt on the server from the level's proved list (pastlives.server.ts); every run is replayed there. */
export const pastlivesPuzzle: PuzzleDefinition = {
  key: "pastlives",
  category: "arcade",
  name: gameDisplayName("pastlives"),
  timeLimitMs: PASTLIVES_TIME_MS,
  revealMs: 6_000,
  /** Graded by the server's replay, never by the phone. */
  check: () => false,
  revealHeading: "Your run",
  generate: () => ({ type: "pastlives", seed: 1, pastRev: PAST_REV }) satisfies PastLivesPuzzleData,
  roundEnd: arcadeRoundEnd<PastState>({
    outcome: (s) => (s.ended === 1 ? { result: "win" } : { result: "loss", cause: s.ended === 2 ? "touched" : "clock" }),
    finishMs: { win: PAST_FINISH_WIN_MS, loss: PAST_FINISH_LOSS_MS },
    Box: PastLivesBox,
    line: pastBoxLine,
  }),
  IntroExample: PastLivesIntroExample,
  Stage: PastLivesStage,
  Reveal: PastLivesReveal,
};
export { PastLivesStage, PastLivesIntroExample };
