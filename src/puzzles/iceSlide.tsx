import { sameLockedBoard } from "./sameLockedBoard";
import { roomFor } from "@/lib/duel/longRound";
import { usePatternCounter } from "@/components/puzzles/pattern/PatternCounter";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { memo, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";

import { ArrowPad, usePrefersReducedMotion, useSwipe } from "@/components/puzzles/GridDrag";
import {
  countedSlides,
  decodeSlideMoves,
  encodeSlideMoves,
  oneSlideFromExit,
  replaySlide,
  slideBoard,
  slideDims,
  slideKeyDecision,
  slideOutcome,
  slideSearch,
  type SlideBoard,
} from "@/lib/duel/slide";
import { CostLabel } from "@/components/puzzles/CostLabel";
import { prePatternDec22Pinned, usesPatternDec22 } from "@/lib/duel/patternDec22";
import { useGameKeys } from "@/lib/desktop";
import { PATTERN_ACTION_LIMIT } from "@/lib/duel/patternTiming";
import { useShownState, useStageState } from "@/lib/duel/stageState";
import {
  SLIDE_TIME_MS,
  type SlideDir,
  type SlidePuzzleData,
} from "@/lib/duel/types";
import { playCorrect, playWrong } from "@/lib/sound";
import { puzzleReject } from "@/lib/fx/puzzleReject";
import { useInFrame } from "@/components/puzzles/batchP/LiveSummary";
import { FramePills, parPills } from "@/components/puzzles/pattern/framePills";
import { shownPar } from "@/lib/duel/parMoves";
import { usesPatternNov15 } from "@/lib/duel/patternNov15";
import { soundCue } from "@/lib/fx/patternFx";
import "@/polish-layout/polish-nov3-pattern.css";
import { IceGems } from "@/components/puzzles/depth4/IceGems";
import { popCount, replayGems } from "@/lib/duel/depth4/iceGems";
import { rightMoveFlash } from "@/lib/fx/gameToolkit";
import { useSolveMoment } from "@/lib/fx/patternFx";
import { IceArt, IceBoard as Board, IceFallingBall, IceTrail, iceSprite, useIceSlideFx, type IceBallFx } from "@/components/puzzles/pattern/iceSlideBoard";
import { iceBoardFinish, type IceFinishPoint } from "@/components/puzzles/pattern/iceSlideFx";
import { useBoardFinish } from "@/components/frame/PuzzleFrame";
import { BOARD_FINISH_REDUCED_MS, BOARD_LOSS_MS, BOARD_WIN_MS, type BoardFinishKind } from "@/lib/frame/puzzleFrame";
import { gameFx } from "@/lib/fx/kit";
import { PlayCount } from "@/components/frame/Placement";
import { clockOutcome, LookActions, LookButton, LookIcon, useFinishClock } from "@/components/puzzles/pattern/looks/lookKit";
import { SKID_FINISH_MS, SkidBoard, SkidFit } from "@/components/puzzles/pattern/looks/skidLook";
import { skidLine } from "@/components/puzzles/pattern/looks/boxLines";
import { SkidBox } from "@/components/puzzles/pattern/looks/skidBox";
import { puzzleRoundEnd } from "@/lib/roundEnd/types";
import { useRevealHosted, useRevealViews } from "@/components/duel/revealContext";
import { useRevealBoardWidth } from "@/components/puzzles/pattern/revealBoard";
import { HudPills, type HudPillItem } from "@/components/puzzles/HudPills";

import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";
import { count, type Achieved } from "@/lib/finish/achieved";
import type { PuzzleData } from "@/lib/duel/types";

/** Of this slide's new gems (`bits`), those the moving ball has reached along `path` (display only). */
function gemsPassed(gems: readonly number[], bits: number, cell: number, path: readonly number[]): number {
  const reached = path.indexOf(cell);
  let out = 0;
  gems.forEach((gem, i) => {
    if (!(bits & (1 << i))) return;
    const at = path.indexOf(gem);
    if (at >= 0 && reached >= 0 && at <= reached) out |= 1 << i;
  });
  return out;
}

/**
 * The slides still standing (display only: the skate marks and the round's finish on the board): where each started, the
 * squares it crossed and whether it ended in a hole. The same walk as replaySlide (Undo and Reset take slides back).
 */
export function standingSlides(board: SlideBoard, moves: readonly SlideDir[]): { from: number; path: number[]; fell: boolean }[] {
  let state = { cell: board.start, mask: 0 };
  const history = [state];
  const slides: { from: number; path: number[]; fell: boolean }[] = [];
  for (const dir of moves) {
    if (dir === "X") {
      if (history.length > 1) {
        history.pop();
        slides.pop();
      }
      state = history[history.length - 1]!;
      continue;
    }
    if (dir === "Y") {
      history.length = 1;
      slides.length = 0;
      state = history[0]!;
      continue;
    }
    if (state.cell === board.exit) break;
    const out = slideOutcome(board, state.cell, state.mask, dir);
    if (!out.path.length) continue;
    slides.push({ from: state.cell, path: out.path, fell: out.fell });
    state = { cell: out.cell, mask: out.mask };
    history.push(state);
    if (state.cell === board.exit) break;
  }
  return slides;
}

/** Fixed intro example — never randomised. */
function IntroExample() {
  return (
    <div className="flex flex-col items-center gap-4">
      <p className="text-sm text-muted-foreground">
        {prePatternDec22Pinned() ? "Swipe or tap an arrow to slide the ball." : "Swipe to slide the ball."} It won’t stop until it hits something. Avoid the holes: fall
        in and you start again. A chevron turns the ball. Portals carry you across the board.
        Thin ice breaks after you cross it once.
      </p>
      <div style={{ width: 132 }}>
        <Board
          cols={4}
          cells={16}
          walls={[6, 12]}
          holes={[9]}
          arrows={[{ cell: 5, dir: "D" }]}
          portals={[[3, 10]]}
          thin={[14]}
          start={0}
          exit={15}
          ball={0}
          route={[0, 4, 5, 13, 14, 15]}
        />
      </div>
      <p className="text-xs text-muted-foreground">
        Reaching the exit in par slides earns a bonus; Undo gives a slide back. You have 90 seconds (100 on Hard and Expert).
      </p>
    </div>
  );
}

function Stage({
  puzzle,
  locked,
  onSubmit,
  onDraftAnswer,
  stateKey = "iceslide",
}: PuzzleStageProps) {
  const data = puzzle.type === "iceslide" ? puzzle : null;
  const board = useMemo(
    () => slideBoard(data ?? { walls: [], holes: [], start: 0, exit: 0 }),
    [data],
  );
  // Difficulty levels (16 Nov 2026): a level board's own size (Easy 8 × 8, Expert 11 × 13); else 12 × 12.
  const dims = slideDims(data);
  const tall = dims.rows !== dims.cols;
  const [moves, setMoves] = useStageState<SlideDir[]>(stateKey, "slideMoves", () => []);
  const fixed = data?.patternTimingRev === 1;
  const full = fixed && moves.length >= roomFor(PATTERN_ACTION_LIMIT);
  const submitted = useRef(false);
  const [flash, setFlash] = useState(false);
  const fallsSeen = useRef(0);
  const reducedMotion = usePrefersReducedMotion();
  const inFrame = useInFrame();
  const [animating, setAnimating] = useShownState(stateKey, "animating", false);
  const [visualBall, setVisualBall] = useShownState<{ cell: number; jump: boolean } | null>(stateKey, "visualBall", null);
  const slideTimers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const slidePath = useRef<number[]>([]);
  // Stage 2 (display only): the resting ball's moment, a settle as it stops or a bump against a wall; a new key plays it.
  const [ballFx, setBallFx] = useState<IceBallFx | null>(null);
  const ballFxKey = useRef(0);

  useEffect(() => () => slideTimers.current.forEach(clearTimeout), []);

  const replay = useMemo(() => replaySlide(board, moves), [board, moves]);
  // slideRev 1 (depth batch 4): ice gems. A gem lights as the moving ball reaches it; the count is the shared replay's.
  const gems = useMemo(() => (data && (data.slideRev ?? 0) >= 1 ? (data.gems ?? []) : []), [data]);
  const gemReplay = useMemo(() => replayGems(board, gems, moves), [board, gems, moves]);
  const gemsBefore = gemReplay.history[gemReplay.history.length - 2] ?? 0;
  const gemsShown = !fixed && animating && visualBall
    ? gemsBefore | gemsPassed(gems, gemReplay.mask & ~gemsBefore, visualBall.cell, slidePath.current)
    : gemReplay.mask;
  const gemsLit = useRef(0);
  useEffect(() => {
    const fresh = gemsShown & ~gemsLit.current;
    if (fresh) {
      playCorrect();
      gems.forEach((cell, i) => {
        if (fresh & (1 << i)) rightMoveFlash(document.querySelector(`[data-game-stage] [data-d4-gem="${cell}"]`));
      });
    }
    gemsLit.current = gemsShown;
  }, [gemsShown, gems]);
  const portalPairs = useMemo(() => data?.portals ?? [], [data]);
  const fx = useIceSlideFx({
    portals: board.portals,
    pairs: portalPairs,
    thin: board.thin,
    visualBall,
    animating,
    restCell: replay.cell,
    restMask: replay.mask,
  });
  const solving = useSolveMoment(replay.solved && !animating, "iceslide.solve");
  // slideRev 5 (the Pattern overhaul): Undo and Reset give the slide back, so the count is the slides still standing,
  // as the server counts them; older stamps count every slide played.
  const overhaul = usesPatternNov15(data, "iceslide");
  // slideRev 6 (22 Dec 2026): saving the thin ice; the exit gives no hint, only the way you point is shown.
  const saves = usesPatternDec22(data, "iceslide");
  const slidesShown = countedSlides(replay, overhaul);
  const par = data ? shownPar(data) : null;
  // Display and sound only: one slide from the exit with the finish still at par, the exit glows (once per resting spot).
  const nearExit =
    !saves && !animating && !replay.solved && par !== null && slidesShown + 1 <= par && oneSlideFromExit(board, replay);
  const nearKey = useRef<string | null>(null);
  // The resting spot's key: the exit's near-miss pulse (the kit's nearMiss, stage 2) plays once per new key.
  const nearSpot = nearExit ? `${replay.cell}:${replay.mask}:${slidesShown}` : null;
  useEffect(() => {
    const key = nearSpot;
    if (key && key !== nearKey.current) soundCue("iceslide.nearExit");
    nearKey.current = key;
  }, [nearSpot]);

  useEffect(() => {
    // A timeout during a slide must grade the last resting position.
    if (!fixed || !animating) onDraftAnswer?.(encodeSlideMoves(moves));
  }, [moves, onDraftAnswer, fixed, animating]);

  const marks = useMemo(() => standingSlides(board, moves), [board, moves]);
  const { counter, figureShown } = usePatternCounter(
    data
      ? {
          value: slidesShown,
          label: "Slides",
          ...(par !== null ? { of: par, unit: "par" } : {}),
          ...(par !== null && par > 0 && slidesShown > par ? { tone: "warn" as const } : {}),
        }
      : null,
  );

  // The round's finish on the board (the puzzle frame's useBoardFinish; iceSlideFx.ts iceBoardFinish): the win replays
  // the last slide into the gold exit, which flares; the loss replays the last slide dotted. Display only.
  const squareRef = useRef<HTMLDivElement>(null);
  const finishLayer = useRef<HTMLDivElement>(null);
  const movesRef = useRef(moves);
  movesRef.current = moves;
  // slideRev 6 plays the signed finish (looks/skidLook.tsx), started by the shared round end.
  const clock = useFinishClock("iceslide", SKID_FINISH_MS);
  const playFinish = (kind: BoardFinishKind, reduced: boolean): number => {
    if (saves) return 0; // its own finish is the shared round end's (`clock`)
    const ms = reduced ? BOARD_FINISH_REDUCED_MS : kind === "win" ? BOARD_WIN_MS : BOARD_LOSS_MS;
    const square = squareRef.current;
    const layer = finishLayer.current;
    const grid = square?.querySelector(".ice-board-grid");
    if (!square || !layer || !grid) return ms;
    const box = layer.getBoundingClientRect();
    const centre = (cell: number): IceFinishPoint => {
      const r = (grid.children[cell] as HTMLElement | undefined)?.getBoundingClientRect();
      return r ? { x: r.left + r.width / 2 - box.left, y: r.top + r.height / 2 - box.top } : { x: 0, y: 0 };
    };
    const first = (grid.children[0] as HTMLElement | undefined)?.getBoundingClientRect();
    const all = standingSlides(board, movesRef.current);
    const last = all[all.length - 1] ?? null;
    const restCell = replaySlide(board, movesRef.current).cell;
    // The win replays a slide only when it ends in the exit; a loss with no slide made rings the ball where it stands.
    const replayed = last && (kind === "loss" || last.path[last.path.length - 1] === board.exit) ? last : null;
    const cells = replayed ? [replayed.from, ...replayed.path] : [kind === "win" && restCell !== board.exit ? board.exit : restCell];
    square.setAttribute("data-ice-finish", kind);
    const flare = iceBoardFinish(layer, {
      kind,
      points: cells.map(centre),
      exit: centre(board.exit),
      cell: first?.width ?? 24,
      fell: Boolean(replayed?.fell),
      ms,
      reduced,
      ballSrc: iceSprite("ball"),
    });
    soundCue(kind === "win" ? "iceslide.exitFlare" : "iceslide.lastSlide");
    // The win's sparks rise from the exit as it flares (the effects kit's payoff; its sound and haptic are the frame's).
    if (flare && !reduced) setTimeout(() => gameFx("win", flare, { silent: true, noHaptic: true }), Math.round(ms * 0.5));
    return ms;
  };
  useBoardFinish({
    win: ({ reduced }) => playFinish("win", reduced),
    loss: ({ reduced }) => playFinish("loss", reduced),
  });

  // A fall flashes the board red and buzzes; the move still counts.
  useEffect(() => {
    if (replay.falls <= fallsSeen.current) {
      fallsSeen.current = replay.falls;
      return;
    }
    fallsSeen.current = replay.falls;
    setFlash(true);
    puzzleReject(undefined, false);
    playWrong();
    const timer = setTimeout(() => setFlash(false), 320);
    return () => clearTimeout(timer);
  }, [replay.falls]);

  useEffect(() => {
    if (locked || submitted.current || (!replay.solved && !full) || animating) return;
    submitted.current = true;
    if (replay.solved) playCorrect();
    onSubmit(encodeSlideMoves(moves));
  }, [replay.solved, full, moves, locked, animating, onSubmit]);

  /** The newest direction asked for while the ball was still sliding: played as it comes to rest. */
  const queued = useRef<SlideDir | null>(null);
  const slide = (dir: SlideDir) => {
    if (locked || submitted.current || replay.solved || full) return;
    if (animating || slideTimers.current.length) {
      queued.current = dir;
      return;
    }
    const outcome = slideOutcome(board, replay.cell, replay.mask, dir);
    if (!outcome.path.length) {
      // Straight into a wall or the edge: nothing moves and nothing counts; a tiny bump says so (a dull tap, and the
      // ball's art nudges 2–3 px toward the wall; the next slide is taken at once).
      soundCue("iceslide.bump");
      setBallFx({ kind: "bump", dir, key: ++ballFxKey.current });
      return;
    }
    setBallFx(null);
    slidePath.current = outcome.path;
    fx.begin(replay.cell, replay.mask, outcome);
    setVisualBall({ cell: replay.cell, jump: true });
    setAnimating(true);
    let elapsed = 20;
    let previous = replay.cell;
    for (const cell of outcome.path) {
      const jump = board.portals.get(previous) === cell;
      // Calm mode holds the starting ball until the same landing deadline.
      if (!fixed || !reducedMotion) slideTimers.current.push(setTimeout(() => setVisualBall({ cell, jump }), elapsed));
      elapsed += jump ? 32 : reducedMotion && !fixed ? 45 : 100;
      previous = cell;
    }
    const stops = !outcome.fell && outcome.cell !== board.exit;
    slideTimers.current.push(setTimeout(() => {
      // The ball comes to rest against what stopped it: a thump (sound only; a fall or the exit plays its own).
      if (stops) soundCue("iceslide.stop");
      // ...and its art settles (the kit's drop) as it comes to rest in its cell.
      if (stops) setBallFx({ kind: "settle", key: ++ballFxKey.current });
      if (fixed) setMoves((current) => [...current, dir]);
      setVisualBall(null);
      setAnimating(false);
      slideTimers.current = [];
      // A fall starts the ball again: a slide meant for where it was going is not played from there.
      if (outcome.fell) queued.current = null;
    }, elapsed));
    if (!fixed) setMoves((current) => [...current, dir]);
    // slideRev 6: a launched slide counts even if the clock runs out while the ball is still moving.
    else if (saves) onDraftAnswer?.(encodeSlideMoves([...moves, dir]));
  };

  useEffect(() => {
    const next = queued.current;
    if (animating || next === null) return;
    queued.current = null;
    slide(next);
  }, [animating]); // eslint-disable-line react-hooks/exhaustive-deps

  const swipe = useSwipe(slide, { disabled: locked || full || replay.solved });

  const undo = () => {
    setBallFx(null);
    setMoves((current) => [...current, "X"]);
  };
  const reset = () => {
    setBallFx(null);
    setMoves((current) => [...current, "Y"]);
  };

  // Desktop keys: Z or Backspace = Undo, R = Reset (the arrows and WASD slide through ArrowPad).
  useGameKeys((kind, key, event) => {
    const used = key === "z" || key === "Backspace" || key === "r";
    if (!used || kind !== "down" || event.repeat) return used;
    if (locked || full || replay.solved || animating || !moves.length) return true;
    if (key === "r") reset();
    else undo();
    return true;
  });

  useEffect(() => {
    if (!import.meta.env.DEV || !saves) return;
    // The looks build's own frames (scripts/shots/pattern-a-looks.ts): part way, one slide short, or home.
    const w = window as unknown as { __joulzLook?: (scene: string, full: { solution?: string }) => void };
    w.__joulzLook = (scene, full) => {
      submitted.current = true;
      const best = (full.solution ?? "").split("") as SlideDir[];
      setMoves(best.slice(0, scene === "solved" ? best.length : scene === "near" ? best.length - 1 : Math.ceil(best.length * 0.5)));
    };
    return () => {
      delete w.__joulzLook;
    };
  }, [saves, setMoves]);

  if (!data) return null;

  if (saves) {
    const shut = locked || full || replay.solved || animating || !moves.length;
    return (
      <div data-polish="skid" data-skid-look="dec24" data-stage-column="0" className="skid-stage">
        <PlayCount>
          <span>
            {slidesShown} {slidesShown === 1 ? "slide" : "slides"}
          </span>
          {par !== null ? <span>Par {par}</span> : null}
        </PlayCount>
        <div data-game-arena="fixed" className="skid-space" data-skid-fell={flash ? "" : undefined} {...swipe}>
          <SkidFit
            data={data}
            cols={dims.cols}
            rows={dims.rows}
            broken={fx.mask}
            fresh={fx.fresh}
            flare={fx.flare}
            fall={fx.fall}
            trail={fx.trail}
            ball={visualBall?.cell ?? replay.cell}
            jump={visualBall?.jump || reducedMotion}
            sliding={animating}
            ballFx={ballFx}
            clock={clock}
            runs={marks}
          />
        </div>
        <div className="look-pad" data-game-controls="pad">
          <ArrowPad modeSwitch={false} onPress={slide} disabled={locked || full || replay.solved} />
        </div>
        <LookActions className="skid-actions" hidden={Boolean(clock)}>
          <LookButton data-puzzle-action="" data-puzzle-icon="undo" data-skid-dock="undo" aria-label="Undo, free" disabled={shut} onClick={undo}>
            <LookIcon name="undo" size={27} />
          </LookButton>
          <LookButton data-puzzle-action="" data-puzzle-icon="reset" data-skid-dock="reset" aria-label="Reset, free" disabled={shut} onClick={reset}>
            <LookIcon name="back" size={27} />
          </LookButton>
        </LookActions>
      </div>
    );
  }

  return (
    <div
      data-stage-column="2"
      data-polish="iceslide"
      data-ice-clock={fixed ? "fixed" : undefined}
      data-ice-tall={tall ? "true" : undefined}
      data-ice-easy={dims.cols < 12 ? "true" : undefined}
      // The square's 44 px cap (Joe, 14 Dec 2026): the rink grows toward 44 px squares, never past them.
      style={{ ...(tall ? { "--ice-ar": `${dims.cols / dims.rows}` } : {}), "--ice-cap": `${dims.cols * 44 + 2 * (dims.cols - 1)}px` } as CSSProperties}
      className="flex min-h-0 flex-1 flex-col gap-2"
    >
      {counter}
      {inFrame ? null : (
        <p className="text-center font-mono text-xs uppercase tracking-widest text-muted-foreground">
          moves <span className="text-primary">{slidesShown}</span>
          {replay.falls > 0 ? ` · ${replay.falls} fall${replay.falls === 1 ? "" : "s"}` : ""}
        </p>
      )}
      <div
        data-game-arena="board" className="flex min-h-0 flex-1 items-center justify-center touch-none rounded-lg transition-colors"
        style={{
          touchAction: "none",
          outline: flash ? "2px solid var(--destructive)" : undefined,
        }}
        {...swipe}
      >
        <div ref={squareRef} className={`ice-stage-square relative${tall ? "" : " aspect-square"} h-full max-h-full w-full max-w-full`}>
          <Board
            {...(dims.cols !== 12 || dims.rows !== 12 ? { cols: dims.cols, cells: dims.cells } : {})}
            walls={data.walls}
            holes={data.holes ?? []}
            arrows={data.arrows ?? []}
            portals={data.portals ?? []}
            thin={data.thin ?? []}
            broken={fx.mask}
            fresh={fx.fresh}
            flare={solving ? -1 : fx.flare}
            start={data.start}
            exit={data.exit}
            ball={animating ? -1 : replay.cell}
            solving={solving}
            signs={saves}
            nearExit={nearExit}
            nearPulse={nearSpot}
            ballFx={ballFx}
            marks={animating && !fixed ? marks.slice(0, -1) : marks}
          >
            <IceTrail cells={fx.trail} cols={dims.cols} rows={dims.rows} fading={fx.trailFading} />
            {gems.length ? <IceGems gems={gems} collected={gemsShown} cols={dims.cols} /> : null}
            {fx.fall ? <IceFallingBall key={fx.fall.key} cell={fx.fall.cell} cols={dims.cols} rows={dims.rows} /> : null}
            <div ref={finishLayer} className="ice-finish" aria-hidden="true" />
          </Board>
          {visualBall && (
            <span
              aria-label="Ball"
              className="pointer-events-none absolute z-10 block rounded-full ice-player ice-ball"
              style={{
                // One square (2 px gaps between squares): the ball render is 90 % of it, as the resting ball.
                width: `calc((100% - ${2 * (dims.cols - 1)}px) / ${dims.cols})`,
                height: `calc((100% - ${2 * (dims.rows - 1)}px) / ${dims.rows})`,
                left: `calc((100% - ${2 * (dims.cols - 1)}px) * ${((visualBall.cell % dims.cols) + 0.5) / dims.cols} + ${(visualBall.cell % dims.cols) * 2}px)`,
                top: `calc((100% - ${2 * (dims.rows - 1)}px) * ${(Math.floor(visualBall.cell / dims.cols) + 0.5) / dims.rows} + ${Math.floor(visualBall.cell / dims.cols) * 2}px)`,
                transform: "translate(-50%, -50%)",
                transition: visualBall.jump || reducedMotion ? "none" : "left 90ms linear, top 90ms linear",
              }}
            >
              <IceArt name="ball" />
            </span>
          )}
        </div>
      </div>
      {/* Puzzle polish (3 Nov 2026): the summary as pills. On a stamp that shows its par (parMoves.ts `shownPar`),
          "Slides n" is every slide made, an undone one included (the replay's count, as the server grades it); on
          slideRev 5 (the Pattern overhaul) the slides still standing, Undo and Reset giving them back. */}
      <FramePills
        testId="iceslide"
        items={[
          // The redesign: moves against par is the frame's big figure; the pills carry it only where the slot can't show.
          ...(figureShown ? [] : par !== null ? parPills("Slides", slidesShown, par) : [{ id: "moves", label: "Moves", value: slidesShown }]),
          gems.length ? { id: "gems", label: "Gems", value: `${popCount(gemsShown)} / ${gems.length}` } : null,
          replay.falls > 0 ? { id: "falls", label: replay.falls === 1 ? "Fall" : "Falls", value: replay.falls, tone: "warn" } : null,
        ]}
      />
      <ArrowPad modeSwitch={false} onPress={slide} disabled={locked || full || replay.solved} />
      <div data-game-controls="actions" className="flex shrink-0 justify-center gap-3 px-2">
        <button
          type="button"
          disabled={locked || full || replay.solved || animating || !moves.length}
          onClick={undo}
          data-ice-dock="undo"
          className="h-11 rounded-xl border border-border px-5 font-mono text-xs uppercase tracking-widest text-muted-foreground disabled:opacity-40"
        >
          {saves ? <CostLabel word="Undo" cost="free" /> : "Undo"}
        </button>
        <button
          type="button"
          disabled={locked || full || replay.solved || animating || !moves.length}
          onClick={reset}
          data-ice-dock="reset"
          className="h-11 rounded-xl border border-border px-5 font-mono text-xs uppercase tracking-widest text-muted-foreground disabled:opacity-40"
        >
          {saves ? <CostLabel word="Reset" cost="free" /> : "Reset"}
        </button>
      </div>
    </div>
  );
}

const DIR_NAME: Record<string, string> = { U: "Up", D: "Down", L: "Left", R: "Right" };

/** A route as a strip of arrow chips (the arrow tiles' own renders), in order. */
function SlideChips({ dirs, label, view }: { dirs: readonly SlideDir[]; label: string; view: string }) {
  const shown = dirs.filter((d) => d === "U" || d === "D" || d === "L" || d === "R");
  return (
    <div className="ice-chips" data-ice-chips={view}>
      <span className="ice-chips-label">{label}</span>
      <span className="ice-chips-row" role="img" aria-label={`${label}: ${shown.map((d) => DIR_NAME[d]).join(", ") || "none"}`}>
        {shown.length ? (
          shown.map((d, i) => <IceArt key={i} name={`arrow-${d as "U" | "D" | "L" | "R"}`} className="ice-chip" />)
        ) : (
          <span className="ice-chips-none">none</span>
        )}
      </span>
    </div>
  );
}

const storedNum = (extra: Record<string, unknown> | null | undefined, key: string): number | null => {
  const v = extra?.[key];
  return typeof v === "number" && Number.isFinite(v) ? v : null;
};

/**
 * The answer reveal (the Pattern overhaul's reveal, 15 Nov 2026), every stamp: two labelled columns for the reveal's
 * Solution / Yours switch, one large board at a time. Solution: the shortest route drawn on the rink and as arrow chips.
 * Yours: the player's own final board (the ball where it stopped, the slides left standing, the ice it broke, a red ring
 * wherever it fell), the numbers behind the score from the stored grade, and the player's slides against the par
 * route as chips. Older stamps read their stored figures (every slide played) the same way.
 */
/** The reveal's two views on the template's control (G4). */
const ICE_REVEAL_VIEWS = [
  { id: "solution", label: "Solution" },
  { id: "yours", label: "Yours" },
] as const;
/** slideRev 6: also the key decision, replayed: the crossing that spends the ice the way out needs. */
const ICE_KEY_VIEWS = [ICE_REVEAL_VIEWS[0], { id: "key", label: "Key choice" }, ICE_REVEAL_VIEWS[1]] as const;

/** Stage 12's puzzle finish: what an answer achieved, in plain words (display only; src/lib/finish/achieved.ts). */
function achieved(puzzle: PuzzleData, answer: string): Achieved | null {
  if (puzzle.type !== "iceslide") return null;
  // How far along the shortest way to the exit the ball was left (the reveal's "From the exit", as a share).
  const board = slideBoard(puzzle);
  const mine = replaySlide(board, decodeSlideMoves(answer, puzzle.patternTimingRev));
  if (mine.solved) return { text: "100% of the way" };
  const from = slideSearch(board)?.min ?? 0;
  const left = slideSearch(board, { cell: mine.cell, mask: mine.mask })?.min ?? from;
  const share = from > 0 ? Math.max(0, Math.min(99, Math.floor((100 * (from - left)) / from))) : 0;
  return { text: `${share}% of the way` };
}

function Reveal({ puzzle, myAnswer, myCorrect, myMsRemaining, myExtra, onWin }: PuzzleRevealProps) {
  // Stage 2: the solve's payoff, the reveal's win moment, once (the template plays the effects kit's win; the polish
  // plan's G4, 27 Nov 2026: a callback, so the board never reaches outside its own reveal).
  const won = Boolean(myCorrect && puzzle.type === "iceslide");
  const revealRef = useRef<HTMLDivElement>(null);
  const onWinRef = useRef(onWin);
  onWinRef.current = onWin;
  useEffect(() => {
    if (won) onWinRef.current?.();
  }, [won]);
  // Solution and Yours on the template's views control (G4), one board at a time at the stage's size.
  const key = useMemo(
    () => (puzzle.type === "iceslide" && usesPatternDec22(puzzle, "iceslide") && puzzle.solution ? slideKeyDecision(slideBoard(puzzle), puzzle.solution.split("") as SlideDir[]) : null),
    [puzzle],
  );
  const view = useRevealViews(key ? ICE_KEY_VIEWS : ICE_REVEAL_VIEWS);
  // Outside the template (a replay, a bare render) there is no control: both boards are drawn, as before G4.
  const hosted = useRevealHosted();
  const boardRef = useRef<HTMLDivElement>(null);
  const fitDims = puzzle.type === "iceslide" ? slideDims(puzzle) : { cols: 1, rows: 1 };
  const fitAspect = fitDims.cols / fitDims.rows;
  const fitWidth = useRevealBoardWidth(revealRef, boardRef, { aspect: fitAspect, max: 380 * Math.min(1, fitAspect) });
  if (puzzle.type !== "iceslide") return null;
  const board = slideBoard(puzzle);
  const dims = slideDims(puzzle);
  const revealTall = dims.rows !== dims.cols;
  const best = puzzle.solution
    ? (puzzle.solution.split("") as SlideDir[])
    : (slideSearch(board)?.route ?? []);
  const bestReplay = replaySlide(board, best);
  const route = [puzzle.start, ...bestReplay.paths.flat()];
  const mine = replaySlide(board, decodeSlideMoves(myAnswer ?? "", puzzle.patternTimingRev));
  const overhaul = usesPatternNov15(puzzle, "iceslide");
  const par = puzzle.minMoves ?? best.length;
  // The figures the score was built from, as the server stored them (the phone's replay only where none was stored).
  const slides = storedNum(myExtra, "moves") ?? countedSlides(mine, overhaul);
  const falls = storedNum(myExtra, "falls") ?? mine.falls;
  const away = storedNum(myExtra, "movesFromExit");
  const seconds = myCorrect && typeof myMsRemaining === "number" ? Math.max(0, Math.floor(myMsRemaining / 1000)) : null;
  const items: Array<HudPillItem | null> = [
    { id: "you", label: "You", value: `${slides}`, tone: myCorrect ? (slides <= par ? "good" : "warn") : undefined },
    par > 0 ? { id: "par", label: "Par", value: `${par}`, tone: "gold" } : null,
    falls > 0 ? { id: "falls", label: falls === 1 ? "Fall" : "Falls", value: `${falls}`, tone: "warn" } : null,
    !myCorrect && away !== null ? { id: "away", label: "From the exit", value: `${away} slide${away === 1 ? "" : "s"}` } : null,
    seconds !== null ? { id: "time", label: "Time left", value: `${seconds} s` } : null,
  ];
  const rink = (props: { route: number[]; ball: number; broken?: number; fallen?: number[]; shown: boolean }) => (
    <div
      ref={props.shown ? boardRef : undefined}
      className="ice-reveal-board"
      data-reveal-board=""
      data-ice-tall={revealTall ? "true" : undefined}
      style={
        {
          ...(revealTall ? { "--ice-ar": `${dims.cols / dims.rows}` } : {}),
          ...(fitWidth ? { width: fitWidth } : {}),
        } as CSSProperties
      }
    >
      {usesPatternDec22(puzzle, "iceslide") ? (
        fitWidth ? <SkidBoard w={fitWidth} h={fitWidth / fitAspect} data={puzzle} cols={dims.cols} rows={dims.rows} broken={props.broken ?? 0} ball={props.ball} route={props.route} fallen={props.fallen} /> : null
      ) : (
      <Board
        {...(dims.cols !== 12 || dims.rows !== 12 ? { cols: dims.cols, cells: dims.cells } : {})}
        walls={puzzle.walls}
        holes={puzzle.holes ?? []}
        arrows={puzzle.arrows ?? []}
        portals={puzzle.portals ?? []}
        thin={puzzle.thin ?? []}
        broken={props.broken ?? 0}
        start={puzzle.start}
        exit={puzzle.exit}
        ball={props.ball}
        route={props.route}
        fallen={props.fallen}
      />
      )}
    </div>
  );

  return (
    <div ref={revealRef} className="ice-reveal flex w-full flex-col items-center gap-3">
      <div className="ice-reveal-space">
        <div className="ice-reveal-pair">
          <div hidden={hosted && view !== "solution"} className="ice-reveal-col flex flex-col items-center gap-2" data-ice-solution="">
            {rink({ route, ball: puzzle.start, shown: view === "solution" })}
            <span className={`ice-reveal-label${hosted ? " sr-only" : ""}`}>Solution</span>
            <p className="ice-reveal-caption" data-solution-caption="">
              Shortest route · {par} slide{par === 1 ? "" : "s"}
            </p>
            <SlideChips dirs={best} label="Par route" view="solution" />
          </div>
          {key ? (
            <div hidden={hosted && view !== "key"} className="ice-reveal-col flex flex-col items-center gap-2" data-ice-key="">
              {rink({ route: [key.from.cell, ...key.path], ball: key.from.cell, broken: key.mask, shown: view === "key" })}
              <span className={`ice-reveal-label${hosted ? " sr-only" : ""}`}>Key choice</span>
              <p className="ice-reveal-caption">
                Slide {key.at + 1}: {DIR_NAME[key.trap]} breaks ice the way out needs. {DIR_NAME[key.take]} saves it.
              </p>
            </div>
          ) : null}
          <div hidden={hosted && view !== "yours"} className="ice-reveal-col flex flex-col items-center gap-2" data-ice-yours="">
            {rink({ route: [puzzle.start, ...mine.standing.flat()], ball: mine.cell, broken: mine.mask, fallen: mine.fellAt, shown: view === "yours" })}
            <span className={`ice-reveal-label${hosted ? " sr-only" : ""}`}>Yours</span>
            <HudPills testId="iceslide-reveal" items={items} className="ice-reveal-pills" />
            <div className="ice-chips-pair">
              <SlideChips dirs={mine.standingDirs} label="You" view="yours" />
              <SlideChips dirs={best} label="Par" view="yours-par" />
            </div>
            {mine.fellAt.length ? (
              <p className="ice-reveal-key">
                <span className="ice-key ice-key--fell">Red ring: where you fell</span>
              </p>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}

/** The minimum and the shortest route stay server-side until the reveal. */
export const iceSlidePuzzle: PuzzleDefinition = {
  key: "iceslide",
  name: gameDisplayName("iceslide"),
  category: "pattern",
  timeLimitMs: SLIDE_TIME_MS,
  revealMs: 8_000,
  generate: () =>
    ({ type: "iceslide", walls: [], holes: [], start: 0, exit: 0 }) satisfies SlidePuzzleData,
  check: () => false,
  revealHeading: "The shortest route",
  IntroExample,
  Stage: memo(Stage, sameLockedBoard),
  Reveal,
  achieved,
  roundEnd: puzzleRoundEnd({ finishMs: SKID_FINISH_MS, outcome: clockOutcome, Box: SkidBox, line: skidLine, boxParts: ["Finish", "Speed", "Par"] }),
};
