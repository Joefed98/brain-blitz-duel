import { useLogicCounter } from "./useLogicCounter";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";

import {
  TOWER_MOVE_MAX,
  decodeTowerMoves,
  encodeTowerMoves,
  replayTower,
  towerCanMove,
  towerPegsFrom,
  type TowerMove,
  type TowerPegs,
} from "@/lib/duel/tower";
import { useGameKeys } from "@/lib/desktop";
import { useStageState } from "@/lib/duel/stageState";
import { towerPegCount } from "@/lib/duel/tower";
import { TOWER_DISCS, TOWER_PEGS, TOWER_TIME_MS, type TowerPuzzleData } from "@/lib/duel/types";
import { playCorrect, playWrong } from "@/lib/sound";

import { soundCue, useSolveFx } from "./logicFx";
import { animateArc } from "./logicMotion";
import { gameFx } from "@/lib/fx/kit";
import { MovePicture, MoveStrip, RevealFacts } from "./logicReveal";
import { useBoardFinish } from "@/components/frame/PuzzleFrame";
import { BOARD_FINISH_REDUCED_MS } from "@/lib/frame/puzzleFrame";
import { towerScatter, towerScatterDealt } from "@/lib/duel/towerScatter";
import { scatterCode, scatterFramePeg, scatterRoute } from "@/lib/duel/towerScatterSolve";
import "@/polish-logic/tower-redesign.css";
import { LiveSummary, SummaryItem, useInFrame } from "@/components/puzzles/batchP/LiveSummary";
import { ParMeter } from "@/components/puzzles/depth/ParMeter";
import { usesDepth } from "@/lib/duel/logicDepth";
import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";
import { usesTowerAgreed } from "@/lib/duel/agreed/tower";
import { count, type Achieved } from "@/lib/finish/achieved";
import type { PuzzleData } from "@/lib/duel/types";

/** Graduated by size, smallest (light yellow) to largest (sky blue); equal sizes share a colour. */
const HANOI_SHADES = 9;

function discShade(size: number, discs = TOWER_DISCS): number {
  const step = discs <= 1 ? 1 : Math.round(((size - 1) * (HANOI_SHADES - 1)) / (discs - 1)) + 1;
  return Math.max(1, Math.min(HANOI_SHADES, step));
}

function discColour(size: number, discs = TOWER_DISCS): string {
  return `var(--hanoi-${discShade(size, discs)})`;
}

/** Three or four wooden posts; the target post stands on a gold plate. */
export function Pegs({
  pegs,
  discs,
  targetPeg,
  lifted,
  shake,
  onPeg,
  compact,
  discHeight,
  dropped,
  finish,
}: {
  /** The board's own finish (the redesign, 14 Dec 2026): "win" turns the tower on gold gold in a ripple; "loss" dims every
   *  ring off gold (the banner over the board says how many are still off it). */
  finish?: "win" | "loss" | null | undefined;
  pegs: TowerPegs;
  discs: number;
  targetPeg: number;
  lifted?: number | null;
  shake?: number | null;
  onPeg?: ((peg: number) => void) | undefined;
  compact?: boolean;
  /** CSS length for one ring's thickness (live and reveal boards size it from their box). */
  discHeight?: string;
  /** The post whose top ring just landed (it settles with a small bounce); `glint`: it landed on the gold post in order. */
  dropped?: { peg: number; key: number; glint?: boolean } | null | undefined;
}) {
  const liftedDisc =
    lifted === null || lifted === undefined ? null : (pegs[lifted]?.at(-1) ?? null);
  const ringH = discHeight ?? (compact ? "5px" : "10px");
  // Keep the smallest ring visibly broader than its depth. Lifted rings and slots
  // share the stack's taper so a landing never changes width.
  const ringWidth = (size: number) => `${(compact ? 30 : 51) + (size / discs) * (compact ? 65 : 47)}%`;
  const gap = compact ? "2px" : onPeg
    ? `clamp(4px, calc((100cqh - 58px) / ${discs + 1} - var(--hanoi-ring)), 11px)`
    : "4px";
  // The redesign's live board (not the reveal's small one): the landing slot of the lifted ring on every post that
  // takes it.
  const live = !compact && Boolean(onPeg);

  return (
    <div
      className={`logic-hanoi flex h-full w-full items-end justify-center ${compact ? "gap-1.5" : "gap-3 px-2"}`}
      data-tower-finish={finish ?? undefined}
      style={{ "--hanoi-ring": ringH, "--hanoi-gap": gap } as CSSProperties}
    >
      {/* One wooden plank under every post (the redesign; display only, behind the posts' buttons). */}
      {live ? <span aria-hidden="true" className="tower-plank" /> : null}
      {Array.from({ length: Math.max(3, pegs.length) }, (_, peg) => {
        const stack = pegs[peg] ?? [];
        const isLifted = lifted === peg;
        const target = peg === targetPeg;
        // The lifted ring may land here: its slot is outlined on top of the stack.
        const slot = live && lifted !== null && lifted !== undefined && liftedDisc !== null && !isLifted && towerCanMove(pegs, lifted, peg);
        return (
          <button
            key={peg}
            type="button"
            disabled={!onPeg}
            onClick={() => onPeg?.(peg)}
            aria-label={`Post ${peg + 1}`}
            className={`relative flex h-full flex-1 flex-col items-center justify-end ${target ? "logic-hanoi-target" : ""}`}
            data-tower-post={peg}
          >
            {live && target ? <span aria-hidden="true" className="tower-gold-light" /> : null}
            {/* The lifted ring hovers above its post. */}
            <div
              className="relative flex w-full flex-col items-center justify-end"
              style={{ height: `calc(${discs + 1} * (var(--hanoi-ring) + var(--hanoi-gap)) + ${compact ? 8 : 16}px)`, minHeight: live ? "min(78cqh, 510px)" : 0, maxHeight: "100%" }}
            >
              {/* The post spans this fixed box below the lift row, so an empty post stands as tall as the others (it
                  used to take its height from the empty stack column and showed as a short stub in the reveal). */}
              <div aria-hidden="true" data-hanoi-post="" className="logic-hanoi-post absolute bottom-0 rounded-t-full" style={{ top: `calc(var(--hanoi-ring) + ${compact ? 6 : 12}px)`, height: "auto" }} />
              {/* The goal: a small gold star over the gold post's tip. */}
              {live && target ? (
                <span aria-hidden="true" className="tower-gold-star" style={{ top: `calc(var(--hanoi-ring) + 12px)` }}>
                  <svg viewBox="0 0 20 20" width="16" height="16"><path d="M10 1.5l2.5 5.4 5.9.7-4.4 4 1.2 5.8L10 14.5l-5.2 2.9 1.2-5.8-4.4-4 5.9-.7z" /></svg>
                </span>
              ) : null}
              <div className="flex w-full shrink-0 items-center justify-center" style={{ height: `calc(var(--hanoi-ring) + ${compact ? 6 : 12}px)` }}>
                {isLifted && liftedDisc !== null && (
                  <div
                    className="hanoi-disc hanoi-lifted logic-hanoi-ring logic-hanoi-hover"
                    data-shade={discShade(liftedDisc, discs)}
                    style={{
                      height: "var(--hanoi-ring)",
                      width: ringWidth(liftedDisc),
                      backgroundColor: discColour(liftedDisc, discs),
                    }}
                  />
                )}
              </div>

              <div className="relative flex min-h-0 w-full flex-1 flex-col items-center justify-end" style={{ gap: "var(--hanoi-gap)" }}>
                {slot ? (
                  <div
                    aria-hidden="true"
                    className="tower-slot shrink-0"
                    data-tower-slot={peg}
                    style={{ height: "var(--hanoi-ring)", width: ringWidth(liftedDisc!) }}
                  />
                ) : null}
                {target && <span aria-hidden="true" className="logic-hanoi-sparkle" style={{ bottom: `calc(${stack.length} * (var(--hanoi-ring) + var(--hanoi-gap)))` }}><i /><i /><i /></span>}
                {/* The stack is bottom-to-top from index 0, so the column is drawn
                    in reverse: the smallest disc is the topmost element. */}
                {[...stack].reverse().map((size, index) => {
                  const hide = isLifted && index === 0;
                  const landed = dropped?.peg === peg && index === 0;
                  return (
                    <div
                      key={landed ? `${size}-${dropped?.key}` : size}
                      className={`hanoi-disc logic-hanoi-ring relative z-10 shrink-0 ${shake === peg ? "animate-shake" : ""} ${landed ? "logic-hanoi-drop" : ""} ${landed && dropped?.glint ? "logic-hanoi-glint" : ""}`}
                      data-shade={discShade(size, discs)}
                      data-ring={size}
                      data-tower-home={target ? "" : undefined}
                      style={{
                        height: "var(--hanoi-ring)",
                        width: ringWidth(size),
                        backgroundColor: discColour(size, discs),
                        opacity: hide ? 0.25 : undefined,
                        "--logic-i": stack.length - 1 - index,
                      } as CSSProperties}
                    />
                  );
                })}
              </div>
            </div>
            <div className={`logic-hanoi-base mt-1 w-full shrink-0 ${target ? "logic-hanoi-base-gold" : ""}`} style={{ height: compact ? 7 : 12 }} />
          </button>
        );
      })}
    </div>
  );
}

/** Fixed intro example — never randomised. */
function IntroExample() {
  // towerRev 2 (the scattered start): every ring on the three plain posts, none on gold.
  const scatter = towerScatterDealt();
  const pegs: TowerPegs = scatter ? [[9, 6, 3], [8, 5, 2], [7, 4, 1], []] : [[9, 8, 6], [7, 4, 2], [5, 3], [1]];
  return (
    <div className="flex flex-col items-center gap-4">
      <p className="text-sm text-muted-foreground">
        Move every ring to the gold-based post, one at a time. Never put a bigger ring on a smaller one.
      </p>
      <div style={{ width: 190, height: 96 }}>
        <Pegs pegs={pegs} discs={9} targetPeg={3} compact />
      </div>
      <p className="text-xs text-muted-foreground">
        {scatter
          ? "Nine rings start scattered on 4 posts, none on gold. Par is the fewest moves; meet it for a bonus. You have 90 seconds."
          : "Nine rings on 3 or 4 posts – the line below says which. Fewest moves earn a bonus. You have 90 seconds."}
      </p>
    </div>
  );
}

/** The board's own finishes (the redesign, 14 Dec 2026): how long each runs before the shared tally and the reveal. */
export const TOWER_WIN_MS = 1_300;
export const TOWER_LOSS_MS = 1_000;

function Stage({ puzzle, locked, onSubmit, onDraftAnswer, stateKey = "tower" }: PuzzleStageProps) {
  const isTower = puzzle.type === "tower";
  const discs = isTower ? puzzle.discs : TOWER_DISCS;
  const targetPeg = isTower ? puzzle.targetPeg : TOWER_PEGS - 1;
  const start = useMemo(
    () => (isTower ? (puzzle.start ?? []) : []),
    // The stored spread never changes during a round.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [isTower],
  );
  const [moves, setMoves] = useStageState<TowerMove[]>(stateKey, "towerMoves", () => []);
  const [lifted, setLifted] = useStageState<number | null>(stateKey, "towerLifted", () => null);
  const [shake, setShake] = useStageState<number | null>(stateKey, "towerShake", () => null);
  const [dropped, setDropped] = useState<{ peg: number; key: number; glint?: boolean } | null>(null);
  // Hanoi's moves (logicMotion.ts): where the lifted ring hovered, so the landing can arc from there.
  const liftedFrom = useRef<DOMRect | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (!dropped) return;
    animateArc(stageRef.current?.querySelector<HTMLElement>(".logic-hanoi-drop") ?? null, liftedFrom.current);
    liftedFrom.current = null;
  }, [dropped]);
  const submitted = useRef(false);

  const replay = useMemo(
    () => replayTower(start, targetPeg, discs, moves),
    [start, targetPeg, discs, moves],
  );
  const historyFull = moves.length >= TOWER_MOVE_MAX;
  const canEdit = !locked && !replay.solved && moves.length > 0;
  const solving = useSolveFx("tower", isTower && replay.solved);
  const inFrame = useInFrame();
  // The loss banner's small line: how many rings are still off the gold post.
  const offGold = discs - (replay.pegs[targetPeg]?.length ?? 0);
  const par = isTower && usesDepth(puzzle) && puzzle.minMoves > 0 ? puzzle.minMoves : 0;
  const figureShown = useLogicCounter(
    `Moves ${replay.moves}${par ? ` | Par ${par}` : ""} | On gold ${replay.pegs[targetPeg]?.length ?? 0}/${discs}`,
  );
  /** The board's own finish (the redesign): "win" turns the tower on gold gold in a ripple; "loss" dims the rest. */
  const [finish, setFinish] = useState<"win" | "loss" | null>(null);
  useBoardFinish({
    win: ({ reduced }) => {
      setFinish("win");
      soundCue("tower.goldRipple");
      if (!reduced) {
        // Sparks off each ring on gold in turn, bottom to top, as the ripple passes it.
        const rings = [...(stageRef.current?.querySelectorAll<HTMLElement>("[data-tower-home]") ?? [])].reverse();
        rings.slice(0, 12).forEach((el, k) => gameFx("combo", el, { silent: true, count: 2 + (k % 3), delayMs: 90 + k * 70 }));
      }
      return reduced ? BOARD_FINISH_REDUCED_MS : TOWER_WIN_MS;
    },
    loss: ({ reduced }) => {
      setFinish("loss");
      soundCue("tower.ringsDim");
      return reduced ? BOARD_FINISH_REDUCED_MS : TOWER_LOSS_MS;
    },
  });

  // Development only (the review frames, scripts/shots/logic-redesign-shots.ts): a shortest route worked out on the phone
  // from the public half (the stored route stays on the server), put on the board without sending it.
  useEffect(() => {
    if (!import.meta.env.DEV || !isTower || !towerScatter(puzzle)) return;
    const w = window as unknown as { __duelzSolveForShots?: () => void };
    const solve = () => {
      const route = scatterRoute(scatterCode(start, targetPeg, discs), discs);
      if (!route) return;
      const real = (f: number) => [0, 1, 2, 3].find((p) => scatterFramePeg(p, targetPeg) === f)!;
      submitted.current = true;
      setLifted(null);
      setMoves(route.map((m) => ({ from: real(m.from), to: real(m.to) })));
    };
    w.__duelzSolveForShots = solve;
    return () => {
      if (w.__duelzSolveForShots === solve) delete w.__duelzSolveForShots;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isTower, start, targetPeg, discs]);

  useEffect(() => {
    onDraftAnswer?.(encodeTowerMoves(moves));
  }, [moves, onDraftAnswer]);

  useEffect(() => {
    if (locked || submitted.current || !replay.solved) return;
    submitted.current = true;
    playCorrect();
    onSubmit(encodeTowerMoves(moves));
  }, [replay.solved, moves, locked, onSubmit]);

  const reject = (peg: number) => {
    // The lifted ring bounces back up (the kit's "wrong" on the ring itself) and stays lifted; the smaller ring that
    // refused it gives a small shake too (both a short fade under reduced motion).
    gameFx("wrong", stageRef.current?.querySelector(".hanoi-lifted"), { silent: true });
    gameFx("wrong", stageRef.current?.querySelector(`[data-tower-post="${peg}"] .logic-hanoi-ring:not(.hanoi-lifted)`), { silent: true, noHaptic: true });
    playWrong();
    soundCue("tower.illegal");
  };

  const tapPeg = (peg: number) => {
    if (locked || historyFull || submitted.current || replay.solved) return;
    if (lifted === null) {
      if (!(replay.pegs[peg] ?? []).length) return;
      soundCue("tower.lift");
      setLifted(peg);
      // A small lift on the post's top ring as it rises (the kit's pickUp; its own sound is the lift above).
      gameFx("pickUp", stageRef.current?.querySelector(`[data-tower-post="${peg}"] .logic-hanoi-ring`), { silent: true });
      return;
    }
    if (lifted === peg) {
      // The lifted ring lowered back onto its own post (a light tap on the post).
      soundCue("tower.lower");
      gameFx("tap", stageRef.current?.querySelector(`[data-tower-post="${peg}"] .logic-hanoi-ring:not(.hanoi-lifted)`), { silent: true });
      setLifted(null);
      return;
    }
    if (!towerCanMove(replay.pegs, lifted, peg)) {
      // Logic overhaul 1: the ring bounces back and stays lifted, so the player can pick another post.
      reject(peg);
      return;
    }
    // The clunk is pitched by the ring's size: a big ring low, a small one high.
    const ring = replay.pegs[lifted]?.[replay.pegs[lifted]!.length - 1] ?? 1;
    soundCue("tower.drop", 1.25 - (ring / discs) * 0.45);
    liftedFrom.current = stageRef.current?.querySelector(".hanoi-lifted")?.getBoundingClientRect() ?? null;
    // On the gold post in final order (every ring below it the next size up, from the largest): it glints.
    const target = [...(replay.pegs[peg] ?? []), ring];
    const glint = peg === targetPeg && target.every((size, i) => size === discs - i);
    setDropped({ peg, key: moves.length + 1, glint });
    // The glint's shimmer follows the clunk, at the ring's brightest (logic-hanoi-glint, 35 % of 520 ms); the last
    // ring home is the solve's moment (tower.solve) instead.
    if (glint && target.length < discs) window.setTimeout(() => soundCue("tower.glint"), 180);
    setMoves((current) => [...current, { from: lifted, to: peg }]);
    setLifted(null);
  };

  const undo = () => {
    setLifted(null);
    setDropped(null);
    if (moves.length) soundCue("tower.undo");
    setMoves((current) => current.slice(0, -1));
  };

  const reset = () => {
    setLifted(null);
    setDropped(null);
    if (moves.length) soundCue("tower.reset");
    setMoves([]);
  };

  // Desktop keys: 1, 2 and 3 tap posts 1–3 (left to right), Z or Backspace = Undo, R = Reset.
  useGameKeys((kind, key, event) => {
    if (!isTower) return false;
    const peg = /^[1-9]$/.test(key) ? Number(key) - 1 : -1;
    const posts = Math.max(3, replay.pegs.length);
    const used = (peg >= 0 && peg < posts) || key === "z" || key === "Backspace" || key === "r";
    if (!used || kind !== "down" || event.repeat) return used;
    if (peg >= 0) {
      if (!locked) tapPeg(peg);
    } else if (canEdit) {
      if (key === "r") reset();
      else undo();
    }
    return true;
  });

  if (!isTower) return null;

  return (
    <div ref={stageRef} data-logic-stage="tower" data-tower-look="" data-logic-solved={solving ? "" : undefined} data-stage-column="2" className="relative flex min-h-0 flex-1 flex-col gap-2">
      <span aria-hidden="true" className="logic-calm-glow" />
      <div data-game-arena="logic">
        {inFrame ? null : (
          <p className="logic-status text-center font-mono text-xs uppercase tracking-widest text-muted-foreground">
            moves <span className="text-primary">{replay.moves}</span>
          </p>
        )}
        {historyFull && !replay.solved && <p role="status">Move history full. Undo or reset to continue.</p>}
        <div className="logic-hanoi-stage">
          <Pegs
            pegs={replay.pegs}
            discs={discs}
            targetPeg={targetPeg}
            lifted={lifted}
            shake={shake}
            onPeg={historyFull ? undefined : tapPeg}
            dropped={dropped}
            finish={finish}
            discHeight={
              // Leave one clear lift row above the tallest possible stack.
              inFrame
                ? `clamp(12px, calc((100cqh - 58px) / ${discs + 1} - 5px), 34px)`
                : `clamp(9px, calc(((100cqh - 92px) / ${discs + 1} - 4px) * 0.55), 16px)`
            }
          />
          {finish ? (
            <span role="status" className={`tower-banner tower-banner-${finish}`} data-tower-banner={finish}>
              {finish === "win" ? (
                "Tower complete"
              ) : (
                <>
                  <b>Time</b>
                  <small>
                    {offGold} {offGold === 1 ? "ring" : "rings"} still off gold
                  </small>
                </>
              )}
            </span>
          ) : null}
        </div>
        <LiveSummary
          inArena
          className="logic-status"
          items={[
            // depthRev 1: the par line (the fewest moves earns the perfect-solve bonus).
            figureShown ? null : puzzle.type === "tower" && usesDepth(puzzle) && puzzle.minMoves > 0 ? (
              <ParMeter key="moves" label="Moves" moves={replay.moves} par={puzzle.minMoves} />
            ) : (
              <SummaryItem key="moves" label="Moves" value={replay.moves} />
            ),
          ]}
        />
      </div>

      <div data-game-controls="actions" className="tower-actions flex shrink-0 gap-3 px-3">
        <button
          type="button"
          disabled={!canEdit}
          onClick={undo}
          className="tower-action press"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 14 4 9l5-5" />
            <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
          </svg>
          Undo
          {/* towerRev 3: what an Undo costs, said on the button (docs/gameplay/shared-puzzle-rules.md). */}
          {isTower && usesTowerAgreed(puzzle) ? (
            <span className="text-xs font-normal" data-undo-cost="">
              free
            </span>
          ) : null}
        </button>
        <button
          type="button"
          disabled={!canEdit}
          onClick={reset}
          className="tower-action press"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 12a9 9 0 1 1-3-6.7L21 8" />
            <path d="M21 3v5h-5" />
          </svg>
          Reset
        </button>
      </div>
    </div>
  );
}

/**
 * The reveal (Logic overhaul 1, 15 Nov 2026): your posts large, the numbers behind the score (moves, the fewest
 * possible, rings on the gold post), and the shortest route as small pictures of each move (the ring, post to post).
 */
/** Stage 12's puzzle finish: what an answer achieved, in plain words (display only; src/lib/finish/achieved.ts). */
function achieved(puzzle: PuzzleData, answer: string): Achieved | null {
  if (puzzle.type !== "tower") return null;
  // The reveal's "On gold of N".
  const start = puzzle.start ?? [];
  const mine = replayTower(start, puzzle.targetPeg, puzzle.discs, decodeTowerMoves(answer));
  const onGold = (mine.moves ? mine.pegs : towerPegsFrom(start))[puzzle.targetPeg]?.length ?? 0;
  return count(onGold, puzzle.discs, "rings on gold", { one: "ring on gold" });
}

function Reveal({ puzzle, myAnswer, myCorrect, myExtra }: PuzzleRevealProps) {
  // The levels' stamp (towerRev 1): the grade stores how far from done the board was left.
  const left = typeof myExtra?.["movesLeft"] === "number" ? (myExtra["movesLeft"] as number) : null;
  // A time-out one or two moves from done: a soft falling near-miss tone once the reveal opens (display only).
  const near = puzzle.type === "tower" && !myCorrect && left !== null && left > 0 && left <= TOWER_NEAR_MOVES;
  useEffect(() => {
    if (!near) return;
    const t = window.setTimeout(() => soundCue("tower.near"), 450);
    return () => window.clearTimeout(t);
  }, [near]);
  if (puzzle.type !== "tower") return null;
  const start = puzzle.start ?? [];
  const mine = replayTower(start, puzzle.targetPeg, puzzle.discs, decodeTowerMoves(myAnswer ?? ""));
  const route: ReactNode[] = [];
  const steps = decodeTowerMoves(puzzle.solution ?? "");
  for (let i = 0; i < steps.length; i++) {
    const pegs = replayTower(start, puzzle.targetPeg, puzzle.discs, steps.slice(0, i)).pegs;
    const from = pegs[steps[i]!.from] ?? [];
    const ring = from[from.length - 1];
    if (ring === undefined) break;
    route.push(<MovePicture colour={discColour(ring, puzzle.discs)} from={steps[i]!.from + 1} to={steps[i]!.to + 1} />);
  }
  const onGold = (mine.moves ? mine.pegs : towerPegsFrom(start))[puzzle.targetPeg]?.length ?? 0;

  return (
    <div className="logic-reveal">
      <div className="logic-reveal-board">
        <div className="logic-hanoi-reveal">
          <Pegs
            pegs={mine.moves ? mine.pegs : towerPegsFrom(start)}
            discs={puzzle.discs}
            targetPeg={puzzle.targetPeg}
            compact
            discHeight={`clamp(7px, calc(((100cqh - 40px) / ${puzzle.discs + 1} - 2px) * 0.7), 14px)`}
          />
        </div>
      </div>
      {!myCorrect && left !== null && left > 0 ? (
        <p className="logic-reveal-left" data-tower-left={left}>
          {left === 1 ? "1 move from done" : `${left} moves from done`}
        </p>
      ) : null}
      <RevealFacts
        items={[
          { label: "Moves", value: mine.moves, tone: myCorrect && mine.moves <= puzzle.minMoves ? "gold" : undefined },
          { label: "Fewest possible", value: puzzle.minMoves },
          { label: `On gold of ${puzzle.discs}`, value: onGold, tone: myCorrect ? "good" : undefined },
        ]}
      />
      <MoveStrip testId="tower" title="Shortest route" moves={route} />
    </div>
  );
}

/** A time-out this many moves (or fewer) from done is a near miss on the reveal (`tower.near`). */
const TOWER_NEAR_MOVES = 2;

/** The spread, the minimum and one shortest solution all come from the server. */
export const towerPuzzle: PuzzleDefinition = {
  key: "tower",
  name: gameDisplayName("tower"),
  category: "logic",
  timeLimitMs: TOWER_TIME_MS,
  revealMs: 5_000,
  generate: () =>
    ({
      type: "tower",
      discs: TOWER_DISCS,
      targetPeg: TOWER_PEGS - 1,
      start: [],
      minMoves: 0,
      timeLimitMs: TOWER_TIME_MS,
    }) satisfies TowerPuzzleData,
  check: () => false,
  revealHeading: "Your tower",
  introLine: (puzzle) =>
    puzzle.type === "tower" ? `${towerPegCount(puzzle.start)} posts` : null,
  IntroExample,
  Stage,
  Reveal,
  achieved,
};
