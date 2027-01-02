import { sameLockedBoard } from "./sameLockedBoard";
import "@/polish-logic/balltrack.css";
import { KeyCursor, useGridCursor } from "@/components/puzzles/KeyCursor";
import { auditEventAt } from "@/lib/arcade/auditInput";
import { directionOf, useGameKeys } from "@/lib/desktop";
import { ballTrackFill } from "@/lib/arcade/arenaFills.renderer";
import { ArcadeArenaSlot } from "@/components/puzzles/ArcadeArenaSlot";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { arcadeFeedback } from "@/lib/fx/arcade";
import { memo, useEffect, useMemo, useRef, useState } from "react";

import { appendClientCounters, arcadeCounters } from "@/lib/arcade/diagnostics";
import { arcadeDelta, reportArcadeTick, resetArcadeClock } from "@/lib/arcade/clock";
import { inputAt, MAX_CATCH_UP_TICKS, recordInput, TICK_MS, type ArcadeInputEvent } from "@/lib/arcade/engine";
import {
  btCheckpoint,
  btEventCountdown,
  btMovesOf,
  makeBallTrackGame,
  BT_BALLS,
  BT_CHECKPOINT_INTERVAL,
  BT_COLS,
  btLayout,
  BT_HOPPER_H,
  BT_K_ROTATE,
  BT_REV,
  BT_REV_BAND,
  BT_REV_TALL,
  BT_REV_TARGET, BT_REV_STRICT, btIsV7Play,
  BT_PALETTE,
  BT_TILE,
  BT_W,
  BT_RUN_TICKS,
  type BtCheckpoint,
  type BtCourse,
  type BtState,
} from "@/lib/arcade/ballTrack";
import { encodeBallTrackRun, replayBallTrackRun } from "@/lib/duel/ballTrack";
import { BALLTRACK_TIME_MS, isBallTrackArcade, type BallTrackArcadePuzzleData, type BallTrackPuzzleData } from "@/lib/duel/types";
import { BT_REV_LOGIC, BTL_TIME_MS, btlBoard, btlDealOf, replayBtl } from "@/lib/duel/ballTrackLogic";
import { BallTrackLogicStage } from "@/components/puzzles/balltrack/BallTrackLogicStage";
import { usesBallTrackAgreed } from "@/lib/duel/agreed/ballTrack";
import { BallTrackLogicReveal } from "@/components/puzzles/balltrack/BallTrackLogicReveal";
import { ballTrackLine } from "@/components/puzzles/looksA/lines";
import { BallTrackBox } from "@/components/puzzles/balltrack/BallTrackBox";
import { count, type Achieved } from "@/lib/finish/achieved";
import { puzzleRoundEnd, verdictOutcome } from "@/lib/roundEnd/types";
import type { PuzzleData } from "@/lib/duel/types";
import { BallTrackBoard } from "@/components/puzzles/balltrack/BallTrackBoard";
import { btBoardLayout, btPose } from "@/lib/three/ballTrackBoard";
import { playSound, playTick, playWrong } from "@/lib/sound";
import { NO_SCROLL_STYLE, useNoTouchScroll } from "@/components/puzzles/noScroll";
import { btArtDraw, btDrawHud, btShowsFinish, drawBallTrackFinish, BT_HUD_H, type BtHudView } from "@/lib/arcade/ballTrackArt.renderer";
import { finishPlaqueHoldMs } from "@/lib/arcade/finishPlaque.renderer";
import { HUD_PILL_FONT } from "@/lib/arcade/hudPill.renderer";
import { TOY_TABLE } from "@/lib/arcade/toybox.renderer";
import { ballTrackSounds } from "@/lib/fx/gameSounds";

import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";
import { arcadeCanvasRatio } from "@/lib/fx/lowEnd";
import { arenaFrame, cancelArenaFrame, canvasRatio } from "@/lib/battery";
import { useArenaHudDraw } from "@/lib/gameFrame/arenaHud";
import { useLiveScorePublisher } from "@/lib/gameFrame/liveScorePublisher";
import { useFollowLog } from "@/lib/live/follow/useFollowLog";
import { ARENA_HUD_IN_PANEL, useArenaMount } from "@/lib/gameFrame/arena";
import { useArenaPanelsHidden } from "@/lib/gameFrame/screenMode";
import { hudInWorld } from "@/lib/arcade/hudPlacement";

/** Practice fallback course (the first bank course). */
const PRACTICE_COURSE: BtCourse = {"trays":[-1,-1,2,0,1,-1,3],"relay":{"tick":1414,"trays":[-1,2,-1,0,1,3,-1]},"shuffle":{"tick":2596,"trays":[-1,0,-1,2,3,1,-1]},"balls":[3,3,1,2,2,1,0,0,2,0,2,0,3,2,1,2,2,1,3,0,0,3,1,2,3,1,1,3,0,1],"fixed":[8,9,11,12,18,23,26,29,37,39,44,46,47,50]};

/* ------------------------------ Intro example ------------------------------ */

/**
 * btRev 11's example (comebacks build 2): Easy's board as dealt in its fixed example (three marbles, three paddles, two
 * cups), still, with the coach's line. Display only.
 */
const EXAMPLE_LAYOUT = btBoardLayout(btlBoard("easy"), 300, 250);
const EXAMPLE_COLOURS = [0, 1, 0];
const EXAMPLE_POSE = btPose(btlBoard("easy"), EXAMPLE_LAYOUT, EXAMPLE_COLOURS, { cfg: [0, 1, 0], changed: [false, true, false], clock: null });

function IntroExample() {
  return (
    <div className="bt-example" data-bt-example="">
      <BallTrackBoard board={btlBoard("easy")} layout={EXAMPLE_LAYOUT} pose={EXAMPLE_POSE} ids="bt-example" />
      <p className="bt-example-caption">Tap a paddle to set its start, then press Go. Each paddle flips when a marble passes it.</p>
    </div>
  );
}

/* ---------------------------------- Stage ---------------------------------- */

const GAME_ROOT_STYLE = { ...NO_SCROLL_STYLE, userSelect: "none", WebkitUserSelect: "none" } as const;

function view(width: number, height: number, BT_H: number) {
  const scale = Math.min(width / BT_W, height / BT_H);
  return { scale, ox: (width - BT_W * scale) / 2, oy: (height - BT_H * scale) / 2 };
}

/**
 * btRev 11 (comebacks build 2, 18 Dec 2026): Ball Tracker is a Logic puzzle (src/components/puzzles/balltrack/); every
 * arcade round (btRev ≤ 10, a stored `course`) keeps the marble run's stage and reveal below, unchanged.
 */
function Stage(props: PuzzleStageProps) {
  const deal = useMemo(() => btlDealOf(props.puzzle.type === "balltrack" ? props.puzzle : null), [props.puzzle]);
  if (deal) return <BallTrackLogicStage {...props} deal={deal} />;
  return <ArcadeStage {...props} />;
}

function ArcadeStage({ puzzle, locked, onSubmit, onDraftAnswer }: PuzzleStageProps) {
  const hudDraw = useArenaHudDraw();
  // The strip above the board goes to the arena's side panel with the rest of the HUD (P4, desktop size PR 1).
  const onArena = useArenaMount().arena;
  const panelsHidden = useArenaPanelsHidden();
  const stripInPanel = onArena && ARENA_HUD_IN_PANEL && !panelsHidden;
  const data: BallTrackArcadePuzzleData | null = isBallTrackArcade(puzzle) ? puzzle : null;
  const course = data?.course ?? PRACTICE_COURSE;
  const seed = data?.seed ?? 1;
  const rev = data?.btRev;
  const game = useMemo(() => makeBallTrackGame(course, rev), [course, rev]);
  // btRev 4: the taller board (its course carries the rows); every phone draws the stored course's board.
  const { rows: BT_ROWS, h: BT_H } = btLayout(course);

  const wrap = useRef<HTMLDivElement | null>(null);
  const board = useRef<HTMLDivElement | null>(null);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const state = useRef<BtState>(game.init(seed));
  // The run's live score for the score bug, the Cabinet and a rated header (read only; stage 2a PR 2b).
  useLiveScorePublisher(() => game.score(state.current));
  // Stage 3 PR 8: the log a finished player follows (read only).
  useFollowLog(() => ({ tick: (state.current as { tick?: number }).tick ?? 0, events: events.current }));
  const events = useRef<ArcadeInputEvent[]>([]);
  const checkpoints = useRef<BtCheckpoint[]>([]);
  const queue = useRef<Omit<ArcadeInputEvent, "t">[]>([]);
    const submitted = useRef(false);
  // btRev 7 deals 36 marbles (every earlier course 30).
  const total = course.balls.length || BT_BALLS;
  const [hud, setHud] = useState({ home: 0, wrong: 0, left: total, streak: 0, golds: 0, switchIn: btSwitchUpIn(course, 0) });
  useNoTouchScroll(wrap);

  const lockedRef = useRef(locked);
  const submitRef = useRef(onSubmit);
  const draftRef = useRef(onDraftAnswer);
  lockedRef.current = locked;
  submitRef.current = onSubmit;
  draftRef.current = onDraftAnswer;

  const encode = () =>
    appendClientCounters(
      encodeBallTrackRun(course, {
        seed,
        claimedScore: game.score(state.current),
        events: events.current,
        endTick: state.current.tick,
        checkpoints: checkpoints.current,
      }),
      arcadeCounters("balltrack", state.current, game.score(state.current)),
    );

  useEffect(() => {
    state.current = game.init(seed);
    events.current = [];
    checkpoints.current = [];
    queue.current = [];
    submitted.current = false;
  }, [game, seed]);

  useEffect(() => {
    let frame = 0;
    resetArcadeClock();
    let last = performance.now();
    let accumulator = 0;
    let draftAt = 0;
    const feedback = arcadeFeedback({ game: "balltrack" });
    const sounds = ballTrackSounds(course);
    let seenHome = 0;
    let seenBad = 0;
    let shuffled = 0;
    let shown = "";
    // btRev 7: the features sound from the shared set (a gold marble's chime, a combo's tick and every fifth its ding,
    // a booster's zap, a crossover crash's crackle).
    let r7Seen = { golds: 0, combos: 0, crashes: 0, boosted: 0 };
    let overAt: number | null = null;
    let plaqueHold = 0;
    const loop = (time: number) => {
      frame = arenaFrame(loop);
      const delta = arcadeDelta(time, last);
      last = time;
      if (!game.isOver(state.current) && !lockedRef.current) {
        accumulator += delta;
        let ticks = Math.floor(accumulator / TICK_MS);
        if (ticks > MAX_CATCH_UP_TICKS) ticks = MAX_CATCH_UP_TICKS;
        accumulator -= ticks * TICK_MS;
        for (let i = 0; i < ticks; i++) {
          const next = queue.current.shift();
          if (next) recordInput(events.current, { ...next, t: state.current.tick + 1 }, game.inputRanges);
          // The dev audit's bot log (auditInput.ts; never in a production build).
          { const audit = auditEventAt(state.current.tick + 1); if (audit) recordInput(events.current, audit, game.inputRanges); }
          state.current = game.step(state.current, inputAt(events.current, state.current.tick + 1));
          const warning = btEventCountdown(course, state.current.tick);
          if (warning !== null && warning !== btEventCountdown(course, state.current.tick - 1)) playTick(0.4);
          if (state.current.tick % BT_CHECKPOINT_INTERVAL === 0) checkpoints.current.push(btCheckpoint(state.current));
          if (game.isOver(state.current)) break;
        }
      }
      const s = state.current;
      sounds.frame(s, !game.isOver(s) && !lockedRef.current);
      if (s.home > seenHome) seenHome = s.home;
      const bottomEvents = btMovesOf(course).filter((m) => s.tick >= m.tick).length;
      if (bottomEvents > shuffled) {
        shuffled = bottomEvents;
        playTick();
      }
      // Wrong trays knock (sound observer); only lost balls keep the miss cue.
      if (s.lost > seenBad) {
        seenBad = s.lost;
        playWrong();
      }
      if (s.r7) {
        const boosted = s.balls.filter((b) => (b.bst ?? 0) > 0).length;
        if ((s.golds ?? 0) > r7Seen.golds) playSound("shared.celebrate.chime", 0.7);
        if ((s.combos ?? 0) > r7Seen.combos) playSound((s.streak ?? 0) % 5 === 0 ? "shared.celebrate.countDing" : "shared.celebrate.countTick", 0.55);
        if ((s.crashes ?? 0) > r7Seen.crashes) playSound("shared.celebrate.crackle1", 0.6);
        if (boosted > r7Seen.boosted) playSound("shared.celebrate.zap", 0.35);
        r7Seen = { golds: s.golds ?? 0, combos: s.combos ?? 0, crashes: s.crashes ?? 0, boosted };
      }
      const switchIn = btSwitchUpIn(course, s.tick);
      const key = `${s.home}|${s.wrong}|${s.next}|${s.streak ?? 0}|${s.golds ?? 0}|${switchIn}`;
      if (key !== shown) {
        shown = key;
        setHud({ home: s.home, wrong: s.wrong, left: total - s.next, streak: s.streak ?? 0, golds: s.golds ?? 0, switchIn });
      }
      reportArcadeTick(s.tick, game.isOver(s));
      feedback(s, game.isOver(s));
      const node = canvas.current;
      const box = board.current?.getBoundingClientRect();
      if (node && box && box.width > 1) {
        const ratio = arcadeCanvasRatio();
        const w = Math.round(box.width), h = Math.round(box.height);
        if (node.width !== Math.round(w * ratio) || node.height !== Math.round(h * ratio)) {
          node.width = Math.round(w * ratio);
          node.height = Math.round(h * ratio);
        }
        const ctx = node.getContext("2d");
        if (ctx) {
          const v = view(w, h, BT_H);
          ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
          ctx.clearRect(0, 0, w, h);
          ctx.translate(v.ox, v.oy);
          ctx.scale(v.scale, v.scale);
          hudDraw(() => {
            btArtDraw(ctx, course, s, game.rotatable);
            // On the arena with the HUD in the side panel (P4, desktop size PR 1) the strip above the board is not drawn:
            // its pills note their figures for the panel here (they draw nothing with the HUD out of the world).
            if (!hudInWorld()) {
              btDrawHud(ctx, 400, {
                home: s.home,
                total,
                wrong: s.wrong,
                streak: btIsV7Play(rev) ? (s.streak ?? 0) : null,
                golds: btIsV7Play(rev) ? (s.golds ?? 0) : null,
                switchIn,
                left: total - s.next,
              });
            }
          });
          // Stage 12 F5: the finish plaque over the board, in the canvas's own pixels.
          if (game.isOver(s) && btShowsFinish(s, rev)) {
            ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
            drawBallTrackFinish(ctx, s, total, w, h);
          }
        }
      }
      if (!submitted.current && time - draftAt >= 500) {
        draftAt = time;
        draftRef.current?.(encode());
      }
      if (game.isOver(s) && !submitted.current) {
        // Stage 12 F5 (5 Dec 2026): a btRev 8+ run holds for the finish plaque, its answer the draft meanwhile
        // (display only); older runs submit at once as before.
        if (!btShowsFinish(s, rev)) {
          submitted.current = true;
          submitRef.current(encode());
        } else if (overAt === null) {
          overAt = time;
          plaqueHold = finishPlaqueHoldMs("balltrack");
          draftRef.current?.(encode());
        } else if (time - overAt >= plaqueHold) {
          submitted.current = true;
          submitRef.current(encode());
        }
      }
    };
    frame = arenaFrame(loop);
    return () => { cancelArenaFrame(loop, frame); sounds.stop(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game, seed]);

  const blocked = () => locked || submitted.current || game.isOver(state.current);
  const push = (event: Omit<ArcadeInputEvent, "t">) => {
    if (queue.current.length < 6) queue.current.push(event);
  };
  const world = (clientX: number, clientY: number) => {
    const box = board.current?.getBoundingClientRect();
    if (!box) return null;
    const v = view(box.width, box.height, BT_H);
    return { x: (clientX - box.left - v.ox) / v.scale, y: (clientY - box.top - v.oy) / v.scale };
  };

  // Desktop keys: the arrows (WASD) move a cursor over the tiles; Space or Enter taps the tile under it.
  const cursor = useGridCursor(BT_ROWS, BT_COLS, { row: 0, col: Math.floor(BT_COLS / 2) });
  const tapCell = (row: number, col: number) => {
    const cell = row * BT_COLS + col;
    // Rev 2: bottom-row tray drops are switch points (the sim ignores taps where no tray is live).
    const switchPoint = (rev === BT_REV || rev === BT_REV_BAND || rev === BT_REV_TALL || rev === BT_REV_TARGET || rev === BT_REV_STRICT || btIsV7Play(rev)) && row === BT_ROWS - 1 && col > 0;
    if (!game.rotatable.has(cell) && !switchPoint) return;
    push({ k: BT_K_ROTATE, a: cell, b: 0, c: 0, d: 0 });
  };
  useGameKeys((kind, key, event) => {
    if (key === " " || key === "Enter") {
      if (kind === "down" && !event.repeat && !blocked()) {
        const at = cursor.show();
        tapCell(at.row, at.col);
      }
      return true;
    }
    const dir = directionOf(key);
    if (!dir) return false;
    if (kind === "down") cursor.move(dir);
    return true;
  });

  if (!data && puzzle.type !== "balltrack") return null;

  return (
    <div ref={wrap} data-stage-column="0" className="flex min-h-0 w-full flex-1 flex-col select-none" style={GAME_ROOT_STYLE}>
      {stripInPanel ? null : <BtHud
        view={{
          home: hud.home,
          total,
          wrong: hud.wrong,
          streak: btIsV7Play(rev) ? hud.streak : null,
          golds: btIsV7Play(rev) ? hud.golds : null,
          switchIn: hud.switchIn,
          left: hud.left,
        }}
      />}
      <ArcadeArenaSlot width={BT_W} height={BT_H} scene={ballTrackFill}>
        <div
          ref={board}
          data-play-area
          data-game-arena="canvas" className="relative min-h-0 w-full flex-1"
          style={{ touchAction: "none" }}
          aria-label={`${gameDisplayName("balltrack")} course`}
          onContextMenu={(e) => e.preventDefault()}
          onPointerDown={(event) => {
            event.preventDefault();
            if (blocked()) return;
            const p = world(event.clientX, event.clientY);
            if (!p) return;
            const col = Math.floor(p.x / BT_TILE), row = Math.floor((p.y - BT_HOPPER_H) / BT_TILE);
            if (col < 0 || col >= BT_COLS || row < 0 || row >= BT_ROWS) return;
            tapCell(row, col);
          }}
        >
          <canvas ref={canvas} className="pointer-events-none absolute inset-0 h-full w-full" />
          <KeyCursor rect={cursor.cell ? { x: cursor.cell.col * BT_TILE, y: BT_HOPPER_H + cursor.cell.row * BT_TILE, w: BT_TILE, h: BT_TILE } : null} worldW={BT_W} worldH={BT_H} />
        </div>
      </ArcadeArenaSlot>
    </div>
  );
}

/**
 * The HUD strip above the arena (3 Nov 2026 polish, display only; it replaced the 28px status line under the
 * board): the shared pills (btDrawHud) on a BT_HUD_H canvas, redrawn only when a figure changes. "Home" is the
 * main count, top left; "Switch up" counts the seconds to the next switch-up (marbles "Left" after both).
 */
function BtHud({ view }: { view: BtHudView }) {
  const box = useRef<HTMLDivElement | null>(null);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const [width, setWidth] = useState(0);
  const [fontsReady, setFontsReady] = useState(0);
  useEffect(() => {
    const node = box.current;
    if (!node) return;
    const measure = () => setWidth(Math.round(node.getBoundingClientRect().width));
    measure();
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    observer?.observe(node);
    let live = true;
    void document.fonts?.load(`800 15px ${HUD_PILL_FONT}`).then(() => live && setFontsReady((n) => n + 1), () => {});
    return () => {
      live = false;
      observer?.disconnect();
    };
  }, []);
  const key = JSON.stringify(view);
  useEffect(() => {
    const node = canvas.current;
    if (!node || width < 1) return;
    const ratio = canvasRatio();
    if (node.width !== Math.round(width * ratio) || node.height !== Math.round(BT_HUD_H * ratio)) {
      node.width = Math.round(width * ratio);
      node.height = Math.round(BT_HUD_H * ratio);
    }
    const ctx = node.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, width, BT_HUD_H);
    btDrawHud(ctx, width, view);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, width, fontsReady]);
  return (
    <div ref={box} data-bt-hud className="relative w-full shrink-0" style={{ height: BT_HUD_H }} aria-label={`${view.home} of ${view.total} home`}>
      <canvas ref={canvas} className="pointer-events-none absolute inset-0 h-full w-full" />
    </div>
  );
}

/** Whole seconds (rounded up) until the course's next switch-up (the re-lay, then the shuffle), or null after both. Display only. */
function btSwitchUpIn(course: BtCourse, tick: number): number | null {
  const next = btMovesOf(course).map((m) => m.tick).filter((t) => t > tick);
  return next.length ? Math.ceil((Math.min(...next) - tick) / 60) : null;
}

/* --------------------------------- Reveal ---------------------------------- */

function Reveal(props: PuzzleRevealProps) {
  const { puzzle, myAnswer } = props;
  const deal = btlDealOf(puzzle.type === "balltrack" ? puzzle : null);
  if (deal && puzzle.type === "balltrack") return <BallTrackLogicReveal deal={deal} answer={myAnswer ?? ""} solution={"solution" in puzzle && Array.isArray(puzzle.solution) ? puzzle.solution : null} agreed={usesBallTrackAgreed(puzzle)} />;
  return <ArcadeRevealView {...props} />;
}

function ArcadeRevealView({ puzzle, myAnswer }: PuzzleRevealProps) {
  if (!isBallTrackArcade(puzzle)) return null;
  const result = replayBallTrackRun(puzzle.course, puzzle.seed, myAnswer ?? "", puzzle.btRev);
  return (
    <div className="flex w-full flex-col items-center gap-3">
      <p className="text-center font-mono text-lg font-bold text-foreground">
        {result.home} / {puzzle.course.balls.length || BT_BALLS} home
      </p>
      {result.state.r7 ? (
        <p className="text-center font-mono text-base text-muted-foreground">
          {result.state.golds ?? 0} gold · {result.state.boosts ?? 0} boosted · best run {result.state.bestStreak ?? 0}
          {result.state.crashes ? ` · ${result.state.crashes} crash${result.state.crashes === 1 ? "" : "es"}` : ""}
        </p>
      ) : null}
      <div className="flex gap-1.5" aria-hidden="true">
        {puzzle.course.trays.map((tray, i) => (
          <span
            key={i}
            className="h-3 w-6 rounded-sm"
            style={{ background: tray < 0 ? "var(--color-muted)" : BT_PALETTE[tray] }}
          />
        ))}
      </div>
      <p className="text-center text-base text-muted-foreground">Same track for everyone</p>
    </div>
  );
}

/** The intro line for a level course (Easy, Hard, Expert: its marbles, release pace and cup moves); null on Normal. */
export function btLevelIntroLine(course: BtCourse): string | null {
  if (course.drop === undefined) return null;
  const secs = (course.drop / 60).toFixed(1);
  const moves = btMovesOf(course).filter((m) => m.tick < BT_RUN_TICKS).length;
  return `${course.balls.length} marbles, one every ${secs} s · ${moves ? `the cups move ${moves} times` : "the cups never move"}`;
}

const FALLBACK_DEAL: BallTrackPuzzleData = { type: "balltrack", btRev: BT_REV_LOGIC, seed: 1, colours: [0, 2, 1, 0, 2], start: [0, 0, 0, 0, 0], par: 2, timeLimitMs: BTL_TIME_MS };

/** btRev 11's intro line for a level other than Normal; null on Normal and the arcade stamps. */
function btlIntroLine(puzzle: PuzzleData): string | null {
  const deal = btlDealOf(puzzle.type === "balltrack" ? puzzle : null);
  if (!deal || deal.level === "normal") return null;
  const b = btlBoard(deal.level);
  const links = b.links.length === 1 ? ", a linked pair" : b.links.length > 1 ? `, ${b.links.length} linked pairs` : "";
  return `${b.balls} marbles, ${b.s.length} paddles, ${b.cups.length} cups${links}${b.crossover ? ", a bridge" : ""}`;
}

/** Stage 12's puzzle finish (btRev 11): marbles home on the best Go, "3 of 5 marbles home". Display only. */
function achieved(puzzle: PuzzleData, answer: string): Achieved | null {
  const deal = btlDealOf(puzzle.type === "balltrack" ? puzzle : null);
  if (!deal) return null;
  const r = replayBtl(deal, answer);
  return count(r.solvedAt >= 0 ? deal.colours.length : r.bestHome, deal.colours.length, "marbles home", { one: "marble home" });
}

/**
 * btRev 11 (comebacks build 2, 18 Dec 2026): a Logic puzzle, dealt by the server (the deal and its exact par from
 * src/lib/duel/ballTrackLogic.ts; the solving start stays server-only) on a 60 s clock the deal carries. The type's
 * `timeLimitMs` stays the arcade run's 63 s, the clock every older stored round without its own falls back to; the
 * arcade rounds (btRev ≤ 10) keep their stage, reveal and server replay below.
 */
export const ballTrackPuzzle: PuzzleDefinition = {
  key: "balltrack",
  name: gameDisplayName("balltrack"),
  category: "logic",
  timeLimitMs: BALLTRACK_TIME_MS,
  revealMs: 6_000,
  // The fallback deal (never dealt to a room; the server deals): Normal's board on a fixed start.
  generate: () => FALLBACK_DEAL,
  check: () => false,
  revealHeading: "Your board",
  // Levels (Strategy overhaul stage 3): a level course says its own pace and cup moves; Normal shows no line, as before.
  // btRev 11: a level other than Normal says its board ("7 marbles, 7 paddles, a linked pair").
  introLine: (puzzle) => (isBallTrackArcade(puzzle) ? btLevelIntroLine(puzzle.course) : btlIntroLine(puzzle)),
  IntroExample,
  Stage: memo(Stage, sameLockedBoard),
  Reveal,
  achieved,
  // The round's end (December 2026 looks): the last drop and the light over the cups (BallTrackBoard.tsx), then the
  // marble tray. The board knows a solve at the Go; anything else waits for the stored verdict.
  roundEnd: puzzleRoundEnd({
    outcome: (end) => {
      const deal = btlDealOf(end.puzzle.type === "balltrack" ? end.puzzle : null);
      return deal && replayBtl(deal, end.answer).solvedAt >= 0 ? { result: "win" } : verdictOutcome(end);
    },
    finishMs: { win: 3_800, loss: 3_800 },
    Box: BallTrackBox,
    line: ballTrackLine,
  }),
};
