import { useLogicCounter } from "./useLogicCounter";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";

import { useGameKeys } from "@/lib/desktop";
import { useStageState } from "@/lib/duel/stageState";
import {
  TUBE_LOG_MAX,
  TUBE_MOVE_MAX,
  canPour,
  decodeTubeLog,
  decodeTubeMoves,
  encodeTubeLog,
  encodeTubeMoves,
  pour,
  replayTubeLog,
  replayTubes,
  topGroup,
  tubeSorted,
  tubeSortedCap,
  tubesCapacity,
  tubesKey,
  tubesSolved,
  tubesColourCount,
  type TubeMove,
  type TubeState,
  type TubeToken,
} from "@/lib/duel/tubes";
import { limitText, tubesPourLimit, tubesRefundsUndo, tubesSendsUndo } from "@/lib/duel/moveLimits";
import { TUBES_COUNT, TUBES_TIME_MS, type PuzzleData, type TubesPuzzleData } from "@/lib/duel/types";
import { count, type Achieved } from "@/lib/finish/achieved";
import { playCorrect, playWrong } from "@/lib/sound";

import { soundCue, useSolveFx } from "./logicFx";
import { animatePour, animateRefusedPour, POUR_MS } from "./logicMotion";
import { gameFx } from "@/lib/fx/kit";
import { MovePicture, MoveStrip, RevealFacts } from "./logicReveal";
import { puzzleRoundEnd, verdictOutcome } from "@/lib/roundEnd/types";
import { LookActions, LookButton, LookStage, useLookEnd } from "./logicC/LookStage";
import { PotionBox } from "./logicC/PotionBox";
import { Tubes, potionInk } from "./logicC/PotionRack";
import { LiveSummary, SummaryItem, useInFrame } from "@/components/puzzles/batchP/LiveSummary";
import { ParMeter } from "@/components/puzzles/depth/ParMeter";
import { usesDepth } from "@/lib/duel/logicDepth";
import { vialRulesOf } from "@/lib/duel/agreed/potions";
import { replayVials, vialPourAmount, type VialReplay, type VialRules } from "@/lib/duel/agreed/vials";
import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";

/** The tile scene draws this rack. */
export { Tubes } from "./logicC/PotionRack";

/** Fixed intro example — never randomised. */
function IntroExample() {
  const tubes: TubeState = [[0, 1, 0], [1, 1], [0], []];
  return (
    <div className="flex flex-col items-center gap-3">
      <div style={{ width: "min(66vw, 260px)" }}>
        <Tubes tubes={tubes} lifted={2} compact example layerHeight="21px" />
      </div>
      <p className="text-xs text-muted-foreground">
        Flask 3’s top layer is lifted – pour it into the empty flask or onto a matching colour. Each flask holds five layers; a full one-colour flask gets a cork. Undo gives its pour back. You have 90 seconds.
      </p>
    </div>
  );
}

/** Two flasks corked within this long are a combo (the kit's "combo"). */
const CORK_COMBO_MS = 4_000;

/** How long the "Out of pours" moment shows before the unfinished board goes in. */
export const OUT_OF_POURS_MS = 1_100;

/** The finish, last input to box (the signed sheets' own lengths, ms). */
export const TUBES_WIN_MS = 3_800;
export const TUBES_LOSS_MS = 3_500;

/** The pours still standing after a log's undos and resets (newest last): what Undo would take back next. */
function standingPours(log: readonly TubeToken[]): TubeMove[] {
  const out: TubeMove[] = [];
  for (const token of log) {
    if (token === "undo") out.pop();
    else if (token === "reset") out.length = 0;
    else out.push(token);
  }
  return out;
}

/**
 * Development only (the review frames): a route to sorted within `limit` pours, by a bounded depth-first search over
 * unseen boards from the public half alone (the stored solution stays on the server). Null when none is found quickly.
 */
function solveForShots(start: TubeState, limit: number): TubeMove[] | null {
  const seen = new Set<string>();
  const path: TubeMove[] = [];
  let budget = 200_000;
  const go = (state: TubeState): boolean => {
    if (tubesSolved(state)) return true;
    if (path.length >= limit || --budget <= 0) return false;
    const key = tubesKey(state);
    if (seen.has(key)) return false;
    seen.add(key);
    for (let from = 0; from < state.length; from++)
      for (let to = 0; to < state.length; to++) {
        if (from === to || !canPour(state, from, to)) continue;
        path.push({ from, to });
        if (go(pour(state, from, to))) return true;
        path.pop();
      }
    return false;
  };
  return go(start) ? [...path] : null;
}

function Stage({ puzzle, locked, onSubmit, onDraftAnswer, stateKey = "tubes" }: PuzzleStageProps) {
  const isTubes = puzzle.type === "tubes";
  const start = useMemo(
    () => (isTubes ? puzzle.tubes.map((tube) => [...tube]) : []),
    // The stored board never changes during a round.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [isTubes],
  );
  // tubesRev 1 (moveLimits.ts): the log keeps Undo and Reset, every pour counts and the last allowed pour ends the board.
  const logged = isTubes && tubesSendsUndo(puzzle);
  const pourLimit = isTubes ? tubesPourLimit(puzzle) : null;
  // tubesRev 3 (Logic overhaul 1): Undo gives its pour back, Reset gives them all back.
  const refund = isTubes && tubesRefundsUndo(puzzle);
  const [outShown, setOutShown] = useState(false);
  const boardRef = useRef<HTMLDivElement>(null);
  const [justCorked, setJustCorked] = useState<number[]>([]);
  const lastCork = useRef(0);
  const pourFx = useRef<AbortController | null>(null);
  /** When the pour in the air lands (performance.now): the finish waits for it. */
  const landsAt = useRef(0);
  useEffect(() => () => pourFx.current?.abort(), [stateKey]);
  const cancelPour = () => {
    pourFx.current?.abort();
    setJustCorked([]);
  };
  const [pourDelay, setPourDelay] = useState(0);
  const [moves, setMoves] = useStageState<TubeToken[]>(stateKey, "tubeMoves", () => []);
  const [lifted, setLifted] = useStageState<number | null>(stateKey, "tubeLifted", () => null);
  const [shake, setShake] = useStageState<number | null>(stateKey, "tubeShake", () => null);
  const [poured, setPoured] = useState<{ tube: number; count: number; key: number } | null>(null);
  const submitted = useRef(false);

  // tubesRev 4 (agreed/potions.ts): the vial, and the last allowed pour leaves Undo open.
  const rules = isTubes ? vialRulesOf(puzzle) : null;
  const capacity = tubesCapacity(start);
  const play = (log: TubeToken[]) =>
    rules ? replayVials(start, rules, log, pourLimit) : logged ? replayTubeLog(start, log, pourLimit, undefined, refund) : { ...replayTubes(start, log as TubeMove[]), outOfPours: false, depth: log.length };
  const encode = (log: TubeToken[]) => (logged ? encodeTubeLog(log) : encodeTubeMoves(log as TubeMove[]));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const replay = useMemo(() => play(moves), [start, moves, logged, pourLimit]);
  /** False when the pour would be refused. */
  const wouldPour = (from: number, to: number) =>
    rules ? vialPourAmount(rules, replay as VialReplay, from, to, capacity) > 0 : canPour(replay.tubes, from, to);
  const historyFull = moves.length >= (logged ? TUBE_LOG_MAX : TUBE_MOVE_MAX);
  const terminal = locked || replay.solved || replay.outOfPours || (logged && historyFull);
  const canEdit = replay.depth > 0 && (rules ? !locked && !replay.solved && !historyFull : !terminal);
  const solving = useSolveFx("tubes", isTubes && replay.solved);
  const par = isTubes && usesDepth(puzzle) ? puzzle.par : null;
  // The puzzle frame's own figure (the desktop's side panel) keeps the limit beside the pours.
  useLogicCounter(`Pours ${replay.moves}${pourLimit === null ? "" : `/${pourLimit}`}${par ? ` | Par ${par}` : ""}`);

  // The signed finishes. Win: the flask filled last pops its cork and the others follow in turn. Loss (the clock, or the
  // pours running out): the unfinished layers glint and fall still, and light pools under every sealed flask. All of it is
  // css on `data-tubes-finish`.
  const end = useLookEnd(
    "tubes",
    { win: TUBES_WIN_MS, loss: TUBES_LOSS_MS },
    { cause: replay.outOfPours ? "pours" : "clock", onWin: () => soundCue("tubes.allGlow"), onLoss: () => soundCue("tubes.cloudOver") },
  );
  const ending = end?.result ?? null;
  const finishWait = useMemo(() => (ending === "win" ? Math.round(Math.min(700, Math.max(0, landsAt.current - performance.now()))) : 0), [ending]);
  // Each cork's own soft ting as it pops, in the rack's order (PotionRack's `--d`).
  const popping = end?.result === "win" && !end.still ? replay.sorted : 0;
  useEffect(() => {
    if (!popping) return;
    const step = Math.min(300, 1000 / Math.max(1, popping - 1));
    const timers = Array.from({ length: popping }, (_, i) => window.setTimeout(() => soundCue("tubes.glint"), finishWait + (i ? 380 + i * step : 60)));
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, [popping, finishWait]);

  // Development only (the review frames, scripts/shots/logic-redesign-shots.ts): a route to sorted on the board, found
  // from the public half by a small search, without sending it.
  useEffect(() => {
    if (!import.meta.env.DEV || !isTubes) return;
    const w = window as unknown as { __duelzSolveForShots?: () => void };
    const solve = () => {
      // The shortest route the bounded search finds, so the frame shows a tidy pour count.
      const cap = pourLimit ?? 80;
      let route: TubeMove[] | null = null;
      for (let limit = Math.min(8, cap); !route && limit <= cap; limit += 2) route = solveForShots(start, limit);
      if (!route) return;
      submitted.current = true;
      setLifted(null);
      setMoves(route);
    };
    w.__duelzSolveForShots = solve;
    return () => {
      if (w.__duelzSolveForShots === solve) delete w.__duelzSolveForShots;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isTubes, start, pourLimit]);
  // Expert (`hidden`, the levels): a starting layer stays hidden until it has been the top of its flask (or moved).
  // Display only: the lowest each flask has been emptied to over the boards played (undone boards included: seen is
  // seen), and every layer at or above that height has shown.
  const hiddenLayers = useMemo(() => {
    if (!isTubes || !puzzle.hidden) return undefined;
    const low = start.map((tube) => tube.length);
    const boards: TubeState[] = [start];
    let state: TubeState = start.map((t) => [...t]);
    const history: TubeState[] = [state];
    for (const token of moves) {
      if (token === "undo") { if (history.length > 1) history.pop(); state = history[history.length - 1]!; boards.push(state); continue; }
      if (token === "reset") { history.length = 1; state = history[0]!; boards.push(state); continue; }
      if (!canPour(state, token.from, token.to)) continue;
      state = pour(state, token.from, token.to);
      history.push(state);
      boards.push(state);
    }
    // A flask's starting layers still in place at its bottom (`keep`) only fall when a pour takes them off the top,
    // so the layer at keep − 1 was the top at that moment: every layer from the lowest keep − 1 up has shown.
    for (const b of boards) b.forEach((tube, i) => {
      let keep = 0;
      while (keep < tube.length && keep < start[i]!.length && tube[keep] === start[i]![keep]) keep++;
      low[i] = Math.min(low[i]!, keep);
    });
    const out = new Set<string>();
    start.forEach((tube, i) => {
      for (let ball = 0; ball < Math.min(low[i]!, tube.length) - 1; ball++) out.add(`${i}:${ball}`);
    });
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isTubes, start, moves, replay]);
  // A layer uncovered (Expert): a soft glassy shimmer as the veil lifts.
  const veiledCount = hiddenLayers?.size ?? 0;
  const lastVeiled = useRef(veiledCount);
  useEffect(() => {
    if (veiledCount < lastVeiled.current) soundCue("tubes.uncover");
    lastVeiled.current = veiledCount;
  }, [veiledCount]);

  useEffect(() => {
    onDraftAnswer?.(encode(moves));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [moves, onDraftAnswer, logged]);

  useEffect(() => {
    if (locked || submitted.current || !(replay.solved || (replay.outOfPours && !rules))) return;
    submitted.current = true;
    if (replay.solved) {
      playCorrect();
      onSubmit(encode(moves));
      return;
    }
    // Out of pours: a clear moment (a banner and its own sound), then the board goes in unfinished. The draft is
    // already sent, so a buzzer during the moment loses nothing.
    setOutShown(true);
    soundCue("tubes.outOfPours");
    const answer = encode(moves);
    window.setTimeout(() => onSubmit(answer), OUT_OF_POURS_MS);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [replay.solved, replay.outOfPours, moves, locked, onSubmit]);

  const tapTube = (tube: number) => {
    if (terminal || historyFull || submitted.current) return;
    if (lifted === null) {
      if (!(replay.tubes[tube] ?? []).length) return;
      soundCue("tubes.lift");
      setLifted(tube);
      return;
    }
    if (lifted === tube) {
      // Put back down: a light tap on the flask (no sound of its own).
      gameFx("tap", boardRef.current?.querySelector(`[data-flask="${tube}"]`), { silent: true });
      setLifted(null);
      return;
    }
    if (!wouldPour(lifted, tube)) {
      // An invalid destination: the lifted flask tips toward it, nothing pours, it rights itself; the lift is kept.
      animateRefusedPour(boardRef.current, lifted, tube);
      // The flask that refused it gives a small shake (the kit's "wrong": a short fade under reduced motion).
      gameFx("wrong", boardRef.current?.querySelector(`[data-flask="${tube}"]`), { silent: true });
      playWrong();
      soundCue("tubes.wrong");
      return;
    }
    const after = play([...moves, { from: lifted, to: tube }]).tubes[tube] ?? [];
    const count = after.length - (replay.tubes[tube] ?? []).length;
    const colour = potionInk(after[after.length - 1] ?? 0);
    // The pour (logicMotion.ts): lift, fly over, tilt, the stream, the target rising, back. The glug's pitch rises with
    // the level the liquid reaches.
    cancelPour();
    const fx = new AbortController();
    pourFx.current = fx;
    const total = animatePour(boardRef.current, lifted, tube, colour, count, fx.signal);
    landsAt.current = performance.now() + total - POUR_MS.back;
    soundCue("tubes.pour", 0.85 + after.length * 0.07);
    if (tubeSortedCap(after, tubesCapacity(start))) {
      // The cork pops in as the pour settles; two within a few seconds are a combo.
      const now = Date.now();
      const combo = now - lastCork.current < CORK_COMBO_MS;
      let timer = window.setTimeout(() => {
        lastCork.current = now;
        // A second flask corked within CORK_COMBO_MS plays the combo in the cork's place (one sound a moment).
        soundCue(combo ? "tubes.combo" : "tubes.cork");
        setJustCorked([tube]);
        const flask = boardRef.current?.querySelector(`[data-flask="${tube}"]`);
        if (combo) gameFx("combo", flask, { count: 2, silent: true });
        else gameFx("tap", flask, { silent: true });
        timer = window.setTimeout(() => setJustCorked([]), 700);
      }, Math.max(0, total - POUR_MS.back - POUR_MS.settle));
      fx.signal.addEventListener("abort", () => window.clearTimeout(timer), { once: true });
    }
    // The target's layers rise while the stream falls (the fill's delay, ptn-fill).
    setPourDelay(total ? POUR_MS.lift + POUR_MS.tilt : 0);
    setPoured({ tube, count, key: moves.length + 1 });
    setMoves((current) => [...current, { from: lifted, to: tube }]);
    setLifted(null);
  };

  const undo = () => {
    if (!canEdit || submitted.current) return;
    // The pour taken back: both its flasks give a small tap as the liquid goes home.
    const last = standingPours(moves).at(-1);
    if (last) {
      for (const f of [last.from, last.to]) gameFx("tap", boardRef.current?.querySelector(`[data-flask="${f}"]`), { silent: true });
    }
    setLifted(null);
    cancelPour();
    lastCork.current = 0;
    setPoured(null);
    // Undo is logged, not removed; from tubesRev 3 the server gives its pour back (replayTubeLog's refund).
    soundCue("tubes.undo");
    setMoves((current) => (logged ? [...current, "undo"] : current.slice(0, -1)));
  };

  const reset = () => {
    if (!canEdit || submitted.current) return;
    setLifted(null);
    cancelPour();
    lastCork.current = 0;
    setPoured(null);
    if (moves.length) soundCue("tubes.reset");
    setMoves((current) => (logged ? [...current, "reset"] : []));
  };

  // Desktop keys: 1–9 tap flasks 1–9 (0 the tenth) in on-screen order, Z or Backspace = Undo, R = Reset.
  useGameKeys((kind, key, event) => {
    if (!isTubes) return false;
    const tube = /^[0-9]$/.test(key) ? (key === "0" ? 9 : Number(key) - 1) : -1;
    const used = (tube >= 0 && tube < replay.tubes.length) || key === "z" || key === "Backspace" || key === "r";
    if (!used || kind !== "down" || event.repeat) return used;
    if (tube >= 0) tapTube(tube);
    else if (canEdit) {
      if (key === "r") reset();
      else undo();
    }
    return true;
  });

  if (!isTubes) return null;

  const stuck = Boolean(rules && replay.outOfPours && !end);
  const out = outShown || stuck;
  const full = historyFull && !replay.solved && !replay.outOfPours;
  return (
    <LookStage
      game="tubes"
      solved={solving}
      end={end}
      count={
        <span className="ptn-count" data-move-limit={pourLimit ?? undefined}>
          <span data-out={out ? "" : undefined}>
            {replay.moves} {replay.moves === 1 ? "pour" : "pours"}
          </span>
          {out ? <span data-out="">Out of pours</span> : full ? <span data-out="">History full</span> : par ? <span>Par {par}</span> : null}
        </span>
      }
      actions={
        <LookActions data-game-controls="actions" data-logic-dock="tubes" className="gap-3">
          <LookButton disabled={!canEdit || Boolean(end)} on={stuck} onPress={undo}>
            Undo
          </LookButton>
          <LookButton disabled={!canEdit || Boolean(end)} onPress={reset}>
            Reset
          </LookButton>
        </LookActions>
      }
    >
      <div ref={boardRef} className="ptn-rack" style={{ "--pour-delay": `${pourDelay}ms` } as CSSProperties}>
        <Tubes
          tubes={replay.tubes}
          lifted={end ? null : lifted}
          shake={shake}
          onTube={terminal || historyFull ? undefined : tapTube}
          poured={poured}
          justCorked={justCorked}
          hiddenLayers={hiddenLayers}
          finish={end?.result}
          finishWait={finishWait}
          collar={rules ? { ...rules, left: (replay as VialReplay).uses } : undefined}
        />
        {/* Said aloud too: the count above shows it. */}
        {out ? (
          <span role="status" data-out-of-pours="" className="sr-only">
            {stuck ? "Out of pours. Undo to go on." : "Out of pours"}
          </span>
        ) : full ? (
          <span role="status" className="sr-only">
            {logged ? "Move history full" : "Move history full. Undo or reset."}
          </span>
        ) : null}
      </div>
    </LookStage>
  );
}

/**
 * The reveal (Logic overhaul 1, 15 Nov 2026): your flasks large, the numbers behind the score (pours used, par, flasks
 * sorted), and the shortest route as small pictures of each pour (the colour poured, flask to flask).
 */
/** The player's flasks for an answer, as the reveal draws them (the stage's own replay). */
function replayMine(puzzle: TubesPuzzleData, answer: string) {
  const rules = vialRulesOf(puzzle);
  if (rules) return replayVials(puzzle.tubes, rules, decodeTubeLog(answer, puzzle.tubes.length), tubesPourLimit(puzzle));
  return tubesSendsUndo(puzzle)
    ? replayTubeLog(puzzle.tubes, decodeTubeLog(answer, puzzle.tubes.length), tubesPourLimit(puzzle), undefined, tubesRefundsUndo(puzzle))
    : replayTubes(puzzle.tubes, decodeTubeMoves(answer, puzzle.tubes.length));
}

/** The answer's last allowed pour is on the board and it is not sorted. */
function ranOut(puzzle: TubesPuzzleData, answer: string): boolean {
  const mine = replayMine(puzzle, answer);
  return "outOfPours" in mine && Boolean(mine.outOfPours);
}

/** Stage 12's shared finish: flasks sorted ("5 of 8 flasks"), the reveal's own count. */
function achieved(puzzle: PuzzleData, answer: string): Achieved | null {
  if (puzzle.type !== "tubes") return null;
  return count(replayMine(puzzle, answer).sorted, tubesColourCount(puzzle.tubes), "flasks");
}

function Reveal({ puzzle, myAnswer }: PuzzleRevealProps) {
  if (puzzle.type !== "tubes") return null;
  const pourLimit = tubesPourLimit(puzzle);
  const mine = replayMine(puzzle, myAnswer ?? "");
  const par = puzzle.par ?? puzzle.minMoves ?? 0;
  const route: ReactNode[] = [];
  let state = puzzle.tubes.map((tube) => [...tube]);
  for (const move of decodeTubeMoves(puzzle.solution ?? "", puzzle.tubes.length)) {
    if (!canPour(state, move.from, move.to)) break;
    const top = state[move.from]![state[move.from]!.length - 1]!;
    route.push(<MovePicture colour={potionInk(top)} from={move.from + 1} to={move.to + 1} />);
    state = pour(state, move.from, move.to);
  }

  return (
    <div className="logic-reveal">
      <div className="logic-reveal-board">
        <div className="logic-potions-reveal">
          <Tubes tubes={mine.tubes} compact layerHeight="clamp(10px, calc((100cqh - 56px) / 12), 18px)" />
        </div>
      </div>
      <RevealFacts
        items={[
          { label: pourLimit !== null ? `Pours used of ${pourLimit}` : "Pours", value: mine.moves, tone: mine.solved && par && mine.moves <= par ? "gold" : undefined },
          par > 0 && { label: "Par", value: par },
          { label: `Sorted of ${tubesColourCount(puzzle.tubes)}`, value: mine.sorted, tone: mine.solved ? "good" : undefined },
        ]}
      />
      <MoveStrip testId="tubes" title="Shortest route" moves={route} />
    </div>
  );
}

/** The board, its searched minimum and one shortest solution come from the server. */
export const sortTubesPuzzle: PuzzleDefinition = {
  key: "tubes",
  name: gameDisplayName("tubes"),
  category: "logic",
  timeLimitMs: TUBES_TIME_MS,
  revealMs: 8_000,
  generate: () =>
    ({
      type: "tubes",
      tubes: Array.from({ length: TUBES_COUNT }, () => []),
      minMoves: 0,
    }) satisfies TubesPuzzleData,
  check: () => false,
  revealHeading: "Your flasks",
  IntroExample,
  Stage,
  Reveal,
  achieved,
  roundEnd: puzzleRoundEnd({
    finishMs: { win: TUBES_WIN_MS, loss: TUBES_LOSS_MS },
    Box: PotionBox,
    // The verdict decides; a loss with the last allowed pour on the board is the pours', any other the clock's.
    outcome: (end) => {
      const verdict = verdictOutcome(end);
      if (verdict?.result !== "loss" || end.puzzle.type !== "tubes") return verdict;
      return { result: "loss", cause: ranOut(end.puzzle, end.answer) ? "pours" : "clock" };
    },
  }),
};
