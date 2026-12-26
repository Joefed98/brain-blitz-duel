import { countUpText } from "@/lib/fx/kit";
import { useCelebrationsOn } from "@/components/fx/useCelebration";
/**
 * The rated match from search to result (wave 3, session W3c; mockups 03, 04, 07, 12 and 13 in docs/mockups/wave-3/).
 * Every figure comes from the server's answer (backend.ts); nothing here works out a result, a rating or a tier.
 *
 * - Searching (03): your player card pulsing over widening rings, the clock and the range, the recorded-run note,
 *   Cancel.
 * - VS (04): both player cards slam in from opposite sides (theirs from the right, yours from the left), each pill
 *   with tier and rating (or the player number during placement), the tier emblems, your record against each other,
 *   and the Live tag or W3b's "Recorded run · 2 h ago" from the run's real time. The slam plays the room's flash sound.
 * - The result (07): you win or lose and the score, the Joulz Rating change with the bar to the next division,
 *   Puzzles and Arcade's changes, each game won or lost, the Joules line, a star earned (C1a's 175+ star), a near-miss
 *   line, then Next match, Rematch (8 s) and Challenge (friends only, through the existing friend challenge flow).
 * - A placement result (12): the same, with the placement boxes in place of the rating.
 * - The reveal (13): after the 5th, the tier, rating, "Better than N% of players" (the server's real counts) and
 *   Puzzles and Arcade.
 *
 * Every motion here stops under Reduce Motion (rated.css: the elements are drawn in their final place).
 */
import { useEffect, useRef, useState, type ReactNode } from "react";

import { ChallengeShareButton } from "@/components/challenge/ChallengeShare";
import { Button, Icon, LiveTag, Panel } from "@/design/components";
import { soundCue } from "@/lib/fx/soundCues";
import { FitName, PlayerCard } from "@/design/identity";
import { puzzleName } from "@/lib/duel/catalogue";
import { cueHasFile, loadSoundGroup, playCueSlot } from "@/lib/sound";
import { celebrationsOn, goStrike } from "@/lib/fx/celebrations";
import type { RatedMatch, RatedPlayer, RatedResult, SearchProgress } from "@/lib/rated/backend";
import { recordRatedEvent } from "@/lib/rated/ratedEvents";
import {
  bestOfLabel,
  clockText,
  headToHeadLine,
  nearMissText,
  pickLabel,
  placementResultLine,
  rematchSecondsLeft,
  wonLostText,
} from "@/lib/rated/rules";
import { changeText, demotionLines, divisionBar, lastGraceLine, PLACEMENT_MATCHES, ratingText, upFromLine } from "@/lib/rated/tierDisplay";
import { FROZEN_LINES, forfeitLine, REPEAT_NO_JOULES } from "@/lib/rated/rules";
import { usePass } from "@/lib/pass/passApi";
import type { PuzzleType } from "@/lib/duel/types";

import { stakesText } from "./RatedMatchHeader";
import { DivisionBarView, GameRow, JoulesLine, matchesText, MatchChips, PlacementBoxes, RankEmblem, SideTile, UnplacedEmblem } from "./RatedParts";
import { RankStep, TierMoment } from "./TierMoment";

/** A player's card as the rated screens draw it: their look, title and, once placed, tier and rating in the pill. */
export function RatedCard({ player, label }: { player: RatedPlayer; label?: string }) {
  return (
    <PlayerCard
      look={player.look}
      name={player.username}
      playerNumber={player.playerNumber}
      title={player.title}
      badges={player.badges}
      rank={player.guest || player.deleted ? null : player.rank}
      guest={player.guest}
      label={label}
    />
  );
}

/* ------------------------------------------------------------------ searching (mockup 03) */

export function Searching({
  me,
  pickText,
  progress,
  onCancel,
}: {
  me: RatedPlayer;
  /** "Mixed, best of 3". */
  pickText: string;
  progress: SearchProgress | null;
  onCancel: () => void;
}) {
  const elapsed = progress?.elapsedMs ?? 0;
  const until = progress?.recordedAfterMs ?? 8000;
  const fraction = Math.max(0, Math.min(1, elapsed / Math.max(1, until)));
  return (
    <div className="rt-screen rt-search" data-rated-screen="searching">
      <div className="rt-search-stage" aria-hidden="true">
        <span className="rt-ring rt-ring-1" />
        <span className="rt-ring rt-ring-2" />
        <span className="rt-ring rt-ring-3" />
      </div>
      <div className="rt-search-card rt-pulse" data-pulse>
        <RatedCard player={me} label="Your card" />
      </div>
      <div className="rt-search-text" role="status" aria-live="polite">
        <h1 className="jz-title rt-search-title">Finding an opponent</h1>
        <p className="rt-search-sub">
          {pickText}
          {me.rank ? `, near your ${ratingText(me.rank.rating)}` : ""}
        </p>
      </div>
      <div className="rt-search-clock">
        <span className="rt-search-time" data-search-clock>
          {clockText(elapsed)}
        </span>
        <span className="rt-search-bar" aria-hidden="true">
          <span style={{ width: `${Math.round(fraction * 100)}%` }} />
        </span>
        {progress ? <span className="rt-search-range" data-search-range>±{progress.range}</span> : null}
      </div>
      <Panel pad className="rt-note">
        <Icon name="info" size={22} tone="cyan" />
        {progress?.noRecorded ? (
          <p data-no-recorded>Nobody free yet, and no recorded run to play right now. We’ll keep looking for a live player.</p>
        ) : (
          <p>Nobody free after {Math.round(until / 1000)} seconds? You’ll play a recorded run by a real player near your rating. It’s always labelled.</p>
        )}
      </Panel>
      <div className="rt-foot">
        <Button variant="secondary" size={52} block onClick={onCancel} data-search-cancel>
          Cancel
        </Button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ VS (mockup 04) */

export function VsScreen({ match, nowMs }: { match: RatedMatch; nowMs: number }) {
  const sent = useRef(false);
  useEffect(() => {
    if (sent.current) return;
    sent.current = true;
    recordRatedEvent({ event: "vs_shown", source: match.source.kind });
    loadSoundGroup("room");
    // The slam lands at 750 ms (rated.css .rt-vs-mark); the plate lands with the GO strike (P3, 22 Nov 2026; plan section 1.3;
    // nothing under Reduce Motion), its one sound Joe's pick for the slam (N094, 5 Dec 2026; it stood in the room's flash, the zap
    // and the thunder), silent when not decoded yet.
    const t = window.setTimeout(() => {
      if (celebrationsOn()) goStrike("vs");
      else playCueSlot("shared.celebrate.vs");
    }, 750);
    return () => window.clearTimeout(t);
  }, [match.source.kind]);
  // W3b's own label from the run's real time ("Recorded run · 2 h ago", recordedAgeLabel).
  const recorded = match.source.kind === "recorded" ? match.source.label : null;
  void nowMs;
  const record = headToHeadLine(match.headToHead, match.them.username);
  return (
    <div className="rt-screen rt-vs" data-rated-screen="vs" data-source={match.source.kind} style={{ ...vsTint(match.them, "--vs-them"), ...vsTint(match.me, "--vs-me") }}>
      <div className="rt-vs-top">
        <span className="rt-vs-kind">Rated match</span>
        {recorded ? (
          <span className="rt-recorded" data-vs-tag="recorded">
            {recorded}
          </span>
        ) : (
          <span data-vs-tag="live">
            <LiveTag />
          </span>
        )}
        <div className="rt-vs-title">
          <h1>Match found</h1>
          <p data-match-facts>{[pickLabel(match.pick), bestOfLabel(match.bestOf)].concat(match.placement ? [`Placement ${match.placement} of ${PLACEMENT_MATCHES}`] : []).join(", ")}</p>
        </div>
      </div>
      <VsSide
        player={match.them}
        side="them"
      />
      <div className="rt-vs-rail" aria-hidden="true">
        <span className="rt-vs-line" />
        <span className="rt-vs-mark" data-one-line>
          VS
        </span>
        <span className="rt-vs-line" />
      </div>
      <VsSide player={match.me} side="me" under={<StakesChips stakes={match.stakes} />} />
      <div className="rt-vs-foot">
        {record ? (
          <p className="rt-vs-record" data-head-to-head data-one-line>
            {record}
          </p>
        ) : null}
        <p className="rt-vs-next">Round 1 is up next</p>
      </div>
    </div>
  );
}

/** Each half of the page is lit in its player's colour (their avatar's colour; the player wheel, tokens --jz-player-N). */
function vsTint(player: RatedPlayer, name: "--vs-them" | "--vs-me"): Record<string, string> {
  const colour = player.look.avatar?.colour;
  return { [name]: typeof colour === "number" && colour >= 0 && colour < 32 ? `var(--jz-player-${colour})` : "var(--jz-surface-3)" };
}

/**
 * The 26 Nov canvas's stakes under your card (stage 8 PR 2): "+14 win" and "−11 loss" as two chips, the same figures as
 * the line they replace (the server's stakes; none in placement).
 */
function StakesChips({ stakes }: { stakes: RatedMatch["stakes"] }) {
  if (!stakes) return null;
  return (
    <span className="rt-vs-stakes" data-stakes-line aria-label={`Ranked. ${stakesText(stakes)}`}>
      <span className="jz-show-chip" data-win>+{stakes.win} win</span>
      <span className="jz-show-chip" data-loss>−{Math.abs(stakes.loss)} loss</span>
    </span>
  );
}

function VsSide({ player, side, under }: { player: RatedPlayer; side: "me" | "them"; under?: ReactNode }) {
  return (
    <div className={`rt-vs-side rt-vs-${side}`} data-vs-side={side}>
      <div className="rt-vs-label">
        <span className="rt-vs-who">{side === "me" ? "You" : "Opponent"}</span>
        <span className="rt-vs-emblem">
          {player.rank ? <RankEmblem rank={player.rank} size={28} /> : <UnplacedEmblem />}
          <span className="rt-vs-tier" data-one-line>{player.deleted ? "" : player.guest ? "Guest" : player.rank ? player.rank.label : "Placement"}</span>
        </span>
      </div>
      <div className="rt-vs-card">
        <RatedCard player={player} label={side === "me" ? "Your card" : `${player.username}’s card`} />
      </div>
      {under ? <div className="rt-vs-under">{under}</div> : null}
    </div>
  );
}

/* ------------------------------------------------------------------ the result (mockups 07 and 12) */

export function MatchResult({
  result,
  nowMs,
  onNext,
  onRematch,
  onTiers,
  onChallenge,
  onReveal,
  onHome,
  onReport,
}: {
  result: RatedResult;
  nowMs: number;
  onNext: () => void;
  /** The match report (25 Dec 2026; docs/rated/career.md). */
  onReport?: () => void;
  /** Home (P3, 22 Nov 2026; plan section 3.6: the rated result gains a way home). */
  onHome?: () => void;
  /** After the 5th placement match: on to the reveal (mockup 13). */
  onReveal: () => void;
  onRematch: () => void;
  onTiers: () => void;
  onChallenge: () => Promise<{ ok: true; code: string } | { ok: false; message: string }>;
}) {
  const { match } = result;
  const placing = result.placementResults !== null;
  const sent = useRef(false);
  useEffect(() => {
    if (sent.current) return;
    sent.current = true;
    recordRatedEvent({ event: "result_viewed", outcome: result.outcome === "won" ? "won" : "lost", placement: placing });
  }, [result.outcome, placing]);
  const pass = usePass();
  const passLevel = pass.state === "open" ? pass.view.level : null;
  const them = match.them.username;
  const rematchLeft = rematchSecondsLeft(result.rematchUntil, nowMs);
  const nextPlacement = placing && result.placementResults!.length < PLACEMENT_MATCHES ? result.placementResults!.length + 1 : null;
  // Stage 7 PR 3: how this match moved the tier (W3a's before and after), once placed.
  const move = !placing && result.rating ? (result.tierMove ?? null) : null;
  const graceLine = !placing && result.rating ? lastGraceLine(result.rating.after) : null;
  const moveSound = useRef(false);
  useEffect(() => {
    if (moveSound.current || !move) return undefined;
    moveSound.current = true;
    // It lands half a second in (scenes/rank.tsx).
    if (move.kind === "divisionUp") {
      const id = window.setTimeout(() => soundCue("rated.divisionUp"), 500);
      return () => window.clearTimeout(id);
    }
    if (move.kind === "demoted") soundCue("rated.demote");
    return undefined;
  }, [move]);

  return (
    <div className="rt-screen rt-result" data-rated-screen={placing ? "placement-result" : "result"} data-outcome={result.outcome}>
      {/* The signed small steps (24 Dec 2026), at the top of the page. A tier down: where you are and how far back it is,
          with what you keep under it; no loss colour and never "demoted". */}
      {move && result.rating && (move.kind === "divisionUp" || move.kind === "demoted") ? (
        <RankStep move={move} rank={result.rating.after}>
          {move.kind === "demoted" ? (
            <p className="rt-kind-body" data-tier-move="demoted">
              {demotionLines(move, result.rating.after.rating).keep}
            </p>
          ) : null}
        </RankStep>
      ) : null}
      <header className="rt-result-head jz-stripes">
        <MatchChips items={[pickLabel(match.pick), bestOfLabel(match.bestOf), `v ${them}`]} />
        <h1 className="jz-display rt-result-title">
          {result.outcome === "won" ? (
            "You win"
          ) : result.outcome === "drawn" ? (
            "A draw"
          ) : (
            <>
              {/* The whole title shrinks together to fit, never "…" (Joe's rule, 4 Dec 2026): "wins" always shows, at the
                  name's size, so a 16-character name isn't drawn small beside a large "wins" (no-wrap-check). */}
              <FitName className="rt-title-fit" text={`${them} wins`}>
                <span data-result-name="">
                  {them}
                </span>{" "}
                wins
              </FitName>
            </>
          )}
        </h1>
        {result.ending ? (
          // W3b's forfeit (a player away past the 20 s grace): said plainly, for the player who stayed or the one who left.
          <p className="rt-ending" data-rated-ending={result.ending.youLeft ? "you-left" : "they-left"} data-wrap-ok>
            {forfeitLine(result.ending.leaverNames, result.ending.youLeft)}
          </p>
        ) : null}
        <p className="rt-result-score" aria-label={`${result.myGames} games to ${result.theirGames}`} data-match-score>
          {result.myGames}–{result.theirGames}
        </p>
      </header>

      {placing ? (
        <Panel pad className="rt-placement" data-placement-panel>
          <div className="rt-placement-head">
            <h2 className="rt-placement-title">
              Placement {result.placementResults!.length} of {PLACEMENT_MATCHES}
            </h2>
            <span className="rt-placement-won">
              {result.placementResults!.filter((r) => r === "won").length} won
            </span>
          </div>
          <PlacementBoxes results={result.placementResults!} />
          <p className="rt-placement-line">{placementResultLine(result.placementResults!)}</p>
        </Panel>
      ) : result.rating ? (
        <Panel pad className="rt-rating" data-rating-panel>
          <div className="rt-rating-head">
            <RankEmblem rank={result.rating.after} size={44} />
            <span className="rt-rating-text">
              <span className="rt-rating-label" data-one-line>Joulz Rating</span>
              <RatingCountUp to={result.rating.after.rating} change={result.rating.change} />
            </span>
            <Change value={result.rating.change} big />
          </div>
          <DivisionBarView rank={result.rating.after} />
          {move && (move.kind === "promoted" || move.kind === "divisionUp") ? (
            <p className="rt-tier-line" data-tier-move={move.kind}>
              {upFromLine(move)}
            </p>
          ) : null}
          {graceLine ? (
            <p className="rt-grace-line" data-grace-last>
              {graceLine}
            </p>
          ) : null}
          {result.rating.puzzles || result.rating.arcade ? (
            <div className="rt-rating-sides" data-side-changes>
              {result.rating.puzzles ? (
                <span>
                  Puzzles <b>{ratingText(result.rating.puzzles.rating)}</b> <Change value={result.rating.puzzles.change} />
                </span>
              ) : (
                <span />
              )}
              {result.rating.arcade ? (
                <span>
                  Arcade <b>{ratingText(result.rating.arcade.rating)}</b> <Change value={result.rating.arcade.change} />
                </span>
              ) : null}
            </div>
          ) : null}
        </Panel>
      ) : null}

      {result.frozen ? (
        <p className="rt-frozen" data-frozen={result.frozen}>
          {FROZEN_LINES[result.frozen]}
        </p>
      ) : null}
      {result.frozen === "same_opponent_today" && !result.joules ? (
        <p className="rt-frozen" data-repeat-no-joules>
          {REPEAT_NO_JOULES}
        </p>
      ) : null}

      <Panel className="rt-games">
        {!placing ? (
          <div className="rt-games-head">
            <span>Game</span>
            <span>You v {them}</span>
          </div>
        ) : null}
        <ul>
          {result.games.map((g, i) => (
            <GameRow key={`${g.type}-${i}`} game={g} them={them} showVerdict={!placing} />
          ))}
        </ul>
      </Panel>

      {placing ? (
        result.joules ? <JoulesLine amount={result.joules.amount} owed={result.joules.owed} passLevel={null} /> : null
      ) : result.joules || result.star ? (
        <div className="rt-earned">
          {result.joules ? (
            <Panel pad className="rt-earned-tile" data-earned="joules">
              <JoulesLine amount={result.joules.amount} owed={result.joules.owed} passLevel={result.joules.passLevel ?? passLevel} tile />
            </Panel>
          ) : null}
          {result.star ? (
            <Panel pad className="rt-earned-tile" data-earned="star">
              <Icon name="star" size={22} tone="gold" />
              <span className="rt-star-text">Star on {puzzleName(result.star.type as PuzzleType)}</span>
            </Panel>
          ) : null}
        </div>
      ) : null}

      {result.nearMiss ? <NearMiss {...nearMissText(result.nearMiss)} /> : null}

      <div className="rt-actions">
        <Button
          variant="gold"
          size={58}
          block
          data-next-match={result.reveal ? undefined : ""}
          data-reveal-open={result.reveal ? "" : undefined}
          onClick={() => {
            if (result.reveal) return onReveal();
            recordRatedEvent({ event: "next_match_tapped" });
            onNext();
          }}
        >
          {result.reveal ? "Reveal my tier" : nextPlacement ? `Play placement ${nextPlacement}` : "Next match"}
        </Button>
        <div className="rt-action-row">
          {!placing && rematchLeft > 0 ? (
            <Button variant="secondary" size={52} block onClick={onRematch} data-rematch>
              Rematch, {rematchLeft} s
            </Button>
          ) : null}
          {onHome ? (
            <Button variant="secondary" size={52} block onClick={onHome} data-rated-home-button>
              Home
            </Button>
          ) : null}
        </div>
        {!placing && result.friend ? (
          <div className="rt-action-row">
            <ChallengeButton them={them} total={result.games.reduce((t, g) => t + g.myScore, 0)} rounds={result.games.length} make={onChallenge} />
          </div>
        ) : null}
        {onReport || !placing ? (
          <div className="rt-action-row">
            {onReport ? (
              <Button variant="quiet" size={44} block onClick={onReport} data-open-report>
                Match report
              </Button>
            ) : null}
            {!placing ? (
              <Button variant="quiet" size={44} block onClick={onTiers} data-open-tiers>
                See the tiers
              </Button>
            ) : null}
          </div>
        ) : null}
      </div>
      {result.rating ? <TierMoment matchId={match.id} move={move} rank={result.rating.after} player={match.me} again={!!result.tierHeld} /> : null}
    </div>
  );
}

function Change({ value, big = false }: { value: number; big?: boolean }) {
  const dir = value > 0 ? "up" : value < 0 ? "down" : "level";
  return (
    <span className={big ? "rt-change rt-change-big" : "rt-change"} data-change={dir}>
      {dir === "up" ? <Icon name="up" size={big ? 24 : 18} /> : dir === "down" ? <Icon name="down" size={big ? 24 : 18} /> : null}
      {changeText(value)}
    </span>
  );
}

function NearMiss({ game, line }: { game: string; line: string }) {
  return (
    <p className="rt-near-miss" data-near-miss>
      {game}: <span className="rt-near-miss-line">{line}</span>
    </p>
  );
}

/** Challenge (friends only): the existing friend challenge flow, made from this match's games, then shared. */
function ChallengeButton({
  them,
  total,
  rounds,
  make,
}: {
  them: string;
  total: number;
  rounds: number;
  make: () => Promise<{ ok: true; code: string } | { ok: false; message: string }>;
}) {
  const [state, setState] = useState<{ kind: "idle" | "busy" } | { kind: "ready"; code: string } | { kind: "error"; message: string }>({
    kind: "idle",
  });
  if (state.kind === "ready")
    return <ChallengeShareButton code={state.code} kind="invite" total={total} rounds={rounds} label={`Challenge ${them}`} fitLabel />;
  return (
    <span className="rt-challenge">
      <Button
        variant="secondary"
        size={52}
        block
        data-rated-challenge={state.kind}
        disabled={state.kind === "busy"}
        onClick={() => {
          setState({ kind: "busy" });
          void make().then(
            (r) => setState(r.ok ? { kind: "ready", code: r.code } : { kind: "error", message: r.message }),
            () => setState({ kind: "error", message: "That didn’t work. Try again." }),
          );
        }}
      >
        {/* The whole label shrinks to fit, never "…" (Joe's rule, 4 Dec 2026), as the result title does. */}
        <FitName className="jz-fit-label" text={`Challenge ${them}`}>
          Challenge <span data-challenge-name="">{them}</span>
        </FitName>
      </Button>
      {state.kind === "error" ? <span className="rt-error">{state.message}</span> : null}
    </span>
  );
}

/* ------------------------------------------------------------------ the reveal (mockup 13) */

export function PlacementReveal({
  reveal,
  onNext,
  onTiers,
  share,
}: {
  reveal: NonNullable<RatedResult["reveal"]>;
  onNext: () => void;
  onTiers: () => void;
  share?: ReactNode;
}) {
  // Lane D, N099 (5 Dec 2026): placement complete, the tier reveal: one sound as the screen opens.
  useEffect(() => {
    soundCue("moment.rated.placement");
  }, []);
  return (
    <div className="rt-screen rt-reveal" data-rated-screen="reveal" data-tier={reveal.rank.tier}>
      <div className="rt-reveal-rays" aria-hidden="true" />
      <p className="rt-reveal-done">
        {reveal.won !== null && reveal.lost !== null ? `Placement complete, ${wonLostText(reveal.won, reveal.lost)}` : "Placement complete"}
      </p>
      <div className="rt-reveal-emblem">
        <RankEmblem rank={reveal.rank} size={176} />
      </div>
      <h1 className="jz-display rt-reveal-title" data-reveal-tier>
        You’re {reveal.rank.label}
      </h1>
      {reveal.betterThan !== null ? (
        <p className="rt-reveal-better" data-better-than>
          Better than {reveal.betterThan}% of players
        </p>
      ) : null}
      <Panel pad className="rt-reveal-panel">
        <div className="rt-reveal-row">
          <span className="rt-rating-label" data-one-line>Joulz Rating</span>
          <DivisionNext rank={reveal.rank} />
        </div>
        <span className="rt-reveal-value" data-joulz-rating>
          {ratingText(reveal.rank.rating)}
        </span>
        <div className="rt-sides">
          {reveal.puzzles ? <SideTile side="puzzles" rating={reveal.puzzles} sub={reveal.puzzles.matches === null ? null : matchesText(reveal.puzzles.matches)} /> : null}
          {reveal.arcade ? <SideTile side="arcade" rating={reveal.arcade} sub={reveal.arcade.matches === null ? null : matchesText(reveal.arcade.matches)} /> : null}
        </div>
      </Panel>
      <div className="rt-actions">
        <Button
          variant="gold"
          size={58}
          block
          data-next-match
          onClick={() => {
            recordRatedEvent({ event: "next_match_tapped" });
            onNext();
          }}
        >
          Find a match
        </Button>
        <div className="rt-action-row">
          <Button variant="secondary" size={52} block onClick={onTiers} data-open-tiers>
            See the tiers
          </Button>
          {share}
        </div>
      </div>
    </div>
  );
}

function DivisionNext({ rank }: { rank: NonNullable<RatedPlayer["rank"]> }) {
  // The words only (the reveal draws no bar: mockup 13).
  return (
    <span className="rt-reveal-next" data-bar-next>
      {divisionBar(rank).next}
    </span>
  );
}

/**
 * The Joulz Rating on the result (15 Nov 2026, the effects pass): counts up (or down) from the rating before the match
 * to the one after, the kit's count-up with its ticks. The markup holds the final rating; nothing with the celebrations off.
 */
function RatingCountUp({ to, change }: { to: number; change: number }) {
  // The real value never changes (screen readers, checks); a decorative copy laid over it counts up from the rating
  // before the match, then leaves (the effects pass, 15 Nov 2026).
  const ghost = useRef<HTMLSpanElement>(null);
  const on = useCelebrationsOn();
  const [counting, setCounting] = useState(false);
  useEffect(() => {
    if (!on || !change) return;
    setCounting(true);
  }, [on, to, change]);
  useEffect(() => {
    const el = ghost.current;
    if (!counting || !el) return;
    // Lane D, N098 (5 Dec 2026): Joe's pick for the count-up plays once as it starts, in place of the kit's ticks and landing
    // pop (silent), when its file is decoded; until then the kit's own sounds.
    const own = cueHasFile("moment.rated.ratingCount");
    if (own) playCueSlot("moment.rated.ratingCount");
    const stop = countUpText(el, Math.round(to - change), Math.round(to), { format: ratingText, ms: 900, silent: own });
    const done = window.setTimeout(() => setCounting(false), 1100);
    return () => {
      stop();
      window.clearTimeout(done);
    };
  }, [counting]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <span className="rt-rating-count">
      <span className="rt-rating-value" data-joulz-rating data-one-line data-counting={counting ? "" : undefined}>
        {ratingText(to)}
      </span>
      {counting ? (
        <span ref={ghost} className="rt-rating-value rt-rating-ghost" aria-hidden="true">
          {ratingText(Math.round(to - change))}
        </span>
      ) : null}
    </span>
  );
}
