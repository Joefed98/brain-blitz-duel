import { gameDisplayName } from "@/lib/duel/gameNames";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";

import { useSwipe } from "@/components/puzzles/GridDrag";
import { ArcadeControlButton } from "@/components/puzzles/ArcadeControlButton";
import { Button } from "@/design/components";
import { DIAL_MARKS, brokenClues, clueHolds, dialsCorrect, decodeSafeTries, encodeSafeDraft, encodeSafeTries, safeShapeOf, safeSolutions } from "@/lib/duel/safe";
import { codesLeft, encodeSlipLog, isSafeSlips, replaySlips, slipClue, slipName, slipText, type SafeMove } from "@/lib/duel/logicDec22/safeRules";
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
import "@/polish-logic/safe-redesign.css";
import { useBoardFinish } from "@/components/frame/PuzzleFrame";
import { BOARD_FINISH_REDUCED_MS } from "@/lib/frame/puzzleFrame";
import { useInFrame } from "@/components/puzzles/batchP/LiveSummary";
import { batterySaverOn, canvasRatio } from "@/lib/battery";
import { prefersReducedMotion } from "@/lib/motion";
import { markWebglFailed } from "@/lib/three/gate";
import { loadSafeVault, safeVaultWanted } from "@/lib/three/safeVaultGate";
import { SAFE_DOOR_OPEN_DEG, safeVaultPerspective, type SafeVaultLayout, type SafeVaultView } from "@/lib/three/safeVaultTypes";

/** The shortest gap between two dial ticks (a held arrow steps every 160 ms; a fast swipe can step faster). */
export const SAFE_TICK_GAP_MS = 60;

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
  const swipe = useSwipe((dir) => onStep?.(dir === "U" ? 1 : -1), {
    disabled: disabled || !onStep,
  });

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
    <div className="flex flex-col items-center gap-3">
      <div className="flex gap-2">
        {[4, 8, 7].map((digit, i) => (
          <div key={i} className="flex flex-col items-center gap-1">
            <span className="text-lg font-bold text-foreground"><ClueText text={DIAL_MARKS[i]!} /></span>
            <Dial digit={digit} order={i} compact gold />
          </div>
        ))}
      </div>
      <div className="text-center text-base font-semibold text-foreground">
        <p><ClueText text="② is higher than ①" /></p>
        <p><ClueText text="① + ② = 12" /></p>
        <p><ClueText text="① and ② differ by 4" /></p>
        <p><ClueText text="② + ③ = 15" /></p>
        <p className="text-muted-foreground"><ClueText text="① or ③ higher?" /> still sealed</p>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ the vault (the Logic redesign, 14 Dec 2026)
 * Joe's round-2 design, signed off in round 3: a vault door with bolts, hinges, locking pins and a spoked wheel, drum
 * dials, the tries as lamps and the clues on a paper card that grows up into the spare height. The live round only (the
 * puzzle frame); an intro demo, a reveal and the checks' bare mounts keep today's board, so recorded demo touches land
 * where they did. Display only: the dials, tries, drafts and answers are today's exactly. */

/** The vault's frame padding round the door, and the door's hinge gap and right margin (px). */
const VAULT_PAD = 10;
const DOOR_LEFT = VAULT_PAD + 8;
const DOOR_RIGHT = VAULT_PAD + 6;
/** Inside the door: its padding, the lamp row and its gap, an arrow's drawn height, the dial number row (px). */
const DOOR_PAD = 10;
const TOP_ROW = 30;
const TOP_GAP = 4;
const ARROW_H = 32;
const INDEX_H = 14;
const DRUM_SIDE = 16;
/** The card's padding and a clue line's height for its size (the gallery's 1.35). */
const CARD_PAD = 28;
const CLUE_LINE = 1.35;
const CLUE_MIN = 15;
const CLUE_MAX = 24;
/** The gap between the card and the vault (px). */
const BOARD_GAP = 10;
/** The board's own finishes: how long each runs before the shared tally and the reveal (ms). */
export const SAFE_WIN_MS = 1_400;
export const SAFE_LOSS_MS = 1_300;

export interface SafeVaultPlan {
  /** The board's width; the card's height and its clue size; the vault's height. */
  width: number;
  cardH: number;
  clueSize: number;
  vaultH: number;
  door: { x: number; y: number; w: number; h: number };
  drum: { w: number; h: number; gap: number; font: number };
}

/**
 * The live vault's sizes for an arena `w` × `h` px (pure, so a check can prove it): every drum in ONE row, as wide as the
 * door allows (the Expert strip shrinks with the door and never leaves the screen), the door its drums' height, and the
 * clue card all the height left, its clues 15–24 px; where that would fall under 15 px the drums give height first (down to
 * 56 px), with all remaining space reserved for clues.
 */
export function safeVaultPlan(w: number, h: number, dials: number, clues: number): SafeVaultPlan {
  const width = Math.max(240, Math.floor(Math.min(w, 430)));

  const doorW = width - DOOR_LEFT - DOOR_RIGHT;
  const gap = dials >= 6 ? 4 : dials === 5 ? 6 : 8;
  const side = dials >= 6 ? DRUM_SIDE + 2 : DRUM_SIDE;
  const drumW = Math.max(30, Math.floor(Math.min(70, (doorW - 2 * side - (dials - 1) * gap) / dials)));
  const doorFor = (dh: number) => DOOR_PAD * 2 + TOP_ROW + TOP_GAP + ARROW_H * 2 + INDEX_H + dh;
  const sizeFor = (dh: number, room: number) => {
    const vaultH = doorFor(dh) + VAULT_PAD * 2;
    const cardH = Math.max(90, room - vaultH - BOARD_GAP);
    return { vaultH, cardH, size: (cardH - CARD_PAD) / Math.max(1, clues) / CLUE_LINE };
  };
  let dh = Math.round(Math.min(104, Math.max(56, drumW * 1.5)));
  const room = h;
  let s = sizeFor(dh, room);
  // Give spare line spacing to the vault without shrinking the printed clues.
  const reserve = Math.min(CLUE_MAX, Math.floor(s.size));
  const spare = s.cardH - CARD_PAD - clues * reserve * CLUE_LINE;
  dh += Math.max(0, Math.min(84, Math.floor(spare * 0.68)));
  s = sizeFor(dh, room);
  if (s.size < CLUE_MIN) {
    dh = Math.max(56, Math.floor(dh - (CLUE_MIN - s.size) * clues * CLUE_LINE));
    s = sizeFor(dh, room);
  }
  const clueSize = Math.floor(Math.min(CLUE_MAX, Math.max(12, s.size)));
  const font = Math.round(Math.max(16, Math.min(drumW * 0.52, dh * 0.34, 34)));
  return {
    width,
    cardH: Math.floor(s.cardH),
    clueSize,
    vaultH: s.vaultH,
    door: { x: DOOR_LEFT, y: VAULT_PAD, w: doorW, h: doorFor(dh) },
    drum: { w: drumW, h: dh, gap, font },
  };
}

/** A clue line with each ①…⑥ drawn as a ringed dial number (the card's own ink). */
function ClueText({ text }: { text: string }) {
  const parts = text.split(/([①②③④⑤⑥])/u).filter((p) => p.trim() !== "");
  return (
    <>
      {parts.map((part, i) => {
        const dial = DIAL_MARKS.indexOf(part);
        return dial >= 0 ? (
          <span key={i} className="sc-mark" aria-label={`dial ${dial + 1}`}>
            {dial + 1}
          </span>
        ) : (
          <span key={i}>{part}</span>
        );
      })}
    </>
  );
}

const Chevron = ({ up }: { up: boolean }) => (
  <svg aria-hidden="true" width="22" height="12" viewBox="0 0 22 12">
    <path d={up ? "M3 10 11 3l8 7" : "M3 2l8 7 8-7"} fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** The spoked wheel (the 2D vault's; the 3D vault draws its own and hides this one). */
function Wheel({ size, deg }: { size: number; deg: number }) {
  const r = size / 2;
  return (
    <svg className="sc-wheel" aria-hidden="true" width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ transform: `rotate(${deg}deg)` }}>
      <circle cx={r} cy={r} r={r * 0.72} fill="none" className="sc-wheel-ring" strokeWidth={size * 0.06} />
      {[0, 120, 240].map((a) => {
        const t = (a * Math.PI) / 180;
        return (
          <g key={a}>
            <line x1={r} y1={r} x2={r + Math.cos(t) * r * 0.86} y2={r + Math.sin(t) * r * 0.86} className="sc-wheel-spoke" strokeWidth={size * 0.11} strokeLinecap="round" />
            <circle cx={r + Math.cos(t) * r * 0.86} cy={r + Math.sin(t) * r * 0.86} r={size * 0.09} className="sc-wheel-knob" />
          </g>
        );
      })}
      <circle cx={r} cy={r} r={size * 0.17} className="sc-wheel-hub" />
    </svg>
  );
}

/** One drum in the door: the up arrow, the window with its gold roll, the down arrow and the dial's number. */
function VaultDrum({
  digit,
  max,
  order,
  size,
  onStep,
  disabled,
  keyed,
}: {
  digit: number;
  max: number;
  order: number;
  size: SafeVaultPlan["drum"];
  onStep: (delta: number) => void;
  disabled: boolean;
  keyed: boolean;
}) {
  const repeat = useRef<ReturnType<typeof setInterval> | null>(null);
  const previous = usePrevious(digit);
  const roll = previous === undefined || previous === digit ? "" : (digit - previous + max + 1) % (max + 1) === 1 ? "logic-roll-up" : "logic-roll-down";
  const swipe = useSwipe((dir) => onStep(dir === "U" ? 1 : -1), { disabled });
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
    <ArcadeControlButton
      type="button"
      disabled={disabled}
      onPressStart={() => hold(delta)}
      onPressEnd={stop}
      aria-label={delta > 0 ? "Up" : "Down"}
      data-sc-arrow={delta > 0 ? "up" : "down"}
      className="sc-arrow"
      style={{ height: ARROW_H }}
    >
      <Chevron up={delta > 0} />
    </ArcadeControlButton>
  );
  const ghost = Math.max(10, Math.round(size.font * 0.5));
  return (
    <div className="sc-drum" style={{ width: size.w, "--logic-i": order } as CSSProperties}>
      {arrow(1)}
      <div
        {...swipe}
        data-sc-dial={order}
        data-keyed={keyed ? "" : undefined}
        className="safe-dial-drum sc-window rounded-md"
        style={{ height: size.h, touchAction: "none" }}
      >
        <div className="sc-roll" style={{ fontSize: size.font }}>
          <span aria-hidden="true" className="sc-ghost" style={{ fontSize: ghost }}>{(digit + 1) % (max + 1)}</span>
          <span key={digit} className={`sc-digit ${roll}`}>{digit}</span>
          <span aria-hidden="true" className="sc-ghost" style={{ fontSize: ghost }}>{(digit + max) % (max + 1)}</span>
        </div>
      </div>
      {arrow(-1)}
      <span aria-hidden="true" className="sc-index" style={{ height: INDEX_H }}>{order + 1}</span>
    </div>
  );
}

/** The wheel's turn on each try (a quarter) and the opening spin (degrees). */
const WHEEL_TRY_DEG = 90;
const WHEEL_OPEN_DEG = 300;
/** The win's beats (ms from its start): the wheel spins, the pins draw back, the door swings, the gold lights. */
const WIN_SPIN = [0, 420] as const;
const WIN_PINS = [260, 560] as const;
const WIN_SWING = [480, 1_250] as const;
const WIN_GLOW = [700, 1_300] as const;
/** The loss: each lamp turns red in turn, then each drum rolls to the code. */
const LOSS_LAMP_MS = 130;
const LOSS_ROLL_FROM = 380;
const LOSS_ROLL_STEP = 55;
const LOSS_DRUM_GAP = 90;

const span = (t: number, [a, b]: readonly [number, number]) => Math.max(0, Math.min(1, (t - a) / (b - a)));
const ease = (x: number) => (x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2);

/** A number that eases to its target over `ms` (display only; at once under reduced motion or Battery saver). */
function useEased(target: number, ms: number): number {
  const [shown, setShown] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    const start = from.current;
    if (start === target) return;
    if (typeof requestAnimationFrame === "undefined" || prefersReducedMotion() || batterySaverOn()) {
      from.current = target;
      setShown(target);
      return;
    }
    const t0 = performance.now();
    let raf = 0;
    const tick = () => {
      const k = Math.min(1, (performance.now() - t0) / ms);
      const v = start + (target - start) * (1 - (1 - k) ** 3);
      from.current = v;
      setShown(v);
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return shown;
}

interface VaultPose {
  open: number;
  pins: number;
  wheelDeg: number;
  glow: number;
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

  // The live vault's wheel turns a quarter on every try (display only).
  const [wheelBase, setWheelBase] = useState(0);
  // The clues a wrong try left standing, checked off one after another (display only; the broken ones flash as before).
  const [ticked, setTicked] = useState(0);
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
    // The handle turns and the bolts test the code: a latch clunk and a quarter turn of the wheel.
    soundCue("safe.tryIn");
    setWheelBase((d) => d + WHEEL_TRY_DEG);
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
      // The lamp just spent dims with a small tap; the clues the try held are checked off in turn.
      gameFx("tap", vaultRef.current?.querySelector(`[data-sc-lamp="${next.length - 1}"]`), { silent: true });
      tickTimers.current.forEach((t) => window.clearTimeout(t));
      setTicked(0);
      const held = clues.map((clue, i) => (clueHolds(clue, dials) ? i : -1)).filter((i) => i >= 0);
      held.forEach((index, k) => {
        tickTimers.current.push(
          window.setTimeout(() => {
            setTicked(k + 1);
            soundCue("safe.clueTick", 1 + k * 0.06);
            gameFx("tap", cardRef.current?.querySelector(`[data-sc-clue="${index}"] .sc-tick`), { silent: true });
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


  // ------------------------------------------------------------------ the live vault's layout, 3D layer and finishes
  const arenaRef = useRef<HTMLDivElement>(null);
  // A row of two slips is as tall as two and a half lines, enough to tap.
  const clueCount = isSafe ? puzzle.clues.length + Math.ceil((slipsPuzzle?.slips?.length ?? 0) / 2) * 2.5 : 0;
  const [plan, setPlan] = useState<SafeVaultPlan>(() => safeVaultPlan(360, 560, shape.dials, clueCount));
  useLayoutEffect(() => {
    const arena = arenaRef.current;
    if (!live || !arena) return;
    const measure = () => {
      const cs = getComputedStyle(arena);
      const w = arena.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0);
      const h = arena.clientHeight - (parseFloat(cs.paddingTop) || 0) - (parseFloat(cs.paddingBottom) || 0);
      if (w <= 0 || h <= 0) return;
      const next = safeVaultPlan(w, h, shape.dials, clueCount);
      setPlan((p) => (JSON.stringify(p) === JSON.stringify(next) ? p : next));
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(arena);
    return () => ro.disconnect();
  }, [live, shape.dials, clueCount]);
  // Every clue on one line: the size steps down until the widest fits (never under 12 px; then it may take two lines).
  const [clueShrink, setClueShrink] = useState(0);
  useLayoutEffect(() => setClueShrink(0), [plan.clueSize, plan.width]);
  const clueSize = Math.max(12, plan.clueSize - clueShrink);
  useLayoutEffect(() => {
    const card = cardRef.current;
    if (!live || !card || clueSize <= 12) return;
    const over = [...card.querySelectorAll<HTMLElement>("[data-sc-clue] .sc-clue-text")].some((el) => el.scrollWidth > el.clientWidth + 0.5);
    if (over) setClueShrink((s) => s + 1);
  });

  const [finish, setFinish] = useState<"win" | "loss" | null>(null);
  const [finishAt, setFinishAt] = useState(0);
  const [now, setNow] = useState(0);
  const [reducedFinish, setReducedFinish] = useState(false);
  /** The code, for the loss's drums: worked out on the phone from the public clues (each card has exactly one). */
  const code = useMemo(() => (isSafe && finish === "loss" && (!slipsPuzzle || settled) ? safeSolutions(clues, 1, shape)[0] ?? null : null), [finish, isSafe]); // eslint-disable-line react-hooks/exhaustive-deps
  useBoardFinish({
    win: ({ reduced }) => {
      setReducedFinish(reduced);
      setFinishAt(performance.now());
      setFinish("win");
      soundCue("safe.goldOpen");
      const inside = vaultRef.current?.querySelector("[data-sc-inside]");
      window.setTimeout(() => gameFx("win", inside, { silent: true }), reduced ? 0 : WIN_SWING[0] + 300);
      return reduced ? BOARD_FINISH_REDUCED_MS : SAFE_WIN_MS;
    },
    loss: ({ reduced }) => {
      setReducedFinish(reduced);
      setFinishAt(performance.now());
      setFinish("loss");
      soundCue("safe.lockOut");
      return reduced ? BOARD_FINISH_REDUCED_MS : SAFE_LOSS_MS;
    },
  });
  // The finish's clock (display only): a frame loop while it plays, then still. Under reduced motion it lands at once.
  useEffect(() => {
    if (!finish) return;
    if (reducedFinish || typeof requestAnimationFrame === "undefined") {
      setNow(finishAt + 5_000);
      return;
    }
    let raf = 0;
    const end = finishAt + (finish === "win" ? SAFE_WIN_MS : SAFE_LOSS_MS) + 200;
    const tick = () => {
      const t = performance.now();
      setNow(t);
      if (t < end) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [finish, finishAt, reducedFinish]);
  const t = finish ? now - finishAt : 0;
  const wheelShown = useEased(wheelBase, 420);
  const pose: VaultPose =
    finish === "win"
      ? { open: ease(span(t, WIN_SWING)), pins: 1 - ease(span(t, WIN_PINS)), wheelDeg: wheelShown + WHEEL_OPEN_DEG * ease(span(t, WIN_SPIN)), glow: span(t, WIN_GLOW) }
      : { open: 0, pins: 1, wheelDeg: wheelShown, glow: 0 };
  // The loss: each drum rolls from where it stood to the code, a digit every LOSS_ROLL_STEP ms, the drums in turn.
  const shownDials = dials.map((d, i) => {
    if (finish !== "loss" || !code) return d;
    const target = code[i] ?? d;
    const steps = (target - d + shape.max + 1) % (shape.max + 1);
    const k = Math.floor((t - LOSS_ROLL_FROM - i * LOSS_DRUM_GAP) / LOSS_ROLL_STEP);
    return k <= 0 ? d : (d + Math.min(steps, k)) % (shape.max + 1);
  });
  const lampsRed = finish === "loss" ? Math.min(Number.isFinite(shape.tries) ? shape.tries : 0, Math.floor(t / LOSS_LAMP_MS) + 1) : 0;

  // The 3D vault behind the DOM door (src/lib/three/games/safe3d.ts), on WebGL; the 2D (CSS) vault otherwise.
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [vault3d, setVault3d] = useState<SafeVaultView | null>(null);
  const [want3d, setWant3d] = useState(false);
  useEffect(() => {
    if (live) setWant3d(safeVaultWanted());
  }, [live]);
  useEffect(() => {
    if (!want3d) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    let alive = true;
    let view: SafeVaultView | null = null;
    void loadSafeVault().then((mod) => {
      if (!alive || !mod) return;
      try {
        view = mod.create(canvas, () => {
          markWebglFailed();
          setWant3d(false);
        });
      } catch {
        view = null;
      }
      if (!view) {
        setWant3d(false);
        return;
      }
      setVault3d(view);
    });
    return () => {
      alive = false;
      setVault3d(null);
      try {
        view?.dispose();
      } catch {
        /* display only */
      }
    };
  }, [want3d]);
  const vaultH = plan.vaultH;
  const perspective = Math.round(safeVaultPerspective(vaultH));
  const wheelD = 30;
  const layout: SafeVaultLayout = useMemo(
    () => ({
      width: plan.width,
      height: vaultH,
      door: plan.door,
      wheel: { cx: plan.door.w - DOOR_PAD - 4 - wheelD / 2, cy: DOOR_PAD + TOP_ROW / 2, d: wheelD },
      perspective,
    }),
    [plan, vaultH, perspective],
  );
  useEffect(() => {
    if (!vault3d) return;
    try {
      // The device may have turned (reduced motion, Battery saver, a slow step-down): the 2D vault from here on.
      if (!safeVaultWanted()) {
        setWant3d(false);
        return;
      }
      vault3d.draw(layout, pose, canvasRatio());
    } catch {
      markWebglFailed();
      setWant3d(false);
    }
  });
  const threeOn = want3d && vault3d !== null;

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

  const doorStyle: CSSProperties = {
    left: plan.door.x,
    top: plan.door.y,
    width: plan.door.w,
    height: plan.door.h,
    transform: pose.open > 0 ? `rotateY(${(pose.open * SAFE_DOOR_OPEN_DEG).toFixed(2)}deg)` : undefined,
    filter: pose.open > 0 && !threeOn ? `brightness(${(1 - pose.open * 0.3).toFixed(3)})` : undefined,
  };
  return (
    <div data-logic-stage="safe" data-safe-look="" data-logic-solved={solving ? "" : undefined} data-stage-column="2" className="relative flex min-h-0 flex-1 flex-col gap-2">
      <span aria-hidden="true" className="logic-calm-glow" />
      <div ref={arenaRef} data-game-arena="logic">
        <div className="sc-board" style={{ width: plan.width }}>
          <div ref={cardRef} data-sc-card="" className="logic-safe-card sc-card" style={{ height: plan.cardH, fontSize: clueSize }}>
            {(slipsPuzzle ? puzzle.clues : clues).map((clue, index) => {
              const isBroken = broken.has(index);
              const held = !isBroken && lastTry !== undefined && !opened && clueHolds(clue, lastTry);
              const heldOrder = held ? clues.slice(0, index + 1).filter((c) => clueHolds(c, lastTry!)).length : 0;
              const checked = held && heldOrder <= ticked;
              return (
                <p
                  key={clue.text}
                  data-sc-clue={index}
                  data-broken={isBroken ? "" : undefined}
                  data-held={checked ? "" : undefined}
                  className="safe-clue-text logic-safe-clue sc-clue"
                  data-wrap={clueSize <= 12 ? "" : undefined}
                >
                  <span className="sc-tick" aria-hidden={isBroken ? undefined : "true"}>
                    {isBroken ? (
                      <span className="logic-safe-broken-mark" aria-label="Broken by your last try: ">✕</span>
                    ) : checked ? (
                      "✓"
                    ) : null}
                  </span>
                  <span className="sc-clue-text">
                    <ClueText text={clue.text} />
                  </span>
                </p>
              );
            })}
            {slipsPuzzle ? (
              <div className="grid grid-cols-2 gap-1" data-sc-slips="">
                {slipsPuzzle.slips!.map((slip, i) => {
                  const at = openedSlips.indexOf(i);
                  const value = values[i];
                  const known = at >= 0 && typeof value === "number";
                  const lockedBy = slip.needs !== undefined && !openedSlips.includes(slip.needs) ? slip.needs : null;
                  const isBroken = known && broken.has(clues.findIndex((c) => c.text === slipText(slip, value)));
                  return (
                    <button
                      key={i}
                      type="button"
                      data-sc-slip={i}
                      data-open={known ? "" : undefined}
                      data-broken={isBroken ? "" : undefined}
                      disabled={at >= 0 || lockedBy !== null || locked || waiting || submitted.current}
                      onClick={() => openSlip(i)}
                      aria-label={`Clue ${slipName(i)}: ${slipText(slip, known ? value : null)}${isBroken ? ", broken by your last try" : known ? ", open" : lockedBy !== null ? `, opens after ${slipName(lockedBy)}` : ", sealed"}`}
                      className="sc-slip"
                    >
                      <span className="sc-slip-name">{isBroken ? "✕" : slipName(i)}</span>
                      <span className="sc-slip-text">
                        <ClueText text={slipText(slip, known ? value : null)} />
                        {lockedBy !== null ? <small>after {slipName(lockedBy)}</small> : at >= 0 && !known ? <small>opening</small> : null}
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : null}
          </div>

          <div
            ref={vaultRef}
            data-sc-vault=""
            data-vault-3d={threeOn ? "" : undefined}
            data-sc-finish={finish ?? undefined}
            className="sc-vault"
            style={{ height: vaultH, perspective: `${perspective}px`, "--sc-glow": pose.glow.toFixed(3) } as CSSProperties}
          >
            {want3d ? <canvas ref={canvasRef} aria-hidden="true" className="sc-canvas" /> : null}
            <span aria-hidden="true" className="sc-frame" />
            <span
              aria-hidden="true"
              data-sc-inside=""
              className="sc-inside"
              style={{ left: plan.door.x, top: plan.door.y, width: plan.door.w, height: plan.door.h }}
            >
              {Array.from({ length: 9 }, (_, i) => (
                <i key={i} />
              ))}
            </span>
            <span aria-hidden="true" className="sc-hinge" style={{ left: plan.door.x - 7, top: plan.door.y + plan.door.h * 0.22 - 18 }} />
            <span aria-hidden="true" className="sc-hinge" style={{ left: plan.door.x - 7, top: plan.door.y + plan.door.h * 0.78 - 18 }} />
            <div
              ref={doorRef}
              data-game-controls="dial"
              className="safe-metal-panel sc-door"
              data-sc-door=""
              style={doorStyle}
            >
              <span aria-hidden="true" className="sc-plate" />
              {[0.18, 0.4, 0.62, 0.84].map((p) => (
                <span key={p} aria-hidden="true" className="sc-pin" style={{ top: `calc(${p * 100}% - 6px)`, right: -9 * pose.pins - 1, width: 10 + 9 * pose.pins }} />
              ))}
              {(["tl", "tr", "bl", "br"] as const).map((c) => (
                <span key={c} aria-hidden="true" className="sc-bolt" data-corner={c} />
              ))}
              <div className="sc-top" style={{ height: TOP_ROW, marginTop: DOOR_PAD }}>
                {slipsPuzzle ? (
                  <div className="sc-lamps" role="img" data-sc-keys={keysLeft} aria-label={keysLeft > 0 ? `Keys left: ${keysLeft} of ${slipsPuzzle.keys}` : "No free keys left: another clue costs 5"}>
                    <small>{keysLeft > 0 ? "Keys" : "Next clue −5"}</small>
                    {Array.from({ length: Math.max(0, keysLeft) }, (_, i) => (
                      <span key={i} className="sc-lamp" data-state="on" />
                    ))}
                  </div>
                ) : (
                <div className="sc-lamps" role="img" aria-label={`Tries left: ${triesLeft} of ${shape.tries}`}>
                  <small>Tries</small>
                  {Array.from({ length: shape.tries }, (_, i) => (
                    <span
                      key={i}
                      data-sc-lamp={i}
                      className="sc-lamp"
                      data-state={finish === "loss" ? (i < lampsRed ? "red" : "off") : finish === "win" || i >= tries.length ? "on" : "off"}
                    />
                  ))}
                </div>
                )}
                <span className="sc-wheel-spot" style={{ width: wheelD, height: wheelD }}>
                  <Wheel size={wheelD} deg={pose.wheelDeg} />
                </span>
              </div>
              <div
                className="logic-safe-drums sc-drums"
                data-dials={shape.dials}
                data-key-dial={shownDial ?? undefined}
                style={{ gap: plan.drum.gap, marginTop: TOP_GAP }}
              >
                {shownDials.map((digit, dial) => (
                  <VaultDrum
                    key={dial}
                    digit={digit}
                    order={dial}
                    max={shape.max}
                    size={plan.drum}
                    disabled={locked || triesLeft === 0 || finish !== null}
                    keyed={shownDial === dial}
                    onStep={(delta) => step(dial, delta)}
                  />
                ))}
              </div>
            </div>
            {finish === "win" ? <span className="sc-pill" data-sc-pill="win" style={{ opacity: span(t, [1_000, 1_250]) }}>Cracked</span> : null}
            {finish === "loss" ? <span className="sc-pill" data-sc-pill="loss" style={{ opacity: span(t, [700, 950]) }}>Locked out</span> : null}
          </div>
        </div>
      </div>

      {/* The mockup's TRY: the one gold button, angled cuts, full width (the mockup pass, 14 Dec 2026). */}
      <Button
        variant="gold"
        size={50}
        block
        disabled={locked || triesLeft === 0}
        onClick={tryIt}
        data-game-controls="actions"
        className="sc-try shrink-0"
      >
        {needClue > 0 && !settled ? <span role="status">Need another clue</span> : "Try"}
      </Button>
    </div>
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
                  <ClueText text={clue.text} />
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
  const combination = puzzle.combination ?? new Array(shape.dials).fill(0);
  const run = isSafeSlips(puzzle) ? replaySlips(puzzle, myAnswer ?? "") : null;
  const tries = run?.tries ?? decodeSafeTries(myAnswer ?? "", shape);
  const last = tries[tries.length - 1];
  const broken = new Set(run ? [] : brokenClues(puzzle.clues, last));
  const best = tries.reduce((most, t) => Math.max(most, dialsCorrect(t, combination)), 0);
  const clean = run ? myCorrect && run.extraKeys === 0 && tries.length === 1 : myCorrect && usesDepth(puzzle) && (usesStandard(puzzle) ? tries.length === 1 : tries.length < shape.tries);

  return (
    <div className="logic-reveal">
      <div className="logic-reveal-board flex-col gap-3">
        <div data-safe-code="" className={`flex gap-2 ${myCorrect ? "safe-metal-panel logic-safe-door solve-safe-door rounded-lg border border-border p-2" : ""}`}>
          {combination.map((digit, dial) => (
            <Dial key={dial} digit={digit} gold order={dial} max={shape.max} />
          ))}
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
        <ul data-safe-clues="" className="logic-safe-clue-list">
          {puzzle.clues.map((clue, index) => (
            <li key={clue.text} data-broken={last && broken.has(index) ? "" : undefined}>
              <span aria-hidden="true">{last && broken.has(index) ? "✕" : "✓"}</span> <ClueText text={clue.text} />
            </li>
          ))}
          {run
            ? puzzle.slips!.map((slip, i) => (
                <li key={`slip${i}`} data-opened={run.opened.includes(i) ? "" : undefined}>
                  <span>{slipName(i)}</span> <ClueText text={slipText(slip, puzzle.slipValues?.[i] ?? null)} />
                  {run.opened.includes(i) ? " (opened)" : ""}
                </li>
              ))
            : null}
        </ul>
      </div>
      <RevealFacts
        items={[
          run ? { label: `Clues opened (${puzzle.keys} free)`, value: run.opened.length } : { label: `Tries of ${shape.tries}`, value: tries.length },
          run ? run.tries.length > 1 && { label: "Wrong tries", value: run.tries.length - (run.solved ? 1 : 0), tone: "bad" as const } : null,
          { label: `Best dials of ${shape.dials}`, value: myCorrect ? shape.dials : best, tone: myCorrect ? "good" : undefined },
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
  Stage,
  Reveal,
  achieved,
};
