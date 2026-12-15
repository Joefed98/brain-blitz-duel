import { useMemo, useRef } from "react";
import { CARDS_CLEAR_HOLD_MS } from "@/lib/arcade/cards/cardsFx.renderer";

import { gameDisplayName } from "@/lib/duel/gameNames";
import { FC_CHECKPOINT_INTERVAL, FC_INPUT_MOVE, FC_INPUT_RESET, FC_INPUT_TAP, FC_REV, fcCardsFor, fcCheckpoint, type FcState } from "@/lib/arcade/cards/freecell";
import { confirmHit } from "@/lib/arcade/cards/cardButtons.renderer";
import {
  drawFreecell, fcButtonHit, fcCardBox, fcDropPile, fcHit, fcNewView, FC_BG, FC_WORLD_H, FC_WORLD_W, freecellArtGame,
} from "@/lib/arcade/cards/freecell.renderer";
import { tableFill } from "@/lib/arcade/cards/cardsFill.renderer";
import { encodeFreecellRun, replayFreecellRun } from "@/lib/duel/cards";
import { FREECELL_TIME_MS, type FreecellPuzzleData } from "@/lib/duel/types";
import { finishPlaqueHoldMs } from "@/lib/arcade/finishPlaque.renderer";
import { ArcadeCanvasStage, type PointerPayload } from "@/components/puzzles/ArcadeCanvasStage";
import { CardStill } from "@/components/puzzles/CardStill";
import { freecellPick, freecellSounds } from "@/lib/fx/cardSounds";
import { cardConfirmCue } from "@/lib/fx/gameSounds";

import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";
import { preloadRealArt } from "@/lib/arcade/cards/realArt.renderer";
import { levelOfPuzzle } from "@/lib/levels/levels";

// The Cards & Board overhaul's real art starts loading with the game's chunk (display only).
if (typeof window !== "undefined") preloadRealArt(["cards", "felt"]);

/** Fixed intro still: a deal on the felt (drawn by the game's own renderer). */
function IntroExample() {
  return <CardStill width={FC_WORLD_W} height={FC_WORLD_H} draw={(ctx, size) => drawFreecell(ctx, freecellArtGame(undefined, FC_REV).init(0), size)} caption="Tap a card to send it to its best spot; drag for a particular one. Undo and Reset sit under the columns." />;
}

/** Drags shorter than this many world pixels are taps. */
const TAP_SLOP = 10;

function Stage({ puzzle, locked, onSubmit, onDraftAnswer }: PuzzleStageProps) {
  const data: FreecellPuzzleData | null = puzzle.type === "freecell" ? puzzle : null;
  const view = useMemo(() => fcNewView(), []);
  const latest = useRef<FcState | null>(null);
  const start = useRef<{ x: number; y: number; pile: number; index: number; moved: boolean } | null>(null);
  const rev = data?.freecellRev ?? 1;
  const level = data ? levelOfPuzzle(data) : null;
  const game = useMemo(() => {
    const art = freecellArtGame(view, rev, level);
    return { ...art, draw: (ctx: CanvasRenderingContext2D, state: FcState, size: { width: number; height: number }) => { latest.current = state; art.draw(ctx, state, size); } };
  }, [view, rev, level]);

  const pointer = (kind: "down" | "move" | "up", x: number, y: number): PointerPayload | null => {
    const state = latest.current;
    if (!state) return null;
    // Reset's confirmation (the overhaul): while it is open a tap answers it and nothing else is touched.
    if (view.confirm) {
      const hit = confirmHit(FC_WORLD_W, FC_WORLD_H, x, y);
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
      const button = fcButtonHit(x, y, state);
      if (kind === "down" && button) {
        view.button = button;
        start.current = null;
        return null;
      }
      if (view.button) {
        if (kind === "move") return null;
        const held = view.button;
        view.button = 0;
        if (button !== held) return null;
        if (held === FC_INPUT_RESET) {
          view.confirm = true;
          cardConfirmCue();
          return null;
        }
        return { k: held, a: 0, b: 0, c: 0 };
      }
    }
    if (kind === "down") {
      const hit = fcHit(state, x, y, view.layout);
      start.current = hit ? { x, y, pile: hit.pile, index: hit.index, moved: false } : null;
      view.pressed = hit;
      return null;
    }
    const s = start.current;
    if (!s) return null;
    if (kind === "move") {
      if (!s.moved && Math.hypot(x - s.x, y - s.y) > TAP_SLOP) {
        s.moved = true;
        freecellPick();
        const box = fcCardBox(state, s.pile, s.index, view.layout);
        view.drag = { pile: s.pile, index: s.index, x, y, ox: s.x - box.x, oy: s.y - box.y };
      }
      if (view.drag) {
        view.drag.x = x;
        view.drag.y = y;
      }
      return null;
    }
    start.current = null;
    view.pressed = null;
    view.drag = null;
    // The move sent (stage 2: a refused one wobbles back from here; display only).
    view.lastTry = { pile: s.pile, index: s.index };
    if (!s.moved) return { k: FC_INPUT_TAP, a: s.pile, b: s.index, c: 0 };
    const dest = fcDropPile(state, x, y, view.layout);
    if (dest < 0 || dest === s.pile) return null;
    return { k: FC_INPUT_MOVE, a: s.pile, b: s.index, c: dest };
  };

  return (
    <ArcadeCanvasStage
      diagKey="freecell"
      label={`${gameDisplayName("freecell")}: tap a card to move it, or drag it to a pile${rev >= 2 ? "; Undo and Reset under the columns" : ""}`}
      background={FC_BG}
      fitWorld
      scene={tableFill}
      seed={data?.seed ?? 0}
      enabled={data !== null}
      locked={locked}
      worldW={FC_WORLD_W}
      worldH={FC_WORLD_H}
      game={game}
      endHoldMs={(state: FcState) => (state.ended === 1 ? CARDS_CLEAR_HOLD_MS : state.ended === 2 ? finishPlaqueHoldMs("freecell") : 0)}
      sounds={freecellSounds}
      checkpoint={fcCheckpoint}
      interval={FC_CHECKPOINT_INTERVAL}
      encodeRun={encodeFreecellRun}
      discrete
      inputKind={FC_INPUT_TAP}
      pointer={pointer}
      onSubmit={(answer) => onSubmit(answer)}
      onDraftAnswer={onDraftAnswer}
    />
  );
}

export function freecellLine(r: { home: number; finished: boolean; moves: number; par: number; finishSeconds: number }, rev?: number | null): string {
  const all = fcCardsFor(rev);
  return r.finished ? `All ${all} home in ${r.finishSeconds.toFixed(1)} s · ${r.moves} moves (par ${r.par})` : `${r.home} of ${all} cards home`;
}

function Reveal({ puzzle, myAnswer }: PuzzleRevealProps) {
  if (puzzle.type !== "freecell") return null;
  const result = replayFreecellRun(puzzle.seed, myAnswer ?? "", puzzle.freecellRev, levelOfPuzzle(puzzle));
  return (
    <div className="flex min-h-0 w-full flex-1 flex-col items-center justify-start gap-3 overflow-y-auto">
      <p className="whitespace-normal break-words text-center font-mono text-base font-bold text-foreground">{freecellLine(result, puzzle.freecellRev)}</p>
      <p className="shrink-0 text-center font-mono text-base text-muted-foreground">{result.sorted} cards in sorted runs · {result.moves} moves{result.undos + result.resets > 0 ? ` (${[result.undos ? `${result.undos} undo${result.undos === 1 ? "" : "s"}` : "", result.resets ? `${result.resets} reset${result.resets === 1 ? "" : "s"}` : ""].filter(Boolean).join(", ")})` : ""}</p>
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
  generate: () => ({ type: "freecell", seed: 0, freecellRev: FC_REV }) satisfies FreecellPuzzleData,
  check: () => false,
  revealHeading: "Your run",
  IntroExample,
  Stage,
  Reveal,
};
