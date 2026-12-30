/**
 * Bring It Down (Strategy, bringdownRev 1, 27 Dec 2026): five blocks of a city at dusk seen from straight above. A swipe on a
 * tower plants a charge and topples it that way; whatever it lands on starts to rock, and a rocking tower goes for nothing if
 * it is swiped before its ring runs out. A swipe with the lean reaches farther. Homes must stay standing. The sim is
 * lib/arcade/bringdown.ts (fixed 60-tick steps, integers); the server replays the swipes against the stored seed.
 */
import { useMemo, useRef } from "react";

import { ArcadeCanvasStage } from "@/components/puzzles/ArcadeCanvasStage";
import { ActionStill } from "@/components/puzzles/ActionStill";
import { looksEndSeconds } from "@/components/puzzles/attention/looksEnd";
import { actionGlow, preloadActionArt } from "@/lib/arcade/actionArt";
import { reducedMotion } from "@/lib/arcade/art.renderer";
import { BD_CHECKPOINT_INTERVAL, BD_H, BD_INPUT, BD_POP, BD_W, bdDir, bringdownBlock, bringdownCheckpoint, bringdownGameFor, bringdownInit, bringdownScore, bringdownRevOf, BRINGDOWN_REV_TOUCH, type BringdownState } from "@/lib/arcade/bringdown";
import { BRINGDOWN_BG, BRINGDOWN_FINISH_MS, bringdownFit, bringdownOutcome, bringdownScene, drawBringdown } from "@/lib/arcade/bringdown.renderer";
import type { CanvasSize } from "@/lib/arcade/engine";
import { drawingLive, finishPlaqueAge } from "@/lib/arcade/finishPlaque.renderer";
import { BRINGDOWN_TIME_MS, bringdownDealOf, encodeBringdownRun, replayBringdownRun } from "@/lib/duel/bringdown";
import { gameDisplayName } from "@/lib/duel/gameNames";
import type { BringdownPuzzleData, PuzzleData } from "@/lib/duel/types";
import { count, type Achieved } from "@/lib/finish/achieved";
import { bringdownSounds } from "@/lib/fx/gameSounds";
import { roundEndNow } from "@/lib/roundEnd/moment";
import type { StoredRun } from "@/lib/roundEnd/storedRun";
import { arcadeRoundEnd } from "@/lib/roundEnd/types";
import { BringdownBox } from "./lightBoxes";
import { finishStep, thumbPointer, type ThumbField } from "./thumbField";
import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";

/* ---------------------------------- Intro ---------------------------------- */

/** A fixed still: the first tower down, the next one rocking. */
export function bringdownIntroState(): BringdownState {
  const s = bringdownInit(7, "easy");
  const B = bringdownBlock(s);
  const [a, b] = [B.path[0]!, B.path[1]!];
  const from = B.towers[a]!;
  const to = B.towers[b]!;
  const u = bdDir(to.x - from.x, to.y - from.y);
  const turn = Math.round((Math.atan2(to.y - from.y, to.x - from.x) / (2 * Math.PI)) * 65536);
  const towers = s.towers.map((t, k) => (k === a ? { ...t, st: 3, at: 90, ux: u.x, uy: u.y, len: from.h } : k === b ? { ...t, st: 1, at: 100, ra: turn & 65535 } : t));
  return { ...s, tick: 118, towers, charges: 2, used: 1, down: 1, chain: 1, best: 1, pops: [{ k: BD_POP.land, t: 96, x: Math.round(from.x + (u.x * from.h) / 16384), y: Math.round(from.y + (u.y * from.h) / 16384), z: 0 }] };
}

function IntroExample() {
  return <ActionStill game="bringdown" width={BD_W} height={BD_H} shownW={190} caption="Swipe a tower to topple it into the next. Keep the chain going." draw={(ctx, size) => drawBringdown(ctx, bringdownIntroState(), size, null, false)} />;
}

/* ---------------------------------- Stage ---------------------------------- */

function drawStage(ctx: CanvasRenderingContext2D, s: BringdownState, size: CanvasSize, field: ThumbField): void {
  if (!s.ended) {
    drawBringdown(ctx, s, size);
    if (s.grab !== 1) return;
    // The finger's own spot, until its swipe is read.
    const f = bringdownFit(size.width, size.height);
    actionGlow(ctx, f.ox + s.hx * f.k, f.oy + s.hy * f.k, 42, "#ffffff", 0.35);
    return;
  }
  const outcome = bringdownOutcome(s);
  const shared = roundEndNow("bringdown");
  const still = shared ? shared.still : reducedMotion();
  const full = BRINGDOWN_FINISH_MS[outcome.result] / 1000;
  const t = still ? full : shared ? looksEndSeconds(shared, BRINGDOWN_FINISH_MS, performance.now()) : finishPlaqueAge(ctx, s.tick, "bringdown") / 1000;
  const result = (shared?.outcome ?? outcome).result;
  field.light = finishStep(result, t);
  drawBringdown(ctx, s, size, { result, t: Math.min(full, t), still });
}

function Stage({ puzzle, locked, onSubmit, onDraftAnswer }: PuzzleStageProps) {
  const data = bringdownDealOf(puzzle);
  const level = data?.level ?? "normal";
  const rev = bringdownRevOf(data?.bringdownRev);
  const field = useRef<ThumbField>({ area: { width: BD_W, height: BD_H }, down: false });
  const game = useMemo(() => {
    preloadActionArt("bringdown");
    return {
      ...bringdownGameFor(level, rev),
      draw: (ctx: CanvasRenderingContext2D, s: BringdownState, size: CanvasSize) => {
        field.current.area = { width: size.width, height: size.height };
        drawingLive(() => drawStage(ctx, s, size, field.current));
      },
    };
  }, [level, rev]);
  if (!data) return null;
  return (
    <ArcadeCanvasStage
      diagKey="bringdown"
      label={`${gameDisplayName("bringdown")}: swipe a tower to topple it that way; swipe each rocking tower on before its ring runs out`}
      background={BRINGDOWN_BG}
      seed={data.seed}
      enabled
      locked={locked}
      worldW={BD_W}
      worldH={BD_H}
      fitWorld
      fillSlot
      wholeSlot
      renderAtCanvasSize
      scene={(ctx, view) => bringdownScene(ctx, view, field.current.area, field.current.light)}
      sceneKey={() => `${field.current.area.width}x${field.current.area.height}${field.current.light?.t ?? ""}`}
      game={game}
      checkpoint={bringdownCheckpoint}
      interval={BD_CHECKPOINT_INTERVAL}
      encodeRun={encodeBringdownRun}
      liveScore={bringdownScore}
      inputKind={BD_INPUT}
      sounds={bringdownSounds}
      endHoldMs={(s) => (reducedMotion() ? 900 : BRINGDOWN_FINISH_MS[bringdownOutcome(s).result])}
      pointer={thumbPointer(field.current, { w: BD_W, h: BD_H, input: BD_INPUT, past: 0, fit: bringdownFit })}
      onSubmit={(answer) => onSubmit(answer)}
      onDraftAnswer={onDraftAnswer}
    />
  );
}

/* ---------------------------------- Reveal --------------------------------- */

export function bringdownRunWords(puzzle: BringdownPuzzleData, answer: string): { down: string; rest: string } {
  const r = replayBringdownRun(puzzle.seed, answer, puzzle.level, undefined, puzzle.bringdownRev);
  return {
    down: `${r.down} of ${r.towers} towers down`,
    rest: `Longest chain: ${r.best} · ${r.oneCharge} of 5 blocks with one charge${r.homesHit ? ` · ${r.homesHit} ${r.homesHit === 1 ? "home" : "homes"} hit` : ""}`,
  };
}

function Reveal({ puzzle, myAnswer }: PuzzleRevealProps) {
  const data = bringdownDealOf(puzzle);
  const words = useMemo(() => (data ? bringdownRunWords(data, myAnswer ?? "") : null), [data, myAnswer]);
  if (!words) return null;
  return (
    <div className="flex min-h-0 w-full flex-1 flex-col items-center gap-2" data-bringdown-reveal="">
      <p className="w-full whitespace-normal break-words text-center text-sm font-semibold text-foreground">{words.down}</p>
      <p className="w-full whitespace-normal break-words text-center text-sm text-muted-foreground">{words.rest}</p>
    </div>
  );
}

/* ------------------------------- Definition -------------------------------- */

const WORDS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"] as const;
/** The box's signed line: "43 towers, five charges"; a lost run says how many came down. */
export function bringdownLine(run: StoredRun): string | null {
  const { down, towers, charges } = run.extra;
  if (typeof down !== "number" || typeof towers !== "number" || typeof charges !== "number") return null;
  if (down < towers) return `${down} of ${towers} towers down`;
  return `${down} towers, ${WORDS[charges] ?? charges} charges`;
}

function achieved(puzzle: PuzzleData, answer: string): Achieved | null {
  const data = bringdownDealOf(puzzle);
  if (!data) return null;
  const r = replayBringdownRun(data.seed, answer, data.level, undefined, data.bringdownRev);
  return count(r.down, r.towers, "towers down", { one: "tower down" });
}

export const bringdownPuzzle: PuzzleDefinition = {
  key: "bringdown",
  name: gameDisplayName("bringdown"),
  category: "arcade",
  timeLimitMs: BRINGDOWN_TIME_MS,
  revealMs: 6_000,
  // Practice deals on the server (arcade.server.ts); this stands in where no deal has come.
  generate: () => ({ type: "bringdown", seed: 7, bringdownRev: BRINGDOWN_REV_TOUCH }),
  check: () => false,
  revealHeading: "Your run",
  IntroExample,
  Stage,
  Reveal,
  achieved,
  roundEnd: arcadeRoundEnd<BringdownState>({ outcome: bringdownOutcome, finishMs: BRINGDOWN_FINISH_MS, Box: BringdownBox, line: bringdownLine }),
};
