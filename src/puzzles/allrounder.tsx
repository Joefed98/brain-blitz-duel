/**
 * All-Rounder's stage, reveal and intro still (rounderRev 1, Sports, 2 Jan 2027; docs/arcade-standard/allrounder.md), built to
 * the signed mock-up (draft PR 988): five athletics events in one round, 40 points each, one thumb anywhere on the screen.
 *
 * Sprint: tap as each boot lands. Long jump: hold on the gold to build pace, hold again at the board and let go on the line.
 * High jump: slide with the light. Hammer: circle ahead of the ball and let go in the gold. Pole vault: slide up to set the bar,
 * pull down at the box, let go as the pole springs. What a touch or a key becomes is allrounderThumb.ts.
 */
import { sameLockedBoard } from "./sameLockedBoard";
import { memo, useMemo, useRef, type PointerEvent } from "react";

import { ActionEdge } from "@/components/puzzles/ActionEdge";
import { ActionStill } from "@/components/puzzles/ActionStill";
import { ArcadeCanvasStage, type PointerPayload } from "@/components/puzzles/ArcadeCanvasStage";
import { RunEndPicture } from "@/components/puzzles/RunEndPicture";
import { AR_CHECKPOINT_INTERVAL, AR_DO, AR_DOWN, AR_LONG, AR_PH, AR_SPRINT, AR_VAULT, AR_W, arEvent, arMark, rounderAdvance, rounderCheckpoint, rounderGameFor, rounderInit, type ArState } from "@/lib/arcade/allrounder";
import { arFit } from "@/lib/arcade/allrounder.picture";
import { drawRounderStill, ROUNDER_BG, ROUNDER_LOSS_MS, ROUNDER_WIN, ROUNDER_WIN_MS, rounderArtGame, rounderEndHoldMs } from "@/lib/arcade/allrounder.renderer";
import { arThumb, type ArThumb } from "@/lib/arcade/allrounderThumb";
import { encodeRounderRun, replayRounderRun, rounderDealOf, type RounderResult } from "@/lib/duel/allrounder";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { ALLROUNDER_TIME_MS, type AllrounderPuzzleData } from "@/lib/duel/types";
import { rounderSounds } from "@/lib/fx/gameSounds";
import type { StoredRun } from "@/lib/roundEnd/storedRun";
import { arcadeRoundEnd } from "@/lib/roundEnd/types";

import { AllrounderBox } from "./boxes/allrounderBox";
import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps, RunPictureProps } from "./types";

/** The drawn play area: the signed frames' own, the 390 x 640 the thumb uses at its foot. */
const PLAY_H = 792;

/* ============================ The intro still ============================ */

let still: ArState | null = null;
/** A long jump a stride from the board (run for the picture only). */
function introState(): ArState {
  if (still) return still;
  const s = rounderInit(11, "normal");
  for (let t = 0; t < 5400 && !s.ended; t++) {
    if (s.ph === AR_PH.play && arEvent(s) === AR_LONG && s.act === AR_DO.run && s.k > 60) break;
    rounderAdvance(s, null);
  }
  still = s;
  return s;
}

function IntroExample() {
  return (
    <ActionStill
      game="allrounder"
      width={AR_W}
      height={PLAY_H}
      shownW={170}
      caption="Five events, one thumb. Each has its own move and is worth 40 points, and your best try counts."
      draw={(ctx, size) => drawRounderStill(ctx, introState(), size)}
    />
  );
}

/* ============================== The stage ============================== */

/** The whole play area is the thumb's; the event says what it does. */
function Thumb({ thumb }: { thumb: ArThumb }) {
  const at = (e: PointerEvent<HTMLDivElement>): [number, number] => {
    const b = e.currentTarget.getBoundingClientRect();
    const f = arFit({ width: b.width || 1, height: b.height || 1 });
    return [(e.clientX - b.left - f.x) / f.k, (e.clientY - b.top - f.y) / f.k];
  };
  const up = (e: PointerEvent<HTMLDivElement>): void => thumb.up(e.pointerId, ...at(e));
  return (
    <div
      data-allrounder-thumb=""
      role="application"
      aria-label="Tap, hold, slide, circle or pull, as each event asks"
      className="absolute inset-0"
      style={{ touchAction: "none", WebkitUserSelect: "none", userSelect: "none" }}
      onPointerDown={(e) => {
        e.preventDefault();
        if (thumb.down(e.pointerId, ...at(e))) e.currentTarget.setPointerCapture?.(e.pointerId);
      }}
      onPointerMove={(e) => thumb.move(e.pointerId, ...at(e))}
      onPointerUp={up}
      onPointerCancel={up}
      onLostPointerCapture={up}
      onContextMenu={(e) => e.preventDefault()}
    />
  );
}

function AllrounderStage({ puzzle, locked, onSubmit, onDraftAnswer }: PuzzleStageProps) {
  const data = rounderDealOf(puzzle);
  const level = data?.level ?? null;
  const game = useMemo(() => rounderArtGame(level), [level]);
  const thumb = useRef<ArThumb | null>(null);
  thumb.current ??= arThumb();
  const hand = thumb.current;
  return (
    <ArcadeCanvasStage
      diagKey="allrounder"
      sounds={rounderSounds}
      label={`${gameDisplayName("allrounder")}: a sprint, long jump, high jump, hammer and pole vault, one thumb for all five`}
      background={ROUNDER_BG}
      fitWorld
      fillSlot
      renderAtCanvasSize
      view3d="allrounder"
      seed={data?.seed ?? 1}
      enabled={data !== null}
      locked={locked}
      worldW={AR_W}
      worldH={PLAY_H}
      game={game}
      checkpoint={rounderCheckpoint}
      interval={AR_CHECKPOINT_INTERVAL}
      encodeRun={encodeRounderRun}
      inputKind={AR_DOWN}
      discrete
      discreteTick={(state): PointerPayload | null => hand.tick(state)}
      pointer={() => null}
      overlay={
        <>
          {locked ? null : <Thumb thumb={hand} />}
          <ActionEdge />
        </>
      }
      keys={(kind, key, _send, state) => hand.key(kind, key, state)}
      onSubmit={(answer) => onSubmit(answer)}
      onDraftAnswer={onDraftAnswer}
      endHoldMs={rounderEndHoldMs}
    />
  );
}

/* ============================== The reveal ============================== */

function useRun(puzzle: PuzzleRevealProps["puzzle"], answer: string | null | undefined): RounderResult | null {
  const data = rounderDealOf(puzzle);
  return useMemo(() => (data ? replayRounderRun(data.seed, answer ?? "", data.level ?? null) : null), [data?.seed, data?.level, answer]); // eslint-disable-line react-hooks/exhaustive-deps
}

/** The meeting's last picture, as it was left. */
export function AllrounderRunPicture({ puzzle, myAnswer }: RunPictureProps) {
  const run = useRun(puzzle, myAnswer);
  const draw = useMemo(() => {
    const s = run?.state;
    return s ? (ctx: CanvasRenderingContext2D, size: { width: number; height: number }) => {
      // Crop to the vault landing, keeping the points and marks in readable type below.
      ctx.save();
      ctx.translate(0, -385);
      drawRounderStill(ctx, s, { width: size.width, height: PLAY_H });
      ctx.restore();
    } : null;
  }, [run]);
  if (!run || !draw) return null;
  return <RunEndPicture game="allrounder" width={AR_W} height={250} shownW={284} draw={draw} label={`The end of the meeting: ${run.marked} of 5 events with a mark`} />;
}

function AllrounderReveal({ puzzle, myAnswer, myExtra }: PuzzleRevealProps) {
  const run = useRun(puzzle, myAnswer);
  if (!run) return null;
  return (
    <div data-allrounder-reveal="" className="flex min-h-0 w-full flex-1 flex-col items-center justify-start gap-2 overflow-y-auto">
      <AllrounderRunPicture puzzle={puzzle} myAnswer={myAnswer ?? ""} />
      <div className="grid w-full max-w-80 grid-cols-[1fr_auto_auto] items-baseline gap-x-3 gap-y-1 text-sm tabular-nums">
        <strong>Event</strong><strong className="text-right">Your mark</strong><strong className="text-right">Points</strong>
        {run.parts.map((part) => {
          const points = myExtra?.[`part_${part.key}`];
          return (
            <div key={part.key} className="contents">
              <span>{part.label}</span>
              <span className="text-right">{part.detail}</span>
              <strong className="text-right">{typeof points === "number" ? `${points} / ${part.max}` : "—"}</strong>
            </div>
          );
        })}
      </div>
    </div>
  );
}

const NAMES = ["sprint", "long jump", "high jump", "hammer", "pole vault"] as const;
const STORED = ["sprint", "long", "high", "hammer", "vault"] as const;
/** The box's line, from the stored marks and points only: the event that went best. */
export function rounderBoxLine({ extra }: StoredRun): string | null {
  let top = -1;
  let most = 0;
  for (const ev of [AR_SPRINT, AR_LONG, 2, 3, AR_VAULT]) {
    const points = extra[`part_${ev === AR_SPRINT ? "core" : STORED[ev]}`];
    if (typeof points === "number" && typeof extra[STORED[ev]!] === "number" && points > most) {
      most = points;
      top = ev;
    }
  }
  return top < 0 ? null : `Best event: ${NAMES[top]}, ${arMark(top, extra[STORED[top]!] as number)}`;
}

/** All-Rounder's registry entry: the deal is the server's (`generateAllrounder`, src/lib/duel/allrounder.server.ts). */
export const allrounderPuzzle: PuzzleDefinition = {
  key: "allrounder",
  category: "arcade",
  name: gameDisplayName("allrounder"),
  timeLimitMs: ALLROUNDER_TIME_MS,
  revealMs: 6_000,
  /** Graded by the server's replay, never by the phone. */
  check: () => false,
  revealHeading: "Your last vault",
  roundEnd: arcadeRoundEnd<ArState>({
    // A meeting won: 24 points an event, on average.
    outcome: (s) => (rounderGameFor(s.level).score(s) >= ROUNDER_WIN ? { result: "win" } : ({ result: "loss", cause: "short" } as const)),
    finishMs: { win: ROUNDER_WIN_MS, loss: ROUNDER_LOSS_MS },
    Box: AllrounderBox,
    line: rounderBoxLine,
    boxParts: ["Sprint", "Long jump", "High jump", "Hammer", "Pole vault"],
  }),
  IntroExample,
  Stage: memo(AllrounderStage, sameLockedBoard),
  Reveal: AllrounderReveal,
  RunPicture: AllrounderRunPicture,
  generate: () => ({ type: "allrounder", seed: 1, rounderRev: 1 }) satisfies AllrounderPuzzleData,
};

export { AllrounderStage, AllrounderReveal, IntroExample as AllrounderIntroExample };
