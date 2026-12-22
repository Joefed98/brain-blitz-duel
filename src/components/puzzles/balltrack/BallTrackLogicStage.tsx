/**
 * Ball Tracker's live round as a Logic puzzle (btRev 11, comebacks build 2, 18 Dec 2026; Joe's signed-off gallery,
 * docs/mockups/retired-return-dec-2026/balltrack/). Tap a paddle to change where it starts (a teal ring marks a change
 * from the deal), press Go and watch: every marble flips each paddle it passes, so it changes the board for the next.
 *
 * The answer is the action log (taps, Undo, Reset, Go, each with its round-clock time); the server replays it
 * (ballTrackLogic.ts replayBtl) and grades. The phone shows the same replay. The run's animation is display only: a Go's
 * outcome is known at the press, and the press's time is what scores.
 */
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";

import { Button } from "@/design/components";
import { useBoardFinish, useFrameFigure, usePuzzleFrameOn } from "@/components/frame/PuzzleFrame";
import { BOARD_TRAY_PAD, FIGURE_GAP, FIGURE_SLOT_H } from "@/lib/frame/puzzleFrame";
import { serverNow } from "@/lib/duel/clock";
import { useStageState } from "@/lib/duel/stageState";
import { useGameKeys } from "@/lib/desktop";
import { prefersReducedMotion } from "@/lib/motion";
import { canvasRatio } from "@/lib/battery";
import { markWebglFailed } from "@/lib/three/gate";
import {
  BTL_CUP_NAMES,
  btlBoard,
  btlSimulate,
  encodeBtl,
  replayBtl,
  type BtlAction,
  type BtlDeal,
  type BtlRun,
} from "@/lib/duel/ballTrackLogic";
import { usesBallTrackAgreed } from "@/lib/duel/agreed/ballTrack";
import { btBoardLayout, btPose, type BtBoardLayout, type BtRunClock } from "@/lib/three/ballTrackBoard";
import { ballTrack3dWanted, loadBallTrack3d, type BallTrack3dView } from "@/lib/three/ballTrackGate";
import { soundCue } from "@/puzzles/logicFx";
import type { PuzzleStageProps } from "@/puzzles/types";
import { BallTrackBoard, type BoardTag } from "./BallTrackBoard";

/** Seconds each marble takes on a Go (the gallery's clip: 0.85 s; a little quicker so Expert's nine run in 5.4 s). */
export const BT_MARBLE_S = 0.6;
/** Reduced motion: each marble jumps home in a short step. */
const BT_MARBLE_S_REDUCED = 0.18;

/** The board box for an arena: the frame's figure slot is kept clear above it on a phone's live round. */
function boardBox(w: number, h: number, frameOn: boolean): { w: number; h: number } {
  // The slot's room (planCentre: its 72 px and two gaps) plus the tray's pad above and below the board, which the frame
  // counts as the board's (BOARD_TRAY_PAD), and a pixel of rounding each way.
  const reserve = frameOn ? FIGURE_SLOT_H + 2 * FIGURE_GAP + 2 * BOARD_TRAY_PAD + 2 : 0;
  return { w: Math.max(200, Math.floor(w)), h: Math.max(240, Math.floor(h - reserve)) };
}

export function useBallTrackLayout(deal: BtlDeal, arena: React.RefObject<HTMLDivElement | null>, frameOn: boolean, fallback = { w: 360, h: 560 }): BtBoardLayout {
  const board = btlBoard(deal.level);
  const [size, setSize] = useState(fallback);
  useLayoutEffect(() => {
    const el = arena.current;
    if (!el) return;
    const measure = () => {
      const next = boardBox(el.clientWidth, el.clientHeight, frameOn);
      setSize((s) => (s.w === next.w && s.h === next.h ? s : next));
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [arena, frameOn]);
  return useMemo(() => btBoardLayout(board, size.w, size.h), [board, size.w, size.h]);
}

/** The 3D view behind the board (on WebGL; the 2D board otherwise), drawing the same pose. */
export function useBallTrack3d(live: boolean): { canvas: React.RefObject<HTMLCanvasElement | null>; view: BallTrack3dView | null; off: () => void } {
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const [want, setWant] = useState(false);
  const [view, setView] = useState<BallTrack3dView | null>(null);
  useEffect(() => {
    if (live) setWant(ballTrack3dWanted());
  }, [live]);
  useEffect(() => {
    if (!want) return;
    const node = canvas.current;
    if (!node) return;
    let alive = true;
    let made: BallTrack3dView | null = null;
    void loadBallTrack3d().then((mod) => {
      if (!alive || !mod) {
        if (alive) setWant(false);
        return;
      }
      try {
        made = mod.create(node, () => {
          markWebglFailed();
          setWant(false);
        });
      } catch {
        made = null;
      }
      if (!made) setWant(false);
      else setView(made);
    });
    return () => {
      alive = false;
      setView(null);
      try {
        made?.dispose();
      } catch {
        /* display only */
      }
    };
  }, [want]);
  const off = useCallback(() => setWant(false), []);
  return { canvas, view: want ? view : null, off };
}

interface RunState {
  cfg: number[];
  runs: BtlRun[];
  startedAt: number;
  dur: number;
  solved: boolean;
}

export function BallTrackLogicStage({ puzzle, deal, stateKey = "balltrack", locked, onSubmit, onDraftAnswer, roundNow = serverNow, phaseStartedAt }: PuzzleStageProps & { deal: BtlDeal }) {
  const board = btlBoard(deal.level);
  const n = deal.colours.length;
  const ids = `bt${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const frameOn = usePuzzleFrameOn();
  const arena = useRef<HTMLDivElement | null>(null);
  const layout = useBallTrackLayout(deal, arena, frameOn);
  const [actions, setActions] = useStageState<BtlAction[]>(stateKey, "btlActions", () => []);
  const encoded = useMemo(() => encodeBtl(actions), [actions]);
  const replay = useMemo(() => replayBtl(deal, encoded), [deal, encoded]);
  const solved = replay.solvedAt >= 0;
  const submitted = useRef(false);
  const [run, setRun] = useState<RunState | null>(null);
  const [lastRun, setLastRun] = useState<RunState | null>(null);
  const [tick, setTick] = useState(0);
  const [finish, setFinish] = useState<"win" | "loss" | null>(null);
  const three = useBallTrack3d(true);
  // btRev 12 (agreed/ballTrack.ts): a miss puts the chosen start back at once and names the first wrong cup.
  const agreed = puzzle.type === "balltrack" && usesBallTrackAgreed(puzzle);

  useEffect(() => {
    onDraftAnswer?.(encoded);
  }, [encoded, onDraftAnswer]);

  const clockMs = () => Math.max(0, Math.round(roundNow() - phaseStartedAt));
  const running = run !== null;
  const busy = locked || running || solved || submitted.current || finish !== null;

  const push = (a: BtlAction) => setActions((cur) => [...cur, a]);
  const tap = (i: number) => {
    if (busy) return;
    soundCue("balltrack.flip");
    setLastRun(null);
    push({ k: "t", i, t: clockMs() });
  };
  const undo = () => {
    if (busy || !actions.some((a) => a.k === "t")) return;
    setLastRun(null);
    push({ k: "u", t: clockMs() });
  };
  const reset = () => {
    if (busy) return;
    setLastRun(null);
    push({ k: "r", t: clockMs() });
  };
  const go = () => {
    if (busy) return;
    const cfg = replay.cfg.slice();
    const runs = btlSimulate(board, cfg, n);
    const ok = runs.every((r, k) => r.cup === deal.colours[k]);
    soundCue("balltrack.go");
    push({ k: "g", t: clockMs() });
    setLastRun(null);
    setRun({ cfg, runs, startedAt: performance.now(), dur: prefersReducedMotion() ? BT_MARBLE_S_REDUCED : BT_MARBLE_S, solved: ok });
  };

  // The run: frames while marbles roll; at its end a solve submits, a miss leaves the run's result on the board.
  useEffect(() => {
    if (!run) return;
    let raf = 0;
    let lastHome = 0;
    const step = () => {
      const t = (performance.now() - run.startedAt) / 1000;
      const home = Math.min(n, Math.floor(t / run.dur));
      if (home > lastHome) {
        const k = home - 1;
        soundCue(run.runs[k]!.cup === deal.colours[k] ? "balltrack.marbleIn" : "balltrack.stray");
        lastHome = home;
      }
      if (t >= n * run.dur + 0.15) {
        setRun(null);
        setLastRun(run);
        if (run.solved && !submitted.current) {
          submitted.current = true;
          onSubmit(encoded);
        }
        return;
      }
      setTick((v) => v + 1);
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run]);

  useGameKeys((kind, key, event) => {
    const used = key === "z" || key === "Backspace" || key === "r" || key === " " || key === "Enter";
    if (!used || kind !== "down" || event.repeat) return used;
    if (key === "r") reset();
    else if (key === " " || key === "Enter") go();
    else undo();
    return true;
  });

  // In-world finishes: the win lights every cup under a gold edge; the buzzer dims the board under a red edge.
  useBoardFinish({
    win: () => {
      setFinish("win");
      return prefersReducedMotion() ? 240 : 1100;
    },
    loss: () => {
      setFinish("loss");
      return prefersReducedMotion() ? 240 : 1000;
    },
    // "Out of time" with the count on the board stands in for the shared "At the buzzer" tally (as drawn).
    replacesTally: true,
  });

  const shownRun = run ?? (agreed && lastRun && !lastRun.solved ? null : lastRun);
  const clock: BtRunClock | null = shownRun
    ? { cfg: shownRun.cfg, runs: shownRun.runs, t: run ? (performance.now() - run.startedAt) / 1000 : n * shownRun.dur + 1, dur: shownRun.dur }
    : null;
  void tick;
  const changed = replay.cfg.map((v, i) => v !== deal.start[i]);
  const pose = btPose(board, layout, deal.colours, {
    cfg: replay.cfg,
    changed,
    clock,
    cupsLit: finish === "win" || (lastRun?.solved ?? false),
    dim: finish === "loss" ? 1 : 0,
  });

  // The figure: changes against par, and one working line.
  const changes = replay.changes;
  const stray = lastRun && !lastRun.solved ? lastRun.runs.findIndex((r, k) => r.cup !== deal.colours[k]) : -1;
  const lastHome = lastRun ? lastRun.runs.filter((r, k) => r.cup === deal.colours[k]).length : 0;
  const sub = running
    ? `Running: marble ${Math.min(n, pose.rolling + 1)} of ${n}`
    : solved || lastRun?.solved
      ? `${n} of ${n} marbles home`
      : finish === "loss"
        ? replay.goes.length
          ? `Last run: ${lastHomeLine(replay.goes[replay.goes.length - 1]!.home, n)}`
          : "No run yet"
        : lastRun
          ? agreed && stray >= 0
            ? `Marble ${stray + 1} (${BTL_CUP_NAMES[deal.colours[stray]!]}) went to the ${BTL_CUP_NAMES[lastRun.runs[stray]!.cup]} cup`
            : `Last run: ${lastHomeLine(lastHome, n)}`
          : changes === 0
            ? `${n} marbles, ${board.cups.length} cups`
            : changes < deal.par
              ? `${deal.par - changes === 1 ? "One more change" : `${deal.par - changes} more changes`} to par`
              : changes === deal.par
                ? "At par: press Go"
                : `${changes - deal.par} over par`;
  useFrameFigure({ layout: "lead", value: changes, of: `par ${deal.par}`, label: "Switch changes", sub, ...(changes > deal.par ? { tone: "caution" as const } : {}) });

  // Tags in the world: First over the queue, Linked on each rod, Bridge (Expert), Changed / Flipped, ✓ home, ✕ stray.
  const tags: BoardTag[] = [];
  if (!running && !lastRun && finish === null && layout.queue[0]) tags.push({ at: { x: layout.queue[0].x, y: layout.queue[0].y - layout.queueR - 14 }, text: "First" });
  layout.rods.forEach((rod, j) => tags.push({ at: { x: rod.a.x + (rod.d.x - rod.a.x) * (j ? 0.7 : 0.3), y: Math.min(rod.a.y, rod.d.y) - 0.42 * layout.s }, text: "Linked" }));
  if (layout.bridge) {
    const r = layout.rails.find((x) => x.key === layout.bridge)!.curve;
    tags.push({ at: { x: (r.a.x + r.d.x) / 2, y: (r.a.y + r.d.y) / 2 }, text: "Bridge" });
  }
  if (running && pose.flippedLast >= 0) {
    const p = layout.paddles[pose.flippedLast]!;
    tags.push({ at: { x: p.x, y: p.y - 0.62 * layout.s }, text: "Flipped", tone: "teal" });
  }
  if (!running && !lastRun && finish === null) {
    const last = lastTapped(actions, changed);
    if (last >= 0) {
      const p = layout.paddles[last]!;
      tags.push({ at: { x: p.x, y: p.y - 0.62 * layout.s }, text: "Changed", tone: "teal" });
    }
  }
  if (stray >= 0 && lastRun) {
    const cup = lastRun.runs[stray]!.cup;
    const c = layout.cups[cup]!;
    tags.push({ at: { x: c.x, y: c.rimY - 0.32 * layout.s }, text: agreed ? `✕ marble ${stray + 1}` : `✕ ${BTL_CUP_NAMES[deal.colours[stray]!]} marble`, tone: "red" });
  }

  // The 3D view draws the same pose under the board's buttons.
  const view = three.view;
  useEffect(() => {
    if (!view) return;
    try {
      if (!ballTrack3dWanted()) {
        three.off();
        return;
      }
      view.draw(board, layout, pose, canvasRatio());
    } catch {
      markWebglFailed();
      three.off();
    }
  });

  const hint = running
    ? "Watch every marble change the board"
    : finish === "win" || solved
      ? "Solved"
      : finish === "loss"
        ? "Out of time"
        : lastRun
          ? agreed
            ? "Your start is back: change a paddle, then Go"
            : "Change a paddle, then Go again"
          : actions.some((a) => a.k === "t")
            ? "Tap again to put a paddle back"
            : "Tap a paddle to change where it starts";
  const bestHome = Math.max(replay.bestHome, lastHome);

  return (
    <div data-logic-stage="balltrack" data-stage-column="" data-bt-finish={finish ?? undefined} className="bt-stage relative flex min-h-0 flex-1 flex-col">
      <div ref={arena} data-game-arena="logic" className="bt-arena relative flex min-h-0 flex-1 flex-col items-center justify-end">
        {/* The figure's copy where the frame is off (a computer's arena, a demo); on a phone the slot carries it. Never
            switched on the slot's own state: that would move the board and so the slot's decision (a loop). */}
        {!frameOn ? (
          <p className="bt-figure-twin" data-figure-twin="">
            {changes} / par {deal.par}, {sub}
          </p>
        ) : null}
        <div className="bt-board-wrap relative" data-bt-edge={finish ?? undefined} style={{ width: layout.width, height: layout.height }}>
          {three.view !== null || three.canvas ? <canvas ref={three.canvas} className="bt-3d" aria-hidden="true" style={{ width: layout.width, height: layout.height, visibility: three.view ? "visible" : "hidden" }} /> : null}
          <BallTrackBoard board={board} layout={layout} pose={pose} artHidden={three.view !== null} onTap={busy ? undefined : tap} tags={tags} ids={ids}>
            {finish === "win" ? (
              <div className="bt-finish" data-kind="win">
                <span className="bt-finish-big">All home!</span>
                <span className="bt-finish-small">{finishLine(n, changes, deal.par, agreed ? -1 : replay.solvedAt)}</span>
              </div>
            ) : finish === "loss" ? (
              <div className="bt-finish" data-kind="loss">
                <span className="bt-finish-big">Out of time</span>
                <span className="bt-finish-small">{replay.goes.length ? `${bestHome} of ${n} marbles home` : "No run yet"}</span>
              </div>
            ) : null}
          </BallTrackBoard>
        </div>
      </div>
      <div data-game-controls="actions" className="bt-controls">
        <div className="ldock bt-controls-row" data-logic-dock="balltrack">
          <button type="button" className="ldock-btn bt-ctl" data-puzzle-label="" disabled={busy || !actions.some((a) => a.k === "t")} onClick={undo}>
            Undo
            {agreed ? (
              <span className="text-xs font-normal" data-undo-cost="">
                {" "}
                free
              </span>
            ) : null}
          </button>
          <button type="button" className="ldock-btn bt-ctl" data-puzzle-label="" disabled={busy || replay.changedFromDeal.length === 0} onClick={reset}>
            Reset
          </button>
          <Button variant="gold" size={48} disabled={busy} onClick={go} className="bt-go" aria-label={running ? "Running" : "Go"}>
            {running ? "Running" : "Go"}
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M7 4l13 8-13 8z" />
            </svg>
          </Button>
        </div>
        <p className="bt-hint">{hint}</p>
      </div>
    </div>
  );
}

function lastHomeLine(home: number, n: number): string {
  const astray = n - home;
  if (astray === 0) return `${n} of ${n} marbles home`;
  return astray === 1 ? "one marble astray" : `${astray} marbles astray`;
}

function finishLine(n: number, changes: number, par: number, solvedAt: number): string {
  const parts = [`${n} marbles`];
  if (changes <= par) parts.push("at par");
  if (solvedAt === 0) parts.push("first Go");
  return parts.join(", ");
}

/** The paddle the player tapped last, if it still stands changed (its "Changed" tag). */
function lastTapped(actions: readonly BtlAction[], changed: readonly boolean[]): number {
  for (let k = actions.length - 1; k >= 0; k--) {
    const a = actions[k]!;
    if (a.k === "g" || a.k === "r") return -1;
    if (a.k === "t") return changed[a.i] ? a.i : -1;
  }
  return -1;
}
