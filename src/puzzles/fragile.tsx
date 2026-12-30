/**
 * Fragile (Speed, fragileRev 1, 27 Dec 2026): glass globes of light, kept up with one thumb. A touch flicks the globe under
 * it; every globe charges while it is in the air, faster the more are up, turns gold when full and must then be flicked
 * through the moving gold ring. Four may break on the spikes. The sim is lib/arcade/fragile.ts (fixed 60-tick steps,
 * integers); the server replays the touch log against the stored seed and keeps its own score.
 */
import { useMemo, useRef } from "react";

import { ArcadeCanvasStage } from "@/components/puzzles/ArcadeCanvasStage";
import { ActionStill } from "@/components/puzzles/ActionStill";
import { looksEndSeconds } from "@/components/puzzles/attention/looksEnd";
import { preloadActionArt } from "@/lib/arcade/actionArt";
import { reducedMotion } from "@/lib/arcade/art.renderer";
import type { CanvasSize } from "@/lib/arcade/engine";
import { drawingLive, finishPlaqueAge } from "@/lib/arcade/finishPlaque.renderer";
import { FR_CHECKPOINT_INTERVAL, FR_H, FR_INPUT, FR_KEEP_TICKS, FR_W, fragileCheckpoint, fragileFull, fragileRingX, fragileGameFor, fragileInit, fragileScore, type FragileState } from "@/lib/arcade/fragile";
import { drawFragile, FRAGILE_BG, FRAGILE_FINISH_MS, fragileFit, fragileOutcome, fragileScene } from "@/lib/arcade/fragile.renderer";
import { fragileCursor } from "@/lib/arcade/fragileGuides.renderer";
import { encodeFragileRun, FRAGILE_TIME_MS, fragileDealOf, replayFragileRun } from "@/lib/duel/fragile";
import { gameDisplayName } from "@/lib/duel/gameNames";
import type { PuzzleData } from "@/lib/duel/types";
import { count, type Achieved } from "@/lib/finish/achieved";
import { fragileSounds } from "@/lib/fx/gameSounds";
import { roundEndNow } from "@/lib/roundEnd/moment";
import type { StoredRun } from "@/lib/roundEnd/storedRun";
import { arcadeRoundEnd } from "@/lib/roundEnd/types";
import { FragileReviewPanel } from "./FragileReviewPanel";
import { fragileControls } from "./fragileControls";
import { FragileBox } from "./lightBoxes";
import { finishStep, thumbPointer, type ThumbField } from "./thumbField";
import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";

/* ---------------------------------- Intro ---------------------------------- */

/** A fixed still: three globes up, one gold and on its way to the ring. */
export function fragileIntroState(): FragileState {
  const s = fragileInit(7, "easy");
  const up = (id: number, x: number, y: number, f: number, gold = 0): FragileState["up"][number] => ({ id, x: x * 256, y: y * 256, vx: 0, vy: -420, f, gold, cd: 0, cracks: 0, hold: 0, str: 0, saved: 1, kept: id === 1 ? FR_KEEP_TICKS : 0 });
  const full = fragileFull(s);
  const ring = Math.round(fragileRingX(s, 444) / 256);
  return { ...s, tick: 420, next: 3, most: 3, up: [up(0, 96, 330, full / 2), up(1, ring, 190, full, 1), up(2, 300, 470, (full * 3) / 4)] };
}

function IntroExample() {
  return <ActionStill game="fragile" width={FR_W} height={FR_H} shownW={190} caption="Flick up to launch. Keep the glass aloft until it turns gold." draw={(ctx, size) => drawFragile(ctx, fragileIntroState(), size, null, false)} />;
}

/* ---------------------------------- Stage ---------------------------------- */

function drawStage(ctx: CanvasRenderingContext2D, s: FragileState, size: CanvasSize, field: ThumbField): void {
  if (!s.ended) return drawFragile(ctx, s, size);
  const outcome = fragileOutcome(s);
  const shared = roundEndNow("fragile");
  const still = shared ? shared.still : reducedMotion();
  const full = FRAGILE_FINISH_MS[outcome.result] / 1000;
  const t = still ? full : shared ? looksEndSeconds(shared, FRAGILE_FINISH_MS, performance.now()) : finishPlaqueAge(ctx, s.tick, "fragile") / 1000;
  const result = (shared?.outcome ?? outcome).result;
  field.light = finishStep(result, t);
  drawFragile(ctx, s, size, { result, t: Math.min(full, t), still });
}

function Stage({ puzzle, locked, onSubmit, onDraftAnswer }: PuzzleStageProps) {
  const data = fragileDealOf(puzzle);
  const level = data?.level ?? "normal";
  const field = useRef<ThumbField>({ area: { width: FR_W, height: FR_H }, down: false });
  const controls = useMemo(() => data?.fragileInputRev === 1 ? fragileControls(field.current) : null, [data?.seed, data?.fragileInputRev]);
  const game = useMemo(() => {
    preloadActionArt("fragile");
    return {
      ...fragileGameFor(level),
      draw: (ctx: CanvasRenderingContext2D, s: FragileState, size: CanvasSize) => {
        field.current.area = { width: size.width, height: size.height };
        drawingLive(() => drawStage(ctx, s, size, field.current));
        const cursor = controls?.cursor();
        if (cursor && !s.ended) {
          const { ox, oy, k } = fragileFit(size.width, size.height);
          fragileCursor(ctx, ox + k * cursor.x, oy + k * cursor.y);
        }
      },
    };
  }, [level, controls]);
  if (!data) return null;
  return (
    <ArcadeCanvasStage
      diagKey="fragile"
      label="Fragile. Flick globes up. Send gold ones through the ring."
      background={FRAGILE_BG}
      seed={data.seed}
      enabled
      locked={locked}
      worldW={FR_W}
      worldH={FR_H}
      fitWorld
      fillSlot
      wholeSlot
      renderAtCanvasSize
      scene={(ctx, view) => fragileScene(ctx, view, field.current.area, field.current.light)}
      sceneKey={() => `${field.current.area.width}x${field.current.area.height}${field.current.light?.t ?? ""}`}
      game={game}
      checkpoint={fragileCheckpoint}
      interval={FR_CHECKPOINT_INTERVAL}
      encodeRun={encodeFragileRun}
      liveScore={fragileScore}
      inputKind={FR_INPUT}
      sounds={fragileSounds}
      endHoldMs={(s) => (reducedMotion() ? 900 : FRAGILE_FINISH_MS[fragileOutcome(s).result])}
      pointer={controls?.pointer ?? thumbPointer(field.current, { w: FR_W, h: FR_H, input: FR_INPUT, past: 0, fit: fragileFit })}
      {...(controls && { tickInput: controls.tickInput, keys: controls.keys, cancelPointer: controls.cancel })}
      onSubmit={(answer) => onSubmit(answer)}
      onDraftAnswer={onDraftAnswer}
    />
  );
}

/* ---------------------------------- Reveal --------------------------------- */

function Reveal({ puzzle, myAnswer }: PuzzleRevealProps) {
  const data = fragileDealOf(puzzle);
  return data ? <FragileReviewPanel key={data.seed} puzzle={data} answer={myAnswer ?? ""} /> : null;
}

/** The box's signed line: "18 of 18 globes home". */
export function fragileLine(run: StoredRun): string | null {
  const { banked, globes } = run.extra;
  if (banked === 0 && run.score === 1) return "First touch earns 1 point";
  return typeof banked === "number" && typeof globes === "number" ? `${banked} of ${globes} globes home` : null;
}

function achieved(puzzle: PuzzleData, answer: string): Achieved | null {
  const data = fragileDealOf(puzzle);
  if (!data) return null;
  const r = replayFragileRun(data.seed, answer, data.level);
  return count(r.banked, r.globes, "globes home", { one: "globe home" });
}

export const fragilePuzzle: PuzzleDefinition = {
  key: "fragile",
  name: gameDisplayName("fragile"),
  category: "speed",
  timeLimitMs: FRAGILE_TIME_MS,
  revealMs: 6_000,
  arcadeRun: true,
  // Practice deals on the server (arcade.server.ts); this stands in where no deal has come.
  generate: () => ({ type: "fragile", seed: 7, fragileRev: 1, fragileInputRev: 1 }),
  check: () => false,
  revealHeading: "Your run",
  IntroExample,
  Stage,
  Reveal,
  achieved,
  roundEnd: arcadeRoundEnd<FragileState>({ outcome: fragileOutcome, finishMs: FRAGILE_FINISH_MS, Box: FragileBox, line: fragileLine }),
};
