/**
 * Fragile (Speed, fragileRev 1, 27 Dec 2026): glass globes of light, kept up with one thumb. A touch flicks the globe under
 * it; every globe charges while it is in the air, faster the more are up, turns gold when full and must then be flicked
 * through the moving gold ring. Four may break on the spikes. The sim is lib/arcade/fragile.ts (fixed 60-tick steps,
 * integers); the server replays the touch log against the stored seed and keeps its own score.
 */
import { useMemo, useRef } from "react";

import { ArcadeCanvasStage } from "@/components/puzzles/ArcadeCanvasStage";
import { RunScene } from "@/components/duel/RunScene";
import { ActionStill } from "@/components/puzzles/ActionStill";
import { looksEndSeconds } from "@/components/puzzles/attention/looksEnd";
import { preloadActionArt } from "@/lib/arcade/actionArt";
import { reducedMotion } from "@/lib/arcade/art.renderer";
import type { CanvasSize } from "@/lib/arcade/engine";
import { drawingLive, finishPlaqueAge } from "@/lib/arcade/finishPlaque.renderer";
import { FR_CHECKPOINT_INTERVAL, FR_H, FR_INPUT, FR_KEEP_TICKS, FR_W, fragileCheckpoint, fragileGameFor, fragileInit, fragileScore, fragileRevOf, FRAGILE_REV_PACE2, type FragileState } from "@/lib/arcade/fragile";
import { drawFragile, FRAGILE_BG, FRAGILE_FINISH_MS, fragileFit, fragileOutcome, fragileScene } from "@/lib/arcade/fragile.renderer";
import { encodeFragileRun, FRAGILE_TIME_MS, fragileDealOf, replayFragileRun } from "@/lib/duel/fragile";
import { gameDisplayName } from "@/lib/duel/gameNames";
import type { FragilePuzzleData, PuzzleData } from "@/lib/duel/types";
import { count, type Achieved } from "@/lib/finish/achieved";
import { fragileSounds } from "@/lib/fx/gameSounds";
import { roundEndNow } from "@/lib/roundEnd/moment";
import type { StoredRun } from "@/lib/roundEnd/storedRun";
import { arcadeRoundEnd } from "@/lib/roundEnd/types";
import { FragileBox } from "./lightBoxes";
import { finishStep, thumbPointer, type ThumbField } from "./thumbField";
import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";

/* ---------------------------------- Intro ---------------------------------- */

/** A fixed still: three globes up, one gold and on its way to the ring. */
export function fragileIntroState(): FragileState {
  const s = fragileInit(7, "easy");
  const up = (id: number, x: number, y: number, f: number, gold = 0): FragileState["up"][number] => ({ id, x: x * 256, y: y * 256, vx: 0, vy: -420, f, gold, cd: 0, cracks: 0, hold: 0, str: 0, saved: 1, kept: id === 1 ? FR_KEEP_TICKS : 0 });
  return { ...s, tick: 420, next: 3, banked: 2, up: [up(0, 96, 330, 480), up(1, 226, 190, 960, 1), up(2, 300, 470, 700)] };
}

function IntroExample() {
  return <ActionStill game="fragile" width={FR_W} height={FR_H} shownW={190} caption="Flick every globe up. Send the gold ones through the ring." draw={(ctx, size) => drawFragile(ctx, fragileIntroState(), size, null, false)} />;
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
  const rev = fragileRevOf(data?.fragileRev);
  const field = useRef<ThumbField>({ area: { width: FR_W, height: FR_H }, down: false });
  const game = useMemo(() => {
    preloadActionArt("fragile");
    return {
      ...fragileGameFor(level, rev),
      draw: (ctx: CanvasRenderingContext2D, s: FragileState, size: CanvasSize) => {
        field.current.area = { width: size.width, height: size.height };
        drawingLive(() => drawStage(ctx, s, size, field.current));
      },
    };
  }, [level, rev]);
  if (!data) return null;
  return (
    <ArcadeCanvasStage
      fingers="next"
      diagKey="fragile"
      label={`${gameDisplayName("fragile")}: touch a globe to flick it up; flick the gold ones through the ring`}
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
      pointer={thumbPointer(field.current, { w: FR_W, h: FR_H, input: FR_INPUT, past: 0, fit: fragileFit })}
      onSubmit={(answer) => onSubmit(answer)}
      onDraftAnswer={onDraftAnswer}
    />
  );
}

/* ---------------------------------- Reveal --------------------------------- */

/** "14 of 18 globes home · Three up for 6.2 s · 2 broken". */
export function fragileRunWords(puzzle: FragilePuzzleData, answer: string): { home: string; rest: string } {
  const r = replayFragileRun(puzzle.seed, answer, puzzle.level, undefined, puzzle.fragileRev);
  return {
    home: `${r.banked} of ${r.globes} globes home`,
    rest: `Most up at once: ${r.most} · ${r.broken === 0 ? "None broken" : `${r.broken} broken`}`,
  };
}

function Reveal({ puzzle, myAnswer }: PuzzleRevealProps) {
  const data = fragileDealOf(puzzle);
  const words = useMemo(() => (data ? fragileRunWords(data, myAnswer ?? "") : null), [data, myAnswer]);
  if (!data || !words) return null;
  return (
    <div className="flex min-h-0 w-full flex-1 flex-col items-center gap-2" data-fragile-reveal="">
      <RunScene puzzle={data} answer={myAnswer ?? null} />
      <p className="w-full whitespace-normal break-words text-center text-sm font-semibold text-foreground">{words.home}</p>
      <p className="w-full whitespace-normal break-words text-center text-sm text-muted-foreground">{words.rest}</p>
    </div>
  );
}

/* ------------------------------- Definition -------------------------------- */

/** The box's signed line: "18 of 18 globes home". */
export function fragileLine(run: StoredRun): string | null {
  const { banked, globes } = run.extra;
  return typeof banked === "number" && typeof globes === "number" ? `${banked} of ${globes} globes home` : null;
}

function achieved(puzzle: PuzzleData, answer: string): Achieved | null {
  const data = fragileDealOf(puzzle);
  if (!data) return null;
  const r = replayFragileRun(data.seed, answer, data.level, undefined, data.fragileRev);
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
  generate: () => ({ type: "fragile", seed: 7, fragileRev: FRAGILE_REV_PACE2 }),
  check: () => false,
  revealHeading: "Your run",
  IntroExample,
  Stage,
  Reveal,
  achieved,
  roundEnd: arcadeRoundEnd<FragileState>({ outcome: fragileOutcome, finishMs: FRAGILE_FINISH_MS, Box: FragileBox, line: fragileLine }),
};
