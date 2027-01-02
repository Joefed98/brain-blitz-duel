import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import { markWelcomeDone } from "@/lib/firstOpen";
import { levelOfPuzzle, puzzleLevel } from "@/lib/levels/levels";
import { AnswerReveal, useWarmRoomReveal } from "@/components/duel/roomReveal";
import { GameLayout, PhoneShell, isArcadeScreenType } from "@/components/duel/PhoneShell";
import { PuzzleHelp } from "@/components/duel/PuzzleInstructions";
import { RoundIntro } from "@/components/duel/RoundIntro";
import { FrameScore } from "@/components/duel/GameFrame";
import { setRaceStripFeed } from "@/lib/gameFrame/raceStripFeed";
import { liveScoreMax } from "@/lib/live/packet";
import { readLiveScore, wantLiveScore } from "@/lib/rated/liveScore";
import { FinishedPingStrip } from "@/components/duel/FinishedPings";
import { ordinal } from "@/lib/duel/ordinal";
import { SteadyOrPlain } from "@/components/duel/SteadyStage";
import { GameStage } from "@/components/duel/GameParts";
import { preloadGame } from "@/lib/duel/gameLoader";
import { TimerBar } from "@/components/duel/TimerBar";
import { useCrashContext } from "@/lib/useCrashContext";
import { arcadeMsRemaining, arcadeEndedEarly, arcadeTimeLeft } from "@/lib/arcade/clock";
import { ASYNC_GO_EARLY_MS, asyncRoundWindow, currentAsyncRound, type AsyncAttemptView } from "@/lib/duel/asyncRoom";
import {
  asyncAttempt,
  asyncCheckMoves,
  asyncCheckWord,
  asyncReveal,
  revealLockLine,
  startAsyncRound,
  submitAsyncAnswer,
  type AsyncReveal,
} from "@/lib/duel/asyncApi";
import { calibrateServerClock, clockMeasured, serverNow } from "@/lib/duel/clock";
import { createDraftKeeper } from "@/lib/duel/roomDraft";
import { createRoomSender, type RoomSendPayload } from "@/lib/duel/roomSend";
import {
  puzzleDef,
  puzzleName,
  puzzlePrepMs,
  puzzleRevealMs,
  puzzleRunMs,
  puzzleShowsTimer,
  puzzleTimeLimitMs,
} from "@/lib/duel/catalogue";
import { persistStageState, useClearStageStateAfter } from "@/lib/duel/stageState";
import { useRoundEndSequence } from "@/components/roundEnd/useRoundEndSequence";
import { noteRoundEnded, roundEndArmed } from "@/lib/roundEnd/run";
import type { RoundEndResult } from "@/lib/roundEnd/result";
import { roundMusicRemaining, useRoundMusic } from "@/lib/duel/useRoundMusic";
import { useFinalRoundSound } from "@/lib/sound/useFinalRoundSound";
import { isFinalRound, setFinalRoundActive } from "@/components/moments/lastRoundSignal";
import { setFinalRound } from "@/lib/feel/finalRound";
import { INTRO_COUNTDOWN_MS, INTRO_MS, type PuzzleData, type PuzzleType } from "@/lib/duel/types";
import { roundMusicFor } from "@/lib/fx/theme";
import { noteSignatureSubmit } from "@/lib/fx/signature";
import { useSignatureVerdict } from "@/lib/fx/useSignature";
import { playTimeoutFinish } from "@/lib/fx/finishMoment";
import { holdMusicBed, loadGameSounds, loadSoundGroup, playLock, releaseRoomMusic, stopWarning10, unlockAudio } from "@/lib/sound";
import type { SubmitMeta } from "@/puzzles/types";
import type { ChallengeRoundBoard } from "@/lib/duel/challenge";
import { standings } from "@/lib/duel/scoring";

import {
  RivalRoundResults,
  RivalStandings,
  rivalLooks,
  rivalRevealPlayers,
  rivalRows,
  useRivalPings,
  type AsyncRivals,
} from "./rivals";
import { Button, LoadingMark, SkeletonPage } from "@/design/components";

/**
 * One player's run through an async room (21 Oct 2026; the daily challenge, later friend
 * challenges): each round's intro, its live play on the player's own clock, and its reveal, then
 * `onDone` with the finished attempt. The round's start is the server's (startAsyncRound): the
 * puzzle arrives only then, and every deadline below is that stamp plus the room's own timings
 * (asyncRoom.ts), on the shared server clock (clock.ts).
 *
 * As in a room: one answer per round (the stage's own submit or the time-out's draft, roomSend.ts,
 * retried while the round takes answers), the draft and the board's inputs kept on the device
 * (roomDraft.ts, stageState.ts) so a reload continues the same round on the same clock, and a
 * round whose clock ran out while the phone was away is sent its draft when the phone is back
 * (graded late, 0 ms left, as a room's reveal-phase answer). The intro waits for READY: the
 * player's clock starts only when they do.
 *
 * With `rivals` (a friend challenge, 22 Oct 2026) the run plays against the earlier players as a room
 * would: their "finished ✓" pings while the round runs, the arcade reveal's chart, then the round
 * leaderboard and the standings, each from the server once this device's own result is stored.
 */

/** RoundIntro's start while it waits for READY: never reaches the 3-2-1. */
const WAITING_INTRO = 8.64e15;

type Step =
  | { kind: "loading" }
  | { kind: "intro"; round: number; type: PuzzleType; introAt: number }
  | { kind: "starting"; round: number; type: PuzzleType; introAt: number }
  | { kind: "puzzle"; round: number; puzzle: PuzzleData; startedAt: number }
  | {
      kind: "reveal";
      round: number;
      puzzle: PuzzleData;
      reveal: AsyncReveal | null;
      shownAt: number;
      /** A game with its own finish: when its round started, while its play screen stays up for that and its box. */
      play?: number | undefined;
      /** The earlier players' results for the round (rivals only; undefined while loading). */
      board?: ChallengeRoundBoard | null;
    }
  | { kind: "result" | "standings"; round: number; puzzle: PuzzleData; board: ChallengeRoundBoard }
  | { kind: "error"; message: string };

function useTicker(): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 100);
    return () => window.clearInterval(id);
  }, []);
  return now;
}

export function AsyncRun({
  roomId,
  title,
  onDone,
  leave,
  rivals,
  scoreAttack = false,
  ghost,
}: {
  roomId: string;
  /** "Daily Puzzle": the intro's and play header's name for the run. */
  title: string;
  onDone: (view: AsyncAttemptView) => void;
  /** A way back out between rounds (the run continues later from where it was left). */
  leave: ReactNode;
  /** A friend challenge's earlier players (rivals.tsx); a run with none plays alone, as the daily does. */
  rivals?: AsyncRivals | undefined;
  scoreAttack?: boolean;
  /**
   * A one-game challenge's challenger (stage 8 PR 8): their score, fixed when the link was made, raced as a ghost. The
   * header says "Challenge from Sam" with their score under yours; an arcade round's race strip carries your live run
   * score (published by the stage, display only) beside their mark.
   */
  ghost?: ChallengeGhost | undefined;
}) {
  const [step, setStep] = useState<Step>({ kind: "loading" });
  const [view, setView] = useState<AsyncAttemptView | null>(null);
  const [helpOpen, setHelpOpen] = useState(false);
  const now = useTicker();
  const server = serverNow();
  const sender = useRef(
    createRoomSender((payload: RoomSendPayload) => submitAsyncAnswer(payload)),
  ).current;
  const drafts = useRef(createDraftKeeper()).current;
  const syncing = useRef(false);
  const done = useRef(onDone);
  done.current = onDone;
  const withRivals = !!rivals && rivals.roster.players.some((p) => p.slot !== rivals.roster.mySlot);
  // The last round board seen: the play header's place among the earlier players.
  const lastBoard = useRef<ChallengeRoundBoard | null>(null);

  const roundCount = view?.roundCount ?? 0;
  const stateKey = step.kind === "puzzle" ? `async-${roomId}-${step.round}` : "";
  const puzzle = step.kind === "puzzle" ? step.puzzle : null;
  // Crash reports name the game and round on screen (lib/crashReporting.ts; ids only).
  useCrashContext(
    "puzzle" in step ? step.puzzle.type : "type" in step ? step.type : null,
    "round" in step ? step.round : null,
  );
  // The board stays up through the round's finish and its box: its inputs go when it does.
  useClearStageStateAfter(step.kind === "puzzle" || (step.kind === "reveal" && step.play !== undefined) ? `async-${roomId}-${step.round}` : "");
  // The live puzzle round's board inputs are kept on the device, as in a room (never an arcade run).
  persistStageState(puzzle && !isArcadeScreenType(puzzle.type) ? stateKey : "");

  // The reveal's code (every game's art), once the first intro is up.
  useWarmRoomReveal();

  const sync = useCallback(async () => {
    if (syncing.current) return;
    syncing.current = true;
    try {
      // All at once (speed pass, Dec 2026). An intro needs only a clock that was measured since the app opened; a round
      // already running (below) waits for the fresh one.
      const fresh = calibrateServerClock();
      const [next] = await Promise.all([asyncAttempt(roomId), clockMeasured() ? null : fresh]);
      if (!next) {
        setStep({
          kind: "error",
          message: "Couldn’t load the challenge. Try again in a moment.",
        });
        return;
      }
      setView(next);
      const current = currentAsyncRound(next);
      if (!current) {
        done.current(next);
        return;
      }
      const type = current.type as PuzzleType;
      if (current.startedAt === null) {
        if (serverNow() >= next.closesAt) {
          done.current(next);
          return;
        }
        setStep({ kind: "intro", round: current.round, type, introAt: WAITING_INTRO });
        return;
      }
      // A round already started (a reload): the same puzzle, on the clock it started on.
      await fresh;
      const started = await startAsyncRound(roomId, current.round);
      if (!started.ok) {
        setStep({ kind: "error", message: started.message });
        return;
      }
      setStep({
        kind: "puzzle",
        round: current.round,
        puzzle: started.puzzle,
        startedAt: started.startedAt,
      });
    } catch {
      setStep({
        kind: "error",
        message: "Can’t reach us. Check your signal and try again.",
      });
    } finally {
      syncing.current = false;
    }
  }, [roomId]);

  useEffect(() => {
    void sync();
  }, [sync]);
  useEffect(() => {
    releaseRoomMusic();
    holdMusicBed("intro_loop");
    return () => {
      stopWarning10();
      releaseRoomMusic();
    };
  }, []);
  useEffect(() => setHelpOpen(false), [step.kind]);

  // READY: the 3-2-1. The round is asked for during its last beat (30 Dec 2026; it was asked for after it, so "1" stood
  // until the puzzle came), and starts on the server's clock as the count ends.
  const begin = useCallback(
    async (round: number, type: PuzzleType, introAt: number) => {
      setStep({ kind: "starting", round, type, introAt });
      try {
        const started = await startAsyncRound(roomId, round, Math.round(serverNow() + introAt + INTRO_MS - Date.now()));
        // Here before GO: it opens as its clock starts.
        if (started.ok) await new Promise((go) => setTimeout(go, Math.min(ASYNC_GO_EARLY_MS, started.startedAt - serverNow())));
        if (!started.ok) {
          setStep({ kind: "error", message: started.message });
          return;
        }
        // A first game played from a link: the first-time welcome has nothing left to teach.
        markWelcomeDone();
        setStep({ kind: "puzzle", round, puzzle: started.puzzle, startedAt: started.startedAt });
      } catch {
        setStep({
          kind: "error",
          message: "Couldn’t start the round. Check your connection and try again.",
        });
      }
    },
    [roomId],
  );
  useEffect(() => {
    if (step.kind !== "intro" || step.introAt === WAITING_INTRO) return;
    const { round, type, introAt } = step;
    const ask = setTimeout(() => void begin(round, type, introAt), introAt + INTRO_MS - ASYNC_GO_EARLY_MS - Date.now());
    return () => clearTimeout(ask);
  }, [step, begin]);

  // The live round's clocks (server time).
  const startedAt = step.kind === "puzzle" ? step.startedAt : null;
  const window_ = puzzle && startedAt !== null ? asyncRoundWindow(puzzle, startedAt) : null;
  const clockStart = startedAt === null ? null : startedAt + puzzlePrepMs(puzzle ?? undefined);
  const timeLimitMs = puzzleTimeLimitMs(puzzle ?? undefined);
  const clockDeadline = clockStart === null ? null : clockStart + timeLimitMs;
  const msRemaining = clockDeadline === null ? timeLimitMs : Math.max(0, clockDeadline - server);
  const runMs = step.kind === "puzzle" ? puzzleRunMs(puzzle ?? undefined) : null;
  const sendKey = step.kind === "puzzle" ? `${roomId}-${step.round}` : "";
  const sent = sendKey !== "" && sender.claimed(sendKey);

  // The time-out sends the round's draft (also at once after a reload past the clock); a send that
  // failed on the way goes again while the round takes answers. Once it lands, the reveal.
  useEffect(() => {
    if (step.kind !== "puzzle" || !window_) return;
    sender.tick(sendKey, server, server < window_.closesAt);
    const status = sender.status(sendKey).status;
    if (
      status === "landed" ||
      status === "given-up" ||
      (status === "none" && server >= window_.closesAt)
    ) {
      if (status === "landed") {
        const round = step.round;
        const shown = step.puzzle;
        const play = roundEndArmed(shown.type) ? step.startedAt : undefined;
        setStep({ kind: "reveal", round, puzzle: shown, reveal: null, shownAt: Date.now(), play });
        void asyncReveal(roomId, round).then(
          (reveal) => {
            // No stored result to show (the round closed first): on to wherever the attempt is.
            if (!reveal) return void sync();
            setStep((current) =>
              current.kind === "reveal" && current.round === round
                ? { ...current, reveal }
                : current,
            );
            if (!withRivals || !rivals) return;
            // The earlier players' results, released now that this round's own result is stored.
            void rivals.board(round).then(
              (board) => {
                if (board) lastBoard.current = board;
                setStep((current) =>
                  current.kind === "reveal" && current.round === round ? { ...current, board } : current,
                );
              },
              () =>
                setStep((current) =>
                  current.kind === "reveal" && current.round === round ? { ...current, board: null } : current,
                ),
            );
          },
          () => void sync(),
        );
      } else void sync();
      return;
    }
    if (server < window_.timeoutAt || sender.claimed(sendKey)) return;
    // Stage 12's shared finish: "At the buzzer" over the board as the draft goes.
    playTimeoutFinish(step.puzzle.type, drafts.current(stateKey), sendKey);
    noteSignatureSubmit(step.puzzle.type);
    noteRoundEnded(step.puzzle.type, { answer: drafts.current(stateKey), by: "clock" });
    sender.send(
      sendKey,
      { duelId: roomId, roundNumber: step.round, answer: drafts.current(stateKey), msRemaining: 0 },
      server,
    );
  }, [step, server]); // eslint-disable-line react-hooks/exhaustive-deps

  // A game with its own finish (components/roundEnd/): that and its performance box over the play screen, then the reveal
  // for its full time.
  const ending = step.kind === "reveal" ? step : null;
  const roundEndResult = useMemo<RoundEndResult | null>(() => {
    const row = ending?.reveal?.result;
    return row
      ? { correct: row.is_correct, score: row.score, msRemaining: row.ms_remaining, answer: row.answer ?? "", extra: (row.extra as Record<string, unknown> | null) ?? null, correctCount: row.correct_count, errors: row.errors, reactionAvgMs: row.reaction_avg_ms }
      : null;
  }, [ending]);
  const roundEnd = useRoundEndSequence({
    key: step.kind === "puzzle" || step.kind === "reveal" ? `async-${roomId}-${step.round}` : null,
    puzzle: step.kind === "puzzle" || step.kind === "reveal" ? step.puzzle : null,
    answered: ending?.reveal?.puzzle,
    playing: step.kind === "puzzle",
    result: roundEndResult,
    needsResult: true,
    msLeft: runMs !== null ? arcadeTimeLeft(runMs) : msRemaining,
  });
  useEffect(() => {
    if (!roundEnd.finished) return;
    setStep((current) => (current.kind === "reveal" && current.play !== undefined ? { ...current, play: undefined, shownAt: Date.now() } : current));
  }, [roundEnd.finished, step.kind]);

  // The reveal stays as long as a room's, then the next round's intro (or the results).
  useEffect(() => {
    if (step.kind !== "reveal" || !step.reveal || step.play !== undefined) return;
    if (now - step.shownAt < puzzleRevealMs(step.puzzle)) return;
    // With earlier players: their round leaderboard and the standings first (once their results are in).
    if (withRivals && step.board === undefined) return;
    if (withRivals && step.board) {
      setStep({ kind: "result", round: step.round, puzzle: step.puzzle, board: step.board });
      return;
    }
    void sync();
  }, [step, now, sync, withRivals]);

  // The live round's pings from the earlier players (rivals only; never their results).
  const pingKey = step.kind === "puzzle" ? `async-${roomId}-${step.round}` : "";
  const pings = useRivalPings(
    withRivals ? rivals : undefined,
    step.kind === "puzzle" ? step.round : 0,
    step.kind === "puzzle" && !(pingKey !== "" && sender.claimed(`${roomId}-${step.round}`)),
    pingKey,
  );
  const looks = useMemo(() => (rivals ? rivalLooks(rivals.roster.players) : new Map()), [rivals]);

  useGhostRace(ghost, step.kind === "puzzle" && !sent ? step.puzzle.type : null);

  const latest = useRef({ step, clockDeadline, stateKey });
  latest.current = { step, clockDeadline, stateKey };

  const handleSubmit = useCallback(
    (answer: string, meta?: SubmitMeta) => {
      const at = serverNow();
      const { step: current, clockDeadline: deadline, stateKey: key } = latest.current;
      if (current.kind !== "puzzle") return;
      const sending = `${roomId}-${current.round}`;
      if (sender.claimed(sending)) return;
      noteSignatureSubmit(current.puzzle.type);
      noteRoundEnded(current.puzzle.type, { answer, by: "submit" });
      unlockAudio();
      playLock();
      drafts.push(key, answer, true);
      sender.send(
        sending,
        {
          duelId: roomId,
          roundNumber: current.round,
          answer,
          msRemaining: deadline === null ? 0 : Math.max(0, deadline - at),
          extra: {
            reactionAvgMs: meta?.reactionAvgMs,
            correctCount: meta?.correctCount,
            errors: meta?.errors,
          },
        },
        at,
      );
    },
    [roomId],
  ); // eslint-disable-line react-hooks/exhaustive-deps
  const handleDraft = useCallback(
    (answer: string) => drafts.push(latest.current.stateKey, answer),
    [],
  ); // eslint-disable-line react-hooks/exhaustive-deps
  const handleCheckWord = useCallback(
    (word: string, found: string[], path?: number[]) => {
      const current = latest.current.step;
      return asyncCheckWord(
        roomId,
        current.kind === "puzzle" ? current.round : 0,
        word,
        found,
        path,
      );
    },
    [roomId],
  );
  const handleCheckMoves = useCallback(
    (moves: string) => {
      const current = latest.current.step;
      return asyncCheckMoves(roomId, current.kind === "puzzle" ? current.round : 0, moves);
    },
    [roomId],
  );

  // The signature beat once this round's stored verdict arrives.
  const revealKey = step.kind === "reveal" && step.reveal ? `async-${roomId}-${step.round}` : null;
  const verdict = useMemo(
    () =>
      step.kind === "reveal" && step.reveal
        ? {
            type: step.puzzle.type,
            arcade: puzzleDef(step.puzzle.type).category === "arcade",
            correct: step.reveal.result.is_correct,
            score: step.reveal.result.score,
            msRemaining: step.reveal.result.ms_remaining,
            timeLimitMs: puzzleTimeLimitMs(step.puzzle),
          }
        : null,
    [step],
  );
  useSignatureVerdict(revealKey, verdict);

  // Round music, owned here as in practice: from the 3-2-1 to the clock or the round's end.
  const introType = step.kind === "intro" || step.kind === "starting" ? step.type : null;
  const musicType = puzzle?.type ?? introType;
  // Speed fix 1 (gameLoader.ts): this round's game and the next one's are downloaded ahead, never every game.
  const stepRound = "round" in step ? step.round : 0;
  const roundTypes = view?.rounds.map((r) => r.type).join(",") ?? "";
  // The Daily's and challenges' room moments (podium, winner) and voices (speed fix 5, lib/sound.ts).
  useEffect(() => {
    loadSoundGroup("room");
    loadSoundGroup("voice");
  }, []);
  useEffect(() => {
    const types = roundTypes ? (roundTypes.split(",") as PuzzleType[]) : [];
    const at = Math.max(0, stepRound - 1);
    preloadGame(types[at]);
    preloadGame(types[at + 1]);
    // Their sounds too (speed fix 5): the next round's decode during this one.
    loadGameSounds(types[at]);
    loadGameSounds(types[at + 1]);
  }, [roundTypes, stepRound]);
  const countdownBegun =
    (step.kind === "intro" &&
      step.introAt !== WAITING_INTRO &&
      now - step.introAt >= INTRO_MS - INTRO_COUNTDOWN_MS) ||
    step.kind === "starting";
  const musicRemaining =
    step.kind === "puzzle"
      ? roundMusicRemaining(msRemaining, runMs, clockStart, server, arcadeMsRemaining)
      : null;
  // The final round's sound (Lane D, src/lib/sound/finalRound.ts): its faster bed, for the whole round.
  // One value (lane B's signal, components/moments/lastRoundSignal.ts): the run's last round, from its intro to its reveal.
  const finalNow =
    roundCount > 0 && isFinalRound(stepRound, roundCount) && (step.kind === "intro" || step.kind === "starting" || step.kind === "puzzle" || step.kind === "reveal");
  useEffect(() => {
    setFinalRoundActive(finalNow);
    return () => setFinalRoundActive(false);
  }, [finalNow]);
  // Lane C's embers and spotlight (src/lib/feel/finalRound.ts), the Daily's mode: on while the last round is live.
  useEffect(() => {
    setFinalRound(finalNow && step.kind === "puzzle" ? { mode: "daily", ...(puzzle ? { game: puzzle.type } : {}) } : null);
    return () => setFinalRound(null);
  }, [finalNow, step.kind, puzzle?.type]);
  useFinalRoundSound(finalNow);
  useRoundMusic(
    {
      key:
        step.kind === "puzzle" || step.kind === "starting" || step.kind === "intro"
          ? `async-${roomId}-${"round" in step ? step.round : 0}`
          : "",
      track: musicType ? roundMusicFor(musicType, puzzleDef(musicType).category) : null,
      on: countdownBegun || (step.kind === "puzzle" && !sent && (musicRemaining ?? 1) > 0),
      remainingMs: musicRemaining,
      reason:
        step.kind === "puzzle"
          ? sent
            ? "early-end"
            : "timer"
          : step.kind === "reveal"
            ? "reveal"
            : "left-intro",
    },
    "left-async",
  );

  if (step.kind === "error") {
    return (
      <PhoneShell skin="play" topAction={leave}>
        <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
          <p className="jz-text-label text-muted-foreground">{step.message}</p>
          <Button
            variant="gold"
            block
            onClick={() => void sync()}
            className="max-w-xs px-6"
          >
            Try again
          </Button>
        </div>
      </PhoneShell>
    );
  }

  if (step.kind === "loading" || !view) {
    return (
      <PhoneShell skin="play">
        <SkeletonPage label={`Loading ${title}`} rows={3} card />
      </PhoneShell>
    );
  }

  if (step.kind === "intro" || step.kind === "starting") {
    const counting = step.kind === "starting" || step.introAt !== WAITING_INTRO;
    return (
      // The intro draws the game frame's header itself (RoundIntro, Polish batch R).
      <PhoneShell gameType={step.type} bare>
        <RoundIntro
          topAction={counting ? undefined : leave}
          round={step.round}
          totalRounds={roundCount}
          type={step.type}
          startedAt={step.introAt}
          now={now}
          outcomes={[]}
          autoStart={false}
          ready={counting}
          onReady={() => {
            if (step.kind !== "intro" || step.introAt !== WAITING_INTRO) return;
            unlockAudio();
            playLock();
            setStep({ ...step, introAt: Date.now() - (INTRO_MS - INTRO_COUNTDOWN_MS) });
          }}
        />
      </PhoneShell>
    );
  }

  if (step.kind === "result" || step.kind === "standings") {
    const { board, puzzle: shown, round } = step;
    return (
      <PhoneShell skin="room" results={step.kind === "standings"} gameType={shown.type} topAction={leave}>
        {step.kind === "result" ? (
          <RivalRoundResults
            key={`result-${round}`}
            board={board}
            puzzle={shown}
            roundCount={roundCount}
            onNext={() => setStep({ kind: "standings", round, puzzle: shown, board })}
          />
        ) : (
          <RivalStandings key={`standings-${round}`} board={board} puzzle={shown} roundCount={roundCount} onNext={() => void sync()} />
        )}
      </PhoneShell>
    );
  }

  if (step.kind === "reveal" && !(step.play !== undefined && roundEnd.holding)) {
    const reveal = step.reveal;
    return (
      <PhoneShell constrained gameScreen reveal gameType={step.puzzle.type}>
        <AnswerReveal
          round={step.round}
          totalRounds={roundCount}
          puzzle={reveal?.puzzle ?? step.puzzle}
          answersReady={!!reveal}
          myAnswer={reveal?.result.answer ?? null}
          myCorrect={!!reveal?.result.is_correct}
          myReactionAvgMs={reveal?.result.reaction_avg_ms ?? null}
          myMsRemaining={reveal?.result.ms_remaining ?? 0}
          myScore={reveal ? reveal.result.score : null}
          myExtra={reveal?.result.extra ?? null}
          solutionLock={revealLockLine(reveal)}
          {...(step.board ? { players: rivalRevealPlayers(step.board, looks) } : {})}
          startedAt={step.shownAt}
          now={now}
        />
      </PhoneShell>
    );
  }

  if (step.kind !== "puzzle" && step.kind !== "reveal") return null;
  const shownPuzzle = step.puzzle;
  // The play screen, live or held for its finish and box after the answer landed.
  const answered = sent || step.kind === "reveal";
  const playMs = puzzleRunMs(shownPuzzle);
  const playedFrom = step.kind === "puzzle" ? step.startedAt : (step.play ?? step.shownAt);
  const Stage = GameStage;
  const clockActive = clockStart !== null && server >= clockStart;
  // The frame's score block: my total so far; with earlier players, my place under it and their pings
  // over the header's name and context line.
  const totalSoFar = view.rounds.reduce((sum, r) => sum + (r.round < step.round ? (r.score ?? 0) : 0), 0);
  let place: string | undefined;
  let pingStrip: ReactNode = null;
  if (withRivals && rivals) {
    const board = lastBoard.current;
    const playedThrough = step.round - 1;
    const table =
      board && board.round === playedThrough
        ? standings(rivalRows(board.players), board.results, playedThrough, new Map(), board.tie)
        : null;
    const mine = table?.find((row) => row.slot === rivals.roster.mySlot);
    // A puzzle's strip is one line under the timer bar (game-fx.css; the rooms audit's F5); an arcade's two.
    pingStrip = pings.length ? <FinishedPingStrip pings={pings} looks={looks} lines={isArcadeScreenType(puzzle?.type) ? 2 : 1} /> : null;
    place = `${ordinal(mine?.position ?? 1)} of ${rivals.roster.players.length}`;
  }
  if (ghost) place = `${ghost.name} ${ghost.score}`;
  const frameScore = <FrameScore value={totalSoFar} note={place} />;
  return (
    <PhoneShell constrained gameScreen play gameType={shownPuzzle.type}>
      <GameLayout
        ping={pingStrip}
        // A friend challenge counts its rounds like a room; the daily says so.
        label={ghost ? `Challenge from ${ghost.name}` : rivals || scoreAttack ? `Round ${step.round} of ${roundCount}` : "Daily"}
        level={puzzleLevel(shownPuzzle)}
        title={puzzleName(shownPuzzle.type)}
        onHelp={() => setHelpOpen(true)}
        score={frameScore}
        timer={
          puzzleShowsTimer(shownPuzzle) ? (
            <TimerBar
              msRemaining={roundEnd.clockMs !== null ? roundEnd.clockMs : answered ? 0 : playMs !== null ? arcadeMsRemaining(playMs) : msRemaining}
              totalMs={playMs ?? puzzleTimeLimitMs(shownPuzzle)}
              endedEarly={(playMs !== null && arcadeEndedEarly(playMs)) || (step.kind === "puzzle" && sent && msRemaining > 250) || (ending?.reveal?.result.ms_remaining ?? 0) > 250}
              runOver={playMs !== null && arcadeEndedEarly(playMs)}
              active={clockActive && !answered && !roundEnd.clockMs}
            />
          ) : undefined
        }
        beforeGame={
          shownPuzzle.type === "balance" ? (
            <div id={`balance-progress-${stateKey}`} className="h-3 w-full shrink-0" />
          ) : undefined
        }
        locked={answered}
        held={roundEnd.holding}
        overlay={
          <>
            <PuzzleHelp
              type={shownPuzzle.type}
              level={levelOfPuzzle(shownPuzzle)}
              open={helpOpen}
              onClose={() => setHelpOpen(false)}
            />
            {roundEnd.layer}
            {sent && !roundEnd.holding && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-4">
                <span className="animate-stamp-in rounded-lg border-2 border-primary px-4 py-2 font-display jz-text-body font-bold uppercase tracking-widest text-primary">
                  Locked
                </span>
                <span className="flex items-center gap-2 jz-text-label text-muted-foreground">
                  <LoadingMark size={24} /> Scoring
                </span>
              </div>
            )}
          </>
        }
      >
        <SteadyOrPlain
          Stage={Stage}
          steady={isArcadeScreenType(shownPuzzle.type)}
          key={`async-${roomId}-${step.round}`}
          stateKey={`async-${roomId}-${step.round}`}
          puzzle={shownPuzzle}
          phaseStartedAt={playedFrom}
          now={server}
          locked={answered}
          onSubmit={handleSubmit}
          onDraftAnswer={handleDraft}
          checkWord={handleCheckWord}
          checkMoves={handleCheckMoves}
        />
      </GameLayout>
    </PhoneShell>
  );
}

/** A one-game challenge's challenger, raced as a ghost (stage 8 PR 8). */
export interface ChallengeGhost {
  name: string;
  score: number;
  /** Their room colour and this player's (`PLAYER_COLOURS` swatches) for the race strip's dots. */
  colour: string;
  myColour: string;
}

/**
 * The ghost race: while an arcade round of a one-game challenge is live, the race strip shows this player's running score
 * (the stage's published score, read four times a second) against the challenger's fixed one, on the game's own scale. Display only:
 * nothing is sent, and the score shown at the end is the server's.
 */
function useGhostRace(ghost: ChallengeGhost | undefined, type: PuzzleType | null): void {
  const arcade = !!type && isArcadeScreenType(type);
  const name = ghost?.name;
  const score = ghost?.score ?? 0;
  const colour = ghost?.colour;
  const myColour = ghost?.myColour;
  useEffect(() => {
    if (!name || !arcade || !colour || !myColour || !type) return;
    // On the game's own scale, as a room's race strip (live/packet.ts).
    const max = liveScoreMax(type);
    const release = wantLiveScore();
    const draw = () =>
      setRaceStripFeed({
        racers: [
          { id: "ghost", colour, progress: Math.min(1, score / max) },
          { id: "me", colour: myColour, progress: Math.min(1, (readLiveScore() ?? 0) / max), me: true },
        ],
      });
    draw();
    const id = window.setInterval(draw, 250);
    return () => {
      window.clearInterval(id);
      setRaceStripFeed(null);
      release();
    };
  }, [name, arcade, type, score, colour, myColour]);
}
