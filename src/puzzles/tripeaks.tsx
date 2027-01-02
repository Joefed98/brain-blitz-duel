import { useMemo, useRef } from "react";
import { CARDS_CLEAR_HOLD_MS } from "@/lib/arcade/cards/cardsFx.renderer";

import { gameDisplayName } from "@/lib/duel/gameNames";
import { isSummitPark, summitPark, TP_CHECKPOINT_INTERVAL, TP_INPUT_PARK, TP_INPUT_TAP, TP_REV_DEALT, TP_REV_PLAN, TP_STOCK_PILE, tpCheckpoint, type TpState } from "@/lib/arcade/cards/tripeaks";
import { drawTripeaks, tpButtonHit, tpCancelPointer, tpCardPointer, tpNewView, tpParkPress, TP_BG, TP_WORLD_H, TP_WORLD_W, tripeaksArtGame } from "@/lib/arcade/cards/tripeaks.renderer";
import { tableFill } from "@/lib/arcade/cards/cardsFill.renderer";
import { withCardsLook } from "@/lib/arcade/cards/cards.renderer";
import { useGameLookRef } from "@/lib/skins/equipped";
import { encodeTripeaksRun, replayTripeaksRun } from "@/lib/duel/cards";
import { TRIPEAKS_TIME_MS, type TripeaksPuzzleData } from "@/lib/duel/types";
import { finishPlaqueHoldMs } from "@/lib/arcade/finishPlaque.renderer";
import { ArcadeCanvasStage, type PointerPayload } from "@/components/puzzles/ArcadeCanvasStage";
import { CardStill } from "@/components/puzzles/CardStill";
import { tripeaksSounds } from "@/lib/fx/cardSounds";

import { SummitBox } from "@/components/puzzles/cards/SummitBox";
import { summitBoxLine } from "@/components/puzzles/cards/boxLines";
import { SIGNED_BG, SIGNED_H, SIGNED_W } from "@/lib/arcade/cards/signedDeck.renderer";
import { signedFill } from "@/lib/arcade/cards/signedFill.renderer";
import { TP_FINISH_MS } from "@/lib/arcade/cards/tripeaksSigned.renderer";
import { summitSignedPointer } from "@/lib/arcade/cards/tripeaksSignedInput";
import { arcadeRoundEnd } from "@/lib/roundEnd/types";
import { levelOfPuzzle } from "@/lib/levels/levels";
import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";
import { preloadRealArt } from "@/lib/arcade/cards/realArt.renderer";

// The Cards & Board overhaul's real art starts loading with the game's chunk (display only).
if (typeof window !== "undefined") preloadRealArt(["cards", "felt"]);

function IntroExample() {
  return <CardStill width={SIGNED_W} height={SIGNED_H} draw={(ctx, size) => drawTripeaks(ctx, tripeaksArtGame(undefined, TP_REV_DEALT).init(0), size)} caption="Play a card one higher or lower than the discard; draw from the stock when stuck. Park one card a game." />;
}

function Stage({ puzzle, locked, onSubmit, onDraftAnswer }: PuzzleStageProps) {
  const data: TripeaksPuzzleData | null = puzzle.type === "tripeaks" ? puzzle : null;
  const view = useMemo(() => tpNewView(), []);
  const latest = useRef<TpState | null>(null);
  const rev = data?.tripeaksRev ?? 1;
  // The account's card back on the face-down cards only (13 Nov 2026, Joe; display only, src/lib/skins/equipped.ts).
  const [, lookRef] = useGameLookRef("tripeaks");
  const level = data ? levelOfPuzzle(data) : null;
  const game = useMemo(() => {
    const art = tripeaksArtGame(view, rev, level);
    return { ...art, draw: (ctx: CanvasRenderingContext2D, state: TpState, size: { width: number; height: number }) => { latest.current = state; withCardsLook(lookRef.current, () => art.draw(ctx, state, size)); } };
  }, [view, rev, level, lookRef]);

  // tripeaksRev 8 is the signed table (24 Dec 2026): it fills the play space.
  const signed = isSummitPark(rev);

  const pointer = (kind: "down" | "move" | "up", x: number, y: number): PointerPayload | null => {
    const state = latest.current;
    if (!state) return null;
    if (signed) return view.table ? summitSignedPointer(state, view, view.table, kind, x, (y * view.table.h) / SIGNED_H) : null;
    // The difficulty levels' Undo and Hint, and tripeaksRev 8's park: a press and release on the same button.
    if ((state.lv || summitPark(state)) && (view.button || kind === "down")) {
      const button = tpButtonHit(state, x, y);
      if (kind === "down" && button) {
        view.button = button;
        view.start = null;
        return null;
      }
      if (view.button) {
        if (kind === "move") return null;
        const held = view.button;
        view.button = 0;
        if (held === TP_INPUT_PARK) return button === held ? tpParkPress(state, view) : null;
        return button === held ? { k: held, a: 0, b: 0, c: 0 } : null;
      }
    }
    return tpCardPointer(state, view, kind, x, y);
  };

  return (
    <ArcadeCanvasStage
      fingers="taps"
      diagKey="tripeaks"
      label={`${gameDisplayName("tripeaks")}: tap a card one higher or lower than the discard, or the stock`}
      background={signed ? SIGNED_BG : TP_BG}
      fitWorld
      portraitFill={signed}
      renderAtCanvasSize={signed}
      scene={signed ? signedFill : tableFill}
      seed={data?.seed ?? 0}
      enabled={data !== null}
      locked={locked}
      worldW={signed ? SIGNED_W : TP_WORLD_W}
      worldH={signed ? SIGNED_H : TP_WORLD_H}
      game={game}
      endHoldMs={(state: TpState) => signed ? (state.ended === 1 ? TP_FINISH_MS.win : state.ended ? TP_FINISH_MS.loss : 0) : (state.ended === 1 ? CARDS_CLEAR_HOLD_MS : state.ended === 2 || state.ended === 3 ? finishPlaqueHoldMs("tripeaks") : 0)}
      sounds={tripeaksSounds}
      checkpoint={tpCheckpoint}
      interval={TP_CHECKPOINT_INTERVAL}
      encodeRun={encodeTripeaksRun}
      discrete
      inputKind={TP_INPUT_TAP}
      pointer={pointer}
      cancelPointer={() => tpCancelPointer(view)}
      keys={(kind, key, send) => {
        // tripeaksRev 8: P parks the next card tapped, or plays the parked one.
        if ((key === "p" || key === "P") && latest.current && summitPark(latest.current)) {
          const act = kind === "down" ? tpParkPress(latest.current, view) : null;
          if (act) send(act);
          return true;
        }
        if (key !== " " && key !== "s" && key !== "S") return false;
        if (kind === "down") send({ k: TP_INPUT_TAP, a: TP_STOCK_PILE, b: 0, c: 0 });
        return true;
      }}
      onSubmit={(answer) => onSubmit(answer)}
      onDraftAnswer={onDraftAnswer}
    />
  );
}

export function tripeaksLine(r: { cleared: number; finished: boolean; finishSeconds: number }): string {
  return r.finished ? `All 28 cleared in ${r.finishSeconds.toFixed(1)} s` : `${r.cleared} of 28 cleared`;
}

/** tripeaksRev 2's stock line: stock cards turned against the deal's par. */
export function tripeaksStockLine(r: { stockTurns: number; stockPar: number }, rev?: number): string {
  return `${r.stockTurns} stock card${r.stockTurns === 1 ? "" : "s"} turned · ${rev === TP_REV_PLAN ? "target" : "par"} ${r.stockPar}`;
}

function Reveal({ puzzle, myAnswer }: PuzzleRevealProps) {
  if (puzzle.type !== "tripeaks") return null;
  const result = replayTripeaksRun(puzzle.seed, myAnswer ?? "", puzzle.tripeaksRev, levelOfPuzzle(puzzle));
  return (
    <div className="flex min-h-0 w-full flex-1 flex-col items-center justify-start gap-3 overflow-y-auto">
      <p className="whitespace-normal break-words text-center font-mono text-base font-bold text-foreground">{tripeaksLine(result)}</p>
      <p className="shrink-0 text-center font-mono text-base text-muted-foreground">{isSummitPark(puzzle.tripeaksRev) ? `best run ${result.bestRun}${result.parked === 2 ? " · a card still parked" : ""}` : `${result.peaks} of 3 peak tops · best run ${result.bestRun}`}</p>
      {(puzzle.tripeaksRev ?? 1) >= 2 && <p className="shrink-0 text-center font-mono text-base text-muted-foreground">{tripeaksStockLine(result, puzzle.tripeaksRev)}</p>}
      <p className="shrink-0 text-center font-mono text-base text-muted-foreground">Same deal for everyone</p>
    </div>
  );
}

export const tripeaksPuzzle: PuzzleDefinition = {
  key: "tripeaks",
  name: gameDisplayName("tripeaks"),
  category: "arcade",
  timeLimitMs: TRIPEAKS_TIME_MS,
  revealMs: 6_000,
  generate: () => ({ type: "tripeaks", seed: 0, tripeaksRev: TP_REV_DEALT }) satisfies TripeaksPuzzleData,
  check: () => false,
  revealHeading: "Your run",
  IntroExample,
  Stage,
  Reveal,
  // Every card cleared, the parked one too, is the win; a run ends lost on the clock or with nothing left to do (outcomes.data.ts).
  roundEnd: arcadeRoundEnd<TpState>({
    outcome: (s) => (s.ended === 1 ? { result: "win" } : { result: "loss", cause: s.ended === 3 ? "stuck" : "clock" }),
    finishMs: TP_FINISH_MS,
    Box: SummitBox,
    line: summitBoxLine,
  }),
};
