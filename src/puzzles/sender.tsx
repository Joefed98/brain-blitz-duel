/**
 * Return to Sender's stage, reveal and intro example (senderRev 3, Action, 1 Jan 2027; docs/arcade-standard/sender.md).
 *
 * The control: hold anywhere to open the well, drag to move it. Thumb off and straight back on is a blink, which throws one; off for
 * longer is a lift, which throws them all. Under a thumb the well opens a little above it, so what is swinging stays in sight; a mouse
 * has it at the pointer. SenderThumb (senderThumb.ts) turns the touches into the sim's inputs by the touches' own times, one a tick
 * and none merged, so a blink is a blink whatever the frames are doing. senderRev 1 and 2 keep the control they were played with.
 */
import { useEffect, useMemo, useRef, useSyncExternalStore } from "react";
import { ArtStill } from "@/components/puzzles/ArtStill";
import { ArcadeCanvasStage, type PointerPayload } from "@/components/puzzles/ArcadeCanvasStage";
import { actionArtVersion, onActionArt } from "@/lib/arcade/actionLook.renderer";
import { clampInt, type ArcadeInputEvent } from "@/lib/arcade/engine";
import {
  SENDER_CHECKPOINT_INTERVAL, SENDER_H, SENDER_INPUT_HOLD, SENDER_INPUT_LIFT, SENDER_REV, SENDER_W, SENDER_WELL_BOTTOM, SENDER_WELL_LEFT, SENDER_WELL_RIGHT, SENDER_WELL_TOP, isVolley, senderCheckpoint, senderRegrasp, type SenderAnyState, type SenderState,
} from "@/lib/arcade/sender";
import { SENDER_BG, SENDER_FINISH_LOSS_MS, SENDER_FINISH_WIN_MS, senderArtGame, senderScene, senderSceneKey } from "@/lib/arcade/sender.renderer";
import { knowsBlink, learnedBlink, SenderThumb } from "@/lib/arcade/senderThumb";
import { volleyHints } from "@/lib/arcade/senderVolley.renderer";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { encodeSenderRun, replaySenderRun, SENDER_TIME_MS, senderDealOf, type SenderResult } from "@/lib/duel/sender";
import type { SenderPuzzleData } from "@/lib/duel/types";
import { senderSounds } from "@/lib/fx/gameSounds";
import type { StoredRun } from "@/lib/roundEnd/storedRun";
import { arcadeRoundEnd } from "@/lib/roundEnd/types";
import { SenderBox } from "./senderBox";
import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";

/** How far above a thumb the well opens, world px. */
export const SENDER_THUMB_LIFT = 70;
const LIFT: PointerPayload = { k: SENDER_INPUT_LIFT, a: 0, b: 0, c: 0 };

/** The intro still's autopilot: a well under the first volley, held until they swing (for the picture only). */
function introInput(s: SenderAnyState): ArcadeInputEvent | null {
  if (!isVolley(s) || s.well || !s.falling.length || s.falling.some((m) => m.y < 330 * 256)) return null;
  const mid = (of: (m: { x: number; y: number }) => number) => s.falling.reduce((n, m) => n + of(m), 0) / s.falling.length / 256;
  return { t: s.tick + 1, k: SENDER_INPUT_HOLD, a: Math.round(mid((m) => m.x)) + 20, b: Math.round(mid((m) => m.y)) + 70, c: 0, d: 0 };
}
const noArt = () => 0;

function SenderIntroExample() {
  const game = useMemo(() => senderArtGame("easy", SENDER_REV), []);
  const art = useSyncExternalStore(onActionArt, actionArtVersion, noArt);
  return <ArtStill key={art} game={game} worldW={SENDER_W} worldH={SENDER_H} seed={5} ticks={330} input={introInput} caption="Hold to catch missiles in a gravity well. Blink, thumb off and straight back on, to throw one back at the ship of its colour. Lift to throw them all." />;
}

function SenderStage({ puzzle, locked, onSubmit, onDraftAnswer, stateKey }: PuzzleStageProps) {
  const data = senderDealOf(puzzle);
  const level = data?.level ?? null;
  const rev = data?.senderRev ?? SENDER_REV;
  const game = useMemo(() => senderArtGame(level, rev), [level, rev]);
  const mouse = useRef(false);
  /** The press now down (null: none), whether its well has been asked for, and a lift still to be sent. */
  const press = useRef<{ x: number; y: number; openedAt: number | null } | null>(null);
  const lifted = useRef(false);
  const touched = useRef(false);
  const thumb = useRef<SenderThumb | null>(null);
  thumb.current ??= new SenderThumb();
  useEffect(() => {
    const note = (e: PointerEvent) => {
      mouse.current = e.pointerType === "mouse";
    };
    window.addEventListener("pointerdown", note, true);
    return () => window.removeEventListener("pointerdown", note, true);
  }, []);

  // The blink is taught until it has been made twice in a run on this device. The intro's demo has captions of its own.
  const taught = useRef(true);
  useEffect(() => {
    if (rev !== SENDER_REV || stateKey?.startsWith("intro-demo") || knowsBlink()) return;
    taught.current = false;
    volleyHints(true);
    return () => volleyHints(false);
  }, [rev, stateKey]);

  const pointer = (kind: "down" | "move" | "up", x: number, y: number, when: number): PointerPayload | null => {
    const at = { x: clampInt(Math.round(x), SENDER_WELL_LEFT, SENDER_WELL_RIGHT), y: clampInt(Math.round(y - (mouse.current ? 0 : SENDER_THUMB_LIFT)), SENDER_WELL_TOP, SENDER_WELL_BOTTOM) };
    if (rev === SENDER_REV) {
      touched.current = true;
      thumb.current!.touch(kind, at.x, at.y, when, performance.now());
      return LIFT;
    }
    if (kind === "down") {
      press.current = { ...at, openedAt: null };
      touched.current = true;
    } else if (kind === "move") {
      if (press.current) Object.assign(press.current, at);
    } else {
      // Even a press and a lift inside one tick are both sent: the lift first, whatever comes next.
      if (press.current?.openedAt != null) lifted.current = true;
      press.current = null;
    }
    return LIFT;
  };
  /** What the finger asks of this tick (it always answers once the screen has been touched, so `pointer`'s own is never read). */
  const tickInput = (state: SenderAnyState): PointerPayload | null => {
    if (!touched.current) return null;
    if (isVolley(state)) {
      if (!taught.current && state.blinks >= 2) {
        taught.current = true;
        learnedBlink();
      }
      return thumb.current!.next(Boolean(state.well?.off), performance.now());
    }
    if (lifted.current) {
      lifted.current = false;
      return LIFT;
    }
    const p = press.current;
    if (!p) return LIFT;
    if (p.openedAt === null) {
      if (state.well || (state.cool > 1 && !senderRegrasp(state, p.x, p.y))) return LIFT;
      p.openedAt = state.tick;
    } else if (!state.well && state.tick > p.openedAt) return LIFT;
    return { k: SENDER_INPUT_HOLD, a: p.x, b: p.y, c: 0 };
  };

  return (
    <ArcadeCanvasStage
      diagKey="sender"
      sounds={senderSounds}
      label={`${gameDisplayName("sender")}: hold to catch missiles in a gravity well, blink to throw one back, lift to throw them all`}
      background={SENDER_BG}
      fitWorld
      wholeSlot
      scene={senderScene}
      sceneKey={senderSceneKey}
      seed={data?.seed ?? 1}
      enabled={data !== null}
      locked={locked}
      worldW={SENDER_W}
      worldH={SENDER_H}
      game={game}
      checkpoint={senderCheckpoint}
      interval={SENDER_CHECKPOINT_INTERVAL}
      encodeRun={encodeSenderRun}
      pointer={pointer}
      tickInput={tickInput}
      onSubmit={(answer) => onSubmit(answer)}
      onDraftAnswer={onDraftAnswer}
    />
  );
}

/** The reveal's headline for a replayed run. */
export function senderLine(r: Pick<SenderResult, "cleared" | "sunk" | "returned" | "ships" | "domes" | "full">): string {
  const how = r.cleared ? "Every wave cleared" : r.domes === 0 ? "The city fell" : "Time ran out";
  return `${how} · ${r.sunk} of ${r.ships} sunk · ${r.returned} returned to sender${r.full ? ` · ${r.full} full ${r.full === 1 ? "house" : "houses"}` : ""}`;
}
function SenderReveal({ puzzle, myAnswer }: Pick<PuzzleRevealProps, "puzzle" | "myAnswer">) {
  const data = senderDealOf(puzzle);
  const run = useMemo(() => (data && myAnswer ? replaySenderRun(data.seed, myAnswer, data.level ?? null, undefined, data.senderRev) : null), [data?.seed, data?.level, data?.senderRev, myAnswer]);
  return run ? (
    <div className="flex flex-wrap justify-evenly gap-2 text-sm font-semibold tabular-nums">
      <span>{run.sunk}/{run.ships} sunk</span>
      <span>{run.returned} returned</span>
      <span>{run.domes} domes left</span>
    </div>
  ) : null;
}

/** The box's line, said from the stored result. */
export function senderBoxLine({ extra }: StoredRun): string | null {
  const [sunk, returned, ships] = [extra["sunk"], extra["returned"], extra["ships"]];
  if (typeof sunk !== "number" || typeof returned !== "number" || typeof ships !== "number") return null;
  const full = extra["full"];
  if (typeof full === "number" && full > 0) return `${full} full ${full === 1 ? "house" : "houses"}, ${returned} of ${ships} sunk by their own fire`;
  return extra["cleared"] === true ? `${returned} of ${ships} sunk by their own fire` : `${sunk} of ${ships} ships sunk`;
}

/** The seed is dealt on the server from the level's proved list (sender.server.ts); every run is replayed there. */
export const senderPuzzle: PuzzleDefinition = {
  key: "sender",
  category: "arcade",
  name: gameDisplayName("sender"),
  timeLimitMs: SENDER_TIME_MS,
  revealMs: 6_000,
  /** Graded by the server's replay, never by the phone. */
  check: () => false,
  revealHeading: "Your run",
  generate: () => ({ type: "sender", seed: 1, senderRev: SENDER_REV }) satisfies SenderPuzzleData,
  roundEnd: arcadeRoundEnd<SenderAnyState>({
    outcome: (s) => (s.ended === 1 ? { result: "win" } : { result: "loss", cause: s.ended === 2 ? "city" : "clock" }),
    finishMs: { win: SENDER_FINISH_WIN_MS, loss: SENDER_FINISH_LOSS_MS },
    Box: SenderBox,
    line: senderBoxLine,
  }),
  IntroExample: SenderIntroExample,
  Stage: SenderStage,
  Reveal: SenderReveal,
  RunPicture: SenderReveal,
};
export { SenderStage, SenderIntroExample };
