import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { GameStage } from "@/components/duel/GameParts";
import { GameLayout, PhoneShell, RoomPanelSlot, isArcadeScreenType, standaloneRoom } from "@/components/duel/PhoneShell";
import { SteadyOrPlain } from "@/components/duel/SteadyStage";
import { checkOverride } from "@/lib/checkOverride";
import { puzzleName } from "@/lib/duel/catalogue";
import { serverNow } from "@/lib/duel/clock";
import { COUNTDOWN_PREVIEW_HELD } from "@/lib/duel/countdownPreviewHeld";
import { clearStageState } from "@/lib/duel/stageState";
import type { PuzzleData } from "@/lib/duel/types";
import { useLayoutMode } from "@/lib/layoutMode";
import { hushForDemo } from "@/lib/sound";
import type { MovesView } from "@/lib/duel/moves";

/**
 * The board behind the 3-2-1 (signed by Joe, Dec 2026; display only): during the countdown the round's own opening screen
 * shows at a tenth of its strength, exactly where it will be at GO.
 *
 * It is a PICTURE, never the game. While the intro is up the play screen is drawn once, unseen, locked, with its clock held
 * at the round's first moment, its answers and drafts going nowhere and its state under a key of its own; a moment later
 * its elements and canvases are copied into plain ones and it is taken away. So nothing in the countdown can take a tap, run
 * a clock, step a sim, draft or send, and at GO the round mounts its real play screen afresh, exactly as it did before there
 * was a preview. countdown-preview-check proves it.
 *
 * Phones only (a computer's room panel is not drawn twice), and only with the countdown's rich layer. A game whose first
 * moment is itself what the round times shows no preview (COUNTDOWN_PREVIEW_HELD).
 */

/** The play screen is drawn this long after the intro opens (its own first paint and its demo come first). */
const PREPARE_AFTER_MS = 1200;
/** Drawn this long before it is copied: its art is in and its entrance is done. */
const SETTLE_MS = 450;
/** Not ready by then (a slow phone, a chunk still loading): this countdown has no board behind it. */
const GIVE_UP_MS = 6000;

const nothing = () => undefined;
/** A word or move check that never answers: the picture asks the server nothing. */
const never = () => new Promise<never>(nothing);

/** Off under automation (the browser checks count canvases and stages) unless a check's page asks for it. */
function previewAllowed(): boolean {
  if (typeof navigator === "undefined") return false;
  return navigator.webdriver !== true || checkOverride<boolean>("__DUELZ_ALLOW_COUNTDOWN_PREVIEW__") === true;
}

/**
 * A still copy of a drawn screen: finished animations written into it as they ended, every canvas's pixels copied, nothing
 * in it running. Call it in an animation frame after the screen's own have drawn (a WebGL canvas is readable only then).
 */
export function stillOf(source: HTMLElement): HTMLElement {
  for (const a of source.getAnimations({ subtree: true })) {
    try {
      if (a.effect?.getComputedTiming().endTime === Infinity) a.pause();
      else a.finish();
      a.commitStyles();
    } catch {
      /* a pseudo-element's, or one already gone: its resting look stands */
    }
  }
  const copy = source.cloneNode(true) as HTMLElement;
  const from = source.querySelectorAll("canvas");
  copy.querySelectorAll("canvas").forEach((to, i) => {
    const canvas = from[i]!;
    if (canvas.width && canvas.height) to.getContext("2d")?.drawImage(canvas, 0, 0);
  });
  return copy;
}

export function CountdownPreview({ puzzle, round, shown }: { puzzle: PuzzleData; round: number; shown: boolean }) {
  const marker = useRef<HTMLSpanElement>(null);
  const live = useRef<HTMLDivElement>(null);
  const still = useRef<HTMLDivElement>(null);
  const phone = useLayoutMode() === "phone";
  const wanted = phone && !COUNTDOWN_PREVIEW_HELD.has(puzzle.type) && previewAllowed();
  // The intro's own background layer: inert, under everything the intro draws.
  const [host, setHost] = useState<Element | null>(null);
  const [step, setStep] = useState<"wait" | "drawing" | "done">("wait");
  // The round's first moment, as the picture sees it: when it starts being drawn (some stages read the clock themselves).
  const at = useMemo(() => serverNow(), [step]); // eslint-disable-line react-hooks/exhaustive-deps
  const key = `countdown-preview-${puzzle.type}-${round}`;

  useEffect(() => {
    if (!wanted) return;
    setHost(marker.current?.closest("[data-category]")?.querySelector(":scope > .screen-background") ?? null);
    const timer = window.setTimeout(() => setStep((s) => (s === "wait" ? "drawing" : s)), PREPARE_AFTER_MS);
    // A turned or resized screen: the picture is taken again at the new size.
    const again = () => {
      still.current?.replaceChildren();
      setStep("drawing");
    };
    window.addEventListener("resize", again);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("resize", again);
    };
  }, [wanted]);

  // The countdown came first (everyone tapped Ready at once): no more waiting.
  useEffect(() => {
    if (shown && wanted) setStep((s) => (s === "wait" ? "drawing" : s));
  }, [shown, wanted]);

  useEffect(() => {
    if (step !== "drawing" || !host) return;
    let frame = 0;
    let timer = 0;
    const started = performance.now();
    let readyAt = 0;
    hushForDemo(true);
    const look = () => {
      const node = live.current;
      const now = performance.now();
      if (!node || now - started > GIVE_UP_MS) return setStep("done");
      const ready = !node.querySelector("[data-game-loading]") && [...node.querySelectorAll("img")].every((i) => i.complete);
      if (!ready) readyAt = 0;
      else readyAt ||= now;
      if (!readyAt || now - readyAt < SETTLE_MS) {
        timer = window.setTimeout(look, 60);
        return;
      }
      // Asked for between frames, so it runs after the screen's own loops have drawn theirs.
      frame = requestAnimationFrame(() => {
        still.current?.replaceChildren(...[...node.children].map((c) => stillOf(c as HTMLElement)));
        setStep("done");
      });
    };
    timer = window.setTimeout(look, 60);
    return () => {
      hushForDemo(false);
      window.clearTimeout(timer);
      cancelAnimationFrame(frame);
      clearStageState(key);
    };
  }, [step, host, key]);

  return (
    <>
      <span ref={marker} hidden />
      {host && wanted
        ? createPortal(
            <div className="countdown-preview" data-countdown-preview={step} data-shown={shown ? "" : undefined} aria-hidden="true" inert style={standaloneRoom()}>
              <div ref={still} data-preview-still="" />
              {step === "drawing" ? (
                <div ref={live} data-preview-drawing="">
                  <RoomPanelSlot.Provider value={null}>
                    <PhoneShell constrained gameScreen play still gameType={puzzle.type}>
                      <GameLayout
                        label={`Round ${round}`}
                        title={puzzleName(puzzle.type)}
                        locked
                        held
                        beforeGame={puzzle.type === "balance" ? <div id={`balance-progress-${key}`} className="h-3 w-full shrink-0" /> : undefined}
                      >
                        <SteadyOrPlain
                          Stage={GameStage}
                          steady={isArcadeScreenType(puzzle.type)}
                          stateKey={key}
                          puzzle={puzzle}
                          phaseStartedAt={at}
                          roundNow={() => at}
                          now={at}
                          locked
                          onSubmit={nothing}
                          onDraftAnswer={nothing}
                          checkWord={never}
                          checkMoves={never as (moves: string) => Promise<MovesView | null>}
                        />
                      </GameLayout>
                    </PhoneShell>
                  </RoomPanelSlot.Provider>
                </div>
              ) : null}
            </div>,
            host,
          )
        : null}
    </>
  );
}
