/**
 * Ball Tracker's live round as a Logic puzzle (btRev 11, comebacks build 2, 18 Dec 2026; Joe's signed-off gallery,
 * docs/mockups/retired-return-dec-2026/balltrack/). Tap a paddle to change where it starts (a teal ring marks a change
 * from the deal), press Go and watch: every marble flips each paddle it passes, so it changes the board for the next.
 *
 * The answer is the action log (taps, Undo, Reset, Go, each with its round-clock time); the server replays it
 * (ballTrackLogic.ts replayBtl) and grades. The phone shows the same replay. The run's animation is display only: a Go's
 * outcome is known at the press, and the press's time is what scores.
 */
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";

import { PlayActions, PlayButton, PlayCount } from "@/components/frame/Placement";
import { useLookFinish } from "@/components/puzzles/looksA/play";
import { serverNow } from "@/lib/duel/clock";
import { useShownState, useShownValue, useStageState } from "@/lib/duel/stageState";
import { useGameKeys } from "@/lib/desktop";
import { prefersReducedMotion } from "@/lib/motion";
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
import { soundCue } from "@/puzzles/logicFx";
import type { PuzzleStageProps } from "@/puzzles/types";
import { BallTrackBoard, type BoardFinish } from "./BallTrackBoard";

/** Seconds each marble takes on a Go (the gallery's clip: 0.85 s; a little quicker so Expert's nine run in 5.4 s). */
export const BT_MARBLE_S = 0.6;
/** Reduced motion: each marble jumps home in a short step. */
const BT_MARBLE_S_REDUCED = 0.18;

/** The board's layout for the room it is given: it fills it, on every level (btBoardLayout). */
export function useBallTrackLayout(deal: BtlDeal, arena: React.RefObject<HTMLDivElement | null>, fallback = { w: 382, h: 688 }): BtBoardLayout {
  const board = btlBoard(deal.level);
  const [size, setSize] = useState(fallback);
  useLayoutEffect(() => {
    const el = arena.current;
    if (!el) return;
    const measure = () => {
      const next = { w: Math.max(200, Math.floor(el.clientWidth)), h: Math.max(240, Math.floor(el.clientHeight)) };
      setSize((s) => (s.w === next.w && s.h === next.h ? s : next));
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [arena]);
  return useMemo(() => btBoardLayout(board, size.w, size.h), [board, size.w, size.h]);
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
  const arena = useRef<HTMLDivElement | null>(null);
  const layout = useBallTrackLayout(deal, arena);
  const [actions, setActions] = useStageState<BtlAction[]>(stateKey, "btlActions", () => []);
  const encoded = useMemo(() => encodeBtl(actions), [actions]);
  const replay = useMemo(() => replayBtl(deal, encoded), [deal, encoded]);
  const solved = replay.solvedAt >= 0;
  const submitted = useRef(false);
  const [own, setRun] = useState<RunState | null>(null);
  // A watcher's copy rolls the same marbles: its start crosses on the rounds' clock, as each phone's own counts from its page.
  const told = useShownValue(stateKey, "run", useMemo(() => own && { ...own, startedAt: own.startedAt - performance.now() + serverNow() }, [own]));
  const run = useMemo(() => own ?? (told && { ...told, startedAt: told.startedAt - serverNow() + performance.now() }), [own, told]);
  const [lastRun, setLastRun] = useShownState<RunState | null>(stateKey, "lastRun", null);
  const [tick, setTick] = useState(0);
  const end = useLookFinish("balltrack");
  // btRev 12 (agreed/ballTrack.ts): a miss puts the chosen start back at once and names the first wrong cup.
  const agreed = puzzle.type === "balltrack" && usesBallTrackAgreed(puzzle);

  useEffect(() => {
    onDraftAnswer?.(encoded);
  }, [encoded, onDraftAnswer]);

  const clockMs = () => Math.max(0, Math.round(roundNow() - phaseStartedAt));
  const running = run !== null;
  const busy = locked || running || solved || submitted.current || end !== null;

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

  // The round's end (the signed finish): the last Go's marbles in their cups. A round lost before any Go has no run to
  // show: its marbles go out where they wait.
  const lastGo = replay.goes[replay.goes.length - 1];
  const endRun = useMemo<RunState | null>(() => {
    if (!end || !lastGo) return null;
    return { cfg: lastGo.cfg.slice(), runs: btlSimulate(board, lastGo.cfg, n), startedAt: 0, dur: BT_MARBLE_S, solved: lastGo.solved };
  }, [end, lastGo, board, n]);
  const boardFinish = useMemo<BoardFinish | null>(() => {
    if (!end) return null;
    const lastRunOfAll = endRun?.runs[n - 1];
    const step = lastRunOfAll?.path[lastRunOfAll.path.length - 1];
    return {
      win: end.win,
      lit: board.cups.map((_, cup) => Boolean(endRun) && deal.colours.includes(cup) && deal.colours.every((c, k) => c !== cup || endRun!.runs[k]!.cup === cup)),
      mixed: board.cups.map((_, cup) => Boolean(endRun?.runs.some((r, k) => r.cup === cup && deal.colours[k] !== cup))),
      last: lastRunOfAll && step ? { rail: `${step.i}${step.d}`, cup: lastRunOfAll.cup } : null,
    };
  }, [end, endRun, board, deal.colours, n]);

  const shownRun = end ? endRun : run ?? (agreed && lastRun && !lastRun.solved ? null : lastRun);
  const clock: BtRunClock | null = shownRun
    ? { cfg: shownRun.cfg, runs: shownRun.runs, t: run && !end ? (performance.now() - run.startedAt) / 1000 : n * shownRun.dur + 1, dur: shownRun.dur }
    : null;
  void tick;
  const changed = replay.cfg.map((v, i) => v !== deal.start[i]);
  const pose = btPose(board, layout, deal.colours, {
    cfg: end ? (lastGo?.cfg ?? replay.cfg) : replay.cfg,
    changed,
    clock,
    cupsLit: false,
  });

  // Said, never written on the play screen: how the board stands.
  const changes = replay.changes;
  const stray = lastRun && !lastRun.solved ? lastRun.runs.findIndex((r, k) => r.cup !== deal.colours[k]) : -1;
  const lastHome = lastRun ? lastRun.runs.filter((r, k) => r.cup === deal.colours[k]).length : 0;
  const sub = running
    ? `Running: marble ${Math.min(n, pose.rolling + 1)} of ${n}`
    : solved || lastRun?.solved
      ? `${n} of ${n} marbles home`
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
  const changeWords = `${changes} change${changes === 1 ? "" : "s"}`;

  return (
    <div data-logic-stage="balltrack" data-look-a="balltrack" data-stage-column="" data-bt-end={end ? (end.win ? "win" : "loss") : undefined} className="bt-stage relative flex min-h-0 flex-1 flex-col" style={end?.style}>
      <PlayCount>
        <span>{changeWords}</span>
        <span>Par {deal.par}</span>
      </PlayCount>
      <div ref={arena} data-game-arena="logic" className="bt-arena relative flex min-h-0 flex-1 flex-col items-center justify-center">
        <div className="bt-board-wrap" style={{ width: layout.width, height: layout.height }}>
          <BallTrackBoard board={board} layout={layout} pose={pose} onTap={busy ? undefined : tap} stray={!end && stray >= 0 && lastRun ? { cup: lastRun.runs[stray]!.cup, marble: stray + 1 } : null} finish={boardFinish} ids={ids} />
        </div>
      </div>
      <PlayActions>
        <PlayButton tone="brown" className="la-btn" data-puzzle-label="" disabled={busy || !actions.some((a) => a.k === "t")} onClick={undo}>
          Undo
        </PlayButton>
        <PlayButton tone="brown" className="la-btn" data-puzzle-label="" disabled={busy || replay.changedFromDeal.length === 0} onClick={reset}>
          Reset
        </PlayButton>
        <PlayButton tone="gold" className="la-btn bt-go" disabled={busy} onClick={go} aria-label={running ? "Running" : "Go"}>
          Go
        </PlayButton>
      </PlayActions>
      <p className="sr-only" aria-live="polite">
        {sub}
      </p>
    </div>
  );
}

function lastHomeLine(home: number, n: number): string {
  const astray = n - home;
  if (astray === 0) return `${n} of ${n} marbles home`;
  return astray === 1 ? "one marble astray" : `${astray} marbles astray`;
}
