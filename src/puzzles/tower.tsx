import { sameLockedBoard } from "./sameLockedBoard";
import { roomFor } from "@/lib/duel/longRound";
import { useLogicCounter } from "./useLogicCounter";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";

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
import { gameFx, releaseGameFx } from "@/lib/fx/kit";
import { MovePicture, MoveStrip, RevealFacts } from "./logicReveal";
import { towerScatter, towerScatterDealt } from "@/lib/duel/towerScatter";
import { scatterCode, scatterFramePeg, scatterRoute } from "@/lib/duel/towerScatterSolve";
import { puzzleRoundEnd } from "@/lib/roundEnd/types";
import { LookActions, LookButton, LookStage, useLookEnd } from "./logicC/LookStage";
import { TowerBoard, ringColour } from "./logicC/TowerBoard";
import { TowerBox } from "./logicC/TowerBox";
import "@/polish-logic/tower-dec24.css";
import { usesDepth } from "@/lib/duel/logicDepth";
import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";
import { usesTowerAgreed } from "@/lib/duel/agreed/tower";
import { count, type Achieved } from "@/lib/finish/achieved";
import type { PuzzleData } from "@/lib/duel/types";

/** The board the game's tile was drawn from (scripts/shots/tile-scenes/logic.tsx). */
export { Pegs } from "./logicC/TowerPegs";

/** Fixed intro example — never randomised. */
function IntroExample() {
  // towerRev 2 (the scattered start): every ring on the three plain posts, none on gold.
  const scatter = towerScatterDealt();
  const pegs: TowerPegs = scatter ? [[9, 6, 3], [8, 5, 2], [7, 4, 1], []] : [[9, 8, 6], [7, 4, 2], [5, 3], [1]];
  return (
    <div className="flex flex-col items-center gap-4">
      <p className="text-sm text-muted-foreground">
        Move every ring to the gold post, one at a time. Never put a bigger ring on a smaller one.
      </p>
      <div style={{ width: 230, height: 160 }}>
        <TowerBoard pegs={pegs} discs={9} targetPeg={3} />
      </div>
      <p className="text-xs text-muted-foreground">
        {scatter
          ? "The rings start scattered over three posts, never on gold. Par is the fewest moves; meet it for a bonus."
          : "Nine rings on 3 or 4 posts – the line below says which. Fewest moves earn a bonus. You have 90 seconds."}
      </p>
    </div>
  );
}

/** How long each finish runs (the December 2026 look). */
export const TOWER_WIN_MS = 3_600;
export const TOWER_LOSS_MS = 3_600;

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
  const [dropped, setDropped] = useState<{ peg: number; key: number; glint?: boolean } | null>(null);
  // Hanoi's moves (logicMotion.ts): where the lifted ring hovered, so the landing can arc from there.
  const liftedFrom = useRef<DOMRect | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (!dropped) return;
    animateArc(stageRef.current?.querySelector<HTMLElement>(".tw-drop") ?? null, liftedFrom.current);
    liftedFrom.current = null;
  }, [dropped]);
  const submitted = useRef(false);

  const replay = useMemo(
    () => replayTower(start, targetPeg, discs, moves),
    [start, targetPeg, discs, moves],
  );
  const historyFull = moves.length >= roomFor(TOWER_MOVE_MAX);
  const canEdit = !locked && !replay.solved && moves.length > 0;
  const solving = useSolveFx("tower", isTower && replay.solved);
  const par = isTower && usesDepth(puzzle) && puzzle.minMoves > 0 ? puzzle.minMoves : 0;
  useLogicCounter(
    `Moves ${replay.moves}${par ? ` | Par ${par}` : ""} | On gold ${replay.pegs[targetPeg]?.length ?? 0}/${discs}`,
  );
  /** The finish the board draws: a sunrise behind the tower on gold, or the sky cooling round the rings still off it. */
  const end = useLookEnd("tower");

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

  /** The top ring standing on a post (the stack lists its rings from the bottom up). */
  const topRing = (peg: number) => Array.from(stageRef.current?.querySelectorAll(`[data-tower-post="${peg}"] .tw-stack > .tw-ring`) ?? []).at(-1);

  const reject = (peg: number) => {
    // The lifted ring bounces back up (the kit's "wrong" on the ring itself) and stays lifted; the smaller ring that
    // refused it gives a small shake too (both a short fade under reduced motion).
    gameFx("wrong", stageRef.current?.querySelector(".hanoi-lifted"), { silent: true });
    gameFx("wrong", topRing(peg), { silent: true, noHaptic: true });
    playWrong();
    soundCue("tower.illegal");
  };

  const tapPeg = (peg: number) => {
    if (locked || historyFull || submitted.current || replay.solved) return;
    if (lifted === null) {
      if (!(replay.pegs[peg] ?? []).length) return;
      soundCue("tower.lift");
      setLifted(peg);
      // A small lift on the ring in hand as it rises (the kit's pickUp; its own sound is the lift above), then its own bob.
      requestAnimationFrame(() => {
        const held = stageRef.current?.querySelector(".hanoi-lifted");
        const rise = gameFx("pickUp", held, { silent: true });
        const free = () => releaseGameFx(held);
        rise?.finished.then(free, free);
      });
      return;
    }
    if (lifted === peg) {
      // The lifted ring lowered back onto its own post (a light tap on the post).
      soundCue("tower.lower");
      gameFx("tap", topRing(peg), { silent: true });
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
    <LookStage
      game="tower"
      solved={solving}
      end={end}
      count={
        <>
          <span>{`${replay.moves} ${replay.moves === 1 ? "move" : "moves"}`}</span>
          {/* The fewest moves earns the perfect-solve bonus. */}
          {par ? <span>{`Par ${par}`}</span> : null}
        </>
      }
      actions={
        <LookActions dock="tower" data-game-controls="actions" className="gap-3">
          <LookButton tone="brick" disabled={!canEdit} onPress={undo}>
            Undo
            {/* towerRev 3: what an Undo costs (docs/gameplay/shared-puzzle-rules.md); the signed button says only Undo. */}
            {usesTowerAgreed(puzzle) ? (
              <span className="sr-only" data-undo-cost="">
                free
              </span>
            ) : null}
          </LookButton>
          <LookButton tone="brick" disabled={!canEdit} onPress={reset}>
            Reset
          </LookButton>
        </LookActions>
      }
    >
      <div ref={stageRef} className="tw-fill">
        <TowerBoard
          live
          pegs={replay.pegs}
          discs={discs}
          targetPeg={targetPeg}
          lifted={end ? null : lifted}
          onPeg={historyFull || end ? undefined : tapPeg}
          dropped={dropped}
          end={end?.result}
        />
        {historyFull && !replay.solved && !end ? (
          <p role="status" className="tw-full">
            Move history full. Undo or reset to continue.
          </p>
        ) : null}
      </div>
    </LookStage>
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
    route.push(<MovePicture colour={ringColour(ring)} from={steps[i]!.from + 1} to={steps[i]!.to + 1} />);
  }
  const onGold = (mine.moves ? mine.pegs : towerPegsFrom(start))[puzzle.targetPeg]?.length ?? 0;

  return (
    <div className="logic-reveal">
      <div className="logic-reveal-board">
        <div className="logic-hanoi-reveal">
          <TowerBoard pegs={mine.moves ? mine.pegs : towerPegsFrom(start)} discs={puzzle.discs} targetPeg={puzzle.targetPeg} />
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
          { label: "On gold", value: `${onGold}/${puzzle.discs}`, tone: myCorrect ? "good" : undefined },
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
  Stage: memo(Stage, sameLockedBoard),
  Reveal,
  achieved,
  roundEnd: puzzleRoundEnd({ finishMs: { win: TOWER_WIN_MS, loss: TOWER_LOSS_MS }, Box: TowerBox }),
};
