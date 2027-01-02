import { auditEventAt } from "@/lib/arcade/auditInput";
import { demoCut } from "@/lib/arcade/demoFeed";
import { SpeedFoot } from "@/polish-speed/SpeedFoot";
import { speedLevelLine } from "@/lib/levels/speedLevels";
import { puzzleLevel } from "@/lib/levels/levels";
import { RevealCaption, RevealNumbers, RevealPanel } from "@/components/puzzles/SpeedRevealKit";
import { ArcadeArenaSlot } from "@/components/puzzles/ArcadeArenaSlot";
import { countUpText, gameFx } from "@/lib/fx/kit";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { useArcadeFrameTiming } from "@/components/puzzles/useArcadeFrameTiming";
import { arcadeFeedback } from "@/lib/fx/arcade";
import { appendClientCounters, arcadeCounters, devDiagnosticsOn } from "@/lib/arcade/diagnostics";
import { arcadeDelta, reportArcadeTick, resetArcadeClock } from "@/lib/arcade/clock";
import { useEffect, useRef, useState, type Ref } from "react";

import {
  inputAt,
  MAX_CATCH_UP_TICKS,
  recordInput,
  TICK_MS,
  type ArcadeInputEvent,
} from "@/lib/arcade/engine";
import {
  tenDropCheckpoint,
  tenDropGame,
  tenDropHolding,
  tenDropInit,
  tdApply,
  tdIncoming,
  tdLabel,
  tdView,
  unpackTdLog,
  TD_CHECKPOINT_INTERVAL,
  TD_COL_W,
  TD_H,
  TD_INPUT_CLEAR,
  TD_INPUT_TAP,
  TD_INPUT_TAP_TILE,
  TD_TILE_ID_MAX,
  TEN_DROP_LANE_REV,
  TEN_DROP_STREAM_REV,
  TD_LOG_APPLIED,
  TD_LOG_CLEAR,
  TD_LOG_EMPTY,
  TD_LOG_REFUSED,
  TD_LOG_RESET,
  TD_TARGETS,
  tdTargetsOf,
  TD_W,
  type TenDropState,
} from "@/lib/arcade/tenDrop";
import { encodeTenDropRun, replayTenDropRun, tenStagesOf } from "@/lib/duel/tenDrop";
import { TENDROP_TIME_MS, type TenDropPuzzleData } from "@/lib/duel/types";
import { playCorrect, playRejectWrong, playWrong } from "@/lib/sound";
import { NO_SCROLL_STYLE, useNoTouchScroll } from "@/components/puzzles/noScroll";
import { PolishStyle, soundCue, useSolveFx } from "@/components/puzzles/numberPolish";
import { drawTenDropLive, tdLaneKeyTarget, tdLaneMap, tdLaneTileAt, tenDropArenaScene } from "@/lib/arcade/tenDrop.renderer";
import { drawTenDropFoot, tdPlanks, tdSignedLabel, type TdLookView } from "@/lib/arcade/tenDropLook.renderer";
import { roundEndNow, roundEndProgress, useRoundEnd } from "@/lib/roundEnd/moment";
import { puzzleRoundEnd } from "@/lib/roundEnd/types";
import { tdBoxTile, TdClear, TdStrip, TenDropBox } from "./tenDropLook";
import "@/polish-layout/batch-w-tendrop.css";
import "@/polish-layout/polish-nov3-number.css";
import { useGameKeys } from "@/lib/desktop";
import { tenDropKeyTap } from "@/lib/gameFrame/stageKeys";

import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";
import { count, type Achieved } from "@/lib/finish/achieved";
import type { PuzzleData } from "@/lib/duel/types";
import { arcadeCanvasRatio } from "@/lib/fx/lowEnd";
import { arenaFrame, cancelArenaFrame } from "@/lib/battery";
import { preloadSpeedArt, speedArtFor } from "@/lib/fx/speedArt";
import { useLiveScorePublisher } from "@/lib/gameFrame/liveScorePublisher";
import { useFollowLog } from "@/lib/live/follow/useFollowLog";
import { FinishTally, RUN_FINISH_MS, useFamilyFinish } from "@/components/puzzles/familyFinish";
import { OWN_END_MS } from "@/lib/fx/finishMoment";

// The Speed overhaul's Blender sprites start loading with the game's chunk (during the round intro).
preloadSpeedArt(speedArtFor("tenfall"));
tdPlanks();

const GAME_ROOT_STYLE = { ...NO_SCROLL_STYLE, touchAction: "none", userSelect: "none", WebkitUserSelect: "none" } as const;
/** The lanes' own world, the same on every device, however tall the board is drawn. */
const TD_WORLD_STYLE = { ["--arena-w" as string]: TD_W, ["--arena-h" as string]: TD_H } as const;

/** Toybox look (Number polish, Oct 2026): the HUD plank, its pegs and the effects. Presentation only. */
const TD_CSS = `
[data-polish="tendrop"] .td-hud { background: linear-gradient(180deg, #5A3A20, #3E2716); border: 2px solid #2B1A0E; border-bottom: 3px solid #D4A84A; border-radius: 12px 12px 0 0; box-shadow: inset 0 1px 0 rgba(255,230,180,0.25); }
[data-polish="tendrop"] .td-label { font-family: var(--jz-font); font-size: 11px; font-weight: 700; letter-spacing: 0.14em; line-height: 1; color: rgba(255,244,222,0.85); }
[data-polish="tendrop"] .td-total { color: #F7CF63; display: inline-block; }
[data-polish="tendrop"] .td-total[data-flash="red"] { color: #FF8A73; animation: td-shake 240ms ease-out; }
[data-polish="tendrop"] .td-plaque { background: linear-gradient(180deg, #FBEFD5, #E9D2A4); color: #2B1A0E; border: 2px solid #9C7444; border-radius: 10px; box-shadow: 0 2px 0 #2B1A0E, inset 0 1px 0 rgba(255,255,255,0.6); transition: background-color 200ms; }
[data-polish="tendrop"] .td-plaque[data-hit="1"] { background: linear-gradient(180deg, #FFE08A, #F2B63C); border-color: #8A6420; }
[data-polish="tendrop"] .td-bump { display: inline-block; animation: td-bump 200ms ease-out; }
[data-polish="tendrop"] .td-peg { width: 10px; height: 10px; border-radius: 50%; background: #2B1A0E; box-shadow: inset 0 1px 2px rgba(0,0,0,0.7), 0 1px 0 rgba(255,230,180,0.18); }
[data-polish="tendrop"] .td-peg[data-on="1"] { background: radial-gradient(circle at 35% 35%, #FFF1B8, #D4A84A 60%, #8A6420); box-shadow: 0 0 0 1px #2B1A0E; }
[data-polish="tendrop"] .td-peg[data-new="1"] { animation: td-peg 240ms ease-out; }
[data-polish="tendrop"] .td-board { border-radius: 0 0 12px 12px; overflow: hidden; background: #C99A62; box-shadow: 0 0 0 2px #2B1A0E; }
[data-polish="tendrop"][data-solve="1"] .td-plaque { animation: td-glint 900ms ease-out; }
[data-polish="tendrop"][data-solve="1"] .td-peg { animation: td-glint 900ms ease-out; }
@keyframes td-bump { from { transform: scale(1.2); } to { transform: scale(1); } }
@keyframes td-shake { 0%, 100% { transform: translateX(0); } 25% { transform: translateX(-4px); } 75% { transform: translateX(4px); } }
@keyframes td-peg { from { transform: scale(1.6); } to { transform: scale(1); } }
@keyframes td-glint { 0% { box-shadow: 0 0 0 0 rgba(255,217,120,0.9); transform: scale(1); } 30% { box-shadow: 0 0 14px 4px rgba(255,217,120,0.8); transform: scale(1.06); } 100% { box-shadow: 0 0 0 0 rgba(255,217,120,0); transform: scale(1); } }
@media (prefers-reduced-motion: reduce) {
  [data-polish="tendrop"] .td-total[data-flash="red"], [data-polish="tendrop"] .td-bump, [data-polish="tendrop"] .td-peg[data-new="1"],
  [data-polish="tendrop"][data-solve="1"] .td-plaque, [data-polish="tendrop"][data-solve="1"] .td-peg { animation: none; }
  [data-polish="tendrop"][data-solve="1"] .td-plaque { box-shadow: 0 0 0 3px #FFD978; }
}
.td-intro-tile { background: linear-gradient(180deg, #FBEFD5, #E9D2A4); color: #2B1A0E; border: 2px solid #9C7444; box-shadow: 0 2px 0 rgba(43,26,14,0.5); }
.td-intro-plaque { background: linear-gradient(180deg, #FBEFD5, #E9D2A4); color: #2B1A0E; border: 2px solid #9C7444; }
.td-intro-plaque[data-hit="1"] { background: linear-gradient(180deg, #FFE08A, #F2B63C); border-color: #8A6420; }
`;

/**
 * A hit's "TEN!" (the Speed overhaul, 15 Nov 2026; display only). Since 5 Dec 2026 (Joe: it sat over the HUD's gold
 * Target chip and barely showed) it bursts in the middle of the board on a dark backing.
 */
function TenBurst({ cleared }: { cleared: number }) {
  const [burst, setBurst] = useState(0);
  const seenCleared = useRef(cleared);
  useEffect(() => {
    if (cleared > seenCleared.current) {
      setBurst(cleared);
      const id = window.setTimeout(() => setBurst(0), 700);
      seenCleared.current = cleared;
      return () => window.clearTimeout(id);
    }
    seenCleared.current = cleared;
    return undefined;
  }, [cleared]);
  return burst ? (
    <span key={burst} data-td-ten="" aria-hidden="true" className="td-ten-burst">
      TEN!
    </span>
  ) : null;
}

/**
 * Puzzle polish (3 Nov 2026, Joe's audit; display only): the HUD is three label-and-value pills, "Total 8",
 * "Target 25" and the cleared pegs, instead of the plank's "TOTAL 8" beside an unlabelled "25" plaque. The plank
 * keeps its fixed 56 px band above the board (arcade-play-check's ABOVE_PX.tendrop), the pills on one row inside it.
 */
function Hud({ target, total, cleared, flash, targets = TD_TARGETS, look }: {
  target: number;
  total: number;
  cleared: number;
  flash: "" | "red" | "gold";
  targets?: number;
  /** tenRev 9: the signed strip, with the target after this one and the next tiles in words. */
  look?: { nextTarget: number | null; incoming: string; stripRef: Ref<HTMLDivElement> } | null;
}) {
  // The Speed overhaul (15 Nov 2026; display only): the total counts quickly to its new value, the target glows softly
  // within 5 of it (a sound as it gets close), and a hit throws a "TEN!" burst over the strip.
  const totalRef = useRef<HTMLSpanElement | null>(null);
  const shown = useRef(total);
  useEffect(() => {
    const el = totalRef.current;
    const from = shown.current;
    shown.current = total;
    if (!el || from === total || total === 0) return;
    soundCue("tendrop.count");
    return countUpText(el, from, total, { ms: 220, silent: true });
  }, [total]);
  const near = total !== target && Math.abs(target - total) <= 5 && total > 0;
  const wasNear = useRef(false);
  useEffect(() => {
    if (near && !wasNear.current) soundCue("tendrop.near");
    wasNear.current = near;
  }, [near]);
  if (look) return <TdStrip total={total} target={target} cleared={cleared} targets={targets} flash={flash} totalRef={totalRef} {...look} />;
  return (
    <div className="td-hud td-hud-v3 td-score" data-near={near ? "" : undefined} data-flash={flash || undefined}>
      {/* The Speed redesign (14 Dec 2026, Joe's gallery): one big scoreboard, the running total → the target, in the
          plank's fixed 56 px band; an overshoot flashes the 0 red, a hit lights the target gold. */}
      <span className="td-score-board" data-wide-total={total >= 100 || target >= 100 ? "" : undefined} role="group" aria-label={`Running total ${total}, target ${target}`}>
        <span className="td-total td-score-num" data-flash={flash === "red" ? "red" : undefined}>
          <span key={total} ref={totalRef} className="td-bump">{total}</span>
        </span>
        <span className="td-score-arrow" aria-hidden="true">→</span>
        <span className="td-target td-score-num td-score-target" data-hit={flash === "gold" ? "1" : undefined}>
          <span key={target} className="td-bump">{target}</span>
        </span>
      </span>
      <span className="td-score-side" aria-label={`Targets cleared ${cleared} of ${targets}`}>
        <span className="td-pegs" aria-hidden="true">
          {Array.from({ length: targets }, (_, i) => (
            <span key={i} className="td-peg" data-on={i < cleared ? "1" : undefined} data-new={i === cleared - 1 ? "1" : undefined} />
          ))}
        </span>
        <span className="td-score-count" aria-hidden="true">Target {Math.min(cleared + 1, targets)} of {targets}</span>
      </span>
    </div>
  );
}

/** Intro: target 20, reached with three digit presses. */
const EXAMPLE = ["7", "6", "7"];
const EXAMPLE_TOTALS = [7, 13, 20];
function IntroExample() {
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (step >= EXAMPLE.length) return;
    const id = window.setTimeout(() => setStep((s) => s + 1), step === 0 ? 900 : 800);
    return () => window.clearTimeout(id);
  }, [step]);
  const total = step === 0 ? 0 : EXAMPLE_TOTALS[step - 1]!;
  return (
    <div className="flex flex-col items-center gap-2">
      <PolishStyle id="tendrop" css={TD_CSS} />
      <div className="td-intro-plaque rounded-lg px-3 font-mono text-3xl font-bold" data-hit={step >= 3 ? "1" : undefined}>20</div>
      <div className="font-mono text-xl font-bold text-primary">{total}</div>
      <div className="flex gap-2">
        {EXAMPLE.map((label, i) => (
          <div
            key={label + i}
            className={`td-intro-tile flex h-16 w-16 items-center justify-center rounded-lg font-mono text-lg font-bold transition-opacity ${i < step ? "opacity-20" : ""}`}
          >
            {label}
          </div>
        ))}
      </div>
    </div>
  );
}

const LOG_NAMES: Record<number, string> = {
  [TD_LOG_APPLIED]: "ok",
  [TD_LOG_REFUSED]: "refused",
  [TD_LOG_RESET]: "reset",
  [TD_LOG_CLEAR]: "clear",
  [TD_LOG_EMPTY]: "miss",
};

/** tenRev 9: a press this far from where it began (CSS px) is let go of without applying its tile. */
const DRAG_CANCEL_PX = 44;

/** tenRev 9's landing preview: what the pressed tile would do to the total, in words. */
export function tdLanding(tile: number, total: number, target: number): string {
  const label = tdLabel(tile);
  const sum = `${total} ${/^\d/.test(label) ? `+ ${label}` : label.replace(/^(.)/, "$1 ")}`;
  const result = tdApply(tile, total);
  if (result === null) return `${sum} won’t go`;
  return result > target ? `${sum} = ${result}: over, back to 0` : result === target ? `${sum} = ${result}: target` : `${sum} = ${result}`;
}

// Each group addresses a row from the bottom, left to right. Even the slowest
// deal fits eight rows (three spawns minimum between tiles in one lane).
const LANE_KEYS = "1234qwerasdfzxcv5678tyuighjkbnm,";

function Stage({ puzzle, locked, onSubmit, onDraftAnswer }: PuzzleStageProps) {
  const data: TenDropPuzzleData | null = puzzle.type === "tendrop" ? puzzle : null;
  const seed = data?.seed ?? 1;
  // The stored score revision rides in the sim state, so the phone's claim matches the server's replay.
  const scoreRev = data?.tenRev;
  // The Speed overhaul's levels: the level's stages ride on the puzzle (absent: today's ten).
  const levelStages = data ? (tenStagesOf(data) ?? null) : null;
  // tenRev 8 (the Speed redesign): the lanes fill the box down to the controls and taps name their tile.
  const lane = (scoreRev ?? 0) >= TEN_DROP_LANE_REV;
  // tenRev 9 (the agreed gameplay): a press shows where the tile lands and the release applies it; the next target and
  // tiles are shown, and Clear empties the current total.
  const stream = (scoreRev ?? 0) >= TEN_DROP_STREAM_REV;
  /** The tiles held now, by pointer (or key), the latest last. */
  const held = useRef(new Map<number | string, { col: number; id: number; x: number; y: number }>());

  const wrap = useRef<HTMLDivElement | null>(null);
  const board = useRef<HTMLDivElement | null>(null);
  // tenRev 9's look: the strip that lies over the board's first few pixels, and the wood under the play column.
  const strip = useRef<HTMLDivElement | null>(null);
  const foot = useRef<HTMLCanvasElement | null>(null);
  const boardTop = (box: DOMRect) => (stream && strip.current ? Math.max(0, strip.current.getBoundingClientRect().bottom - box.top) : 0);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const frameTiming = useArcadeFrameTiming(canvas);
  const [initial] = useState(() => tenDropInit(seed, scoreRev, levelStages));
  const state = useRef<TenDropState>(initial);
  // Changed with Joe's approval, 1 Dec 2026 (stage 3 PR 2: the race strip).
  useLiveScorePublisher(() => tenDropGame.score(state.current));
  // Stage 3 PR 8: the log a finished player follows (read only).
  useFollowLog(() => ({ tick: (state.current as { tick?: number }).tick ?? 0, events: events.current }));
  const events = useRef<ArcadeInputEvent[]>([]);
  const checkpoints = useRef<ReturnType<typeof tenDropCheckpoint>[]>([]);
  const pending = useRef<ArcadeInputEvent[]>([]);
  const submitted = useRef(false);
  const [runOver, setRunOver] = useState(false);
  const ended = useRoundEnd("tendrop") !== null;
  const queueTile = (col: number, hit: { col: number; id: number } | null) => {
    pending.current.push({ t: 0, k: TD_INPUT_TAP_TILE, a: hit?.col ?? col, b: hit?.id ?? TD_TILE_ID_MAX, c: 0, d: 0 });
  };
  const clearTotal = () => {
    if (locked || submitted.current || tenDropGame.isOver(state.current)) return;
    pending.current.push({ t: 0, k: TD_INPUT_CLEAR, a: 0, b: 0, c: 0, d: 0 });
  };
  /** Lets go of a held tile: applied if it is still falling, unless the finger was dragged away. */
  const release = (id: number | string, apply: boolean) => {
    const hold = held.current.get(id);
    held.current.delete(id);
    if (hold && apply && !locked && !submitted.current && state.current.tiles.some((t) => t.id === hold.id)) queueTile(hold.col, hold);
  };
  useGameKeys((kind, key, event) => {
    if (stream && key === "Backspace") {
      if (kind === "down" && !event.repeat) clearTotal();
      return true;
    }
    const index = key.length === 1 ? LANE_KEYS.indexOf(key) : -1;
    if (index < 0 || (!lane && index >= 4)) return false;
    if (stream && kind === "up") {
      release(key, true);
      return true;
    }
    if (kind !== "down" || event.repeat || locked || submitted.current || tenDropGame.isOver(state.current)) return true;
    if (lane) {
      const box = board.current?.getBoundingClientRect();
      const col = index % 4;
      const hit = box?.width && box.height ? tdLaneKeyTarget(state.current, box, col, Math.floor(index / 4), boardTop(box)) : null;
      if (stream) {
        if (hit) held.current.set(key, { col: hit.col, id: hit.id, x: 0, y: 0 });
      } else if (box?.width && box.height) queueTile(col, hit);
    } else {
      const tap = tenDropKeyTap(key, state.current.tiles);
      if (tap) pending.current.push(tap);
    }
    return true;
  });
  const [hud, setHud] = useState({ target: 0, total: 0, cleared: 0, tick: 0, flash: "" as "" | "red" | "gold", next: [] as number[], nextTarget: null as number | null, landing: "" });
  const [dev, setDev] = useState<string | null>(null);
  // Overshoots so far: each one flashes the board red once (the Speed redesign's overshoot).
  const [overs, setOvers] = useState(0);
  useNoTouchScroll(wrap);

  const lockedRef = useRef(locked);
  const submitRef = useRef(onSubmit);
  const draftRef = useRef(onDraftAnswer);
  lockedRef.current = locked;
  submitRef.current = onSubmit;
  draftRef.current = onDraftAnswer;

  const encode = (): string =>
    appendClientCounters(
      encodeTenDropRun({
        seed,
        claimedScore: tenDropGame.score(state.current),
        events: events.current,
        endTick: state.current.tick,
        checkpoints: checkpoints.current,
      }),
      arcadeCounters("tendrop", state.current, tenDropGame.score(state.current)),
    );

  useEffect(() => {
    state.current = tenDropInit(seed, scoreRev, levelStages);
    events.current = [];
    checkpoints.current = [];
    pending.current = [];
    held.current.clear();
    submitted.current = false;
  }, [seed, scoreRev]);

  useEffect(() => {
    if (!data) return;
    const devOn = devDiagnosticsOn();
    let frame = 0;
    resetArcadeClock();
    let last = performance.now();
    let accumulator = 0;
    let draftAt = 0;
    const feedback = arcadeFeedback({
      game: "tendrop",
      completeCue: (s) =>
        (s as TenDropState).cleared >= tdTargetsOf(s as TenDropState) ? "tendrop.solve" : null,
    });
    let seenCleared = 0;
    let endState: TenDropState | null = null;
    let seenResets = 0;
    let seenRefused = 0;
    let seenGold = 0;
    let seenStage = 0;
    let seenLogTick = 0;
    let shownKey = "";
    let previewPlan: TenDropState["plan"] | undefined, previewIndex = -1, next: number[] = [], preview = "";

    const loop = (time: number) => {
      frameTiming.begin(time);
      frame = arenaFrame(loop);
      const delta = arcadeDelta(time, last);
      last = time;
      // The staged intro demo's cut (demoFeed.ts; never in a live round): the run carries on from another moment.
      const cut = demoCut();
      if (cut) {
        state.current = cut.state as TenDropState;
        events.current = [];
        submitted.current = false;
      }
      if (!tenDropGame.isOver(state.current) && !lockedRef.current) {
        accumulator += delta;
        let ticks = Math.floor(accumulator / TICK_MS);
        if (ticks > MAX_CATCH_UP_TICKS) ticks = MAX_CATCH_UP_TICKS;
        accumulator -= ticks * TICK_MS;
        for (let i = 0; i < ticks; i++) {
          const queued = pending.current.shift() ?? null;
          const applied = queued ? { ...queued, t: state.current.tick + 1 } : null;
          recordInput(events.current, applied, tenDropGame.inputRanges);
          { const audit = auditEventAt(state.current.tick + 1); if (audit) recordInput(events.current, audit, tenDropGame.inputRanges); }
          state.current = tenDropGame.step(state.current, inputAt(events.current, state.current.tick + 1));
          if (state.current.tick % TD_CHECKPOINT_INTERVAL === 0) {
            checkpoints.current.push(tenDropCheckpoint(state.current));
          }
          if (tenDropGame.isOver(state.current)) break;
        }
      }
      const s = state.current;
      if (s.cleared > seenCleared) {
        seenCleared = s.cleared;
        // The Speed redesign: every target hit, the board's particles.
        if (s.cleared >= tdTargetsOf(s)) gameFx("win", board.current, { silent: true });
        // The Speed overhaul (15 Nov 2026): total and target collide in a "TEN!" burst (the renderer's pop).
        soundCue("tendrop.tenBurst");
      }
      // tenRev 4: a ten made by the gold tile adds the moment cue over the clear (an existing cue, no new audio).
      if ((s.goldTens ?? 0) > seenGold) {
        seenGold = s.goldTens ?? 0;
        soundCue("tendrop.ten");
      }
      if (s.resets > seenResets) {
        seenResets = s.resets;
        // The total shatters to 0.
        soundCue("tendrop.shatter");
        // The Speed redesign: the overshoot's small shake on the scoreboard (calm under reduced motion).
        gameFx("wrong", wrap.current?.querySelector(".td-score"), { silent: true });
        setOvers(s.resets);
      }
      if (s.refused > seenRefused) {
        seenRefused = s.refused;
        // The refused tile shakes: the quiet wrong, as every wrong-move shake (it played the tap tick).
        playRejectWrong();
        soundCue("tendrop.refused");
      }
      // The next target: the old lane's tiles fade out.
      if (s.stage > seenStage) {
        seenStage = s.stage;
        if (!tenDropGame.isOver(s)) soundCue("tendrop.nextTarget");
      }
      for (const entry of s.log) {
        const e = unpackTdLog(entry);
        if (e.tick <= seenLogTick) continue;
        seenLogTick = e.tick;
        if (e.code === TD_LOG_APPLIED) soundCue("tendrop.apply");
        // A tap on empty board: a soft tap (it was silent).
        else if (e.code === TD_LOG_EMPTY) soundCue("tendrop.tap");
      }
      const flash: "" | "red" | "gold" =
        tenDropHolding(s) ? "gold" : s.tick - s.resetTick < 24 ? "red" : "";
      const target = s.plan.targets[Math.min(s.stage, tdTargetsOf(s) - 1)]!;
      // tenRev 9: the incoming tiles, the next target and the held tile's landing.
      if (stream && (s.plan !== previewPlan || s.queueIndex !== previewIndex)) {
        previewPlan = s.plan;
        previewIndex = s.queueIndex;
        next = tdIncoming(s);
        preview = next.join();
      }
      const nextTarget = stream ? (s.plan.targets[s.stage + 1] ?? null) : null;
      for (const [id, hold] of held.current) if (!s.tiles.some((t) => t.id === hold.id)) held.current.delete(id);
      const holding = held.current.size ? [...held.current.values()].at(-1) : undefined;
      const holdTile = holding ? s.tiles.find((t) => t.id === holding.id) : undefined;
      const landing = holdTile && !tenDropGame.isOver(s) ? tdLanding(holdTile.tile, s.total, target) : "";
      const key = `${preview}|${landing}|${target}|${s.total}|${s.cleared}|${Math.ceil((tenDropGame.runTicks - s.tick) / 60)}|${flash}`;
      if (key !== shownKey) {
        shownKey = key;
        setHud({ target, total: s.total, cleared: s.cleared, tick: s.tick, flash, next, nextTarget, landing });
      }
      if (devOn && s.tick % 6 === 0) {
        const log = s.log
          .slice(-6)
          .map((entry) => {
            const e = unpackTdLog(entry);
            return `${e.tick}:${LOG_NAMES[e.code] ?? e.code}@c${e.extra}`;
          })
          .join(" ");
        setDev(`tick ${s.tick} · target ${s.stage + 1} · queue ${s.queueIndex} · ${log}`);
      }

      reportArcadeTick(s.tick, tenDropGame.isOver(s));
      feedback(s, tenDropGame.isOver(s));
      frameTiming.draw();
      const node = canvas.current;
      const box = board.current?.getBoundingClientRect();
      if (node && box && box.width > 1) {
        const ratio = arcadeCanvasRatio();
        const width = Math.round(box.width);
        const height = Math.round(box.height);
        if (node.width !== Math.round(width * ratio) || node.height !== Math.round(height * ratio)) {
          node.width = Math.round(width * ratio);
          node.height = Math.round(height * ratio);
        }
        const ctx = node.getContext("2d");
        const end = stream ? roundEndNow("tendrop") : null;
        const look: TdLookView | undefined = stream
          ? {
              top: boardTop(box),
              foot: foot.current?.clientHeight ?? 0,
              held: holding?.id ?? null,
              finish: end ? { win: end.outcome.result === "win", progress: end.phase === "finish" ? roundEndProgress(end, performance.now()) : 1 } : null,
            }
          : undefined;
        // The finish is drawn on the board as the round ended: nothing falls on behind it.
        if (end) endState ??= structuredClone(s);
        const shown = (end && endState) || s;
        if (ctx) drawTenDropLive(ctx, shown, { width, height }, ratio, time, lane, look);
        const under = foot.current;
        const low = look?.foot && under ? under.getContext("2d") : null;
        if (low && under && look) {
          const footH = Math.round(look.foot! * ratio);
          if (under.width !== node.width || under.height !== footH) {
            under.width = node.width;
            under.height = footH;
          }
          drawTenDropFoot(low, shown, { width, height }, ratio, tdLaneMap({ width, height }, look.top), true, look);
        }
      }

      frameTiming.rendered();

      if (!submitted.current && time - draftAt >= 500) {
        draftAt = time;
        draftRef.current?.(encode());
      }
      if (tenDropGame.isOver(s) && !submitted.current) {
        submitted.current = true;
        tdBoxTile.target = String(target);
        submitRef.current(encode());
        setRunOver(true);
      }
      frameTiming.end();
    };
    frame = arenaFrame(loop);
    return () => cancelArenaFrame(loop, frame);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seed, data]);

  const targetCount = levelStages?.length ?? TD_TARGETS;
  const solveFx = useSolveFx(hud.cleared >= targetCount, "tendrop.solve");
  // Stage 12 F2: the round's end on every run: the targets in a row, each one made lit gold, Clean ten on a full clear.
  // Joe's rule (5 Dec 2026): a full clear keeps its own gold finish untouched; the targets fill the other runs.
  const tally = useFamilyFinish(!stream && (runOver || locked) && hud.cleared < targetCount, "tendrop", RUN_FINISH_MS, true, OWN_END_MS["tendrop"] ?? 0);

  if (!data) return null;

  const boardEl = (
    <div
      ref={board}
      data-play-area
      data-fill-slot={lane ? "" : undefined}
      data-game-arena="canvas" className={`${stream ? "tdl-board" : "td-board"} relative min-h-0 w-full flex-1`}
      style={{ touchAction: "none" }}
      aria-label={`${gameDisplayName("tendrop")} board`}
      onPointerDown={(event) => {
        event.preventDefault();
        if (locked || submitted.current || tenDropGame.isOver(state.current)) return;
        const box = board.current?.getBoundingClientRect();
        if (!box) return;
        if (lane) {
          // tenRev 8: the tile drawn under the finger, by id (none: a tap on the empty board).
          const hit = tdLaneTileAt(state.current, { width: box.width, height: box.height }, event.clientX - box.left, event.clientY - box.top, boardTop(box));
          const col = Math.min(3, Math.max(0, Math.floor(((event.clientX - box.left) / box.width) * 4)));
          if (stream && hit) {
            held.current.set(event.pointerId, { ...hit, x: event.clientX, y: event.clientY });
            event.currentTarget.setPointerCapture?.(event.pointerId);
            return;
          }
          queueTile(col, hit);
          return;
        }
        const { scaleX, scaleY } = tdView({ width: box.width, height: box.height });
        const wx = (event.clientX - box.left) / scaleX;
        const wy = (event.clientY - box.top) / scaleY;
        if (wx < 0 || wx > TD_W || wy < 0 || wy > TD_H) return;
        const col = Math.min(3, Math.max(0, Math.floor(wx / TD_COL_W)));
        pending.current.push({ t: 0, k: TD_INPUT_TAP, a: col, b: Math.round(wy), c: 0, d: 0 });
      }}
      onPointerMove={(event) => {
        const hold = held.current.get(event.pointerId);
        if (hold && Math.hypot(event.clientX - hold.x, event.clientY - hold.y) > DRAG_CANCEL_PX) release(event.pointerId, false);
      }}
      onPointerUp={(event) => release(event.pointerId, true)}
      onPointerCancel={(event) => release(event.pointerId, false)}
    >
      <canvas ref={canvas} className="pointer-events-none absolute inset-0 h-full w-full" />
      {stream ? (
        // tenRev 9: the round's finish is drawn on the board itself (tenDropLook.renderer.ts).
        hud.cleared < targetCount ? <TenBurst cleared={hud.cleared} /> : null
      ) : lane && hud.cleared >= targetCount ? (
        <>
          <span className="td-last-burst" aria-hidden="true" />
          <span className="speed-verdict" role="status">Every target hit</span>
        </>
      ) : lane && runOver ? (
        <span className="speed-verdict" role="status" data-miss="">
          {hud.target > hud.total ? `${hud.target - hud.total} short` : "Time ran out"}
        </span>
      ) : <TenBurst cleared={hud.cleared} />}
      {hud.landing ? (
        // The board draws it over the pressed tile; these are its words.
        <span data-td-landing="" role="status" className="tdl-words">
          {hud.landing}
        </span>
      ) : null}
      {overs > 0 && hud.flash === "red" ? <div key={overs} data-td-over="" className="td-over-flash" aria-hidden="true" /> : null}
    </div>
  );

  return (
    <div ref={wrap} data-polish="tendrop" data-solve={solveFx ? "1" : undefined} data-stage-column="0" className="relative flex min-h-0 w-full flex-1 flex-col select-none" style={GAME_ROOT_STYLE}>
      <PolishStyle id="tendrop" css={TD_CSS} />
      <Hud target={hud.target} total={hud.total} cleared={hud.cleared} flash={hud.flash} targets={targetCount} look={stream ? { nextTarget: hud.nextTarget, incoming: `Next tiles ${hud.next.map(tdSignedLabel).join(", ")}`, stripRef: strip } : null} />
      {lane ? (
        // tenRev 8: the board fills the play screen's box, full width and down to the controls.
        <div data-td-lane="" data-td-look={stream ? "" : undefined} data-arena-slot="" data-arena-fill="" className="td-lane" style={TD_WORLD_STYLE}>
          {boardEl}
          {stream && !ended ? <TdClear disabled={hud.total === 0 || locked || runOver} onClear={clearTotal} /> : null}
        </div>
      ) : (
        /* The world at its own aspect, largest fit, top-anchored (15 Oct 2026, display only; tdView maps through this box). */
        <ArcadeArenaSlot width={TD_W} height={TD_H} scene={tenDropArenaScene}>
          {boardEl}
        </ArcadeArenaSlot>
      )}
      {lane && <SpeedFoot>{stream ? <canvas ref={foot} aria-hidden="true" className="tdl-foot" /> : <div aria-hidden="true" className="td-wood-foot" />}</SpeedFoot>}
      {tally ? (
        <FinishTally
          tone="speed"
          picture={
            <div data-finish-targets="">
              {state.current.plan.targets.slice(0, targetCount).map((t, i) => (
                <span key={i} data-made={i < hud.cleared ? "" : undefined} style={{ ["--fm-i" as string]: i }}>
                  {t}
                </span>
              ))}
            </div>
          }
          head={`${hud.cleared} ${hud.cleared === 1 ? "target" : "targets"}`}
          sub={`of ${targetCount}`}
        />
      ) : null}
      {dev ? <p className="truncate font-mono text-[10px] text-muted-foreground">{dev}</p> : null}
    </div>
  );
}

/** Stage 12's shared finish: the targets made ("7 of 10 targets"), from the reveal's own replay. */
function achieved(puzzle: PuzzleData, answer: string): Achieved | null {
  if (puzzle.type !== "tendrop") return null;
  const result = replayTenDropRun(puzzle.seed, answer, puzzle.tenRev, tenStagesOf(puzzle));
  return count(result.cleared, tdTargetsOf(result.state), "targets");
}

function Reveal({ puzzle, myAnswer }: PuzzleRevealProps) {
  if (puzzle.type !== "tendrop") return null;
  const result = replayTenDropRun(puzzle.seed, myAnswer ?? "", puzzle.tenRev, tenStagesOf(puzzle));
  // The Speed overhaul (Joe, 15 Nov 2026; display only): the ten targets as plaques, made ones in enamel, then the
  // figures that explain the score.
  const targets = result.state.plan.targets;
  const targetCount = tdTargetsOf(result.state);
  const stream = result.actions !== undefined;
  const finishS = result.cleared >= targetCount ? Math.round(result.state.clearTick / 6) / 10 : null;
  return (
    <div className="flex w-full flex-col items-center gap-3">
      <RevealPanel title="Targets" testId="tendrop">
        <div data-tendrop-reveal-targets="" className="sr-targets">
          {targets.slice(0, targetCount).map((t, i) => (
            <span key={i} className="sr-target" data-made={i < result.cleared ? "" : undefined}>
              {t}
              <span className="sr-target-mark">{i < result.cleared ? "made" : i === result.cleared ? "next" : ""}</span>
            </span>
          ))}
        </div>
      </RevealPanel>
      <RevealNumbers
        testId="tendrop"
        items={[
          // Only what the stored breakdown above doesn't already say.
          finishS !== null ? { id: "time", label: "Finished at", value: `${finishS} s`, tone: "gold" as const } : null,
          // tenRev 9: what the efficiency part counts.
          stream && finishS !== null ? { id: "actions", label: `Tiles and clears (par ${result.parTiles})`, value: result.actions ?? 0 } : null,
          stream && result.resets > 0 ? { id: "resets", label: "Overshoots", value: result.resets } : null,
        ]}
      />
      {!stream && result.resets > 4 ? <RevealCaption tone="warn">Each reset after the fourth cost 5</RevealCaption> : null}
    </div>
  );
}

/** Targets and tile queues come from the round's seed; the run is replayed on the server. */
export const tenDropPuzzle: PuzzleDefinition = {
  // The Speed overhaul's levels: what the level changes, in one line on the round intro (Normal: none).
  introLine: (puzzle) => speedLevelLine(puzzle.type, puzzleLevel(puzzle)),
  key: "tendrop",
  name: gameDisplayName("tendrop"),
  category: "speed",
  arcadeRun: true,
  timeLimitMs: TENDROP_TIME_MS,
  revealMs: 6_000,
  generate: () => ({ type: "tendrop", seed: 1 }) satisfies TenDropPuzzleData,
  check: () => false,
  revealHeading: "Your run",
  IntroExample,
  Stage,
  Reveal,
  achieved,
  roundEnd: puzzleRoundEnd({
    // Every target made is the win; anything less is the clock (the run ends no other way). Read from the run's own replay.
    outcome: ({ puzzle, answer }) => {
      if (puzzle.type !== "tendrop") return null;
      const run = replayTenDropRun(puzzle.seed, answer, puzzle.tenRev, tenStagesOf(puzzle));
      const targets = tdTargetsOf(run.state);
      return run.cleared >= targets ? { result: "win" } : { result: "loss", cause: "clock" };
    },
    // The stored targets. How far off the next one was is not stored, so a loss says only what was banked.
    line: ({ correct, extra: { cleared, targets } }) =>
      typeof targets !== "number" || typeof cleared !== "number"
        ? null
        : correct
          ? `All ${targets} targets hit`
          : `${cleared} of ${targets} targets hit`,
    finishMs: { win: 3_800, loss: 3_400 },
    Box: TenDropBox,
    // The signed wells.
    boxParts: ["Targets", "Speed", "Efficiency"],
  }),
};
