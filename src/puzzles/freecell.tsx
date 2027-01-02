import { useMemo, useRef } from "react";
import { CARDS_CLEAR_HOLD_MS } from "@/lib/arcade/cards/cardsFx.renderer";

import { gameDisplayName } from "@/lib/duel/gameNames";
import { FC_CHECKPOINT_INTERVAL, FC_INPUT_HINT, FC_INPUT_RESET, FC_INPUT_TAP, FC_REV, FC_REV_COSTS, fcCardsFor, fcCardsOf, fcCheckpoint, type FcState } from "@/lib/arcade/cards/freecell";
import { confirmHit } from "@/lib/arcade/cards/cardButtons.renderer";
import {
  drawFreecell, fcButtonHit, fcCancelPointer, fcCardPointer, fcNewView, FC_BG, FC_WORLD_H, FC_WORLD_W, freecellArtGame,
} from "@/lib/arcade/cards/freecell.renderer";
import { FC_FINISH_MS, fcSignedButtonHit } from "@/lib/arcade/cards/freecellSigned.renderer";
import { SIGNED_BG, SIGNED_H, SIGNED_W } from "@/lib/arcade/cards/signedDeck.renderer";
import { signedFill } from "@/lib/arcade/cards/signedFill.renderer";
import { tableFill } from "@/lib/arcade/cards/cardsFill.renderer";
import { encodeFreecellRun, replayFreecellRun } from "@/lib/duel/cards";
import { FREECELL_TIME_MS, type FreecellPuzzleData } from "@/lib/duel/types";
import { finishPlaqueHoldMs } from "@/lib/arcade/finishPlaque.renderer";
import { FreecellBox } from "@/components/puzzles/cards/FreecellBox";
import { freecellBoxLine } from "@/components/puzzles/cards/boxLines";
import { arcadeRoundEnd } from "@/lib/roundEnd/types";
import { ArcadeCanvasStage, type PointerPayload } from "@/components/puzzles/ArcadeCanvasStage";
import { CardStill } from "@/components/puzzles/CardStill";
import { freecellPick, freecellSounds } from "@/lib/fx/cardSounds";
import { cardConfirmCue } from "@/lib/fx/gameSounds";

import { dealPinned } from "@/lib/duel/dealEra";
import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";
import { preloadRealArt } from "@/lib/arcade/cards/realArt.renderer";
import { levelOfPuzzle } from "@/lib/levels/levels";

// The Cards & Board overhaul's real art starts loading with the game's chunk (display only).
if (typeof window !== "undefined") preloadRealArt(["cards", "felt"]);

/** Fixed intro still: a deal on the felt (drawn by the game's own renderer). */
function IntroExample() {
  const signed = !dealPinned("freecellPreCosts");
  return <CardStill width={signed ? SIGNED_W : FC_WORLD_W} height={signed ? SIGNED_H : FC_WORLD_H} draw={(ctx, size) => drawFreecell(ctx, freecellArtGame(undefined, signed ? FC_REV_COSTS : FC_REV).init(0), size)} caption="Tap a card to send it to its best spot; drag for a particular one. Undo and Reset sit under the columns." />;
}

function Stage({ puzzle, locked, onSubmit, onDraftAnswer, practice }: PuzzleStageProps) {
  const data: FreecellPuzzleData | null = puzzle.type === "freecell" ? puzzle : null;
  const view = useMemo(() => fcNewView(), []);
  view.practice = practice === true;
  const latest = useRef<FcState | null>(null);
  const rev = data?.freecellRev ?? 1;
  const level = data ? levelOfPuzzle(data) : null;
  const game = useMemo(() => {
    const art = freecellArtGame(view, rev, level);
    return { ...art, draw: (ctx: CanvasRenderingContext2D, state: FcState, size: { width: number; height: number }) => { latest.current = state; art.draw(ctx, state, size); } };
  }, [view, rev, level]);

  // freecellRev 8 is the signed portrait table: it fills the play space, drawn at the canvas's own shape.
  const signed = rev === FC_REV_COSTS;

  const pointer = (kind: "down" | "move" | "up", x: number, worldY: number): PointerPayload | null => {
    const state = latest.current;
    if (!state) return null;
    const table = view.layout?.signed;
    const y = table ? (worldY * table.tableH) / SIGNED_H : worldY;
    // Reset's confirmation (the overhaul): while it is open a tap answers it and nothing else is touched.
    if (view.confirm) {
      const hit = confirmHit(table ? SIGNED_W : FC_WORLD_W, table ? table.tableH : FC_WORLD_H, x, y);
      if (kind === "down") view.confirmHeld = hit;
      else if (kind === "up") {
        const held = view.confirmHeld;
        view.confirmHeld = null;
        if (held && held === hit) {
          view.confirm = false;
          if (hit === "ok") return { k: FC_INPUT_RESET, a: 0, b: 0, c: 0 };
        }
      }
      return null;
    }
    // freecellRev 2's Undo and Reset: a press and release on the same button (Reset then asks first).
    if (state.hist && (view.button || kind === "down")) {
      const button = table ? fcSignedButtonHit(x, y, table.tableH, table.unit, view.practice) : fcButtonHit(x, y, state, view.practice);
      if (kind === "down" && button) {
        view.button = button;
        view.start = null;
        return null;
      }
      if (view.button) {
        if (kind === "move") return null;
        const held = view.button;
        view.button = 0;
        if (button !== held) return null;
        // Practice's hint (freecellRev 8) is drawn on this phone alone: nothing is sent.
        if (held === FC_INPUT_HINT && rev === FC_REV_COSTS) {
          view.hintAt = state.tick;
          return null;
        }
        if (held === FC_INPUT_RESET) {
          view.confirm = true;
          cardConfirmCue();
          return null;
        }
        return { k: held, a: 0, b: 0, c: 0 };
      }
    }
    return fcCardPointer(state, view, kind, x, y, freecellPick);
  };

  return (
    <ArcadeCanvasStage
      fingers="taps"
      diagKey="freecell"
      label={`${gameDisplayName("freecell")}: tap a card to move it, or drag it to a pile${rev >= 2 ? "; Undo and Reset under the columns" : ""}`}
      background={signed ? SIGNED_BG : FC_BG}
      fitWorld
      portraitFill={signed}
      renderAtCanvasSize={signed}
      scene={signed ? signedFill : tableFill}
      seed={data?.seed ?? 0}
      enabled={data !== null}
      locked={locked}
      worldW={signed ? SIGNED_W : FC_WORLD_W}
      worldH={signed ? SIGNED_H : FC_WORLD_H}
      game={game}
      endHoldMs={(state: FcState) => signed ? (state.ended === 1 ? FC_FINISH_MS.win : FC_FINISH_MS.loss) : (state.ended === 1 ? CARDS_CLEAR_HOLD_MS : state.ended === 2 ? finishPlaqueHoldMs("freecell") : 0)}
      sounds={freecellSounds}
      checkpoint={fcCheckpoint}
      interval={FC_CHECKPOINT_INTERVAL}
      encodeRun={encodeFreecellRun}
      discrete
      inputKind={FC_INPUT_TAP}
      pointer={pointer}
      cancelPointer={() => fcCancelPointer(view)}
      onSubmit={(answer) => onSubmit(answer)}
      onDraftAnswer={onDraftAnswer}
    />
  );
}

export function freecellLine(r: { home: number; finished: boolean; moves: number; par: number; finishSeconds: number; state?: FcState }, rev?: number | null): string {
  const all = rev === FC_REV_COSTS && r.state ? fcCardsOf(r.state) : fcCardsFor(rev);
  return r.finished ? `All ${all} home in ${r.finishSeconds.toFixed(1)} s · ${r.moves} moves (par ${r.par})` : `${r.home} of ${all} cards home`;
}

function Reveal({ puzzle, myAnswer }: PuzzleRevealProps) {
  if (puzzle.type !== "freecell") return null;
  const result = replayFreecellRun(puzzle.seed, myAnswer ?? "", puzzle.freecellRev, levelOfPuzzle(puzzle));
  return (
    <div className="flex min-h-0 w-full flex-1 flex-col items-center justify-start gap-3 overflow-y-auto">
      <p className="whitespace-normal break-words text-center font-mono text-base font-bold text-foreground">{freecellLine(result, puzzle.freecellRev)}</p>
      <p className="shrink-0 text-center font-mono text-base text-muted-foreground">{puzzle.freecellRev === FC_REV_COSTS ? "" : `${result.sorted} cards in sorted runs · `}{result.moves} moves{result.undos + result.resets > 0 ? ` (${[result.undos ? `${result.undos} undo${result.undos === 1 ? "" : "s"}` : "", result.resets ? `${result.resets} reset${result.resets === 1 ? "" : "s"}` : ""].filter(Boolean).join(", ")})` : ""}</p>
      <p className="shrink-0 text-center font-mono text-base text-muted-foreground">Same deal for everyone</p>
    </div>
  );
}

/** The deal comes from the server (a bank index); every run is replayed there for scoring. */
export const freecellPuzzle: PuzzleDefinition = {
  key: "freecell",
  name: gameDisplayName("freecell"),
  category: "arcade",
  timeLimitMs: FREECELL_TIME_MS,
  revealMs: 6_000,
  generate: () => ({ type: "freecell", seed: 0, freecellRev: FC_REV_COSTS }) satisfies FreecellPuzzleData,
  check: () => false,
  revealHeading: "Your run",
  IntroExample,
  Stage,
  Reveal,
  // Every card home is the win; the only way to lose is the clock (outcomes.data.ts).
  roundEnd: arcadeRoundEnd<FcState>({
    outcome: (s) => (s.ended === 1 ? { result: "win" } : { result: "loss", cause: "clock" }),
    finishMs: FC_FINISH_MS,
    Box: FreecellBox,
    line: freecellBoxLine,
  }),
};
