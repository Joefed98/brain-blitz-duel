/**
 * Rummy Rush's stage, reveal and intro example (Dec 2026, rummyRev 1), the first half: written, unregistered. Nothing
 * imports this file until the second half adds Rummy Rush to the registry (see the PR body's list). It reads the stored
 * deal through the type guard `rummyDealOfPuzzle`, so it needs no change to the PuzzleData union to compile, and the
 * exports are shaped for PuzzleDefinition (`rummyPuzzleParts`: everything but key, category and generate).
 *
 * The stage is the shared ArcadeCanvasStage: a tap on the stock or the discard pile draws, a tap on a hand card
 * discards it. The phone records the move log on the sim tick it applied; the server replays it on the stored seed and
 * level and keeps its own score.
 */
import { useMemo, useRef } from "react";

import {
  RUMMY_CHECKPOINT_INTERVAL,
  RUMMY_FROM_DISCARD,
  RUMMY_FROM_STOCK,
  RUMMY_HAND,
  RUMMY_INPUT_DISCARD,
  RUMMY_INPUT_DRAW,
  rummyCheckpoint,
  rummyGameAt,
  rummyScoreLines,
  type RummyState,
} from "@/lib/arcade/cards/rummy";
import { RUMMY_BG, RUMMY_WORLD_H, RUMMY_WORLD_W, drawRummy, rummyArtGame, rummyHit, rummyNewView, type RummyHit } from "@/lib/arcade/cards/rummy.renderer";
import { rummyLevelOf } from "@/lib/arcade/cards/rummyLevels";
import { cardsFill } from "@/lib/arcade/cards/cardsFill.renderer";
import { encodeRummyRunAt, replayRummyRun, rummyDealOfPuzzle, rummyTimeLimitMs } from "@/lib/duel/rummy";
import type { PuzzleInstructions } from "@/lib/duel/instructions";
import { ArcadeCanvasStage, type PointerPayload } from "@/components/puzzles/ArcadeCanvasStage";
import { CardStill } from "@/components/puzzles/CardStill";
import { RevealNumbers } from "@/components/puzzles/SpeedRevealKit";
import type { PuzzleRevealProps, PuzzleStageProps } from "./types";

export const RUMMY_NAME = "Rummy Rush";

function sameHit(a: RummyHit, b: RummyHit): boolean {
  if (!a || !b) return false;
  if (a.kind === "card" && b.kind === "card") return a.card === b.card;
  return a.kind === b.kind;
}

function RummyStage({ puzzle, locked, onSubmit, onDraftAnswer }: PuzzleStageProps) {
  const deal = rummyDealOfPuzzle(puzzle);
  const level = deal?.level ?? null;
  const view = useMemo(() => rummyNewView(), []);
  const latest = useRef<RummyState | null>(null);
  const game = useMemo(() => {
    const art = rummyArtGame(level, view);
    return { ...art, draw: (ctx: CanvasRenderingContext2D, state: RummyState, size: { width: number; height: number }) => { latest.current = state; art.draw(ctx, state, size); } };
  }, [level, view]);
  const encodeRun = useMemo(() => encodeRummyRunAt(level), [level]);

  const pointer = (kind: "down" | "move" | "up", x: number, y: number): PointerPayload | null => {
    const state = latest.current;
    if (!state) return null;
    const hit = rummyHit(state, x, y);
    if (kind === "down") {
      view.pressed = hit;
      return null;
    }
    if (kind === "move") {
      if (!sameHit(view.pressed, hit)) view.pressed = null;
      return null;
    }
    const held = view.pressed;
    view.pressed = null;
    if (!held || !sameHit(held, hit)) return null;
    if (held.kind === "stock") return { k: RUMMY_INPUT_DRAW, a: RUMMY_FROM_STOCK, b: 0, c: 0 };
    if (held.kind === "discard") return { k: RUMMY_INPUT_DRAW, a: RUMMY_FROM_DISCARD, b: 0, c: 0 };
    return { k: RUMMY_INPUT_DISCARD, a: held.card, b: 0, c: 0 };
  };

  return (
    <ArcadeCanvasStage
      diagKey="rummy"
      label={`${RUMMY_NAME}: tap the stock or the discard pile to draw, then tap a card in your hand to discard it`}
      background={RUMMY_BG}
      fitWorld
      scene={cardsFill}
      seed={deal?.seed ?? 0}
      enabled={deal !== null}
      locked={locked}
      worldW={RUMMY_WORLD_W}
      worldH={RUMMY_WORLD_H}
      game={game}
      checkpoint={rummyCheckpoint}
      interval={RUMMY_CHECKPOINT_INTERVAL}
      encodeRun={encodeRun}
      discrete
      inputKind={RUMMY_INPUT_DRAW}
      pointer={pointer}
      keys={(kind, key, send) => {
        if (key === "s" || key === "S") {
          if (kind === "down") send({ k: RUMMY_INPUT_DRAW, a: RUMMY_FROM_STOCK, b: 0, c: 0 });
          return true;
        }
        if (key === "d" || key === "D") {
          if (kind === "down") send({ k: RUMMY_INPUT_DRAW, a: RUMMY_FROM_DISCARD, b: 0, c: 0 });
          return true;
        }
        return false;
      }}
      onSubmit={(answer) => onSubmit(answer)}
      onDraftAnswer={onDraftAnswer}
    />
  );
}

/** A fixed example for the round intro: the first bank deal's opening table, drawn by the game's own renderer. */
function RummyIntroExample() {
  return (
    <CardStill
      width={RUMMY_WORLD_W}
      height={RUMMY_WORLD_H}
      draw={(ctx, size) => drawRummy(ctx, rummyGameAt(null).init(0), size)}
      caption="Draw a card, discard a card; go out when all seven sit in sets and runs."
    />
  );
}

/** The reveal's one line. */
export function rummyLine(r: { out: boolean; turns: number; finishSeconds: number; melded: number }): string {
  return r.out ? `Out in ${r.turns} turn${r.turns === 1 ? "" : "s"}, ${r.finishSeconds.toFixed(1)} s` : `${r.melded} of ${RUMMY_HAND} in melds`;
}

function RummyReveal({ puzzle: stored, myAnswer }: PuzzleRevealProps) {
  const deal = rummyDealOfPuzzle(stored);
  if (!deal) return null;
  const run = replayRummyRun(deal.seed, myAnswer ?? "", deal.rummyRev, deal.level);
  return (
    <div className="flex min-h-0 w-full flex-1 flex-col items-center justify-start gap-3 overflow-y-auto" data-rummy-reveal="">
      <RevealNumbers
        testId="rummy"
        items={[
          { id: "melded", label: "Melded", value: `${run.melded} of ${RUMMY_HAND}`, tone: run.out ? "gold" : "good" },
          { id: "turns", label: "Turns", value: run.turns },
          { id: "time", label: run.out ? "Out in" : "Ended", value: `${(run.out ? run.finishSeconds : run.endedSeconds).toFixed(1)} s` },
          { id: "pile", label: "From the discard", value: run.pileDraws },
        ]}
      />
      <CardStill width={RUMMY_WORLD_W} height={RUMMY_WORLD_H} shownW={180} draw={(ctx, size) => drawRummy(ctx, run.state, size)} caption={`${rummyLine(run)} · same deal for everyone`} />
    </div>
  );
}

/**
 * Everything a PuzzleDefinition needs but key, category ("arcade", group Cards & Board) and generate
 * (`generateRummy(gameSeed(...), level)`), which the second half adds beside the registry entry.
 */
export const rummyPuzzleParts = {
  name: RUMMY_NAME,
  timeLimitMs: rummyTimeLimitMs(null),
  revealMs: 6_000,
  /** Graded from the replayed run, so check() never passes a run on its own; the score is the server's. */
  check: () => false,
  revealHeading: "Your run",
  instructions: {
    goal: "Arrange your seven cards into sets and runs, then go out.",
    how: [
      { action: "Draw:", detail: "tap the stock or the top of the discard pile." },
      { action: "Discard:", detail: "tap a card in your hand." },
      { action: "A set is three or four of a rank;", detail: "a run is three or more of a suit in order (Ace low)." },
      { action: "When all seven sit in melds,", detail: "you go out. Everyone draws the same cards." },
    ],
    score: rummyScoreLines(rummyLevelOf(null)).join(" "),
  } satisfies PuzzleInstructions,
  IntroExample: RummyIntroExample,
  Stage: RummyStage,
  Reveal: RummyReveal,
};

export { RummyStage, RummyReveal, RummyIntroExample };
