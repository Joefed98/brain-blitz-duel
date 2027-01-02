import { speedLevelGoal, speedLevelLine } from "@/lib/levels/speedLevels";
import { useShownRef, useShownState } from "@/lib/duel/stageState";
import { useGoalText } from "@/components/duel/GameFrame";
import { puzzleLevel, type Level } from "@/lib/levels/levels";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { useEffect, useRef, useState, type CSSProperties, type RefObject } from "react";
import { speedArtCss } from "@/lib/fx/speedArt";
import { gameFx } from "@/lib/fx/kit";
import { useBeforePaint } from "@/components/puzzles/useBeforePaint";

import { serverNow } from "@/lib/duel/clock";
import { randInt } from "@/lib/duel/random";
import {
  TAP_LOG_MAX,
  TAP_LOG_PREFIX,
  ascendLayoutIndex,
  ascendMoveMs,
  dealtTapRev,
  decodeNumberTaps,
  encodeNumberTaps,
  replayAscend,
  usesTapLog,
  type NumberTap,
} from "@/lib/duel/tapLog";
import {
  NUMHUNT_CIRCLE_PX,
  NUMHUNT_COUNT,
  NUMHUNT_FLASH_MS,
  NUMHUNT_MOVE_MS,
  NUMHUNT_TIME_MS,
  type HuntSpot,
  type NumberHuntPuzzleData,
  type PuzzleData,
} from "@/lib/duel/types";

import { AscendBox } from "@/components/puzzles/ascend/AscendBox";
import { AscendClimb, AscendCoin } from "@/components/puzzles/ascend/AscendClimb";
import { ascendField, ascendPlaces } from "@/components/puzzles/ascend/ascendField";
import { puzzleRoundEnd } from "@/lib/roundEnd/types";
import { fireAscendFinish } from "@/components/puzzles/numberHuntFx";
import { playCueSlot, playSound } from "@/lib/sound";
import { puzzleReject } from "@/lib/fx/puzzleReject";
import { rightMoveFlash } from "@/lib/fx/gameToolkit";
import { registerFxPreview } from "@/components/puzzles/speedFx";
import { HudPills } from "@/components/puzzles/HudPills";
import { RevealCaption, RevealNumbers } from "@/components/puzzles/SpeedRevealKit";

import { ascendFlow, liveFlowMultiplier, usesAscendDepth } from "@/lib/duel/depth/ascend";
import { ASCEND_LEVEL_OF, ASCEND_REV_ROWS, ASCEND_ROW_CLOCKS, ascendRowLevel, ascendRowsOf, type AscendRowLevel, type AscendRows, type AscendShift } from "@/lib/duel/ascendRows";
import { puzzlesALive } from "@/lib/duel/puzzlesA";
import { ascendAgreed, ascendBestRun, ascendStandard } from "@/lib/duel/standard/attention";
import { speedPreAgreedPinned } from "@/lib/duel/speedGameplay";

import type { AscendLevel } from "@/lib/levels/speedLevels";
import { useFrameFigure } from "@/components/frame/PuzzleFrame";
import { ASCEND_LAYOUT_REV, ASCEND_V1_REF, ascendMinPx, ASCEND_V1_X, ASCEND_V1_Y, ascendLayoutClear, ascendRefDistance, speedPreRedesignPinned } from "@/lib/duel/speedRedesign";
import { puzzleTimeLimitMs } from "@/lib/duel/catalogue";
import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";
import { count, type Achieved } from "@/lib/finish/achieved";

/** Reference size of the puzzle area on a 390px-wide phone, used for spacing. */
const AREA_W = 340;
const AREA_H = 320;
const MIN_GAP_PX = NUMHUNT_CIRCLE_PX + 6;
const CONSECUTIVE_GAP_PX = 120;

/** The Speed overhaul's Blender art (speedArt.ts): the walnut board and the two counters, as CSS variables. */
const ASCEND_ART_STYLE = {
  "--ascend-board-art": speedArtCss("ascend-board"),
  "--ascend-disc-art": speedArtCss("ascend-disc"),
  "--ascend-disc-done-art": speedArtCss("ascend-disc-done"),
} as CSSProperties;

/** The disc's size range (px): 44 as before, up to ASCEND_DISC_MAX where the board has the room. */
export const ASCEND_DISC_MIN = 44;
export const ASCEND_DISC_MAX = 60;
/** Space kept between the two closest discs (px). */
export const ASCEND_DISC_GAP = 6;

/**
 * The disc size for a board of w × h px: the closest pair of centres less ASCEND_DISC_GAP, within 44–60 (44 until
 * the board is measured). Display only: the positions are the dealt ones.
 */
export function ascendDiscSize(spots: readonly { x: number; y: number }[], w: number, h: number): number {
  if (w <= 0 || h <= 0 || spots.length < 2) return ASCEND_DISC_MIN;
  let closest = Infinity;
  for (let i = 0; i < spots.length; i++) {
    for (let j = i + 1; j < spots.length; j++) {
      const dx = ((spots[i]!.x - spots[j]!.x) / 100) * w;
      const dy = ((spots[i]!.y - spots[j]!.y) / 100) * h;
      closest = Math.min(closest, Math.hypot(dx, dy));
    }
  }
  return Math.max(ASCEND_DISC_MIN, Math.min(ASCEND_DISC_MAX, Math.floor(closest - ASCEND_DISC_GAP)));
}

/** The smallest a disc is DRAWN (px) where the dealt places leave no more room: its number is still 13 px. */
export const ASCEND_DRAW_MIN = 28;
/** The clear space kept between two drawn discs that sit as close as the deal puts them (px). */
export const ASCEND_DRAW_GAP = 2;

/**
 * The size a disc is drawn at (Dec 2026 games audit G19; display only: the dealt places, the 44 px tap area and every
 * tap's meaning are as before). `ascendDiscSize` never goes under 44, so where the deal puts two centres closer than
 * 44 px on this board (Hard's and Expert's 30 discs on a short board) their 44 px discs overlapped by up to 13 × 12 px;
 * the drawn disc now shrinks to the closest pair's room (down to ASCEND_DRAW_MIN) inside its unchanged tap area.
 */
export function ascendDrawSize(spots: readonly { x: number; y: number }[], w: number, h: number): number {
  const hit = ascendDiscSize(spots, w, h);
  if (w <= 0 || h <= 0 || spots.length < 2) return hit;
  let closest = Infinity;
  for (let i = 0; i < spots.length; i++) {
    for (let j = i + 1; j < spots.length; j++) {
      const dx = ((spots[i]!.x - spots[j]!.x) / 100) * w;
      const dy = ((spots[i]!.y - spots[j]!.y) / 100) * h;
      closest = Math.min(closest, Math.hypot(dx, dy));
    }
  }
  return Math.min(hit, Math.max(ASCEND_DRAW_MIN, Math.floor(closest - ASCEND_DRAW_GAP)));
}

/**
 * The Speed overhaul (15 Nov 2026; display and sound only): a small bell one second before the discs move, then every
 * disc glides from where it was to its new place (the kit's slide, transform only; each disc's button is at its new
 * place at once, so a tap during the glide counts as before) with a whoosh.
 */
function useShuffleCues(arenaRef: RefObject<HTMLDivElement | null>, spots: readonly HuntSpot[], elapsed: number, moveMs = NUMHUNT_MOVE_MS, shuffles = 3): void {
  const every = moveMs > 0 ? moveMs : Number.POSITIVE_INFINITY;
  const cycle = Math.floor(Math.max(0, elapsed) / every);
  const warnAt = every - 1000;
  const warned = useRef(-1);
  useEffect(() => {
    const inCycle = Math.max(0, elapsed) % every;
    if (inCycle >= warnAt && warned.current !== cycle && cycle < shuffles) {
      warned.current = cycle;
      playCueSlot("numhunt.warn", 0.7);
    }
  }, [elapsed, cycle, warnAt]);
  const places = useRef(new Map<number, DOMRect>());
  const layoutKey = spots.map((s) => `${s.n}:${s.x}:${s.y}`).join("|");
  const firstLayout = useRef(true);
  useBeforePaint(() => {
    const root = arenaRef.current;
    if (!root) return;
    const next = new Map<number, DOMRect>();
    const buttons = [...root.querySelectorAll<HTMLElement>("[aria-label^='Circle ']")];
    for (const b of buttons) next.set(Number(b.getAttribute("aria-label")!.slice(7)), b.getBoundingClientRect());
    if (!firstLayout.current) {
      let moved = false;
      for (const b of buttons) {
        const n = Number(b.getAttribute("aria-label")!.slice(7));
        const was = places.current.get(n);
        const now = next.get(n)!;
        if (!was || (Math.abs(was.left - now.left) < 1 && Math.abs(was.top - now.top) < 1)) continue;
        moved = true;
        // Moving hit targets cross and obscure one another. On the gallery deal
        // the edge ring resets and the discs arrive together at their legal positions.
        if (!root.hasAttribute("data-ascend-v1")) gameFx("slide", b, { from: { x: was.left - now.left, y: was.top - now.top }, silent: true });
      }
      if (moved) playCueSlot("numhunt.shuffle");
    }
    firstLayout.current = false;
    places.current = next;
  }, [layoutKey]);
}

/** ascendRev 3: a whoosh as the lit rows slide (the rows are lit all the while, so there is no bell before it). */
function useSlideCue(movedOn: readonly number[] | undefined): void {
  const last = movedOn ? Math.max(0, ...movedOn) : 0;
  const heard = useRef(0);
  useEffect(() => {
    if (last > heard.current) playCueSlot("numhunt.shuffle", 0.6);
    heard.current = last;
  }, [last]);
}

function useBoardSize(ref: RefObject<HTMLDivElement | null>): { w: number; h: number } {
  const [size, setSize] = useState({ w: 0, h: 0 });
  useBeforePaint(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => setSize((prev) => (prev.w === el.clientWidth && prev.h === el.clientHeight ? prev : { w: el.clientWidth, h: el.clientHeight }));
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return size;
}

function distancePx(a: HuntSpot, b: HuntSpot): number {
  const dx = ((a.x - b.x) / 100) * AREA_W;
  const dy = ((a.y - b.y) / 100) * AREA_H;
  return Math.sqrt(dx * dx + dy * dy);
}

/** "reached,errors,elapsedMs" — everything the reveal needs. */
export function parseRun(answer: string | null) {
  const [reached, errors, elapsed] = (answer ?? "").split(",").map((v) => Number.parseInt(v, 10));
  return {
    reached: Number.isFinite(reached) ? reached! : 0,
    errors: Number.isFinite(errors) ? errors! : 0,
    elapsedMs: Number.isFinite(elapsed) ? elapsed! : 0,
  };
}

/** A tap-log answer, replayed as the server scored it: count reached, wrong taps, finishing time. */
/**
 * The server's stored count for a tap-log round (extra.reached, extra.wrongTaps or the replay's errors, the finishing
 * tap's time), or null for a round stored without it. Exported for speed-overhaul-check.
 */
export function storedAscendRun(extra: Record<string, unknown> | null | undefined): { reached: number; errors: number; elapsedMs: number } | null {
  const reached = extra?.["reached"];
  if (typeof reached !== "number") return null;
  const wrong = extra?.["wrongTaps"];
  const at = extra?.["finishedAtMs"];
  return { reached, errors: typeof wrong === "number" ? wrong : 0, elapsedMs: typeof at === "number" ? at : 0 };
}

function loggedRun(puzzle: NumberHuntPuzzleData, answer: string | null) {
  if (!answer?.startsWith(TAP_LOG_PREFIX)) return { reached: 0, errors: 0, elapsedMs: 0 };
  const replay = replayAscend(puzzle, decodeNumberTaps(answer, puzzleTimeLimitMs(puzzle), puzzle).taps);
  return { reached: replay.reached, errors: replay.errors, elapsedMs: replay.finishedAt ?? 0 };
}

const EXAMPLE_SPOTS: HuntSpot[] = [
  { x: 20, y: 22, n: 12 },
  { x: 74, y: 32, n: 34 },
  { x: 38, y: 62, n: 57 },
  { x: 82, y: 74, n: 68 },
  { x: 16, y: 84, n: 81 },
  { x: 54, y: 12, n: 95 },
];

export function Circle({
  n,
  done,
  wrong = false,
  size = NUMHUNT_CIRCLE_PX,
}: {
  n: number;
  done: boolean;
  wrong?: boolean;
  size?: number;
}) {
  return (
    <span
      data-disc={wrong ? "wrong" : done ? "done" : "todo"}
      className={`ascend-disc flex items-center justify-center rounded-full border-2 font-display font-black ${
        wrong
          ? "border-warn bg-warn/25 text-warn"
          : done
            ? "border-primary bg-primary text-primary-foreground"
            : "border-border bg-card text-foreground"
      }`}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.46) }}
    >
      {n}
    </span>
  );
}

function IntroExample({ level }: { level?: Level | null } = {}) {
  // Expert counts down: its example is the same board tapped from the highest number.
  const down = level === "expert";
  const place = (index: number) => (down ? EXAMPLE_SPOTS.length - 1 - index : index);
  const next = EXAMPLE_SPOTS[place(3)]!;
  return (
    <div className="flex flex-col items-center gap-4" data-ascend-order={down ? "down" : "up"}>
      {/* One line above the picture: the intro's still drops the first line, which the goal under it says. */}
      <p className="text-center text-sm text-muted-foreground">
        {down ? <strong className="block text-lg text-foreground">Highest to Lowest</strong> : null}
        {down ? "Tap the numbers in order, largest to smallest, as fast as you can." : "Tap the numbers in order, smallest to largest, as fast as you can."}
      </p>
      <div className="ascend-field is-picture h-44 w-64">
        {EXAMPLE_SPOTS.map((spot, index) => (
          <span
            key={index}
            className="absolute -translate-x-1/2 -translate-y-1/2"
            style={{ left: `${spot.x}%`, top: `${spot.y}%` }}
          >
            <AscendCoin n={spot.n} state={place(index) < 3 ? "done" : "todo"} size={38} />
          </span>
        ))}
        {/* Finger pointing at the next number — drawn inline, never a Unicode glyph. */}
        <svg
          className="absolute text-primary"
          style={{ left: `${next.x + 6}%`, top: `${next.y}%` }}
          width="26"
          height="26"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path
            d="M10 21v-5l-3 1c-1 .3-1.8-.8-1.1-1.6l3.6-4.2V4.6a1.6 1.6 0 0 1 3.2 0v4.6h1a4 4 0 0 1 4 4V21z"
            fill="currentColor"
          />
        </svg>
      </div>
      <p className="text-center text-xs text-muted-foreground">Each wrong tap costs accuracy points. Gold numbers are done.</p>
    </div>
  );
}

/**
 * Display only: a wrong tap plays the existing wrong sound (directly: playWrong's duelz-cue would
 * shake the whole board) and gives the tapped disc the shared shake and red outline; a right tap
 * a light, quiet tick.
 */
function ascendWrongTap(disc: Element | null): void {
  // The Speed overhaul (15 Nov 2026): a short "wrong" on that disc only (its own knock; the shared wrong without one).
  if (!playCueSlot("numhunt.wrong")) playSound("wrong");
  ascendRun.length = 0;
  if (disc) gameFx("wrong", disc, { silent: true });
}

/** The time of each right tap in the current fast run (a gap over ASCEND_FAST_GAP_MS starts a new one). */
const ascendRun: number[] = [];
export const ASCEND_FAST_GAP_MS = 700;

/**
 * A right tap: a marimba note a step (a semitone) higher each number, two octaves over 24, from three recordings an
 * octave apart (low for 1–8, mid for 9–16, high for 17–24, so none is pitched far); five fast in a row a combo.
 */
export function ascendNote(reached: number): { cue: "numhunt.note-low" | "numhunt.note-mid" | "numhunt.note-high"; rate: number } {
  const step = Math.max(0, Math.min(23, reached - 1));
  if (step < 8) return { cue: "numhunt.note-low", rate: Math.pow(2, step / 12) };
  if (step < 16) return { cue: "numhunt.note-mid", rate: Math.pow(2, (step - 12) / 12) };
  return { cue: "numhunt.note-high", rate: Math.pow(2, (step - 24) / 12) };
}
function ascendRightTap(disc: Element | null, reached = 0): void {
  const note = ascendNote(reached);
  if (!playCueSlot(note.cue, 0.8, note.rate)) playSound("tick", 0.45, 1.25, true);
  // Polish batch S: the shared right-move glow on the disc just tapped (display only).
  rightMoveFlash(disc);
  const now = typeof performance === "undefined" ? 0 : performance.now();
  if (ascendRun.length && now - ascendRun[ascendRun.length - 1]! > ASCEND_FAST_GAP_MS) ascendRun.length = 0;
  ascendRun.push(now);
  if (ascendRun.length >= 5 && ascendRun.length % 5 === 0) {
    playCueSlot("numhunt.combo");
    gameFx("combo", disc, { count: ascendRun.length / 5, silent: true });
  }
}

/** Rounds stored before tap logs (no `tapRev`): the phone's own "reached,errors" summary. */
function LegacyStage({ puzzle, phaseStartedAt, now, locked, onSubmit }: PuzzleStageProps) {
  const layouts = puzzle.type === "numhunt" ? puzzle.layouts : [];
  const key = layouts.flat().map((s) => `${s.x}:${s.y}`).join("|");
  const [next, setNext] = useState(0);
  const [errors, setErrors] = useState(0);
  const [flash, setFlash] = useState<number | null>(null);
  const [moveFlash, setMoveFlash] = useState(-1);
  const submitted = useRef("");
  const arenaRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setNext(0);
    setErrors(0);
    setFlash(null);
  }, [key]);

  useEffect(() => {
    if (flash === null) return;
    const id = setTimeout(() => setFlash(null), NUMHUNT_FLASH_MS);
    return () => clearTimeout(id);
  }, [flash]);

  const layoutIndex = puzzle.type === "numhunt" ? ascendLayoutIndex(puzzle, now - phaseStartedAt) : 0;
  const spots = layouts[layoutIndex] ?? (puzzle.type === "numhunt" ? puzzle.spots : []);

  useEffect(() => {
    if (layoutIndex === 0) return;
    setMoveFlash(layoutIndex);
    const id = setTimeout(() => setMoveFlash(-1), NUMHUNT_FLASH_MS);
    return () => clearTimeout(id);
  }, [layoutIndex]);

  if (puzzle.type !== "numhunt") return null;

  const handleTap = (index: number, disc: Element | null) => {
    if (locked || index < next) return;
    if (index !== next) {
      setErrors((e) => e + 1);
      setFlash(index);
      ascendWrongTap(disc);
      return;
    }
    ascendRightTap(disc, index + 1);
    const done = index + 1;
    setNext(done);
    if (done === spots.length && submitted.current !== key) {
      submitted.current = key;
      const remaining = Math.max(0, NUMHUNT_TIME_MS - (serverNow() - phaseStartedAt));
      fireAscendFinish(arenaRef.current, spots);
      onSubmit(`${done},${errors},${Math.round(NUMHUNT_TIME_MS - remaining)}`, { errors });
    }
  };

  return (
    <AscendBoard
      spots={spots}
      next={next}
      errors={errors}
      flash={flash}
      pulse={moveFlash === layoutIndex}
      locked={locked}
      elapsed={Math.max(0, now - phaseStartedAt)}
      onTap={handleTap}
      arenaRef={arenaRef}
      moveMs={puzzle.type === "numhunt" ? ascendMoveMs(puzzle) : NUMHUNT_MOVE_MS}
      shuffles={Math.max(0, layouts.length - 1)}
    />
  );
}

/** The win's ignite: each disc lights this long after the one before it (ms). */
export const ASCEND_IGNITE_STEP_MS = 45;

function AscendBoard({
  spots,
  next,
  errors,
  flash,
  pulse,
  locked,
  elapsed,
  onTap,
  arenaRef,
  flow = null,
  run = null,
  moveMs = NUMHUNT_MOVE_MS,
  shuffles = 3,
  independent = false,
  gallery = false,
  finish = null,
}: {
  /** The Speed redesign (layoutRev 1): the ring timer round the board's edge, the figure in the frame, the finishes. */
  independent?: boolean;
  gallery?: boolean;
  finish?: "win" | "loss" | null;
  spots: HuntSpot[];
  next: number;
  errors: number;
  flash: number | null;
  pulse: boolean;
  locked: boolean;
  elapsed: number;
  onTap: (index: number, disc: Element | null) => void;
  arenaRef: RefObject<HTMLDivElement | null>;
  /** Depth (tapRev 5): the flow multiplier on show (null: an older round, no chip). */
  flow?: number | null;
  /** The scoring standard (tapRev 6): the run of right taps since the last wrong one (null: an older round, no chip). */
  run?: number | null;
  /** The level's reshuffle interval (0 = the board never moves: no timer) and how many reshuffles the round holds. */
  moveMs?: number;
  shuffles?: number;
}) {
  const spotsRef = useRef(spots);
  spotsRef.current = spots;
  // The Speed overhaul (15 Nov 2026; display only): the discs grow into the room the board really has (never more
  // than the closest pair allows, so no two ever touch); each disc's button is the disc, as before.
  const board = useBoardSize(arenaRef);
  // The tap area (never under 44 px) and the circle drawn in it, which shrinks where the dealt places leave no room (G19).
  const hitSize = ascendDiscSize(spots, board.w, board.h);
  const discSize = ascendDrawSize(spots, board.w, board.h);
  // A keyboard or screen reader must not walk the solution by following DOM order.
  // Keep the original index for dispatch, identity, stacking and the finish.
  const display = spots.map((spot, index) => ({ spot, index }));
  if (independent) display.sort((a, b) => a.spot.y - b.spot.y || a.spot.x - b.spot.x);
  useShuffleCues(arenaRef, spots, elapsed, moveMs, shuffles);
  useEffect(() => registerFxPreview("numhunt", () => fireAscendFinish(arenaRef.current, spotsRef.current)), [arenaRef]);
  return (
    <div data-polish="numhunt" data-independent={independent ? "" : undefined} data-stage-column="3" className="flex min-h-0 flex-1 flex-col gap-3">
      {/* Puzzle polish (3 Nov 2026): the HUD as separate pills ("Next 7", "In a row 3", "Errors 0"), the move timer
          centred under them; the old one-line label was cut off ("NEX…") beside the chips. Display only. */}
      {independent && <p className="speed-count">{finish === "loss" && spots[next] ? `Missed ${spots[next].n}` : finish === "win" ? `All ${spots.length} found` : `Found ${next}/${spots.length}`}</p>}
      {gallery ? null : (
      <div data-ascend-hud="" className="flex flex-col items-center gap-2">
        <HudPills
          testId="numhunt"
          items={[
            { id: "next", label: "Next", value: spots[Math.min(next, spots.length - 1)]?.n ?? "", tone: "gold" },
            flow !== null && { id: "flow", label: "Flow", value: `×${flow}`, ...(flow > 1 ? { tone: "gold" as const } : {}) },
            run !== null && { id: "run", label: "In a row", value: run, ...(run >= 4 ? { tone: "gold" as const } : {}) },
            { id: "errors", label: "Errors", value: errors, ...(errors > 0 ? { tone: "warn" as const } : {}) },
          ]}
        />
        {moveMs > 0 && shuffles > 0 ? <MoveTimer elapsed={elapsed} moveMs={moveMs} /> : null}
      </div>
      )}

      <div
        ref={arenaRef}
        data-game-arena="tall"
        data-ascend-art=""
        data-ascend-v1={gallery ? "" : undefined}
        data-ascend-finish={finish ?? undefined}
        style={ASCEND_ART_STYLE}
        className={`ascend-board relative min-h-[320px] flex-1 rounded-2xl border border-border bg-muted/10 ${pulse && !gallery ? "animate-pulse" : ""}`}
      >
        {gallery && moveMs > 0 && shuffles > 0 && !finish ? <EdgeRing w={board.w} h={board.h} elapsed={elapsed} moveMs={moveMs} shuffles={shuffles} /> : null}
        {display.map(({ spot, index }) => (
          <button
            key={index}
            type="button"
            aria-label={`Circle ${spot.n}`}
            disabled={locked}
            onClick={(e) => onTap(index, e.currentTarget.querySelector(".ascend-disc"))}
            data-unfound={finish === "loss" && (independent ? index === next : index >= next) ? "" : undefined}
            className="absolute flex items-center justify-center -translate-x-1/2 -translate-y-1/2"
            style={{ left: `${spot.x}%`, top: `${spot.y}%`, width: hitSize, height: hitSize, order: independent ? index : undefined, ["--ign-i" as string]: index }}
          >
            <Circle n={spot.n} done={index < next} wrong={flash === index} size={discSize} />
          </button>
        ))}
      </div>
    </div>
  );
}

/** The run of right taps since the last wrong tap (the standard's flow streak, live). */
function currentRun(outcomes: readonly string[]): number {
  let run = 0;
  for (const o of outcomes) run = o === "wrong" ? 0 : o === "correct" ? run + 1 : run;
  return run;
}

/** Use the same clock and layouts as the discs. A single closed path in board
 * pixels keeps the corners circular and the dash continuous at any aspect ratio. */
function EdgeRing({ w, h, elapsed, moveMs, shuffles }: { w: number; h: number; elapsed: number; moveMs: number; shuffles: number }) {
  const cycle = Math.floor(elapsed / moveMs);
  if (cycle >= shuffles || w < 32 || h < 32) return null;
  const remaining = moveMs - elapsed % moveMs;
  // Centre the 5px stroke inside the board's 16px corner radius.
  const corner = "a13.5 13.5 0 0 1";
  const outline = `M${w / 2} 2.5 H${w - 16} ${corner} 13.5 13.5
    V${h - 16} ${corner} -13.5 13.5 H16 ${corner} -13.5 -13.5
    V16 ${corner} 13.5 -13.5 Z`;
  return (
    <svg data-ascend-ring="" className="ascend-edge-ring" aria-label={`${Math.ceil(remaining / 1000)} seconds until the discs move`} role="img">
      <path key={cycle} d={outline} pathLength={1000} style={{ strokeDasharray: `${1000 * remaining / moveMs} 1000` }} />
    </svg>
  );
}

/**
 * The count-up timer centred above the board: 0 to 15 s, back to 0 when the
 * untapped discs move (every NUMHUNT_MOVE_MS), then up again. Display only.
 */
function MoveTimer({ elapsed, moveMs = NUMHUNT_MOVE_MS }: { elapsed: number; moveMs?: number }) {
  const inCycle = Math.max(0, elapsed) % moveMs;
  const fraction = inCycle / moveMs;
  const soon = moveMs - inCycle <= 3_000;
  return (
    <div data-ascend-timer="" aria-label={`${Math.floor(inCycle / 1000)} seconds since the discs moved`} className="ascend-move-timer flex min-w-24 flex-col items-center gap-1">
      <span className={`font-mono text-2xl font-bold leading-none tabular-nums ${soon ? "text-warn" : "text-foreground"}`}>
        {(inCycle / 1000).toFixed(1)}s
      </span>
      <span aria-hidden="true" className="relative h-1 w-20 overflow-hidden rounded-full bg-muted">
        <span className={`absolute inset-y-0 left-0 rounded-full ${soon ? "bg-warn" : "bg-primary"}`} style={{ width: `${fraction * 100}%` }} />
      </span>
    </div>
  );
}

/**
 * Tap-log rounds (`tapRev`): every tap is logged by its number on the round
 * clock and sent raw, finished or not; the server checks each one against the
 * layout on screen at that moment. What the phone shows comes from the same replay.
 */
const NO_SPOTS: readonly HuntSpot[] = [];

/** The rounds that play in the signed look: the ones dealt today. */
function ascendSigned(puzzle: PuzzleData): boolean {
  return puzzle.type === "numhunt" && (puzzle.layoutRev ?? 0) >= ASCEND_LAYOUT_REV && ascendAgreed(puzzle);
}

function LoggedStage({ puzzle, roundNow = serverNow, phaseStartedAt, now, locked, onSubmit, onDraftAnswer, stateKey }: PuzzleStageProps) {
  const layouts = puzzle.type === "numhunt" ? puzzle.layouts : [];
  const key = layouts.flat().map((s) => `${s.x}:${s.y}`).join("|");
  const taps = useRef<NumberTap[]>([]);
  const [logLength, setLogLength] = useState(0);
  const [flash, setFlash] = useShownState<number | null>(stateKey, "flash", null);
  const [moveFlash, setMoveFlash] = useState(-1);
  useShownRef(stateKey, "taps", taps, logLength);
  const submitted = useRef("");
  const arenaRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    taps.current = [];
    setLogLength(0);
    setFlash(null);
  }, [key]);

  useEffect(() => {
    if (flash === null) return;
    const id = setTimeout(() => setFlash(null), NUMHUNT_FLASH_MS);
    return () => clearTimeout(id);
  }, [flash]);

  const replay = puzzle.type === "numhunt" ? replayAscend(puzzle, taps.current, Math.max(0, now - phaseStartedAt)) : null;
  // The board stops where the last number was tapped: no reshuffle, and no dial, runs on under the finish.
  const played = Math.min(now - phaseStartedAt, replay?.finishedAt ?? Number.POSITIVE_INFINITY);
  const layoutIndex = puzzle.type === "numhunt" ? ascendLayoutIndex(puzzle, played) : 0;
  const spots = layouts[layoutIndex] ?? (puzzle.type === "numhunt" ? puzzle.spots : []);

  useEffect(() => {
    if (layoutIndex === 0) return;
    setMoveFlash(layoutIndex);
    const id = setTimeout(() => setMoveFlash(-1), NUMHUNT_FLASH_MS);
    return () => clearTimeout(id);
  }, [layoutIndex]);

  useEffect(() => {
    if (logLength > 0) onDraftAnswer?.(encodeNumberTaps(taps.current));
  }, [logLength]); // eslint-disable-line react-hooks/exhaustive-deps

  const gallery = puzzle.type === "numhunt" && (puzzle.layoutRev ?? 0) >= ASCEND_LAYOUT_REV;
  const [finish, setFinish] = useState<"win" | "loss" | null>(null);
  useEffect(() => setFinish(null), [key]);
  const total = puzzle.type === "numhunt" ? puzzle.spots.length : 0;
  const reached = replay?.reached ?? 0;
  const nextN = puzzle.type === "numhunt" && !puzzle.ascendRev ? (layouts[0] ?? puzzle.spots)[Math.min(reached, total - 1)]?.n : undefined;
  const independent = puzzle.type === "numhunt" && (puzzle.ascendRev ?? 0) >= 1;
  const signed = ascendSigned(puzzle);
  useFrameFigure(
    !gallery || independent
      ? null
      : finish === "win"
        ? { label: "All", value: total, sub: `Lit in order, ${layouts[0]?.[0]?.n ?? ""} to ${layouts[0]?.[total - 1]?.n ?? ""}` }
        : finish === "loss"
          ? { label: "Not found", value: total - reached, tone: "warn", sub: "Time ran out" }
          : { label: "Next", value: nextN ?? "", sub: `${reached} of ${total} found` },
  );

  // The board's finishes: the frame's own layer plays (the board lit on a win, dimmed under a red edge on a loss;
  // puzzle-frame-check), and Ascend's own moment plays with it on the board: the numbers ignite in order on the win
  // (set as the last disc lands), the missed disc pulses on the frame's loss.
  useEffect(() => {
    if (!gallery || signed || typeof MutationObserver === "undefined") return;
    const layout = document.querySelector('[data-round-layout][data-frame="puzzle"]');
    if (!layout) return;
    let played = false;
    const seen = () => {
      if (played || layout.getAttribute("data-board-finish") !== "loss") return;
      played = true;
      setFinish((current) => current ?? "loss");
      playCueSlot("numhunt.lossPulse");
    };
    const watch = new MutationObserver(seen);
    watch.observe(layout, { attributes: true, attributeFilter: ["data-board-finish"] });
    seen();
    return () => watch.disconnect();
  }, [gallery, signed, key]);
  const rows = puzzle.type === "numhunt" ? ascendRowsOf(puzzle) : null;
  useSlideCue(replay?.rows?.movedOn);
  useShuffleCues(arenaRef, signed && !rows ? spots : NO_SPOTS, Math.max(0, played), signed && puzzle.type === "numhunt" ? ascendMoveMs(puzzle) : 0, signed ? Math.max(0, layouts.length - 1) : 0);
  if (puzzle.type !== "numhunt" || !replay) return null;

  // The frame's loss effect can be skipped. Keep the missed disc visible
  // after the inclusive tap deadline even when no animation event arrives.
  const timedOut = independent && replay.finishedAt === null && now - phaseStartedAt > puzzleTimeLimitMs(puzzle);

  const handleTap = (index: number, disc: Element | null) => {
    const spot = spots[index];
    if (locked || !spot || replay.finishedAt !== null) return;
    const log = taps.current;
    if (log.length >= TAP_LOG_MAX) return;
    // Whole ms on the round clock, never earlier than the tap before.
    const stamp = Math.max(0, Math.round(roundNow() - phaseStartedAt), log[log.length - 1]?.t ?? 0);
    if (stamp > puzzleTimeLimitMs(puzzle)) return;
    const candidate = [...log, { n: spot.n, t: stamp }];
    const after = replayAscend(puzzle, candidate);
    const outcome = after.outcomes[after.outcomes.length - 1];
    // Speed review fixes (15 Nov 2026): a tap on a disc already done is one the server ignores, so it is not logged
    // (the same score) and makes no draft change, so it no longer ticks.
    if (ascendTapSilent(outcome)) return;
    taps.current = candidate;
    setLogLength(taps.current.length);
    if (outcome === "wrong") {
      setFlash(index);
      ascendWrongTap(disc);
    } else if (after.reached > replay.reached) ascendRightTap(disc, after.reached);
    if (after.finishedAt !== null && submitted.current !== key) {
      submitted.current = key;
      if (signed) {
        // The registered win finish plays (roundEnd); nothing of the older ones.
      } else if (gallery) {
        // The Speed redesign: the numbers ignite in order, lowest first (the win, in the world).
        setFinish("win");
        playCueSlot("numhunt.ignite");
      } else fireAscendFinish(arenaRef.current, spots);
      onSubmit(encodeNumberTaps(taps.current), { errors: after.errors });
    }
  };

  // The signed look (ascendRev 2, December 2026); its finishes are registered below (roundEnd).
  if (signed)
    return (
      <AscendClimb
        spots={spots}
        next={replay.reached}
        flash={flash}
        locked={locked}
        elapsed={Math.max(0, played)}
        limitMs={puzzleTimeLimitMs(puzzle)}
        moveMs={layouts.length > 1 || rows ? ascendMoveMs(puzzle) : 0}
        slides={rows && replay.rows ? { rows, state: replay.rows } : null}
        down={puzzle.descending === true}
        onTap={handleTap}
        arenaRef={arenaRef}
      />
    );
  return (
    <AscendBoard
      spots={spots}
      next={replay.reached}
      errors={replay.errors}
      flash={flash}
      pulse={moveFlash === layoutIndex}
      locked={locked}
      elapsed={Math.max(0, played)}
      onTap={handleTap}
      arenaRef={arenaRef}
      flow={usesAscendDepth(puzzle) ? liveFlowMultiplier(ascendFlow(puzzle, taps.current), Math.max(0, now - phaseStartedAt)) : null}
      run={ascendStandard(puzzle) ? currentRun(replay.outcomes) : null}
      moveMs={puzzle.type === "numhunt" ? ascendMoveMs(puzzle) : NUMHUNT_MOVE_MS}
      shuffles={Math.max(0, layouts.length - 1)}
      independent={independent}
      gallery={gallery}
      finish={timedOut ? "loss" : finish}
    />
  );
}

/** A tap the server's replay ignores (a disc already done): the phone neither logs nor sounds it. */
export function ascendTapSilent(outcome: string | undefined): boolean {
  return outcome === "ignored";
}

/** The reveal draws the discs reached (the first `reached` in rising order) gold, the rest grey. */
export function ascendRevealDone(index: number, reached: number): boolean {
  return index < reached;
}

function Stage(props: PuzzleStageProps) {
  // The Speed overhaul's levels: Expert counts down, so the goal line says so (every other level: the game's goal).
  useGoalText(speedLevelGoal("numhunt", puzzleLevel(props.puzzle)));
  return usesTapLog(props.puzzle) ? <LoggedStage {...props} /> : <LegacyStage {...props} />;
}

/** Depth (tapRev 5): the stored flow points and best multiplier (ascend.server.ts). */
function storedFlow(extra: Record<string, unknown> | null | undefined): { flow: number; best: number } | null {
  const d = extra?.["depth"] as Record<string, unknown> | undefined;
  return d && typeof d["flow"] === "number" && typeof d["bestFlow"] === "number" ? { flow: d["flow"] as number, best: d["bestFlow"] as number } : null;
}

/** Stage 12's shared finish: the numbers reached in order ("12 of 24 numbers"), the reveal's Reached figure. */
function achieved(puzzle: PuzzleData, answer: string): Achieved | null {
  if (puzzle.type !== "numhunt") return null;
  const run = usesTapLog(puzzle) ? loggedRun(puzzle, answer) : parseRun(answer);
  return count(run.reached, puzzle.spots.length, "numbers");
}

/** The reveal's board in the signed look: the coins reached gold, the one needed next ringed. */
function RevealField({ spots, reached, next }: { spots: HuntSpot[]; reached: number; next: number }) {
  const ref = useRef<HTMLDivElement | null>(null);
  const { w, h } = useBoardSize(ref);
  const field = w > 0 ? ascendField(spots, w, h, false) : null;
  return (
    <div ref={ref} data-ascend-climb="" className="ascend-field is-picture h-96 w-full">
      {field ? spots.map((spot, index) => (
        <span
          key={index}
          data-ascend-missed={index === next ? "" : undefined}
          className="ascend-spot"
          style={{ ...(index === next ? { outline: "2px solid var(--jz-gold)", borderRadius: "50%", outlineOffset: 2 } : {}), transform: `translate(${field.places[index]!.x - field.size / 2}px, ${field.places[index]!.y - field.size / 2}px)` }}
        >
          <AscendCoin n={spot.n} state={ascendRevealDone(index, reached) ? "done" : "todo"} size={field.size} />
        </span>
      )) : null}
    </div>
  );
}

/** The numbers where they stood at the end: ascendRev 3's rows slid as the player's own taps left them. */
function finalSpots(puzzle: NumberHuntPuzzleData, answer: string | null): HuntSpot[] {
  const rows = ascendRowsOf(puzzle);
  if (!rows || !answer?.startsWith(TAP_LOG_PREFIX)) return puzzle.spots;
  const limitMs = puzzleTimeLimitMs(puzzle);
  const cells = replayAscend(puzzle, decodeNumberTaps(answer, limitMs, puzzle).taps, limitMs - 1).rows?.cells ?? rows.cells;
  const places = ascendPlaces(puzzle.spots, rows.cells);
  return puzzle.spots.map((spot, i) => ({ ...places[cells[i]!]!, n: spot.n }));
}

function Reveal({ puzzle, myAnswer, myExtra }: PuzzleRevealProps) {
  if (puzzle.type !== "numhunt") return null;
  const flow = usesAscendDepth(puzzle) ? storedFlow(myExtra) : null;
  // The scoring standard (tapRev 6): the flow streak's best run (the stored grade's, else the log's) and its stored points.
  const standard = ascendStandard(puzzle) && usesTapLog(puzzle);
  const storedRun = myExtra?.["bestRun"];
  const bestRun = !standard ? 0 : typeof storedRun === "number" ? storedRun : ascendBestRun(replayAscend(puzzle, decodeNumberTaps(myAnswer ?? "", puzzleTimeLimitMs(puzzle), puzzle).taps).outcomes);
  const flowPoints = typeof myExtra?.["flowPoints"] === "number" ? (myExtra["flowPoints"] as number) : null;
  // The server's own count first (15 Nov 2026): the server replays the log only up to its receipt (latestTapMs), so the
  // phone's replay of the whole log could show 24/24 beside a "Not solved" verdict. The stored figures are what was
  // graded; the phone's replay stands in only for rounds stored without them.
  const replayed = usesTapLog(puzzle) ? loggedRun(puzzle, myAnswer) : parseRun(myAnswer);
  const { reached, errors, elapsedMs } = storedAscendRun(myExtra) ?? replayed;
  const finished = reached >= puzzle.spots.length;

  // The Speed overhaul (Joe, 15 Nov 2026; display only): the board large, reached discs gold, the disc you needed
  // next ringed, then the figures that explain the score.
  const total = puzzle.spots.length;
  const nextIndex = finished ? -1 : Math.max(reached, 0);
  return (
    <>
      {ascendSigned(puzzle) ? <RevealField spots={finalSpots(puzzle, myAnswer)} reached={reached} next={nextIndex} /> : <div data-ascend-art="" style={ASCEND_ART_STYLE} className="ascend-board relative h-80 w-full rounded-2xl border border-border bg-muted/10">
        {puzzle.spots.map((spot, index) => (
          <span
            key={index}
            data-ascend-missed={index === nextIndex ? "" : undefined}
            className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full ${index === nextIndex ? "ring-4 ring-primary ring-offset-2 ring-offset-black" : ""}`}
            style={{ left: `${spot.x}%`, top: `${spot.y}%` }}
          >
            {/* Speed review fixes (15 Nov 2026): only the discs reached are gold; the rest stay grey. */}
            <Circle n={spot.n} done={ascendRevealDone(index, reached)} size={44} />
          </span>
        ))}
      </div>}
      {/* The result in one plain line for a screen reader (the board and big figures carry it on screen). */}
      <p className="sr-only" data-ascend-reveal-summary="">{finished ? `Finished with ${errors} ${errors === 1 ? "error" : "errors"}.` : `You reached ${reached} of ${puzzle.spots.length}.`}</p>
      <RevealCaption tone={finished ? "good" : undefined}>
        {finished ? `All ${puzzle.spots.length} in order` : `Next was ${puzzle.spots[nextIndex]?.n ?? "—"} · ${total - nextIndex} left`}
      </RevealCaption>
      <RevealNumbers
        testId="numhunt"
        items={[
          { id: "reached", label: "Reached", value: `${Math.max(reached, 0)}/${total}`, tone: "gold" },
          { id: "wrong", label: "Wrong taps", value: errors, ...(errors > 0 ? { tone: "warn" as const } : { tone: "good" as const }) },
          standard && !ascendAgreed(puzzle) ? { id: "run", label: "Best run", value: bestRun } : null,
          flow ? { id: "flow", label: "Flow bonus", value: `+${flow.flow}` } : null,
          finished ? { id: "time", label: "Time", value: `${(elapsedMs / 1000).toFixed(1)} s` } : null,
        ]}
      />
      {standard && flowPoints !== null ? <p data-ascend-flow-reveal="" className="text-center text-sm text-muted-foreground">Flow points +{flowPoints}</p> : null}
    </>
  );
}

/** Twenty-four distinct two-digit numbers, ascending (a level: its count and range; Expert highest first). */
function pickValues(level?: AscendLevel): number[] {
  const pool = new Set<number>();
  const count = level?.count ?? NUMHUNT_COUNT;
  while (pool.size < count) pool.add(level ? randInt(level.min, level.max) : randInt(10, 99));
  const sorted = [...pool].sort((a, b) => a - b);
  return level?.descending ? sorted.reverse() : sorted;
}

/**
 * Positions are stored as percentages, so both phones lay the circles out
 * identically. No two circles touch, and consecutive numbers are never close.
 */
function buildLayout(values: number[], gapPx = MIN_GAP_PX, consecutivePx = CONSECUTIVE_GAP_PX): HuntSpot[] {
  for (let attempt = 0; attempt < 400; attempt++) {
    const spots: HuntSpot[] = [];
    let ok = true;
    for (let i = 0; i < values.length; i++) {
      let placed = false;
      for (let tries = 0; tries < 300; tries++) {
        const spot: HuntSpot = {
          x: randInt(9, 91),
          y: randInt(9, 91),
          n: values[i]!,
        };
        if (spots.some((s) => distancePx(s, spot) < gapPx)) continue;
        const previous = spots[i - 1];
        if (previous && distancePx(previous, spot) < consecutivePx) continue;
        spots.push(spot);
        placed = true;
        break;
      }
      if (!placed) {
        ok = false;
        break;
      }
    }
    if (ok) return spots;
  }
  // Fallback staggered grid — 24 circles (4 × 6) with safe spacing at 390×700.
  return Array.from({ length: values.length }, (_, i) => ({
      x: 10 + (i % 4) * 27,
      y: 8 + Math.floor(i / 4) * 16.8,
      n: values[i]!,
    }));
}

/**
 * A level's scatter (30 discs on Hard and Expert, 16 on Easy): today's rules with the gaps scaled to the count, so 30
 * discs fit the board as 24 do; if the scatter can't be drawn, a 5-column grid with the numbers shuffled into it (never
 * in order). The discs are sized to the closest pair on the phone (ascendDiscSize), so none ever touch.
 */
function buildLevelLayout(values: number[]): HuntSpot[] {
  const scale = Math.min(1, Math.sqrt(NUMHUNT_COUNT / values.length));
  const spots = buildLayout(values, Math.floor(MIN_GAP_PX * scale), Math.floor(CONSECUTIVE_GAP_PX * scale));
  const inside = spots.every((s) => s.x >= 9 && s.x <= 91 && s.y >= 8 && s.y <= 92);
  if (inside) return spots;
  const cols = values.length > NUMHUNT_COUNT ? 5 : 4;
  const rows = Math.ceil(values.length / cols);
  const cells = shuffledCells(values.length);
  return values.map((n, i) => {
    const cell = cells[i]!;
    return { x: 10 + (cell % cols) * Math.floor(80 / (cols - 1)), y: 8 + Math.floor(cell / cols) * Math.floor(84 / Math.max(1, rows - 1)), n };
  });
}

/** The cells 0…n−1 in a random order (the deal's own Math.random, seeded by the room). */
function shuffledCells(n: number): number[] {
  const cells = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = randInt(0, i);
    [cells[i], cells[j]] = [cells[j]!, cells[i]!];
  }
  return cells;
}

/**
 * Ascend layoutRev 1 (the Speed redesign): a scatter on the smallest board (speedRedesign.ts ASCEND_V1_REF) with every
 * pair of centres at least ASCEND_V1_MIN_PX apart and consecutive numbers apart (today's rule, scaled to the count); if the
 * scatter can't be drawn, a jittered grid with the numbers shuffled into it. Either way the layout is proved before it is
 * kept (ascendLayoutClear); the deal never returns one that fails.
 */
function buildClearLayout(values: number[]): HuntSpot[] {
  const consecutive = Math.floor(CONSECUTIVE_GAP_PX * Math.min(1, Math.sqrt(NUMHUNT_COUNT / values.length)) * 0.9);
  const min = ascendMinPx(values.length);
  const at = (lo: number, hi: number) => randInt(lo, hi);
  for (let attempt = 0; attempt < (values.length > 24 ? 4 : 60); attempt++) {
    const spots: HuntSpot[] = [];
    for (let i = 0; i < values.length; i++) {
      let placed = false;
      for (let tries = 0; tries < 300 && !placed; tries++) {
        const spot: HuntSpot = { x: at(ASCEND_V1_X[0], ASCEND_V1_X[1]), y: at(ASCEND_V1_Y[0], ASCEND_V1_Y[1]), n: values[i]! };
        if (spots.some((s) => ascendRefDistance(s, spot) < min)) continue;
        const previous = spots[i - 1];
        if (previous && ascendRefDistance(previous, spot) < consecutive) continue;
        spots.push(spot);
        placed = true;
      }
      if (!placed) break;
    }
    if (spots.length === values.length && ascendLayoutClear(spots)) return spots;
  }
  // The grid: cells wide enough that a centre jittered within its cell's inner part keeps every neighbour clear.
  for (let attempt = 0; attempt < 50; attempt++) {
    const cols = values.length > 20 ? 5 : 4;
    const rows = Math.ceil(values.length / cols);
    const cw = (ASCEND_V1_X[1] - ASCEND_V1_X[0]) / Math.max(1, cols - 1);
    const ch = (ASCEND_V1_Y[1] - ASCEND_V1_Y[0]) / Math.max(1, rows - 1);
    // Half the room a cell leaves past the least distance, in % of the board (whole steps, rounded down).
    const jx = Math.max(0, Math.floor((((cw / 100) * ASCEND_V1_REF.w - min) / 2 / ASCEND_V1_REF.w) * 100 - 0.5));
    const jy = Math.max(0, Math.floor((((ch / 100) * ASCEND_V1_REF.h - min) / 2 / ASCEND_V1_REF.h) * 100 - 0.5));
    const cells = shuffledCells(cols * rows).slice(0, values.length);
    const spots = values.map((n, i) => {
      const cell = cells[i]!;
      const x = ASCEND_V1_X[0] + (cell % cols) * cw + randInt(-jx, jx);
      const y = ASCEND_V1_Y[0] + Math.floor(cell / cols) * ch + randInt(-jy, jy);
      return { x: Math.round(Math.min(ASCEND_V1_X[1], Math.max(ASCEND_V1_X[0], x)) * 10) / 10, y: Math.round(Math.min(ASCEND_V1_Y[1], Math.max(ASCEND_V1_Y[0], y)) * 10) / 10, n };
    });
    if (ascendLayoutClear(spots)) return spots;
  }
  throw new Error("Ascend: no clear layout");
}

/**
 * ascendRev 3's board (ascendRows.ts): the numbers dealt over places that stand in rows, with a little jitter, no two
 * coins ever touching and consecutive numbers never side by side; and the slides to come, each row moved about as often
 * as the others and never one that slid last time while another is waiting.
 */
function buildRows(values: number[], level: AscendRowLevel, limitMs: number): { spots: HuntSpot[]; rows: AscendRows } {
  const sizes = [...level.sizes], [jx, jy] = level.jitter, consecutive = values.length > 24 ? 80 : 110;
  const wide = Math.max(...sizes), step = (ASCEND_V1_X[1] - ASCEND_V1_X[0]) / (wide - 1), drop = (ASCEND_V1_Y[1] - ASCEND_V1_Y[0]) / (sizes.length - 1);
  const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, Math.round(v)));
  const shifts: AscendShift[] = [];
  const slid = sizes.map(() => 0);
  for (let k = 0; (k + 1) * level.moveMs < limitMs; k++) {
    const last = shifts[k - 1]?.rows ?? [], many = level.rowsAt[Math.min(k, level.rowsAt.length - 1)]!;
    const order = shuffledCells(sizes.length).sort((a, b) => Number(last.includes(a)) - Number(last.includes(b)) || slid[a]! - slid[b]!);
    const rows = order.slice(0, many).sort((a, b) => a - b);
    for (const r of rows) slid[r]! += 1;
    shifts.push({ rows, dir: randInt(0, 1) ? 1 : -1 });
  }
  for (let attempt = 0; attempt < 400; attempt++) {
    const places = sizes.flatMap((count, r) =>
      Array.from({ length: count }, (_, c) => ({
        x: clamp(ASCEND_V1_X[0] + (c + (wide - count) / 2) * step + randInt(-jx, jx), ASCEND_V1_X),
        y: clamp(ASCEND_V1_Y[0] + r * drop + randInt(-jy, jy), ASCEND_V1_Y),
      })),
    );
    if (!ascendLayoutClear(places)) continue;
    // One number at a time, each into a free place away from the number before it.
    const free = shuffledCells(places.length), cells: number[] = [];
    for (let i = 0; i < values.length; i++) {
      const at = free.findIndex((cell) => i === 0 || ascendRefDistance(places[cell]!, places[cells[i - 1]!]!) >= consecutive);
      if (at < 0) break;
      cells.push(free.splice(at, 1)[0]!);
    }
    if (cells.length === values.length) return { spots: values.map((n, i) => ({ ...places[cells[i]!]!, n })), rows: { sizes, cells, shifts } };
  }
  throw new Error("Ascend: no clear rows");
}

/**
 * At a level other than Normal (the Speed overhaul, stage 3; levels/speedLevels.ts) the level's count, range, order,
 * reshuffles and clock, stamped as `moveMs`, `timeLimitMs` and `descending`. Normal (no level) deals exactly as before.
 */
export function buildNumberHunt(level?: AscendLevel): NumberHuntPuzzleData {
  const values = pickValues(level);
  // "Game changes, Puzzles A" (26 Dec 2026, puzzlesA.ts): ascendRev 3, lit rows slide (Easy's numbers still never move).
  const slide = puzzlesALive() ? ascendRowLevel(values.length) : null;
  if (puzzlesALive()) {
    const clock = ASCEND_ROW_CLOCKS[ASCEND_LEVEL_OF[values.length]!], limitMs = clock.limitS * 1000;
    const board = slide ? buildRows(values, slide, limitMs) : { spots: buildClearLayout(values) };
    return {
      type: "numhunt",
      ...board,
      layouts: [board.spots],
      tapRev: dealtTapRev("numhunt"),
      layoutRev: ASCEND_LAYOUT_REV,
      ascendRev: ASCEND_REV_ROWS,
      moveMs: slide?.moveMs ?? 0,
      timeLimitMs: limitMs,
      ...(level?.descending ? { descending: true } : {}),
      fullByS: clock.fullByS,
    };
  }
  // The Speed redesign (14 Dec 2026, speedRedesign.ts): layoutRev 1, no two discs ever overlap (proved in the deal).
  if (!speedPreRedesignPinned()) {
    const count = !level ? 4 : level.moveMs > 0 ? Math.max(1, Math.ceil(level.timeLimitMs / level.moveMs)) : 1;
    const layouts = Array.from({ length: count }, () => buildClearLayout(values));
    return {
      type: "numhunt",
      spots: layouts[0]!,
      layouts,
      tapRev: dealtTapRev("numhunt"),
      layoutRev: ASCEND_LAYOUT_REV,
      ascendRev: speedPreAgreedPinned() ? 1 : 2,
      ...(level
        ? {
            moveMs: level.moveMs,
            timeLimitMs: level.timeLimitMs,
            ...(level.fullByS !== 40 ? { fullByS: level.fullByS } : {}),
            ...(level.descending ? { descending: true } : {}),
          }
        : {}),
    };
  }
  if (!level) {
    const layouts = Array.from({ length: 4 }, () => buildLayout(values));
    return { type: "numhunt", spots: layouts[0]!, layouts, tapRev: dealtTapRev("numhunt") };
  }
  const count = level.moveMs > 0 ? Math.max(1, Math.ceil(level.timeLimitMs / level.moveMs)) : 1;
  const layouts = Array.from({ length: count }, () => buildLevelLayout(values));
  return {
    type: "numhunt",
    spots: layouts[0]!,
    layouts,
    tapRev: dealtTapRev("numhunt"),
    moveMs: level.moveMs,
    timeLimitMs: level.timeLimitMs,
    ...(level.fullByS !== 40 ? { fullByS: level.fullByS } : {}),
    ...(level.descending ? { descending: true } : {}),
  };
}

export const numberHuntPuzzle: PuzzleDefinition = {
  // The Speed overhaul's levels: what the level changes, in one line on the round intro (Normal: none).
  introLine: (puzzle) => speedLevelLine(puzzle.type, puzzleLevel(puzzle)),
  key: "numhunt",
  name: gameDisplayName("numhunt"),
  category: "speed",
  timeLimitMs: NUMHUNT_TIME_MS,
  generate: buildNumberHunt,
  revealHeading: "Your run",
  check: (answer, puzzle) =>
    puzzle.type === "numhunt" &&
    (usesTapLog(puzzle) ? loggedRun(puzzle, answer) : parseRun(answer)).reached >= puzzle.spots.length,
  IntroExample,
  Stage,
  Reveal,
  achieved,
  // The signed round end (December 2026): won when every number is tapped in order; the one loss is the clock.
  roundEnd: puzzleRoundEnd({
    outcome: ({ puzzle, answer }) =>
      puzzle.type !== "numhunt" ? null : numberHuntPuzzle.check(answer, puzzle) ? { result: "win" } : { result: "loss", cause: "clock" },
    finishMs: { win: 3_500, loss: 3_800 },
    Box: AscendBox,
    boxParts: ["Finish", "Speed", "Clean", "Progress"],
    line: ({ puzzle, correct, extra: { reached } }) => {
      if (puzzle.type !== "numhunt" || typeof reached !== "number") return null;
      return correct ? `All ${reached} numbers in order` : `${reached} of ${puzzle.spots.length} numbers found`;
    },
  }),
};
