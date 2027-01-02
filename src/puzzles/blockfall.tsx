import { retroFinishHoldMs } from "@/lib/arcade/retroFx.renderer";
import { useMemo, useRef } from "react";
import { BLOCKZONE_FINISH_MS, blockzoneLayout, blockzonePadAt, drawBlockzoneNeon } from "@/lib/arcade/blockzoneNeon.renderer";
import { retroFoot, type FootSize } from "@/lib/arcade/retroFoot.renderer";
import { arcadeRoundEnd, scoreOutcome } from "@/lib/roundEnd/types";
import { BlockzoneBox } from "./blockzoneBox";
import { puzzleLevel } from "@/lib/levels/levels";
import { ArtStill } from "@/components/puzzles/ArtStill";

import { gameDisplayName } from "@/lib/duel/gameNames";
import {
  BF_CHECKPOINT_INTERVAL,
  BF_INPUT_DOWN,
  BF_INPUT_DROP,
  BF_INPUT_HOLD,
  BF_INPUT_MOVE,
  BF_INPUT_TURN,
  BLOCKFALL_REV_CASCADE,
  BLOCKFALL_REV_CHAIN,
  BLOCKFALL_REV_OVERCHARGE,
  BLOCKFALL_REV_ZONE,
  bfApply,
  bfCheckpoint,
  bfCoreFullFor,
  bfCoreFullOf,
  blockfallScore,
  bzInit,
  type BfState,
} from "@/lib/arcade/blockfall";
import {
  BF_VIEW,
  BF_BG,
  BF_WORLD_H,
  BF_WORLD_W,
  bfLayout,
  bfNewView,
  bfPadAt,
  blockfallArtGame,
  blockfallScene,
  type BfPadId,
} from "@/lib/arcade/blockfall.renderer";
import { encodeBlockfallRun, replayBlockfallRun } from "@/lib/duel/blockfall";
import { BLOCKFALL_TIME_MS, type BlockfallPuzzleData } from "@/lib/duel/types";
import { ArcadeCanvasStage, type PointerPayload } from "@/components/puzzles/ArcadeCanvasStage";
import { CardStill } from "@/components/puzzles/CardStill";
import { blockfallSounds } from "@/lib/fx/gameSounds";
import { createSoftDrop } from "@/lib/arcade/blockfallSoftDrop";

import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";

/** The intro still (Blockzone, blockfallRev 2): a fixed hand-placed stack on seed 7, a piece turned over its landing place. */
export function blockzoneIntroState(): BfState {
  let s = bzInit(7);
  const moves: [number, number][] = [
    [BF_INPUT_MOVE, -4], [BF_INPUT_DROP, 0], [BF_INPUT_MOVE, 3], [BF_INPUT_DROP, 0], [BF_INPUT_TURN, 1], [BF_INPUT_MOVE, -2], [BF_INPUT_DROP, 0],
    [BF_INPUT_MOVE, 2], [BF_INPUT_DROP, 0], [BF_INPUT_MOVE, -3], [BF_INPUT_DROP, 0], [BF_INPUT_TURN, 1], [BF_INPUT_MOVE, 1],
  ];
  for (const [k, a] of moves) s = bfApply({ ...s, tick: s.tick + 1 }, { k, a });
  return { ...s, piece: { ...s.piece, y: s.piece.y + 6 }, clearTick: -100 };
}

/**
 * The intro still (the Retro overhaul, 15 Nov 2026: a real frame of today's game, not an old drawing): the dealt
 * stamp's own renderer a few seconds into a fixed seed's run, with no input, the first pieces landing.
 */
function IntroExample() {
  return (
    <ArtStill
      game={blockfallArtGame(undefined, BLOCKFALL_REV_CASCADE)}
      worldW={BF_VIEW.width}
      worldH={BF_VIEW.height}
      ticks={520}
      input={null}
      caption="Drag to move, tap to turn, flick down to drop. Fill a row to clear it, and loose blocks fall into new rows."
    />
  );
}

/** A drag's gesture: where it went down, the columns and rows already sent, and its last few points for a flick. */
interface Gesture {
  x: number;
  y: number;
  at: number;
  cols: number;
  rows: number;
  moved: boolean;
  /** A press that started on a pad (HOLD, TURN, DROP): a tap there sends that input, and no drag moves the piece. */
  pad: BfPadId | "back" | null;
  trail: { x: number; y: number; at: number }[];
  /** Blockzone: where the next drag down is measured from: the last column crossed, or the first touch. */
  from: { x: number; y: number };
  /** It has already moved the piece: a lift is no longer a tap. */
  sent: boolean;
  /** Blockzone: the soft drop sent on for this drag. */
  soft: boolean;
  /** The finger's latest y (a lock mid-drag measures the next drag down from here). */
  lastY: number;
}

/** A flick down: at least this fast (world px a ms) over the last 120 ms, and this far. */
const FLICK_SPEED = 0.7;
const FLICK_MIN = 40;
const TAP_MOVE = 10;
/** Blockzone: a quick stroke down this long in this time drops too, however softly it ends. */
const STROKE_MIN = 110;
const STROKE_MS = 300;

function Stage({ puzzle, locked, onSubmit, onDraftAnswer }: PuzzleStageProps) {
  const data: BlockfallPuzzleData | null = puzzle.type === "blockfall" ? puzzle : null;
  const rev = data?.blockfallRev ?? 1;
  const zone = rev >= BLOCKFALL_REV_ZONE;
  const six = rev === BLOCKFALL_REV_CASCADE;
  const redesign = rev === BLOCKFALL_REV_CHAIN || six;
  const view = useMemo(() => bfNewView(), []);
  const level = puzzleLevel(data);
  // The stored stamp (blockfallRev 3, D5's ladder: the levels' own table; Blockzone's play either way).
  const base = useMemo(() => blockfallArtGame(view, zone ? rev : 1, level), [view, zone, rev, level]);
  // blockfallRev 6: the picture runs on to the bottom of the screen, under the canvas; the pointer reads the size it was drawn at.
  const shown = useRef<FootSize>({ ...BF_VIEW });
  const foot = useMemo(() => retroFoot<BfState>((ctx, state, size) => {
    if (!size.strip) shown.current = size;
    drawBlockzoneNeon(ctx, state, size);
  }), []);
  const game = useMemo(() => (six ? { ...base, draw: foot.draw } : base), [base, foot, six]);
  const neon = () => blockzoneLayout(shown.current.width, shown.current.height + (shown.current.foot ?? 0));
  const padAt = (x: number, y: number) => {
    const { width, height } = shown.current;
    return blockzonePadAt(neon(), (x * width) / BF_VIEW.width, (y * height) / BF_VIEW.height);
  };
  const g = useRef<Gesture | null>(null);
  // Blockzone's soft drop (blockfallSoftDrop.ts): on only while a drag down (or ↓) holds it for its piece.
  const soft = useMemo(() => createSoftDrop(), []);
  soft.onLockedMidDrag = () => {
    const gesture = g.current;
    if (!gesture) return;
    gesture.soft = false;
    gesture.y = gesture.lastY;
    gesture.from = { x: gesture.trail.at(-1)?.x ?? gesture.x, y: gesture.lastY };
  };
  const softOn = (by: "drag" | "key"): PointerPayload => soft.on(by);
  const softOff = (): PointerPayload | null => soft.off();
  const discreteTick = (state: BfState): PointerPayload | null => (zone ? soft.tick(state) : null);

  const pointer = (kind: "down" | "move" | "up", wx: number, y: number): PointerPayload | null => {
    const now = performance.now();
    // blockfallRev 6 fills its slot, whose shape is not the world's: sideways travel in the same px as travel down, and a
    // column for every column drawn.
    const across = six ? (shown.current.width / BF_VIEW.width) * (BF_VIEW.height / shown.current.height) : 1;
    const x = wx * across;
    const cell = six ? (neon().s * BF_VIEW.height) / shown.current.height : redesign ? 37 : bfLayout(zone ? BLOCKFALL_REV_ZONE : 1).cell;
    if (kind === "down") {
      // Blockzone has no pads: the whole screen is for gestures.
      // blockfallRev 6: the reserve and the turn-back button in the top band.
      const pad = six ? padAt(wx, y) : zone ? null : bfPadAt(x, y);
      // The other thumb takes over (fingers="next"): a soft drop the first one held ends with it.
      if (g.current && zone) soft.lifted();
      g.current = { x, y, at: now, cols: 0, rows: 0, moved: false, pad, trail: [{ x, y, at: now }], from: { x, y }, sent: false, soft: false, lastY: y };
      view.pressed = pad === "back" ? null : pad;
      return null;
    }
    const s = g.current;
    if (!s) return null;
    const dx = x - s.x;
    const dy = y - s.y;
    if (Math.abs(dx) > TAP_MOVE || Math.abs(dy) > TAP_MOVE) s.moved = true;
    s.trail.push({ x, y, at: now });
    s.lastY = y;
    while (s.trail.length > 2 && now - s.trail[0]!.at > 120) s.trail.shift();
    if (kind === "move") {
      if (s.pad) {
        if (!six) view.pressed = bfPadAt(x, y) === s.pad ? (s.pad as BfPadId) : null;
        return null;
      }
      // Sideways: one move event for the columns crossed since the last one.
      const cols = Math.trunc(dx / cell);
      if (cols !== s.cols && Math.abs(dx) >= Math.abs(dy) * 0.7) {
        const step = cols - s.cols;
        s.cols = cols;
        s.sent = true;
        // A slide, then down, in one stroke: the way down is measured from here, not from the first touch (2 Jan 2027).
        if (!s.soft) s.from = { x, y };
        return { k: BF_INPUT_MOVE, a: step, b: 0, c: 0 };
      }
      // Blockzone: a drag down holds the soft drop on (the piece falls fast) until the finger lifts or turns back.
      if (zone) {
        const below = y - s.from.y;
        const down = below > cell * (s.cols === 0 ? 0.6 : 1) && below > Math.abs(x - s.from.x);
        if (down !== s.soft) {
          s.soft = down;
          s.sent = true;
          return down ? softOn("drag") : softOff();
        }
        return null;
      }
      // A slow drag down steps the piece down a row at a time.
      const rows = Math.max(0, Math.trunc(dy / cell));
      if (rows > s.rows && dy > Math.abs(dx)) {
        s.rows = rows;
        return { k: BF_INPUT_DOWN, a: 0, b: 0, c: 0 };
      }
      return null;
    }
    g.current = null;
    view.pressed = null;
    // Lifting ends this drag's soft drop: discreteTick sends the "off" next tick if this release sends a drop.
    if (zone) soft.lifted();
    if (s.pad) {
      if ((six ? padAt(wx, y) : bfPadAt(x, y)) !== s.pad) return null;
      if (s.pad === "back") return { k: BF_INPUT_TURN, a: -1, b: 0, c: 0 };
      if (s.pad === "hold") return { k: BF_INPUT_HOLD, a: 0, b: 0, c: 0 };
      if (s.pad === "drop") return { k: BF_INPUT_DROP, a: 0, b: 0, c: 0 };
      return { k: BF_INPUT_TURN, a: 1, b: 0, c: 0 };
    }
    if (!s.moved) return { k: BF_INPUT_TURN, a: 1, b: 0, c: 0 };
    const first = s.trail[0]!;
    const speed = (y - first.y) / Math.max(1, now - first.at);
    if (dy > FLICK_MIN && dy > Math.abs(dx) && speed > FLICK_SPEED) return { k: BF_INPUT_DROP, a: 0, b: 0, c: 0 };
    if (zone) {
      // The flick that ends a slide, read from its own last 120 ms; a quick stroke down; and a tap whose thumb slid a little.
      const last = y - first.y;
      if (last > FLICK_MIN && last > 1.5 * Math.abs(x - first.x) && speed > FLICK_SPEED) return { k: BF_INPUT_DROP, a: 0, b: 0, c: 0 };
      if (dy > STROKE_MIN && dy > 1.5 * Math.abs(dx) && now - s.at < STROKE_MS) return { k: BF_INPUT_DROP, a: 0, b: 0, c: 0 };
      if (!s.sent && now - s.at < STROKE_MS && Math.max(Math.abs(dx), Math.abs(dy)) < cell * 0.6) return { k: BF_INPUT_TURN, a: 1, b: 0, c: 0 };
    }
    // Blockzone: the finger lifted off a slow drag down: the soft drop ends.
    if (zone) return softOff();
    return null;
  };

  return (
    <ArcadeCanvasStage
      diagKey="blockfall"
      label={`${gameDisplayName("blockfall")}: drag to move, tap to turn, drag down to fall faster, flick down to drop${six ? ", tap the violet box to hold a piece" : ""}`}
      background={BF_BG}
      fitWorld
      fillSlot={six}
      renderAtCanvasSize={six}
      scene={(ctx, at) => {
        blockfallScene(ctx, at);
        if (six) foot.attach(ctx, at);
      }}
      seed={data?.seed ?? 1}
      enabled={data !== null}
      locked={locked}
      worldW={redesign ? BF_VIEW.width : BF_WORLD_W}
      worldH={redesign ? BF_VIEW.height : BF_WORLD_H}
      game={game}
      sounds={blockfallSounds}
      checkpoint={bfCheckpoint}
      interval={BF_CHECKPOINT_INTERVAL}
      encodeRun={encodeBlockfallRun}
      // Stage 12 F4: every run holds for its finish (the lock sweep and the RUN BANKED marquee; the answer is fixed and
      // sent first; display only).
      endHoldMs={() => retroFinishHoldMs("blockfall")}
      discrete
      // The other thumb plays at once, the first still down or not.
      fingers={zone ? "next" : undefined}
      inputKind={BF_INPUT_MOVE}
      pointer={pointer}
      discreteTick={discreteTick}
      keys={(kind, key, send, _state, event) => {
        if (zone) {
          // Blockzone: ← → move, ↑ turns, Z turns back, ↓ soft-drops while held, Space drops; blockfallRev 6: Shift (or C) holds.
          if (six && (key === "Shift" || key === "c")) {
            if (kind === "down" && !event.repeat) send({ k: BF_INPUT_HOLD, a: 0, b: 0, c: 0 });
            return true;
          }
          if (key === "ArrowDown") {
            if (!event.repeat) {
              const payload = kind === "down" ? softOn("key") : softOff();
              if (payload) send(payload);
            }
            return true;
          }
          if (kind !== "down") return ["ArrowLeft", "ArrowRight", "ArrowUp", " ", "x", "z"].includes(key);
          if (key === "ArrowLeft") send({ k: BF_INPUT_MOVE, a: -1, b: 0, c: 0 });
          else if (key === "ArrowRight") send({ k: BF_INPUT_MOVE, a: 1, b: 0, c: 0 });
          else if (key === "ArrowUp" || key === "x") send({ k: BF_INPUT_TURN, a: 1, b: 0, c: 0 });
          else if (key === "z") send({ k: BF_INPUT_TURN, a: -1, b: 0, c: 0 });
          else if (key === " ") send({ k: BF_INPUT_DROP, a: 0, b: 0, c: 0 });
          else return false;
          return true;
        }
        if (kind !== "down") return ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", " ", "c", "x", "z"].includes(key);
        if (key === "ArrowLeft") send({ k: BF_INPUT_MOVE, a: -1, b: 0, c: 0 });
        else if (key === "ArrowRight") send({ k: BF_INPUT_MOVE, a: 1, b: 0, c: 0 });
        else if (key === "ArrowUp" || key === "x") send({ k: BF_INPUT_TURN, a: 1, b: 0, c: 0 });
        else if (key === "z") send({ k: BF_INPUT_TURN, a: -1, b: 0, c: 0 });
        else if (key === "ArrowDown") send({ k: BF_INPUT_DOWN, a: 0, b: 0, c: 0 });
        else if (key === " ") send({ k: BF_INPUT_DROP, a: 0, b: 0, c: 0 });
        else if (key === "c") send({ k: BF_INPUT_HOLD, a: 0, b: 0, c: 0 });
        else return false;
        return true;
      }}
      onSubmit={(answer) => onSubmit(answer)}
      onDraftAnswer={onDraftAnswer}
    />
  );
}

export function blockfallLine(r: { chained?: number;  lines: number; doubles: number; triples: number; quads: number; pieces?: number; state?: BfState }, rev?: number | null): string {
  if (rev === BLOCKFALL_REV_CASCADE) return `${r.lines} rows · ${r.quads} four at once · ${r.chained ?? 0} by cascade`;
  const pieces = (rev ?? 1) >= BLOCKFALL_REV_ZONE ? ` · ${r.pieces ?? 0} pieces` : "";
  return `${r.lines} lines (full at ${r.state ? bfCoreFullOf(r.state) : bfCoreFullFor((rev ?? 1) >= BLOCKFALL_REV_OVERCHARGE ? BLOCKFALL_REV_ZONE : rev)})${pieces} · ${r.doubles + r.triples + r.quads} multi-line clears`;
}

function Reveal({ puzzle, myAnswer }: PuzzleRevealProps) {
  if (puzzle.type !== "blockfall") return null;
  const result = replayBlockfallRun(puzzle.seed, myAnswer ?? "", puzzle.blockfallRev, puzzleLevel(puzzle));
  return (
    <div className="flex min-h-0 w-full flex-1 flex-col items-center justify-start gap-2 overflow-y-auto">
      <p className="whitespace-normal break-words text-center font-mono text-base font-bold text-foreground">{blockfallLine(result, puzzle.blockfallRev)}</p>
      {result.parts.map((part) => (
        <p key={part.key} className="shrink-0 text-center font-mono text-sm text-foreground">{`${part.label}: ${part.detail}`}</p>
      ))}
      <p className="shrink-0 text-center font-mono text-sm text-muted-foreground">Same pieces for everyone</p>
    </div>
  );
}

/** The round end of the signed December 2026 pictures (docs/build-dec-2026/README.md): 150 or more wins, blocked or not. Display only; older deals keep their own end. */
export const blockfallRoundEnd = arcadeRoundEnd<BfState>({
  outcome: (s) => (s.rev === BLOCKFALL_REV_CASCADE ? scoreOutcome(blockfallScore(s), s.ended === 2 ? "entry" : "clock") : null),
  finishMs: { win: BLOCKZONE_FINISH_MS, loss: BLOCKZONE_FINISH_MS },
  marquee: true,
  // The signed loss lines. The win's ("Cascade cleared the goal") says which clear won it, which is not stored: the reveal's line stands.
  line: ({ extra, score }) => (score >= 150 || typeof extra["toppedOut"] !== "boolean" ? null : extra["toppedOut"] ? "Stack blocked entry" : "Time ran out"),
  Box: BlockzoneBox,
});

/** The seed is dealt on the server from the proved deal (blockfallRev 2, Blockzone); every run is replayed there for scoring. */
export const blockfallPuzzle: PuzzleDefinition = {
  key: "blockfall",
  name: gameDisplayName("blockfall"),
  category: "arcade",
  timeLimitMs: BLOCKFALL_TIME_MS,
  revealMs: 6_000,
  generate: () => ({ type: "blockfall", seed: 1, blockfallRev: BLOCKFALL_REV_CASCADE }) satisfies BlockfallPuzzleData,
  check: () => false,
  revealHeading: "Your run",
  IntroExample,
  Stage,
  Reveal,
  roundEnd: blockfallRoundEnd,
};
