import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";

import { gameDisplayName } from "@/lib/duel/gameNames";
import { momentCard } from "@/lib/replay/cards";
import { soundCue, SHARED_CUES } from "@/lib/replay/cues";
import { useAppUpdateStatus } from "@/lib/appUpdate";
import {
  finalMomentsClip,
  HIGHLIGHT_BUDGET_S,
  HIGHLIGHT_MIN_S,
  planHighlight,
} from "@/lib/replay/pick";
import { pickMoments } from "@/lib/replay/moments";
import { roundReplayFn } from "@/lib/replay/replay.functions";
import type { ReplayRound } from "@/lib/replay/replay.server";
import { canReplay } from "@/lib/replay/steppers";
import { planTimelapse } from "@/lib/replay/timelapse";

import {
  ClipPlayer,
  FullRunViewer,
  MomentCardView,
  PuzzleFinalBoard,
  PuzzleTimelapse,
  ReplayFrame,
} from "./ReplayPanels";
import { ReplayBoundary } from "./ReplayBoundary";
import { REPLAY_END_HOLD_MS, REPLAY_STRIP_PX, ReplayBroadcast, ReplayFinalCard, replayBar, replayGrowth, replayPhaseAt, replaySpare } from "./ReplayBroadcast";
import { useRoundAnalysis } from "./useRoundAnalysis";

/**
 * The highlight's moment area on the results screen: tall enough to read, short
 * enough that the table and Continue stay on screen. Below the smallest useful
 * height (a short phone with a full room) the panel drops its picture and keeps
 * only the caption line and the Watch button.
 */
export const HIGHLIGHT_MAX_PX = 230;
export const HIGHLIGHT_MIN_PX = 90;
/** Space the results screen needs besides the highlight: app header, title, Continue, panel chrome, and ~44 px a row. */
export function highlightPx(players: number, viewportH: number): number {
  const free = viewportH - 290 - Math.max(2, players) * 44;
  return free < HIGHLIGHT_MIN_PX ? 0 : Math.min(HIGHLIGHT_MAX_PX, free);
}
function useHighlightPx(players: number): number {
  return highlightPx(players, typeof window === "undefined" ? 800 : window.innerHeight);
}

/**
 * The room TV (a fixed `px`; 24 Dec 2026): a puzzle's board fills the panel, up to three times its phone size, and the last
 * picture stays up until the standings, as nobody there can press Skip or Watch.
 */
const TV_BOARD_MAX_SCALE = 3;

/** Margin kept before the results screen moves on, so the last frame isn't cut mid-moment. */
const END_MARGIN_S = 0.4;

/**
 * Seconds the results screen has left, counted from the value the room gave
 * when the panel mounted (server clock) on this device's monotonic clock.
 */
function useSecondsLeft(msLeft: number | undefined): () => number {
  const at = useRef<{ ms: number; t: number } | null>(null);
  if (at.current === null)
    at.current = {
      ms: msLeft ?? HIGHLIGHT_BUDGET_S * 1000 + 500,
      t: typeof performance === "undefined" ? 0 : performance.now(),
    };
  return () => (at.current!.ms - (performance.now() - at.current!.t)) / 1000 - END_MARGIN_S;
}

/**
 * Results-screen highlight (fetches the round once it has closed for everyone).
 * Display only and never in the way: it sits above the table, plays once on its
 * own with Skip, and Continue, the host's controls and every timer carry on
 * exactly as before whatever it is doing.
 */
export function RoundHighlight({
  roomId,
  round,
  active,
  players,
  msLeft,
  type,
  won = false,
}: {
  roomId: string;
  round: number;
  active: boolean;
  players: number;
  /** Milliseconds before the results screen moves on (the room's auto-advance less the time already shown; the room passes it). */
  msLeft?: number;
  /** The round's game, and whether anyone won it: the phone knows both before the run arrives, so it can keep its place. */
  type?: string | undefined;
  won?: boolean;
}) {
  const px = useHighlightPx(players);
  const fetchRound = useServerFn(roundReplayFn);
  const { data, isPending } = useQuery({
    queryKey: ["round-replay", roomId, round],
    queryFn: () => fetchRound({ data: { roomId, roundNumber: round } }),
    enabled: active,
    staleTime: Infinity,
    retry: 1,
  });
  // 2 Jan 2027 (the fault hunt): the run may be asked for only once the round is closed, so it always came a second into the
  // results and pushed everyone's scores down by its height while they were being read. Its place is kept from the start.
  if (active && isPending && won && type)
    return (
      <ReplaySlot>
        <HighlightPlace type={type} px={px} />
      </ReplaySlot>
    );
  if (!active || !data || !data.ok || !data.data) return null;
  return (
    <ReplaySlot>
      <ReplayBoundary>
        <RoundHighlightView
          round={data.data}
          players={players}
          broadcast
          {...(msLeft !== undefined ? { msLeft } : {})}
        />
      </ReplayBoundary>
    </ReplaySlot>
  );
}

/**
 * The replay's slot over the scores (Joe, 2 Jan 2027: the scores hold still while the replay folds to its slim bar). It is never
 * shorter than the tallest it has been; the slim bar rests at its foot, on the scores. Empty (no replay, or a puzzle's
 * skipped) it takes no room, and turning the phone measures it again.
 */
export function ReplaySlot({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [held, setHeld] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const read = () => setHeld((h) => Math.max(h, Math.ceil(el.getBoundingClientRect().height)));
    const observer = new ResizeObserver(read);
    observer.observe(el);
    const again = () => setHeld(0);
    window.addEventListener("orientationchange", again);
    return () => {
      observer.disconnect();
      window.removeEventListener("orientationchange", again);
    };
  }, []);
  return (
    <div ref={ref} data-replay-slot="" className="flex w-full shrink-0 flex-col justify-end empty:hidden" style={held ? { minHeight: held } : undefined}>
      {children}
    </div>
  );
}

/** The highlight's place while it is on its way: the panel at the height it will have (a full room on a short phone: the slim bar, or nothing). */
function HighlightPlace({ type, px }: { type: string; px: number }) {
  const arcade = canReplay(type);
  // An arcade replay grows into the screen's empty space: its place is kept at that size, or it pushes the scores as it starts.
  const grow = useReplayGrow(px, arcade && px > 0, "[data-replay-place]", null);
  if (px === 0 && !arcade) return null;
  return (
    <ReplayFrame heading="Loading highlight…">
      {px > 0 ? <div aria-hidden="true" style={{ height: arcade ? px + grow : px + 4 }} /> : null}
    </ReplayFrame>
  );
}

/**
 * The replay's size (Joe, 3 Dec 2026): as tall as the intro's demo box where the results screen has the room, Continue
 * in place, never smaller than today. Measured once, before the replay's first paint, from the empty space the screen
 * leaves above Continue; the world grows into it, so nothing above the replay moves and Continue stays put.
 */
function useReplayGrow(px: number, on: boolean, selector: string, content: string | null): number {
  const [grow, setGrow] = useState(0);
  const settles = useRef(0);
  useLayoutEffect(() => {
    // Re-measured (before paint) whenever the panel's content changes, at most four times, until it settles.
    if (!on || settles.current >= 4 || typeof document === "undefined") return;
    const panel = document.querySelector(selector);
    if (!panel) return;
    const next = replayGrowth(px, grow, replaySpare(panel), window.innerHeight);
    if (Math.abs(next - grow) < 2) return;
    settles.current += 1;
    setGrow(next);
  }, [on, px, grow, selector, content]);
  return grow;
}

/** The highlight for one closed round's data (also used by the replay lab). */
export function RoundHighlightView({
  round,
  players,
  msLeft,
  broadcast = false,
  px: fixedPx,
}: {
  round: ReplayRound;
  players: number;
  msLeft?: number;
  /** The moment area's height, px, in place of the phone's own (the room TV, 5 Dec 2026, which has the room). */
  px?: number;
  /**
   * A room's round results (stage 4 PR 4.6): the instant replay, the winner's run with the deciding move at ½×, the
   * REPLAY tag and corner bug, ending on the stored score. Off (the Daily's own replays): today's highlight exactly.
   */
  broadcast?: boolean;
}) {
  const phonePx = useHighlightPx(players);
  const px = fixedPx ?? phonePx;
  const tv = fixedPx !== undefined;
  const secondsLeft = useSecondsLeft(msLeft);
  // A stale-version reload starting on this screen ends whatever the panel was playing.
  const updating = useAppUpdateStatus() === "updating";
  const winner = round.winner;
  if (!winner || updating) return null;
  const type = round.puzzle.type;
  if (canReplay(type) && winner.answer)
    return <ArcadeHighlight round={round} px={px} secondsLeft={secondsLeft} broadcast={broadcast} tv={tv} />;
  const card = momentCard(round.puzzle, winner.answer, winner.extra);
  if (card) return px > 0 ? <CardHighlight round={round} /> : null;
  const plan = planTimelapse(round.puzzle, winner.answer, winner.isCorrect);
  if (plan)
    return px > 0 && secondsLeft() >= HIGHLIGHT_MIN_S ? (
      <TimelapseHighlight round={round} px={px} secondsLeft={secondsLeft} tv={tv} />
    ) : null;
  // No move history stored: the winner's real final board, never invented moves.
  if (winner.answer && !canReplay(type))
    return px > 0 ? <FinalBoardHighlight round={round} px={px} tv={tv} /> : null;
  return null;
}

function FinalBoardHighlight({ round, px, tv }: { round: ReplayRound; px: number; tv: boolean }) {
  const winner = round.winner!;
  const [done, setDone] = useState(false);
  if (done) return null;
  return (
    <ReplayFrame
      heading={`Final board, ${winner.name}`}
      onSkip={() => (soundCue(SHARED_CUES.highlightSkip), setDone(true))}
      testId="final-board"
    >
      <PuzzleFinalBoard
        puzzle={round.puzzle}
        answer={winner.answer ?? ""}
        isCorrect={winner.isCorrect}
        height={Math.max(HIGHLIGHT_MIN_PX, px - 30)}
        score={winner.score}
        {...(tv ? { maxScale: TV_BOARD_MAX_SCALE } : {})}
      />
    </ReplayFrame>
  );
}

function ArcadeHighlight({
  round,
  px,
  secondsLeft,
  broadcast,
  tv,
}: {
  round: ReplayRound;
  px: number;
  secondsLeft: () => number;
  broadcast: boolean;
  tv: boolean;
}) {
  const winner = round.winner!;
  const analysis = useRoundAnalysis(round.puzzle, winner.answer, winner.look);
  // The instant replay (stage 4 PR 4.6): "play" runs the winner's run with the deciding move at ½×, "end" holds the
  // stored score for REPLAY_END_HOLD_MS, then "done" is the slim bar.
  const [stage, setStage] = useState<"play" | "end" | "done">("play");
  const [tick, setTick] = useState(0);
  // The stale-version reload (lib/appUpdate) may fire on the results screen: once it
  // starts, the highlight and the full-run player simply end; nothing waits for them.
  const updating = useAppUpdateStatus() === "updating";
  const [caption, setCaption] = useState<string | null>(null);
  const [watching, setWatching] = useState(false);
  const clips = useMemo(() => {
    if (analysis.status !== "ready") return [];
    // Fitted inside the time the results screen has left (about 7.5 s at most), less the hold on the stored score.
    const budget = Math.min(HIGHLIGHT_BUDGET_S, secondsLeft()) - (broadcast ? REPLAY_END_HOLD_MS / 1000 : 0);
    // The deciding move (stage 4 PR 4.6): the one moment the moments' ranking puts first, as planHighlight plays it.
    const picked = pickMoments(analysis.moments, broadcast ? 1 : 2);
    if (picked.length) return planHighlight(picked, analysis.timeline.endTick, budget);
    const fallback = finalMomentsClip(
      analysis.timeline.endTick,
      round.puzzle.type,
      `${winner.score} ${winner.score === 1 ? "point" : "points"}`,
      budget,
    );
    return fallback ? [fallback] : [];
  }, [analysis, round.puzzle.type, winner.score]); // eslint-disable-line react-hooks/exhaustive-deps
  const playing = analysis.status === "ready" && clips.length > 0 && stage === "play" && !updating;
  // The broadcast's phase and progress bar: redrawn on a phase change and every 6 ticks (10 a second), never each frame.
  const onReplayTick = (t: number) =>
    setTick((prev) => {
      const clip = clips[0];
      if (!clip) return prev;
      return Math.abs(t - prev) >= 6 || replayPhaseAt(clip, t, false) !== replayPhaseAt(clip, prev, false) ? t : prev;
    });
  const grow = useReplayGrow(px, broadcast && playing, '[data-replay-panel="highlight"]', caption);
  // The hold on the stored score, then the slim bar.
  useEffect(() => {
    if (stage !== "end" || tv) return;
    const timer = window.setTimeout(() => setStage("done"), REPLAY_END_HOLD_MS);
    return () => window.clearTimeout(timer);
  }, [stage, tv]);
  useEffect(() => {
    if (playing) soundCue(SHARED_CUES.highlightStart);
  }, [playing]);
  if (analysis.status === "none") return null;
  if (analysis.status === "loading" && broadcast && !tv && !updating) return <HighlightPlace type={round.puzzle.type} px={px} />;
  const name = winner.name;
  const watch = analysis.status === "ready" && (
    <button
      type="button"
      onClick={() => setWatching(true)}
      className="press shrink-0 rounded border border-primary/60 px-2 py-0.5 font-mono jz-text-caption font-bold uppercase text-primary"
      data-replay-watch
    >
      Watch {name}’s run
    </button>
  );
  if (
    stage === "done" ||
    updating ||
    analysis.status === "loading" ||
    clips.length === 0 ||
    (px === 0 && analysis.status === "ready")
  ) {
    // The slim bar: one line, so a full room on a short phone keeps the table and Continue in view.
    return (
      <ReplayFrame
        heading={
          analysis.status === "loading"
            ? "Loading highlight…"
            : `${name} took the round, ${gameDisplayName(round.puzzle.type)}`
        }
        action={analysis.status === "ready" ? watch : null}
        testId="highlight-done"
      >
        {watching && !updating && analysis.status === "ready" ? (
          <FullRunViewer
            timeline={analysis.timeline}
            drawer={analysis.drawer}
            name={name}
            onClose={() => setWatching(false)}
          />
        ) : null}
      </ReplayFrame>
    );
  }
  return (
    <ReplayFrame
      heading={broadcast ? `Replay, ${name}` : `Highlight, ${name}`}
      caption={caption}
      onSkip={() => {
        soundCue(SHARED_CUES.highlightSkip);
        setStage("done");
      }}
      // The instant replay shows Watch only once it has ended, on the slim bar (Joe, 3 Dec 2026).
      action={broadcast ? null : watch}
      testId="highlight"
    >
      <ClipPlayer
        timeline={analysis.timeline}
        drawer={analysis.drawer}
        clips={clips}
        maxHeight={`${broadcast ? Math.max(HIGHLIGHT_MIN_PX, px + grow - REPLAY_STRIP_PX) : px}px`}
        slow={analysis.slow}
        onCaption={setCaption}
        onEnd={() => {
          soundCue(SHARED_CUES.highlightEnd);
          setStage(broadcast ? "end" : "done");
        }}
        label={`${name}'s highlight`}
        {...(broadcast ? { onTick: onReplayTick } : {})}
        overlay={broadcast && stage === "end" ? <ReplayFinalCard name={name} score={winner.score} /> : undefined}
        below={
          broadcast ? (
            <ReplayBroadcast
              phase={replayPhaseAt(clips[0]!, tick, stage === "end")}
              game={gameDisplayName(round.puzzle.type)}
              name={name}
              score={winner.score}
              bar={replayBar(clips[0]!, tick)}
            />
          ) : undefined
        }
      />
      {watching && (
        <FullRunViewer
          timeline={analysis.timeline}
          drawer={analysis.drawer}
          name={name}
          onClose={() => setWatching(false)}
        />
      )}
    </ReplayFrame>
  );
}

function CardHighlight({ round }: { round: ReplayRound }) {
  const winner = round.winner!;
  const card = momentCard(round.puzzle, winner.answer, winner.extra)!;
  const [skipped, setSkipped] = useState(false);
  if (skipped) return null;
  return (
    <ReplayFrame
      heading={`Moment, ${winner.name}`}
      onSkip={() => (soundCue(SHARED_CUES.highlightSkip), setSkipped(true))}
      testId="card"
    >
      <MomentCardView card={card} />
    </ReplayFrame>
  );
}

function TimelapseHighlight({
  round,
  px,
  secondsLeft,
  tv,
}: {
  round: ReplayRound;
  px: number;
  secondsLeft: () => number;
  tv: boolean;
}) {
  const winner = round.winner!;
  // Fitted inside the time the results screen has left, like the arcade highlight.
  const plan = useMemo(
    () =>
      planTimelapse(
        round.puzzle,
        winner.answer,
        winner.isCorrect,
        Math.min(HIGHLIGHT_BUDGET_S, secondsLeft()) * 1000,
      )!,
    [round.puzzle, winner.answer, winner.isCorrect], // eslint-disable-line react-hooks/exhaustive-deps
  );
  const [done, setDone] = useState(false);
  if (done) return null;
  return (
    <ReplayFrame
      heading={`Time-lapse, ${winner.name}`}
      onSkip={() => (soundCue(SHARED_CUES.highlightSkip), setDone(true))}
      testId="timelapse"
    >
      <PuzzleTimelapse
        puzzle={round.puzzle}
        plan={plan}
        isCorrect={winner.isCorrect}
        height={Math.max(HIGHLIGHT_MIN_PX, px - 30)}
        score={winner.score}
        // 2 Jan 2027 (the fault hunt): the finished board stays up, as on the TV. It closed by itself 1.5 s after its last move,
        // and everyone's scores jumped up the page two seconds before the results moved on. Skip still closes it.
        onEnd={() => undefined}
        {...(tv ? { maxScale: TV_BOARD_MAX_SCALE } : {})}
      />
    </ReplayFrame>
  );
}
