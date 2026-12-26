import { ChallengeAFriendButton } from "@/components/challenge/ChallengeAFriend";
import { FitText } from "@/components/app/FitText";
import type { OneGameSource } from "@/lib/duel/oneGameChallenge";
import { useMomentEnter } from "@/components/fx/useMomentEnter";
import { GameMotif } from "@/design/components/GameMotif";
import { JoulesLine } from "@/components/pass/JoulesLine";
import { FxCountUp } from "@/components/fx/GameFx";
import { VerdictLabel } from "@/components/duel/VerdictLabel";
import { useEffect, useState, type ReactNode } from "react";

import { GameIcon } from "@/components/app/GameIcon";
import { AnswerReveal } from "@/components/duel/AnswerReveal";
import { PhoneShell } from "@/components/duel/PhoneShell";
import { RoundHighlightView } from "@/components/replay/RoundHighlight";
import { ReplayBoundary } from "@/components/replay/ReplayBoundary";
import { asyncReveal, revealLockLine, type AsyncReveal } from "@/lib/duel/asyncApi";
import type { AsyncAttemptView } from "@/lib/duel/asyncRoom";
import { puzzleName } from "@/lib/duel/catalogue";
import {
  VERDICT_TONE,
  roundVerdict,
  scoreOnlyVerdict,
  summaryWithoutTime,
} from "@/lib/duel/resultPresentation";
import type { ReplayRound } from "@/lib/replay/replay.server";
import type { PuzzleType } from "@/lib/duel/types";
import { Button, Icon, LoadingLine } from "@/design/components";
import { DailyGrid } from "@/components/async/DailyGrid";
import { DailyCardPage, type DailyCardFacts } from "@/components/daily/DailyCardPage";

/** A round the player never began before the room closed. */
const notPlayed = (round: AsyncAttemptView["rounds"][number]) => round.startedAt === null && round.score === null;

/**
 * An async room's results for the player who has finished it (21 Oct 2026; the daily challenge):
 * their total and place, then every round as the round leaderboard's rows draw them (game, time ·
 * verdict · summary on one line, the stored score), each opening its reveal and the player's own
 * replay (RoundHighlightView, the results screen's highlight), then on to the leaderboard. Only the
 * player's own rounds, fetched one by one from the server (asyncRevealFn).
 */
export function AsyncResults({
  roomId,
  view,
  title,
  placeLine,
  onBoard,
  boardLabel = "See leaderboard",
  actions,
  share,
  footer,
  onHome,
  challengeFrom,
  grid = false,
  streakLine = null,
  card = null,
}: {
  roomId: string;
  view: AsyncAttemptView;
  title: string;
  /** "3rd of 45" (or "3rd" under the cold-start count); null while unknown. */
  placeLine: string | null;
  onBoard: () => void;
  boardLabel?: string;
  /** In place of the board button (a friend challenge's creator: Send the challenge, Done). */
  actions?: ReactNode;
  /** A Share button beside the board button (the daily's). */
  share?: ReactNode;
  /** Under the buttons (the daily's SEND FEEDBACK link). */
  footer?: ReactNode;
  /** Home (P3, 22 Nov 2026; plan section 3.6: the Daily's results gain a way home), under the board and Share. */
  onHome?: () => void;
  /**
   * The Daily once its day has closed (stage 8 PR 8): a round's reveal from these results offers "Challenge a friend"
   * from this player's own result on it (null: not offered, e.g. before the close).
   */
  challengeFrom?: ((round: number) => OneGameSource | null) | undefined;
  /** The Daily's results grid (stage 8 PR 11, DailyGrid): a tile a game in place of the rows, Share the gold action
   *  ahead of Leaderboard. Challenges and the Daily archive keep the rows. */
  grid?: boolean;
  /** Under the place line on the grid ("4-day streak"); nothing when null. */
  streakLine?: string | null;
  /** The Daily Puzzle's card (25 Dec 2026, DailyCardPage): the whole page, in place of the tiles. The Daily Arcade has none. */
  card?: DailyCardFacts | null;
}) {
  const enter = useMomentEnter("rise");
  const [reveals, setReveals] = useState<(AsyncReveal | null | undefined)[]>(() =>
    view.rounds.map(() => undefined),
  );
  const [open, setOpen] = useState<number | null>(null);
  const [revealing, setRevealing] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [joulesSince] = useState(() => Date.now() - 5 * 60_000);

  useEffect(() => {
    let live = true;
    view.rounds.forEach((round, index) => {
      void asyncReveal(roomId, round.round).then(
        (reveal) => live && setReveals((list) => list.map((r, i) => (i === index ? reveal : r))),
        () => live && setReveals((list) => list.map((r, i) => (i === index ? null : r))),
      );
    });
    return () => {
      live = false;
    };
  }, [roomId, view]);
  useEffect(() => {
    if (revealing === null) return;
    const id = window.setInterval(() => setNow(Date.now()), 100);
    return () => window.clearInterval(id);
  }, [revealing]);

  /** A round's breakdown (its detail line, the player's replay, See the reveal), under its row or its tile. */
  const detailOf = (index: number) => {
    const round = view.rounds[index]!;
    const reveal = reveals[index];
    const replay: ReplayRound | null =
      reveal && !round.missed
        ? {
            round: round.round,
            puzzle: reveal.puzzle,
            winner: {
              slot: 1,
              name: "You",
              score: reveal.result.score,
              isCorrect: reveal.result.is_correct,
              answer: reveal.result.answer,
              extra: reveal.result.extra as never,
              reactionAvgMs: reveal.result.reaction_avg_ms,
              msRemaining: reveal.result.ms_remaining,
              look: (reveal.look ?? null) as never,
            },
            runnerUp: 0,
            answered: 1,
          }
        : null;
    return (
      <>
        {reveal ? (
          <>
            {reveal.detail.length > 0 ? (
              <p className="jz-text-caption text-muted-foreground">
                {reveal.detail.join(", ")}
              </p>
            ) : null}
            {replay ? (
              <ReplayBoundary>
                <RoundHighlightView round={replay} players={2} />
              </ReplayBoundary>
            ) : null}
            <Button
              variant="secondary"
              block
              data-async-reveal={round.round}
              onClick={() => setRevealing(round.round)}
            >
              See the reveal
            </Button>
          </>
        ) : reveal === undefined ? (
          <LoadingLine label="Loading" size={24} />
        ) : (
          // Nothing stored to show: a game never started (the day or week closed first), or an answer that didn't come.
          <p className="jz-text-caption text-muted-foreground" data-async-no-reveal="">
            {notPlayed(round) ? "Not played" : "Couldn’t load this game"}
          </p>
        )}
      </>
    );
  };

  const shown = revealing !== null ? reveals[revealing - 1] : null;
  if (revealing !== null && shown) {
    return (
      <PhoneShell constrained gameScreen reveal gameType={shown.puzzle.type}>
        <AnswerReveal
          round={revealing}
          totalRounds={view.roundCount}
          puzzle={shown.puzzle}
          answersReady
          myAnswer={shown.result.answer}
          myCorrect={shown.result.is_correct}
          myReactionAvgMs={shown.result.reaction_avg_ms}
          myMsRemaining={shown.result.ms_remaining}
          myScore={shown.result.score}
          myExtra={shown.result.extra}
          solutionLock={revealLockLine(shown)}
          heroRun={false}
          startedAt={0}
          now={now}
          challenge={(() => {
            const source = shown.missed ? null : (challengeFrom?.(revealing) ?? null);
            return source ? <ChallengeAFriendButton source={source} type={shown.puzzle.type} score={shown.result.score} size={36} /> : undefined;
          })()}
        />
        <Button
          variant="secondary"
          block
          data-async-back
          onClick={() => setRevealing(null)}
          className="mx-auto mt-2 max-w-xs shrink-0"
        >
          Back to results
        </Button>
      </PhoneShell>
    );
  }

  if (card)
    return (
      <PhoneShell skin="play" bare results slate>
        <DailyCardPage
          title={title}
          total={view.total}
          rounds={view.rounds}
          facts={card}
          open={open}
          onToggle={(round) => setOpen((value) => (value === round ? null : round))}
          detail={(round) => detailOf(view.rounds.findIndex((r) => r.round === round))}
          chip={view.finished ? <JoulesLine sinceMs={joulesSince} deviceClock /> : null}
          actions={
            <>
              {share}
              <Button variant="secondary" size={52} block data-async-board onClick={onBoard}>
                {boardLabel}
              </Button>
            </>
          }
          footer={footer}
        />
      </PhoneShell>
    );

  return (
    <PhoneShell skin="play">
      <div data-async-results className="flex flex-1 flex-col gap-4" data-motion-settle="" {...enter}>
        <header className="flex flex-col items-center gap-1 text-center">
          <p className="jz-kicker">{title}, results</p>
          <p className="jz-score jz-text-moment tabular-nums text-foreground">
            {/* Joe's decisions of 6 Dec 2026: the Daily's results (the grid) play N116, a challenge's and the archive's N043, once, in place of the ticks. */}
            <FxCountUp value={view.total} cue={grid ? "moment.daily.results" : "moment.results.countUp"} />
          </p>
          <p
            className="whitespace-nowrap jz-text-label font-semibold text-foreground"
            data-async-place
          >
            {placeLine ?? " "}
          </p>
          {grid && streakLine ? (
            <p className="jz-daily-streak" data-daily-streak="">
              {streakLine}
            </p>
          ) : null}
        </header>

        {grid ? (
          <DailyGrid
            rounds={view.rounds}
            open={open}
            onToggle={(round) => setOpen((value) => (value === round ? null : round))}
            detail={(round) => detailOf(view.rounds.findIndex((r) => r.round === round))}
          />
        ) : (
        <ol className="rs-list">
          {view.rounds.map((round, index) => {
            const reveal = reveals[index];
            const type = round.type as PuzzleType;
            const score = round.score ?? 0;
            const verdict = roundVerdict(
              { roundCorrect: reveal ? reveal.result.is_correct : null, roundScore: score },
              scoreOnlyVerdict(type),
            );
            const summary = reveal
              ? round.missed
                ? "No answer"
                : summaryWithoutTime(reveal.summary)
              : notPlayed(round)
                ? "Not played"
                : "";
            const expanded = open === round.round;
            return (
              <li key={round.round} data-async-round={round.round} className="rs-row block p-0">
                <button
                  type="button"
                  aria-expanded={expanded}
                  onClick={() => setOpen((value) => (value === round.round ? null : round.round))}
                  className="grid min-h-[56px] w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-2.5 py-1.5 pl-3 pr-2 text-left"
                >
                  <GameIcon type={type} size={36} />
                  <span className="flex min-w-0 flex-col">
                    <span className="rs-name leading-tight">
                      {/* Stage 12: the round's game motif before its name (the Daily strip), inside the line. */}
                      <GameMotif type={type} size={14} data-daily-motif="" style={{ display: "inline-block", verticalAlign: "-0.15em", marginRight: 6 }} />
                      {puzzleName(type)}
                    </span>
                    {/* Too long for one line: two at its own size, easier to read than one at 10 px. */}
                    <FitText
                      min={12}
                      data-row-line=""
                      className="jz-text-caption leading-tight text-muted-foreground"
                    >
                      {reveal === undefined ? (
                        "…"
                      ) : (
                        <>
                          <span
                            data-verdict={verdict}
                            className={`font-bold ${VERDICT_TONE[verdict]}`}
                          >
                            <VerdictLabel verdict={verdict} missed={round.missed} />
                          </span>
                          {summary ? `, ${summary}` : ""}
                        </>
                      )}
                    </FitText>
                  </span>
                  <span className="flex items-center gap-1">
                    <span
                      className="jz-score rs-total w-12 text-right"
                    >
                      {score}
                    </span>
                    <Icon name="chevron-down" size={20} tone="text-3" className={`shrink-0 transition-transform ${expanded ? "rotate-180" : ""}`} />
                  </span>
                </button>
                {expanded ? (
                  <div className="flex flex-col gap-2 border-t border-border px-3 py-2">{detailOf(index)}</div>
                ) : null}
              </li>
            );
          })}
        </ol>
        )}

        {actions ?? (grid ? (
          <div className="mt-auto flex gap-2" data-daily-actions="">
            {share}
            <Button
              variant="secondary"
              size={52}
              data-async-board
              onClick={onBoard}
              className="min-w-0 flex-1"
            >
              {boardLabel}
            </Button>
          </div>
        ) : (
          <div className="mt-auto flex gap-2">
            <Button
              variant="secondary"
              size={52}
              data-async-board
              onClick={onBoard}
              className="min-w-0 flex-1"
            >
              {boardLabel}
            </Button>
            {share}
          </div>
        ))}
        {onHome ? (
          <Button variant="quiet" size={48} block data-async-home onClick={onHome}>
            Home
          </Button>
        ) : null}
        {/* The Joules this Daily or challenge earned (the Season pass, wave 2 D2): its finish was stored moments ago;
            reopened later, nothing new shows. Nothing is drawn where the pass is off. */}
        {view.finished ? <JoulesLine sinceMs={joulesSince} deviceClock /> : null}
        {footer}
      </div>
    </PhoneShell>
  );
}
