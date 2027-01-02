import { useMemo, useRef, useState } from "react";
import { CARDS_CLEAR_HOLD_MS } from "@/lib/arcade/cards/cardsFx.renderer";

import { finishPlaqueHoldMs } from "@/lib/arcade/finishPlaque.renderer";
import { ArcadeCanvasStage, type PointerPayload } from "@/components/puzzles/ArcadeCanvasStage";
import { ArcadeControlButton } from "@/components/puzzles/ArcadeControlButton";
import { MahjongBox } from "@/components/puzzles/cards/MahjongBox";
import { mahjongFill } from "@/lib/arcade/arenaFills.renderer";
import { drawSignedTile, MAHJONG_FINISH_MS, mahjongSignedHit } from "@/lib/arcade/cards/mahjongSigned.renderer";
import { mahjongSignedKey, mahjongSignedPress } from "@/lib/arcade/cards/mahjongSignedInput";
import { drawBaize, SIGNED_BG, SIGNED_H, SIGNED_W } from "@/lib/arcade/cards/signedDeck.renderer";
import { signedFill } from "@/lib/arcade/cards/signedFill.renderer";
import { arcadeRoundEnd } from "@/lib/roundEnd/types";
import {
  mahjongCheckpoint,
  MAHJONG_BUTTON_HINT,
  MAHJONG_BUTTON_RESET,
  MAHJONG_LEVEL_RULES, mahjongLevelRulesFor,
  MAHJONG_BUTTON_SHUFFLE,
  MAHJONG_BUTTON_UNDO,
  MAHJONG_CHECKPOINT_INTERVAL,
  MAHJONG_INPUT_BUTTON,
  MAHJONG_INPUT_SHUFFLE,
  MAHJONG_INPUT_TAP,
  MAHJONG_PAIRS,
  mahjongBridged,
  mahjongBridgeLevel,
  mahjongBridgeTimes,
  mahjongCleared,
  mahjongLayoutFor,
  MAHJONG_REV_CLOCKS,
  MAHJONG_REV_UNDO,
  MAHJONG_RUN_TICKS,
  MAHJONG_SHUFFLE_COST,
  MAHJONG_WORLD_H,
  MAHJONG_WORLD_W,
  type MahjongState,
} from "@/lib/arcade/mahjong";
import { mahjongTableHit, MAHJONG_ART, mahjongArtGameFor, mahjongNewView, mahjongMovesShown, MAHJONG_HOLD_MS, mahjongPartner, paintMahjongFace, paintMahjongTable, paintMahjongTile } from "@/lib/arcade/mahjong.renderer";
import { TICKS_PER_SECOND } from "@/lib/arcade/engine";
import { encodeMahjongRun, replayMahjongRun } from "@/lib/duel/mahjong";
import { gameDisplayName } from "@/lib/duel/gameNames";
import type { MahjongPuzzleData } from "@/lib/duel/types";
import { mahjongSounds as mahjongObserver } from "@/lib/fx/cardSounds";
import { cardConfirmCue } from "@/lib/fx/gameSounds";

import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";
import { preloadRealArt } from "@/lib/arcade/cards/realArt.renderer";
import { levelOfPuzzle } from "@/lib/levels/levels";
import { dealPinned } from "@/lib/duel/dealEra";

// The Cards & Board overhaul's real art starts loading with the game's chunk (display only).
if (typeof window !== "undefined") preloadRealArt(["tiles", "mahjongTable"]);
import { canvasRatio } from "@/lib/battery";

/** Fixed intro still: two stacked tiles and a free matching pair, one of them selected. */
function IntroExample() {
  const draw = (canvas: HTMLCanvasElement | null) => {
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const ratio = canvasRatio();
    canvas.width = 180 * ratio;
    canvas.height = 120 * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    if (!dealPinned("mahjongPreBridges")) {
      // The signed table's tiles (mahjongRev 6): the picked one lit, its match in the open, the one under it in shade.
      drawBaize(ctx, 180, 120);
      for (const [x, y, face, blocked, picked] of [[14, 30, 4, 0, 1], [50, 30, 31, 1, 0], [86, 30, 15, 0, 0], [54, 22, 4, 0, 0], [128, 30, 22, 0, 0]] as const)
        drawSignedTile(ctx, face, x, y, 37, 49.5, { shade: blocked, lit: true, gold: picked, glow: picked * 0.7 });
      return;
    }
    paintMahjongTable(ctx, 180, 120, false);
    const tiles: [number, number, number][] = [
      [14, 26, 4],
      [50, 26, 31],
      [86, 26, 15],
      [56, 18, 4],
      [126, 26, 22],
    ];
    tiles.forEach(([x, y, face], i) => {
      const z = i === 3 ? 1 : 0;
      paintMahjongTile(ctx, x - z * 4, y - z * 5, 34, 46, 4);
      paintMahjongFace(ctx, face, x - z * 4, y - z * 5, 34, 46);
    });
    ctx.strokeStyle = MAHJONG_ART.gold;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(13, 25, 36, 48);
  };
  return (
    <div className="flex w-full flex-col items-center gap-2">
      <canvas ref={draw} aria-hidden="true" style={{ width: 180, height: 120, borderRadius: 10 }} />
    </div>
  );
}

/** The game's sound observer (gameSounds.ts), which also hands each drawn frame's state to the tap mapping. */
function mahjongSounds(onState: (s: MahjongState) => void) {
  return () => {
    const inner = mahjongObserver();
    return {
      frame: (state: MahjongState, running: boolean) => {
        onState(state);
        inner.frame(state, running);
      },
      stop: () => inner.stop(),
    };
  };
}

/** How far (world px) a thumb may slide on a partner and still be taking the pair. */
const MAHJONG_SLIP = 20;

function Stage({ puzzle, locked, onSubmit, onDraftAnswer }: PuzzleStageProps) {
  const data: MahjongPuzzleData | null = puzzle.type === "mahjong" ? puzzle : null;
  // The live stage's view (stage 2's effects); one game object per revision and view, so the run never restarts.
  const view = useMemo(() => mahjongNewView(), []);
  const level = data ? levelOfPuzzle(data) : null;
  // D6 (23 Nov 2026): a mahjongRev 3 level deal plays D6's levels (MAHJONG_LEVEL_RULES_V3); earlier ones the levels before.
  const bridges = mahjongBridged(data?.mahjongRev);
  const rules = level && !bridges ? mahjongLevelRulesFor(data?.mahjongRev, level) : null;
  /** The Hint button: a level's with hints; on the stamps with bridges Easy's alone, free. */
  const hintLabel = bridges ? (mahjongBridgeTimes(data!.mahjongRev!, mahjongBridgeLevel(level)).hints ? "Hint" : null) : rules && rules.hintLimit !== 0 ? (rules.hintLimit === 1 ? "Hint (one this round)" : rules.hintCost ? `Hint (−${rules.hintCost})` : "Hint") : null;
  const shuffleCost = rules ? rules.shuffleCost : MAHJONG_SHUFFLE_COST;
  const game = useMemo(() => mahjongArtGameFor(data?.mahjongRev, view, level), [data?.mahjongRev, view, level]);
  /** mahjongRev 2: Undo and Reset beside Shuffle. */
  const undo = (data?.mahjongRev ?? 1) >= MAHJONG_REV_UNDO;
  /** The board the player is looking at (the last drawn frame), so a tap picks the tile they saw on top. */
  const shown = useRef<MahjongState | null>(null);
  const sounds = useRef(mahjongSounds((s) => (shown.current = s)));
  /** Reset's confirmation (the Cards & Board overhaul): the footer asks before the board goes back to the deal. */
  const [confirming, setConfirming] = useState(false);

  const press = useRef({ x: 0, y: 0 });
  const pointer = (kind: "down" | "move" | "up", x: number, worldY: number): PointerPayload | null => {
    const state = shown.current;
    if (!state) return null;
    // The stamps with bridges are the signed table: its buttons and Reset's question are drawn on the baize (mahjongSignedInput.ts).
    const table = bridges ? view.table : undefined;
    const y = table ? (worldY * table.h) / SIGNED_H : worldY;
    const own = table && mahjongSignedPress(state, view, table, kind, x, y);
    if (own !== undefined) return own;
    const tileAt = () => (table ? mahjongSignedHit(state, x, y, table) : mahjongTableHit(state, x, y));
    const hold = view.hold;
    if (kind !== "down") {
      if (!hold) return null;
      // A press on a matching partner takes the pair when it lifts in time; held longer, or off the tile, it only previews.
      const on = tileAt() === hold.b;
      if (kind === "move") {
        // A thumb that slides a little on a small tile hasn't left it.
        if (!on && Math.hypot(x - press.current.x, y - press.current.y) > MAHJONG_SLIP) view.hold = null;
        return null;
      }
      view.hold = null;
      return (on || Math.hypot(x - press.current.x, y - press.current.y) <= MAHJONG_SLIP) && state.sel === hold.a && performance.now() - hold.at < MAHJONG_HOLD_MS ? { k: MAHJONG_INPUT_TAP, a: hold.b, b: 0, c: 0 } : null;
    }
    const slot = tileAt();
    press.current = { x, y };
    if (mahjongPartner(state, slot)) {
      view.hold = { a: state.sel, b: slot, at: performance.now() };
      return null;
    }
    return slot < 0 ? null : { k: MAHJONG_INPUT_TAP, a: slot, b: 0, c: 0 };
  };

  return (
    <div data-stage-column="2" className="flex min-h-0 w-full flex-1 flex-col gap-2">
      <ArcadeCanvasStage
        fingers="taps"
        diagKey="mahjong"
        scene={bridges ? signedFill : mahjongFill}
        label={`${gameDisplayName("mahjong")}: tap two matching free tiles`}
        background={bridges ? SIGNED_BG : MAHJONG_ART.wood}
        fitWorld
        portraitFill={bridges}
        renderAtCanvasSize={bridges}
        seed={data?.seed ?? 1}
        enabled={data !== null}
        locked={locked}
        worldW={bridges ? SIGNED_W : MAHJONG_WORLD_W}
        worldH={bridges ? SIGNED_H : MAHJONG_WORLD_H}
        game={game}
        endHoldMs={(state: MahjongState) => bridges ? (state.clearedTick > 0 ? MAHJONG_FINISH_MS.win : MAHJONG_FINISH_MS.loss) : (state.clearedTick > 0 ? CARDS_CLEAR_HOLD_MS : finishPlaqueHoldMs("mahjong"))}
        sounds={sounds.current}
        checkpoint={mahjongCheckpoint}
        interval={MAHJONG_CHECKPOINT_INTERVAL}
        encodeRun={encodeMahjongRun}
        inputKind={MAHJONG_INPUT_TAP}
        discrete
        pointer={pointer}
        {...(bridges ? { cancelPointer: () => { view.hold = null; view.button = undefined; view.confirmHeld = null; } } : {})}
        keys={(kind, key, send) => {
          // S shuffles; on rev 2, Z (or U) undoes and R resets.
          if (!bridges && (key === "s" || key === "S")) {
            if (kind === "down") send({ k: MAHJONG_INPUT_SHUFFLE, a: MAHJONG_BUTTON_SHUFFLE, b: 0, c: 0 });
            return true;
          }
          if (hintLabel && (key === "h" || key === "H")) {
            if (kind === "down") send({ k: MAHJONG_INPUT_BUTTON, a: MAHJONG_BUTTON_HINT, b: 0, c: 0 });
            return true;
          }
          if (undo && (key === "z" || key === "Z" || key === "u" || key === "U")) {
            if (kind === "down") send({ k: MAHJONG_INPUT_BUTTON, a: MAHJONG_BUTTON_UNDO, b: 0, c: 0 });
            return true;
          }
          if (bridges && mahjongSignedKey(shown.current, view, kind, key, send)) return true;
          if (undo && (key === "r" || key === "R")) {
            // R asks first, like the button; Enter then resets, Escape keeps the board.
            if (kind === "down") {
              setConfirming(true);
              cardConfirmCue();
            }
            return true;
          }
          if (confirming && (key === "Enter" || key === "Escape")) {
            if (kind === "down") {
              setConfirming(false);
              if (key === "Enter") send({ k: MAHJONG_INPUT_BUTTON, a: MAHJONG_BUTTON_RESET, b: 0, c: 0 });
            }
            return true;
          }
          return false;
        }}
        footer={bridges ? undefined : (send) =>
          confirming && undo ? (
            // Reset asks first (the overhaul): the thumb row becomes the question; Reset fires on release over it.
            <div data-home-bar-clear="8" data-game-controls="confirm-reset" role="group" aria-label="Reset to the deal?" className="flex h-[52px] shrink-0 items-center justify-end gap-2">
              <span className="mr-auto text-[14px] font-bold text-foreground">Reset to the deal?</span>
              <ArcadeControlButton
                type="button"
                aria-label="Cancel"
                disabled={locked}
                className="h-[44px] rounded-xl border-2 border-foreground/30 bg-background/40 px-3.5 text-[14px] font-bold text-foreground hover:bg-background/40 active:bg-foreground/15"
                onPressEnd={() => setConfirming(false)}
              >
                Cancel
              </ArcadeControlButton>
              <ArcadeControlButton
                type="button"
                aria-label="Reset"
                data-home-bar-fill=""
                disabled={locked}
                className="h-[52px] rounded-xl border-2 border-primary/70 bg-background/40 px-5 text-[15px] font-extrabold text-primary hover:bg-background/40 active:bg-primary/25"
                onPressEnd={(event) => {
                  if (mahjongReleaseInside(event)) send({ k: MAHJONG_INPUT_BUTTON, a: MAHJONG_BUTTON_RESET, b: 0, c: 0 });
                  setConfirming(false);
                }}
              >
                ⤺ Reset
              </ArcadeControlButton>
            </div>
          ) : (
          // The Shuffle button in the bottom corner, within thumb reach (rev 2: Undo and Reset, smaller, beside it); its row
          // ends 16 px above the bottom like every arcade control row.
          <div data-home-bar-clear="8" data-game-controls="shuffle" className="flex h-[52px] shrink-0 items-center justify-end gap-2">
            {hintLabel ? (
              <ArcadeControlButton
                type="button"
                aria-label={hintLabel}
                disabled={locked}
                data-mahjong-hint=""
                className="h-[44px] rounded-xl border-2 border-foreground/30 bg-background/40 px-3 text-[14px] font-bold text-foreground hover:bg-background/40 active:bg-foreground/15"
                onPressStart={() => send({ k: MAHJONG_INPUT_BUTTON, a: MAHJONG_BUTTON_HINT, b: 0, c: 0 })}
              >
                ✦ Hint
              </ArcadeControlButton>
            ) : null}
            {undo ? (
              <>
                <ArcadeControlButton
                  type="button"
                  aria-label={bridges ? "Undo, free" : "Undo"}
                  disabled={locked}
                  className="h-[44px] rounded-xl border-2 border-foreground/30 bg-background/40 px-3.5 text-[14px] font-bold text-foreground hover:bg-background/40 active:bg-foreground/15"
                  onPressStart={() => send({ k: MAHJONG_INPUT_BUTTON, a: MAHJONG_BUTTON_UNDO, b: 0, c: 0 })}
                >
                  {bridges ? "↶ Undo · free" : "↶ Undo"}
                </ArcadeControlButton>
                <ArcadeControlButton
                  type="button"
                  aria-label={bridges ? "Reset, free" : "Reset"}
                  disabled={locked}
                  className="h-[44px] rounded-xl border-2 border-foreground/30 bg-background/40 px-3.5 text-[14px] font-bold text-foreground hover:bg-background/40 active:bg-foreground/15"
                  // Reset asks first (the overhaul); the question's own Reset fires on release over it.
                  onPressEnd={(event) => {
                    if (mahjongReleaseInside(event)) {
                      setConfirming(true);
                      cardConfirmCue();
                    }
                  }}
                >
                  {bridges ? "⤺ Reset · free" : "⤺ Reset"}
                </ArcadeControlButton>
              </>
            ) : null}
            {bridges ? null : <ArcadeControlButton
              type="button"
              data-home-bar-fill=""
              aria-label={`Shuffle (−${shuffleCost})`}
              disabled={locked}
              className={`h-[52px] rounded-xl border-2 border-primary/70 bg-background/40 ${rules ? "px-3.5" : "px-5"} text-[15px] font-extrabold text-primary hover:bg-background/40 shadow-[0_0_12px_rgba(245,184,46,0.22)] active:bg-primary/25`}
              onPressStart={() => send({ k: MAHJONG_INPUT_SHUFFLE, a: MAHJONG_BUTTON_SHUFFLE, b: 0, c: 0 })}
            >
              {/* A level's row holds Hint too, so its Shuffle says the cost alone (the full words are its label). */}
              {rules ? `⟳ −${shuffleCost}` : `⟳ Shuffle −${shuffleCost}`}
            </ArcadeControlButton>}
          </div>
          )
        }
        onSubmit={(answer) => onSubmit(answer)}
        onDraftAnswer={onDraftAnswer}
      />
    </div>
  );
}

/** A pointer-up still over the button (Reset's trigger); a cancel, a lost capture or a release off it is not a press. */
export function mahjongReleaseInside(event: { type: string; clientX: number; clientY: number; currentTarget: { getBoundingClientRect(): { left: number; right: number; top: number; bottom: number } } }): boolean {
  if (event.type !== "pointerup") return false;
  const r = event.currentTarget.getBoundingClientRect();
  return event.clientX >= r.left && event.clientX <= r.right && event.clientY >= r.top && event.clientY <= r.bottom;
}

export function mahjongLine(r: { pairs: number; shuffles: number; cleared: boolean; clearedSeconds: number; state?: { face: readonly number[]; rev?: number } }): string {
  const head = `${r.pairs} of ${r.state ? r.state.face.length / 2 : MAHJONG_PAIRS} pairs`;
  if (mahjongBridged(r.state?.rev)) return r.cleared ? `${head} · cleared in ${r.clearedSeconds.toFixed(1)}s` : head;
  const shuffles = r.shuffles === 0 ? "no shuffle" : `${r.shuffles} ${r.shuffles === 1 ? "shuffle" : "shuffles"}`;
  return r.cleared ? `${head} · cleared in ${r.clearedSeconds.toFixed(1)}s · ${shuffles}` : `${head} · ${shuffles}`;
}

function Reveal({ puzzle, myAnswer }: PuzzleRevealProps) {
  if (puzzle.type !== "mahjong") return null;
  const result = replayMahjongRun(puzzle.seed, myAnswer ?? "", puzzle.mahjongRev, levelOfPuzzle(puzzle));
  return (
    <div className="flex min-h-0 w-full flex-1 flex-col items-center justify-start gap-3 overflow-y-auto">
      <p className="whitespace-normal break-words text-center font-mono text-base font-bold text-foreground">{mahjongLine(result)}</p>
      <p className="shrink-0 text-center font-mono text-base text-muted-foreground">Same stack for everyone · {mahjongMovesShown(result.state.face, result.state.rev, mahjongLayoutFor(result.state))} moves left</p>
    </div>
  );
}

/** The faces are dealt in the sim from the stored seed; every run is replayed on the server for scoring. */
export const mahjongPuzzle: PuzzleDefinition = {
  key: "mahjong",
  name: gameDisplayName("mahjong"),
  category: "arcade",
  timeLimitMs: (MAHJONG_RUN_TICKS / TICKS_PER_SECOND) * 1000 + 3000,
  revealMs: 6_000,
  generate: () => ({ type: "mahjong", seed: 1, mahjongRev: MAHJONG_REV_CLOCKS }) satisfies MahjongPuzzleData,
  check: () => false,
  revealHeading: "Your run",
  IntroExample,
  Stage,
  Reveal,
  // Every pair cleared is the win; the only way to lose is the clock (outcomes.data.ts).
  roundEnd: arcadeRoundEnd<MahjongState>({
    outcome: (s) => (mahjongCleared(s) ? { result: "win" } : { result: "loss", cause: "clock" }),
    finishMs: MAHJONG_FINISH_MS,
    Box: MahjongBox,
  }),
};
