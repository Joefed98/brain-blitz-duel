import { sameLockedBoard } from "./sameLockedBoard";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { memo, useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";

import { useSwipe } from "@/components/puzzles/GridDrag";
import { ArcadeControlButton } from "@/components/puzzles/ArcadeControlButton";
import { DIAL_MARKS, brokenClues, clueHolds, dialsCorrect, decodeSafeTries, encodeSafeDraft, encodeSafeTries, safeShapeOf, safeSolutions } from "@/lib/duel/safe";
import { codesLeft, countCodes, encodeSlipLog, knownFacts, isSafeSlips, replaySlips, slipClue, slipName, slipText, type SafeMove, type SafeSlip } from "@/lib/duel/logicDec22/safeRules";
import { useMoveSync } from "@/components/puzzles/useMoveSync";
import { puzzleScoreRevOf } from "@/lib/duel/puzzleScoreRev";
import { useStageState } from "@/lib/duel/stageState";
import { SAFE_TIME_MS, type SafePuzzleData } from "@/lib/duel/types";
import { directionOf, useGameKeys } from "@/lib/desktop";
import { playWrong } from "@/lib/sound";

import { soundCue, usePrevious, useSolveFx } from "./logicFx";
import { RevealFacts } from "./logicReveal";
import { gameFx } from "@/lib/fx/kit";
import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";
import { count, type Achieved } from "@/lib/finish/achieved";
import type { PuzzleData } from "@/lib/duel/types";
import { usesDepth } from "@/lib/duel/logicDepth";
import { usesStandard } from "@/lib/duel/standard/stamps";
import "@/polish-depth-d6/depth-d6.css";
import { useInFrame } from "@/components/puzzles/batchP/LiveSummary";
import { useRoundEnd } from "@/lib/roundEnd/moment";
import { puzzleRoundEnd } from "@/lib/roundEnd/types";

import { capital, countWord } from "./logicB/boxParts";
import { LbButton, LbStage } from "./logicB/kit";
import { LockPlateBox, SAFE_FINISH_MS, paintVaultRoom, safeFinish, type SafeEnd } from "./logicB/safeEnd";
import { Arrow, ClueCells, ClueWords, DrumRow, KeyArt, LockArt, clueLine, sealedLine } from "./logicB/safeParts";
import "./logicB/safe.css";

/** The shortest gap between two dial ticks (a held arrow steps every 160 ms; a fast swipe can step faster). */
export const SAFE_TICK_GAP_MS = 60;

/** The up or down (px) a slanted swipe needs for the drum to follow it. */
const SLANT_PX = 8;

/** A drum's swipe: up adds one, down takes one. One that went more sideways follows its up or down, or does nothing. */
function useDrumSwipe(onStep: (delta: number) => void, disabled: boolean) {
  const y = useRef({ from: 0, now: 0 });
  const swipe = useSwipe((dir) => {
    const down = y.current.now - y.current.from;
    if (dir === "U" || dir === "D") onStep(dir === "U" ? 1 : -1);
    else if (Math.abs(down) >= SLANT_PX) onStep(down < 0 ? 1 : -1);
  }, { disabled });
  return {
    onPointerDown: (event: ReactPointerEvent) => {
      y.current = { from: event.clientY, now: event.clientY };
      swipe.onPointerDown(event);
    },
    // Runs before the swipe's own listener on the window.
    onPointerMove: (event: ReactPointerEvent) => {
      y.current.now = event.clientY;
    },
  };
}

/** One vertical drum, with arrows that repeat while held and a vertical swipe. */
export function Dial({
  digit,
  onStep,
  disabled,
  wrong,
  gold,
  compact,
  order = 0,
  max = 9,
}: {
  digit: number;
  onStep?: (delta: number) => void;
  disabled?: boolean;
  wrong?: boolean;
  gold?: boolean;
  compact?: boolean;
  /** Which drum this is (the completion clicks them in turn). */
  order?: number;
  /** The highest number the drum shows (a level's card; 9 today). */
  max?: number;
}) {
  const repeat = useRef<ReturnType<typeof setInterval> | null>(null);
  const previous = usePrevious(digit);
  // The drum rolls the way it turned: up for +1, down for -1.
  const roll = previous === undefined || previous === digit ? "" : (digit - previous + max + 1) % (max + 1) === 1 ? "logic-roll-up" : "logic-roll-down";
  const swipe = useDrumSwipe((delta) => onStep?.(delta), disabled || !onStep);

  const hold = (delta: number) => {
    if (disabled || !onStep) return;
    onStep(delta);
    stop();
    repeat.current = setInterval(() => onStep(delta), 160);
  };
  const stop = () => {
    if (repeat.current) clearInterval(repeat.current);
    repeat.current = null;
  };
  useEffect(() => stop, []);

  const arrow = (label: "▲" | "▼", delta: number) => (
    <ArcadeControlButton
      type="button"
      disabled={disabled || !onStep}
      onPressStart={() => hold(delta)}
      onPressEnd={stop}
      aria-label={delta > 0 ? "Up" : "Down"}
      className="flex size-11 items-center justify-center font-mono text-sm leading-none text-muted-foreground disabled:opacity-40"
    >{label}</ArcadeControlButton>
  );

  return (
    <div className="flex flex-col items-center">
      {onStep && arrow("▲", 1)}
      <div
        {...swipe}
        className={`safe-dial-drum logic-drum relative flex items-center justify-center overflow-hidden rounded-lg border-2 font-mono font-bold tabular-nums ${compact ? "" : "logic-drum-live"} ${
          wrong ? "border-warn text-warn logic-drum-wrong" : gold ? "border-primary text-primary logic-drum-gold" : "border-border text-foreground"
        }`}
        style={{
          ...(compact ? { width: 62, height: 76, fontSize: 34 } : {}),
          touchAction: "none",
          "--logic-i": order,
        } as CSSProperties}
      >
        <span aria-hidden="true" className="logic-drum-ghost logic-drum-ghost-top">{(digit + 1) % (max + 1)}</span>
        <span key={digit} className={`logic-drum-digit ${roll}`}>{digit}</span>
        <span aria-hidden="true" className="logic-drum-ghost logic-drum-ghost-bottom">{(digit + max) % (max + 1)}</span>
      </div>
      {onStep && arrow("▼", -1)}
    </div>
  );
}

/** An Easy card: one clue shown, three opened with keys, and a sealed one that isn’t needed. */
function IntroExample() {
  return (
    <div className="grid w-full max-w-[300px] justify-items-center gap-3">
      <div className="sf-card" data-still="" data-cols="1" data-tight="" style={{ "--sf-cols": 1 } as CSSProperties}>
        {["② is higher than ①", "① + ② = 12", "① and ② differ by 4", "② + ③ = 15"].map((text) => (
          <p key={text} className="sf-clue" aria-label={text}><ClueCells line={clueLine(text)} /></p>
        ))}
        <p className="sf-clue" aria-label="① or ③ higher? Still sealed"><ClueCells line={sealedLine({ kind: "compare", a: 0, b: 2 })}><span className="sf-key"><KeyArt /></span></ClueCells></p>
      </div>
      <DrumRow digits={[4, 8, 7]} small />
    </div>
  );
}

/* ------------------------------------------------------------------ the live door (the signed look, Dec 2026)
 * A clue card over a steel door of brass drums (docs/build-dec-2026/; src/puzzles/logicB/). The live round only (the puzzle
 * frame); an intro demo and the checks' bare mounts keep the older board, so recorded demo touches land where they did.
 * Display only: the dials, tries, drafts and answers are the same either way. */

/** One drum in the door: its number and the up arrow, the brass drum, the down arrow. Held arrows repeat. */
function VaultDrum({ digit, max, order, onStep, disabled, keyed }: { digit: number; max: number; order: number; onStep: (delta: number) => void; disabled: boolean; keyed: boolean }) {
  const repeat = useRef<ReturnType<typeof setInterval> | null>(null);
  const previous = usePrevious(digit);
  const roll = previous === undefined || previous === digit ? "" : (digit - previous + max + 1) % (max + 1) === 1 ? "logic-roll-up" : "logic-roll-down";
  const swipe = useDrumSwipe(onStep, disabled);
  const stop = () => {
    if (repeat.current) clearInterval(repeat.current);
    repeat.current = null;
  };
  const hold = (delta: number) => {
    if (disabled) return;
    onStep(delta);
    stop();
    repeat.current = setInterval(() => onStep(delta), 160);
  };
  useEffect(() => stop, []);
  const arrow = (delta: 1 | -1) => (
    <ArcadeControlButton type="button" disabled={disabled} onPressStart={() => hold(delta)} onPressEnd={stop} aria-label={delta > 0 ? "Up" : "Down"} data-sc-arrow={delta > 0 ? "up" : "down"} className="sf-arrow">
      <Arrow up={delta > 0} />
    </ArcadeControlButton>
  );
  return (
    <div className="sf-dial" style={{ "--logic-i": order } as CSSProperties}>
      {arrow(1)}
      <span aria-hidden="true" className="sf-number">{order + 1}</span>
      <div {...swipe} data-sc-dial={order} data-keyed={keyed ? "" : undefined} className="sf-drum" style={{ touchAction: "none" }}>
        <span key={digit} className={roll}>{digit}</span>
      </div>
      {arrow(-1)}
    </div>
  );
}

/** The order the sealed clues stand in: as dealt, with a locked one put beside the clue that opens it (one row, two columns). */
function slipOrder(slips: readonly SafeSlip[], before: number, cols: number): number[] {
  const out = slips.map((_, i) => i);
  const locked = slips.findIndex((s) => s.needs !== undefined);
  if (locked < 0 || cols !== 2) return out;
  const pair = [slips[locked]!.needs!, locked];
  const rest = out.filter((i) => !pair.includes(i));
  // The pair starts a row.
  return [...rest.slice(0, before % 2), ...pair, ...rest.slice(before % 2)];
}

/** Expert's link, from the key that must turn first to the padlock beside it. */
function LinkLine({ row }: { row: number }) {
  return (
    <span aria-hidden="true" className="sf-link" style={{ gridArea: `${row + 1} / 1 / ${row + 2} / -1` }}>
      <svg width="42" height="20" viewBox="0 0 42 20">
        <path d="M1 4H36V10" />
        <circle cx="36" cy="11" r="3" />
      </svg>
    </span>
  );
}

function Stage({ puzzle, locked, onSubmit, onDraftAnswer, checkMoves, stateKey = "safe" }: PuzzleStageProps) {
  const isSafe = puzzle.type === "safe";
  // A level's card has its own dials, range and tries (safe.ts safeShapeOf; today's four of 0–9 and three otherwise).
  const shape = safeShapeOf(isSafe ? puzzle : null);
  const [dials, setDials] = useStageState<number[]>(stateKey, "safeDials", () =>
    new Array(shape.dials).fill(0),
  );
  const [tries, setTries] = useStageState<number[][]>(stateKey, "safeTries", () => []);
  const submitted = useRef(false);
  const live = useInFrame();

  // safeRev 1 (logicDec22/safeRules.ts): sealed slips a key opens. The server sends what each opened slip says.
  const slipsPuzzle = isSafe && isSafeSlips(puzzle) ? puzzle : null;
  const [moves, setMoves] = useStageState<SafeMove[]>(stateKey, "safeMoves", () => []);
  const [values, setValues] = useStageState<(number | null)[]>(stateKey, "safeValues", () => []);
  const [needClue, setNeedClue] = useState(0);
  const openedSlips = useMemo(() => moves.flatMap((m) => ("open" in m ? [m.open] : [])), [moves]);
  const waiting = openedSlips.some((i) => typeof values[i] !== "number");
  const sync = useMoveSync(checkMoves, "safe", (view) => setValues((old) => view.values.map((v, i) => v ?? old[i] ?? null)));
  const asked = moves.map((m) => ("open" in m ? slipName(m.open).toLowerCase() : "")).join("");
  // Asked again every 2 s while a slip is still blank (a lost reply never leaves a key spent for nothing).
  useEffect(() => {
    if (!slipsPuzzle || !waiting) return;
    sync(asked);
    const timer = window.setInterval(() => sync(asked), 2_000);
    return () => window.clearInterval(timer);
  }, [slipsPuzzle, waiting, asked, sync]);
  const settled = useMemo(() => slipsPuzzle !== null && !waiting && codesLeft(slipsPuzzle, openedSlips, values, 2) === 1, [slipsPuzzle, waiting, openedSlips, values]);
  /** Every clue that can be read: the card's own and the opened slips. */
  const clues = useMemo(
    () => (!isSafe ? [] : !slipsPuzzle ? puzzle.clues : [...puzzle.clues, ...openedSlips.flatMap((i) => (typeof values[i] === "number" ? [slipClue(slipsPuzzle.slips![i]!, values[i]!)] : []))]),
    [isSafe, puzzle, slipsPuzzle, openedSlips, values],
  );
  const keysLeft = slipsPuzzle ? (slipsPuzzle.keys ?? 0) - openedSlips.length : 0;
  const openSlip = (i: number) => {
    if (!slipsPuzzle || locked || submitted.current || waiting || openedSlips.includes(i)) return;
    const needs = slipsPuzzle.slips![i]!.needs;
    if (needs !== undefined && !openedSlips.includes(needs)) return;
    soundCue("safe.click");
    setNeedClue(0);
    setMoves([...moves, { open: i }]);
  };

  const triesLeft = Math.max(0, shape.tries - tries.length);
  // Presentation only: the public clues all hold for the last try (the same test that submits).
  const lastTry = tries[tries.length - 1];
  const opened = isSafe && lastTry !== undefined && clues.every((clue) => clueHolds(clue, lastTry));
  const solving = useSolveFx("safe", opened);
  // The opening: each drum clicks into place in turn (logic.css logic-drum-lock, 95 ms apart, its dip at 45 % of
  // 220 ms), a single tumbler dropping each time.
  useEffect(() => {
    if (!solving) return;
    const timers = Array.from({ length: shape.dials }, (_, i) => window.setTimeout(() => soundCue("safe.drumLock"), i * 95 + 100));
    return () => timers.forEach((t) => window.clearTimeout(t));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [solving]);

  // puzzleScoreRev 2: the draft also carries the dials as they stand, so a time-out keeps their right dials as progress.
  const pendingDraft = puzzleScoreRevOf(puzzle) >= 2 && tries.length < shape.tries;
  useEffect(() => {
    onDraftAnswer?.(slipsPuzzle ? encodeSlipLog(moves, dials) : pendingDraft ? encodeSafeDraft(tries, dials, shape) : encodeSafeTries(tries, shape));
    // The shape is the stored puzzle's (fixed for the round).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tries, dials, moves, pendingDraft, onDraftAnswer]);

  // Logic overhaul 1: after a wrong try, the clues that try broke (only after a Try, never live while turning).
  const broken = new Set<number>(isSafe && !opened ? brokenClues(clues, lastTry) : []);
  const doorRef = useRef<HTMLDivElement>(null);
  const vaultRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  // One mechanical tick per dial step, at most one per 60 ms, so a held arrow doesn't smear.
  const lastTick = useRef(0);
  const step = (dial: number, delta: number) => {
    if (locked || submitted.current || triesLeft === 0) return;
    const now = performance.now();
    if (now - lastTick.current >= SAFE_TICK_GAP_MS) {
      lastTick.current = now;
      soundCue("safe.click");
    }
    setDials((current) =>
      current.map((digit, index) => (index === dial ? (digit + delta + shape.max + 1) % (shape.max + 1) : digit)),
    );
  };

  // The clues a wrong try left standing, tapped one after another (display only).
  const tickTimers = useRef<number[]>([]);
  useEffect(() => () => tickTimers.current.forEach((t) => window.clearTimeout(t)), []);

  const tryIt = () => {
    if (locked || submitted.current || triesLeft === 0 || !isSafe) return;
    if (slipsPuzzle && !settled) {
      // No Try yet, and nothing said about the codes still possible.
      setNeedClue((n) => n + 1);
      playWrong();
      return;
    }
    const next = [...tries, [...dials]];
    const log: SafeMove[] = [...moves, { code: [...dials] }];
    if (slipsPuzzle) setMoves(log);
    setTries(next);
    // The handle turns and the bolts test the code: a latch clunk.
    soundCue("safe.tryIn");
    // Only the server knows the combination; a wrong-looking try just shakes.
    const opened = clues.every((clue) => clueHolds(clue, dials));
    if (opened) {
      submitted.current = true;
      // The opening's one sound is `safe.solve` (useSolveFx, this same render): its slot plays pz_safe_open and stands in
      // for the generic lock / correct of that moment (sound.ts ownMomentReplaces; 15 Nov 2026, Joe).
      onSubmit(slipsPuzzle ? encodeSlipLog(log, dials) : encodeSafeTries(next, shape));
      return;
    }
    playWrong();
    soundCue("safe.wrongTry");
    // The door jolts against its bolts (the kit's "wrong"); the broken clues flash on the card.
    gameFx("wrong", live ? vaultRef.current : doorRef.current, { silent: true });
    if (live) {
      // The clues the try held answer in turn with a small tap.
      tickTimers.current.forEach((t) => window.clearTimeout(t));
      const held = clues.map((clue, i) => (clueHolds(clue, dials) ? i : -1)).filter((i) => i >= 0);
      held.forEach((index, k) => {
        tickTimers.current.push(
          window.setTimeout(() => {
            soundCue("safe.clueTick", 1 + k * 0.06);
            gameFx("tap", cardRef.current?.querySelector(`[data-sc-clue="${index}"]`), { silent: true });
          }, 260 + k * 110),
        );
      });
    }
    if (next.length >= shape.tries) {
      submitted.current = true;
      onSubmit(encodeSafeTries(next, shape));
    }
  };

  // Desktop keys: ← → (A/D) choose which drum ↑ ↓ (W/S) turn, as its ▲ ▼ do (outlined once a key is
  // used; the first drum to start); Enter = Try.
  const keyDial = useRef(0);
  const [shownDial, setShownDial] = useState<number | null>(null);
  useGameKeys((kind, key, event) => {
    if (!isSafe) return false;
    const dir = directionOf(key);
    const used = dir !== null || key === "Enter";
    if (!used || kind !== "down") return used;
    if (dir === "left") keyDial.current = Math.max(0, keyDial.current - 1);
    else if (dir === "right") keyDial.current = Math.min(dials.length - 1, keyDial.current + 1);
    else if (dir) {
      if (!(locked || triesLeft === 0)) step(keyDial.current, dir === "up" ? 1 : -1);
    } else if (!event.repeat && !(locked || triesLeft === 0)) tryIt();
    if (dir) setShownDial(keyDial.current);
    return true;
  });

  // depthRev 1: opening with a try to spare is a clean crack (the top 50 by speed: all of it on try 1, half on try 2).
  // The scoring standard (depthRev 3): the clean crack is full only with no wrong try (2.5 off each).
  const cleanLine =
    isSafe && usesDepth(puzzle) && (usesStandard(puzzle) ? triesLeft === shape.tries : triesLeft > 1)
      ? { on: true, text: "Clean crack if this try opens it" }
      : isSafe && usesDepth(puzzle) && usesStandard(puzzle) && tries.length > 0
        ? { on: false, text: "Clean crack is first try only" }
        : null;


  // ------------------------------------------------------------------ the finish
  const boardRef = useRef<HTMLDivElement>(null);
  const end = useRoundEnd("safe")?.outcome.result;
  useEffect(() => {
    if (end) soundCue(end === "win" ? "safe.goldOpen" : "safe.lockOut");
  }, [end]);
  /** For the loss's shutters: the dials the open clues do not hold where they stand, worked out from what the player can read. */
  const loose = useMemo(() => {
    if (end !== "loss" || !isSafe) return dials.map(() => false);
    if (slipsPuzzle) {
      const facts = knownFacts(slipsPuzzle, openedSlips, values);
      return dials.map((d, i) => countCodes(shape.dials, shape.max, [...facts, { dials: [i], holds: (code) => code[i] !== d }], 1) > 0);
    }
    const code = safeSolutions(clues, 1, shape)[0];
    return dials.map((d, i) => d !== code?.[i]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [end]);
  const shown = useRef<() => SafeEnd | null>(() => null);
  shown.current = () => {
    const [board, card, vault] = [boardRef.current, cardRef.current, vaultRef.current];
    return board && card && vault ? { dials, loose, cardTop: card.offsetTop, top: vault.offsetTop, h: vault.offsetHeight, w: board.offsetWidth } : null;
  };
  const finish = useMemo(() => safeFinish(() => shown.current()), []);

  // Development only (the review frames, scripts/shots/logic-redesign-shots.ts): the code on the dials as an opening try,
  // worked out from the public clues (the card has exactly one code), without sending it.
  useEffect(() => {
    if (!import.meta.env.DEV || !isSafe) return;
    const w = window as unknown as { __duelzSolveForShots?: () => void };
    const solve = () => {
      const found = slipsPuzzle && !settled ? undefined : safeSolutions(clues, 1, shape)[0];
      if (!found) return;
      submitted.current = true;
      setDials(found);
      setTries([found]);
    };
    w.__duelzSolveForShots = solve;
    return () => {
      if (w.__duelzSolveForShots === solve) delete w.__duelzSolveForShots;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isSafe]);

  if (!isSafe) return null;

  if (!live) return legacyBoard();

  const wait = slipsPuzzle !== null && !settled;
  // The card's own clues, then the sealed ones; Expert's locked clue stands beside the one that opens it.
  const own = slipsPuzzle ? puzzle.clues : clues;
  const slips = slipsPuzzle?.slips ?? [];
  const total = own.length + slips.length;
  const cols = slips.length > 0 && total > 5 ? 2 : 1;
  const rows = Math.ceil(total / cols);
  const order = slipOrder(slips, own.length, cols);
  const linked = slips.findIndex((s) => s.needs !== undefined);
  const cells = own.length + order.indexOf(linked);
  return (
    <LbStage
      data-game-controls="actions"
      game="safe"
      count={
        !slipsPuzzle ? (
          `${triesLeft} ${triesLeft === 1 ? "try" : "tries"}`
        ) : (
          <>
            <span data-sc-keys={keysLeft} aria-label={keysLeft > 0 ? undefined : "No free keys left: another clue costs 5"}>{`${Math.max(0, keysLeft)} ${keysLeft === 1 ? "key" : "keys"}`}</span>
            {keysLeft <= 0 && wait ? <span>Next clue −5</span> : null}
          </>
        )
      }
      scene={paintVaultRoom}
      finish={finish}
      boardRef={boardRef}
      cols={3}
      rows={4}
      top={41}
      fill
      attrs={{ "data-logic-solved": solving ? "" : undefined, "data-sf-wait": wait && !end ? "" : undefined, "data-sf-end": end }}
      controls={<LbButton disabled={locked || triesLeft === 0} onPress={tryIt}>Try</LbButton>}
    >
      <div ref={boardRef} className="sf-live">
        <div
          ref={cardRef}
          data-sc-card=""
          className="sf-card"
          data-cols={cols}
          data-tight={cols === 1 && rows > 5 ? "" : undefined}
          style={{ "--sf-cols": cols, "--sf-rows": rows, "--sf-share": cols === 2 ? 0.531 : 0.52 } as CSSProperties}
        >
          {own.map((clue, index) => (
            <p key={clue.text} data-sc-clue={index} data-broken={broken.has(index) ? "" : undefined} aria-label={`${clue.text}${broken.has(index) ? ", broken by your last try" : ""}`} className="sf-clue">
              {broken.has(index) ? <span aria-hidden="true" className="sf-broken">✕</span> : null}
              <ClueCells line={clueLine(clue.text)} />
            </p>
          ))}
          {order.map((i) => {
            const slip = slips[i]!;
            const opening = openedSlips.includes(i);
            const value = values[i];
            const known = opening && typeof value === "number";
            const lockedBy = slip.needs !== undefined && !openedSlips.includes(slip.needs) ? slip.needs : null;
            const at = known ? clues.findIndex((c) => c.text === slipText(slip, value)) : -1;
            const isBroken = known && broken.has(at);
            return (
              <button
                key={i}
                type="button"
                data-sc-slip={i}
                data-sc-clue={known ? at : undefined}
                data-known={known ? "" : undefined}
                data-opening={opening && !known ? "" : undefined}
                data-broken={isBroken ? "" : undefined}
                disabled={opening || lockedBy !== null || locked || waiting || submitted.current}
                onClick={() => openSlip(i)}
                aria-label={`Clue ${slipName(i)}: ${slipText(slip, known ? value : null)}${isBroken ? ", broken by your last try" : known ? ", open" : lockedBy !== null ? `, opens after ${slipName(lockedBy)}` : ", sealed"}`}
                className="sf-clue"
              >
                {isBroken ? <span aria-hidden="true" className="sf-broken">✕</span> : null}
                {known ? (
                  <ClueCells line={clueLine(slipText(slip, value))} />
                ) : (
                  <ClueCells line={sealedLine(slip)}>
                    <span className="sf-key">{lockedBy !== null ? <LockArt /> : <KeyArt />}</span>
                  </ClueCells>
                )}
              </button>
            );
          })}
          {linked >= 0 && !openedSlips.includes(slips[linked]!.needs!) ? <LinkLine row={Math.floor(cells / cols)} /> : null}
        </div>
        <div ref={vaultRef} data-sc-vault="" data-game-controls="dial" className="sf-vault">
          {(["tl", "tr", "bl", "br"] as const).map((c) => (
            <i key={c} aria-hidden="true" className="sf-screw" data-corner={c} />
          ))}
          <div className="sf-drums" data-dials={shape.dials} data-many={shape.dials > 4 ? "" : undefined} data-key-dial={shownDial ?? undefined} style={{ "--sf-n": shape.dials } as CSSProperties}>
            {dials.map((digit, dial) => (
              <VaultDrum key={dial} digit={digit} order={dial} max={shape.max} disabled={locked || triesLeft === 0} keyed={shownDial === dial} onStep={(delta) => step(dial, delta)} />
            ))}
          </div>
          {wait && !end ? <p key={needClue} role="status" className="sf-say" data-asked={needClue > 0 ? "" : undefined}>Need another clue</p> : null}
        </div>
      </div>
    </LbStage>
  );

  /** Today's board (an intro demo, a reveal's neighbours, the checks' bare mounts): unchanged, so demo touches land. */
  function legacyBoard() {
    return (
      <div data-logic-stage="safe" data-logic-solved={solving ? "" : undefined} data-stage-column="2" className="relative flex min-h-0 flex-1 flex-col gap-2">
        <span aria-hidden="true" className="logic-calm-glow" />
        <div data-game-arena="logic">
          <div className="logic-safe-card w-full rounded-lg border border-border px-3 py-2">
            {isSafe &&
              puzzle.clues.map((clue, index) => (
                <p
                  key={clue.text}
                  data-broken={broken.has(index) ? "" : undefined}
                  className="safe-clue-text logic-safe-clue text-center leading-[1.45]"
                >
                  {broken.has(index) ? <span className="logic-safe-broken-mark" aria-label="Broken by your last try: ">✕ </span> : null}
                  <ClueWords text={clue.text} />
                </p>
              ))}
          </div>

          <div className="logic-safe-vault relative mx-auto w-4/5">
            <span aria-hidden="true" className="logic-safe-inside"><i /><i /><i /></span>
            <div
              ref={doorRef}
              data-game-controls="dial" className={`safe-metal-panel logic-safe-door relative flex w-full flex-col items-center justify-center gap-1 rounded-lg border-2 border-border p-1 ${opened ? "logic-safe-door-open" : ""}`}
            >
              <span aria-hidden="true" className="logic-safe-hinge" />
              {/* The bolts: they slide back one by one when the right code opens the door (Logic overhaul 1). */}
              <span aria-hidden="true" className="logic-safe-bolts"><i /><i /><i /></span>
              <span aria-hidden="true" className="logic-rivet" data-corner="tl" />
              <span aria-hidden="true" className="logic-rivet" data-corner="tr" />
              <span aria-hidden="true" className="logic-rivet" data-corner="bl" />
              <span aria-hidden="true" className="logic-rivet" data-corner="br" />
              <div className="logic-safe-drums flex gap-2" data-dials={shape.dials} data-key-dial={shownDial ?? undefined}>
                {dials.map((digit, dial) => (
                  <Dial
                    key={dial}
                    digit={digit}
                    order={dial}
                    max={shape.max}
                    disabled={locked || triesLeft === 0}
                    onStep={(delta) => step(dial, delta)}
                  />
                ))}
              </div>
              <p className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
                tries left <span className="text-primary">{triesLeft}</span>
                {cleanLine?.on ? (
                  <span className="d6-clean" data-clean-crack="on"> · clean crack if this try opens it</span>
                ) : cleanLine ? (
                  <span className="d6-clean" data-clean-crack="off"> · clean crack is first try only</span>
                ) : null}
              </p>
            </div>
          </div>
        </div>

        <button
          type="button"
          disabled={locked || triesLeft === 0}
          onClick={tryIt}
          data-game-controls="actions" className="h-12 shrink-0 rounded-xl bg-primary font-display text-base font-bold uppercase tracking-widest text-primary-foreground disabled:opacity-40"
        >
          Try
        </button>
      </div>
    );
  }
}

/**
 * The reveal (Logic overhaul 1, 15 Nov 2026): the code on big drums; each of your tries as a row of small drums, the
 * dials that matched the code green and the others red; the clues marked for your last try (✓ held, ✕ broken); and
 * the numbers behind the score (tries used, best dials right, a clean crack).
 */
/** Stage 12's puzzle finish: what an answer achieved, in plain words (display only; src/lib/finish/achieved.ts). */
function achieved(puzzle: PuzzleData, answer: string): Achieved | null {
  if (puzzle.type !== "safe") return null;
  // The reveal's "Best dials of N"; the public half (the buzzer, no code) counts the clues the last try holds.
  const shape = safeShapeOf(puzzle);
  if (isSafeSlips(puzzle)) {
    const run = replaySlips(puzzle, answer);
    return run.solved ? count(shape.dials, shape.dials, "dials right", { one: "dial right" }) : count(run.opened.length, puzzle.slips!.length, "clues opened", { one: "clue opened" });
  }
  const tries = decodeSafeTries(answer, shape);
  if (puzzle.combination?.length) {
    const combination = puzzle.combination;
    return count(tries.reduce((most, t) => Math.max(most, dialsCorrect(t, combination)), 0), shape.dials, "dials right", { one: "dial right" });
  }
  const last = tries[tries.length - 1];
  const held = last ? puzzle.clues.length - brokenClues(puzzle.clues, last).length : 0;
  return count(held, puzzle.clues.length, "clues met", { one: "clue met" });
}

function Reveal({ puzzle, myAnswer, myCorrect }: PuzzleRevealProps) {
  if (puzzle.type !== "safe") return null;
  const shape = safeShapeOf(puzzle);
  const combination = puzzle.combination;
  if (!combination?.length) return <p>Combination unavailable</p>;
  const run = isSafeSlips(puzzle) ? replaySlips(puzzle, myAnswer ?? "") : null;
  const lines = puzzle.clues.length + (puzzle.slips?.length ?? 0);
  const tries = run?.tries ?? decodeSafeTries(myAnswer ?? "", shape);
  const last = tries[tries.length - 1];
  const broken = new Set(run ? [] : brokenClues(puzzle.clues, last));
  const best = tries.reduce((most, t) => Math.max(most, dialsCorrect(t, combination)), 0);
  const clean = run ? myCorrect && run.extraKeys === 0 && tries.length === 1 : myCorrect && usesDepth(puzzle) && (usesStandard(puzzle) ? tries.length === 1 : tries.length < shape.tries);

  return (
    <div className="logic-reveal">
      <div className="logic-reveal-board sf-reveal flex-col gap-3">
        <div data-safe-code="">
          <DrumRow digits={combination} small={combination.length > 4} />
        </div>
        {tries.length ? (
          <div data-safe-tries="" className="logic-safe-tries">
            {tries.map((t, i) => (
              <div key={i} className="logic-safe-try" aria-label={`Try ${i + 1}: ${t.join(" ")}, ${dialsCorrect(t, combination)} dials right`}>
                <span className="logic-safe-try-label">Try {i + 1}</span>
                {t.map((digit, dial) => (
                  <span key={dial} className="logic-safe-try-dial" data-right={digit === combination[dial] ? "" : undefined}>
                    {digit}
                  </span>
                ))}
              </div>
            ))}
          </div>
        ) : null}
        <ul
          data-safe-clues=""
          className="sf-card"
          data-still=""
          data-cols={lines > 5 && run ? 2 : 1}
          data-tight=""
          style={{ "--sf-cols": lines > 5 && run ? 2 : 1 } as CSSProperties}
        >
          {puzzle.clues.map((clue, index) => (
            <li key={clue.text} className="sf-clue" data-broken={last && broken.has(index) ? "" : undefined} aria-label={clue.text}>
              {last && broken.has(index) ? <span aria-hidden="true" className="sf-broken">✕</span> : null}
              <ClueCells line={clueLine(clue.text)} />
            </li>
          ))}
          {run
            ? puzzle.slips!.map((slip, i) => {
                const text = slipText(slip, puzzle.slipValues?.[i] ?? null);
                const was = run.opened.includes(i);
                return (
                  <li key={`slip${i}`} className="sf-clue" data-opened={was ? "" : undefined} data-sealed={was ? undefined : ""} aria-label={`${text}${was ? ", opened" : ", still sealed"}`}>
                    <ClueCells line={clueLine(text)} />
                  </li>
                );
              })
            : null}
        </ul>
        {run && run.opened.length < puzzle.slips!.length ? <p className="sf-note">Faded clues were still sealed</p> : null}
      </div>
      <RevealFacts
        items={[
          run ? { label: "Clues opened", value: `${run.opened.length} (${puzzle.keys} free)` } : { label: `Tries of ${shape.tries}`, value: tries.length },
          run ? run.tries.length > 1 && { label: "Wrong tries", value: run.tries.length - (run.solved ? 1 : 0), tone: "bad" as const } : null,
          { label: `Best dials of ${shape.dials}`, value: myCorrect ? shape.dials : tries.length ? best : "No try", tone: myCorrect ? "good" : undefined },
          myCorrect && { label: "Clean crack", value: clean ? "Yes" : "No", tone: clean ? "gold" : undefined },
        ]}
      />
    </div>
  );
}

/** The combination is generated and checked on the server; clues are public. */
export const safeCrackerPuzzle: PuzzleDefinition = {
  key: "safe",
  name: gameDisplayName("safe"),
  category: "logic",
  timeLimitMs: SAFE_TIME_MS,
  revealMs: 8_000,
  generate: () => ({ type: "safe", clues: [] }) satisfies SafePuzzleData,
  check: () => false,
  revealHeading: "The combination",
  introLine: (puzzle) => {
    if (puzzle.type !== "safe") return null;
    const { dials, max } = safeShapeOf(puzzle);
    return dials === 4 && max === 9 ? null : `Your round uses ${dials} dials (0–${max})`;
  },
  IntroExample,
  Stage: memo(Stage, sameLockedBoard),
  Reveal,
  achieved,
  roundEnd: puzzleRoundEnd({
    finishMs: SAFE_FINISH_MS,
    Box: LockPlateBox,
    // The signed lines, from the stored dials and the deal's own lock.
    line: ({ correct, puzzle, extra: { dialsRight } }) => {
      if (puzzle.type !== "safe" || typeof dialsRight !== "number") return null;
      const dials = countWord(safeShapeOf(puzzle).dials);
      return correct ? `All ${dials} dials aligned.` : `${dialsRight ? capital(countWord(dialsRight)) : "None"} of ${dials} dials aligned.`;
    },
  }),
};
