/**
 * The match report (25 Dec 2026; Joe's pick A; docs/rated/career.md): a 1v1 ranked match game by game and what it did to
 * the rating, all from the stored result (RatedResult, the same answer the result screen draws). Opened from the
 * result's "Match report" and from a match on the career page.
 */
import type { CSSProperties, ReactNode } from "react";

import { FitText } from "@/components/app/FitText";
import { RankEmblem } from "@/components/rated/RatedParts";
import { Button } from "@/design/components";
import { PlayerDisc, type CardPlayer } from "@/design/identity/card";
import { FitName } from "@/design/identity/card/FitName";
import { puzzleName } from "@/lib/duel/catalogue";
import type { PuzzleType } from "@/lib/duel/types";
import type { RatedPlayer, RatedResult } from "@/lib/rated/backend";
import { bestMoment, countWord, gameOutcome } from "@/lib/rated/career";
import { bestOfLabel, forfeitLine, FROZEN_LINES, pickLabel, rematchSecondsLeft, REPEAT_NO_JOULES } from "@/lib/rated/rules";
import type { MatchStory, MyStory } from "@/lib/rated/story";
import { divisionBar, ratingText } from "@/lib/rated/tierDisplay";
import { ReportStars } from "@/components/story/Mastery";
import { ReportMoment } from "@/components/story/ReportMoment";
import { RivalBand } from "@/components/story/Rivals";
import { Emb } from "@/components/story/StoryParts";
import { SeasonRow } from "@/components/story/SeasonRow";

import { CareerHead, GameArt, Move, PlacementPips, WinMark } from "./CareerParts";

export interface MatchReportProps {
  result: RatedResult;
  nowMs: number;
  onBack: () => void;
  /** To the next match; left out while ranked play isn't open to this player. */
  onNext?: (() => void) | undefined;
  /** Only straight after the match, while a rematch can still be asked for. */
  onRematch?: (() => void) | undefined;
  /** A player's career, by public id; your own with none. */
  onCareer: (playerId: string | null) => void;
  /** Ranked story (30 Dec 2026; docs/rated/story.md), where it is open to this player: this match's part, and their own. */
  story?: MatchStory | undefined;
  mine?: MyStory | null;
  onRival?: (() => void) | undefined;
  onMoment?: ((id: string) => void) | undefined;
}

const cardOf = (p: RatedPlayer): CardPlayer =>
  p.deleted ? { kind: "hidden", name: p.username } : { kind: "card", name: p.username, look: p.look, playerNumber: p.playerNumber, title: p.title, signature: null, rank: null, pins: p.badges };

function Side({ player, colour, onOpen }: { player: RatedPlayer; colour: string; onOpen: (() => void) | null }) {
  const body = (
    <>
      <span aria-hidden="true" className="cr-disc">
        <PlayerDisc player={cardOf(player)} size={72} />
      </span>
      <FitName className="cr-name" text={player.username} min={10} twoLineMin={10} data-names="" />
    </>
  );
  const style = { "--side": colour } as CSSProperties;
  return onOpen ? (
    <button type="button" className="cr-side press" style={style} onClick={onOpen} aria-label={`${player.username}, career`} data-report-player>
      {body}
    </button>
  ) : (
    <div className="cr-side" style={style} data-report-player>
      {body}
    </div>
  );
}

const colourVar = (p: RatedPlayer) => (p.look.avatar ? `var(--jz-player-${p.look.avatar.colour})` : "var(--jz-text-3)");

export function MatchReport({ result, nowMs, onBack, onNext, onRematch, onCareer, story, mine, onRival, onMoment }: MatchReportProps) {
  const { match } = result;
  const rematchLeft = onRematch ? rematchSecondsLeft(result.rematchUntil, nowMs) : 0;
  const kept = mine && onMoment ? (story?.moment ?? null) : null;
  const moment = kept ? null : bestMoment(result);
  const season = mine?.season && result.rating && !result.placementResults ? mine.season : null;
  const them = match.them;
  const theirId = !them.guest && !them.deleted ? them.userId : null;
  return (
    <div
      className="cr-page cr-report"
      data-match-report={match.id}
      data-outcome={result.outcome}
      data-foot={onNext || rematchLeft > 0 ? "" : undefined}
      style={{ "--a": colourVar(match.me), "--b": them.deleted ? "var(--jz-text-3)" : colourVar(them) } as CSSProperties}
    >
      <CareerHead title="Ranked match" right={`${pickLabel(match.pick)}, ${bestOfLabel(match.bestOf)}`} onBack={onBack} />
      <p className="cr-outcome" data-won={result.outcome === "won" ? "" : undefined}>
        {result.outcome === "won" ? "You win" : result.outcome === "lost" ? "You lost" : "A draw"}
      </p>
      {result.ending ? (
        <p className="cr-ending" data-wrap-ok>
          {forfeitLine(result.ending.leaverNames, result.ending.youLeft, result.ending.youDropped)}
        </p>
      ) : null}
      <div className="cr-sides">
        <Side player={match.me} colour={colourVar(match.me)} onOpen={match.me.guest ? null : () => onCareer(null)} />
        <b className="cr-score" aria-label={`${result.myGames} games to ${result.theirGames}`}>
          {result.myGames}–{result.theirGames}
        </b>
        <Side player={them} colour={colourVar(them)} onOpen={theirId ? () => onCareer(theirId) : null} />
      </div>
      {match.source.kind === "recorded" ? <p className="cr-ending">{match.source.label}</p> : null}

      {mine && story?.rival && onRival ? <RivalBand record={story.rival} result={result} onOpen={onRival} /> : null}
      <RatingPart result={result}>{season ? <SeasonRow season={season} nowMs={nowMs} /> : null}</RatingPart>
      {result.frozen ? (
        <p className="cr-note jz-lit" data-report-frozen={result.frozen}>
          {FROZEN_LINES[result.frozen]}
          {result.frozen === "same_opponent_today" && !result.joules ? ` ${REPEAT_NO_JOULES}` : null}
        </p>
      ) : null}

      {kept && onMoment ? <ReportMoment moment={kept} onOpen={onMoment} /> : null}

      {result.games.length ? (
        <ol className="cr-rows jz-lit" data-report-games={result.games.length}>
          {result.games.map((g, i) => {
            const won = gameOutcome(g);
            const mastery = mine?.games.find((m) => m.type === g.type);
            return (
              <li key={`${g.type}-${i}`} className="cr-game" data-report-game={won}>
                <GameArt type={g.type} size={44} />
                <span className="cr-game-text">
                  <FitText as="h3">{puzzleName(g.type as PuzzleType)}</FitText>
                  <small>
                    <WinMark result={won} size={18} />
                    {won === "won" ? "Won" : won === "lost" ? "Lost" : "Drew"} game {i + 1}
                  </small>
                </span>
                <span className="cr-game-score" role="img" aria-label={`${mastery ? `${won === "won" ? "Won" : won === "lost" ? "Lost" : "Drew"} game ${i + 1}. ` : ""}You ${g.myScore}, them ${g.theirScore}`}>
                  {g.myScore}
                  <em>{g.theirScore}</em>
                </span>
                {mastery ? <ReportStars game={mastery} fresh={story?.stars[g.type] === mastery.earned[mastery.earned.length - 1]} /> : null}
              </li>
            );
          })}
        </ol>
      ) : null}

      {moment ? (
        <div className="cr-moment" data-report-moment={moment.type}>
          <div>
            <small>Best moment</small>
            <p>
              {puzzleName(moment.type as PuzzleType)}, {moment.line}
            </p>
          </div>
          <GameArt type={moment.type} size={52} />
        </div>
      ) : null}

      {result.rating && (result.rating.puzzles || result.rating.arcade) ? (
        <div className="cr-pools jz-lit" data-report-pools>
          {(["puzzles", "arcade"] as const).map((key) => {
            const move = result.rating![key];
            return move ? (
              <div key={key}>
                <span>{key === "puzzles" ? "Puzzles" : "Arcade"}</span>
                <b>{ratingText(move.rating)}</b>
                <Move value={Math.round(move.change)} />
              </div>
            ) : null;
          })}
        </div>
      ) : null}

      {onNext || rematchLeft > 0 ? (
        <div className="cr-foot" data-two={onNext && rematchLeft > 0 ? "" : undefined}>
          {rematchLeft > 0 ? (
            <Button variant="secondary" size={44} block onClick={onRematch} data-report-rematch>
              Rematch, {rematchLeft} s
            </Button>
          ) : null}
          {onNext ? (
            <Button variant="gold" size={44} block onClick={onNext} data-report-next>
              Next match
            </Button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

/** The rating before and after, or the placement match this was. */
function RatingPart({ result, children }: { result: RatedResult; children?: ReactNode }) {
  const { rating, placementResults, reveal } = result;
  if (placementResults) {
    const of = result.placementOf ?? 5;
    const played = Math.min(of, placementResults.length);
    const left = of - played;
    return (
      <div className="cr-panel cr-placement jz-lit" data-report-placement={`${played}/${of}`}>
        <h2>
          Placement, {played} of {of} played
        </h2>
        <p>
          {left > 0
            ? `${countWord(left).replace(/^./, (c) => c.toUpperCase())} more and your rating shows.`
            : reveal
              ? `Your rating starts at ${ratingText(reveal.rank.rating)}, ${reveal.rank.label}.`
              : "Your rating shows from here."}
        </p>
        <PlacementPips results={placementResults} of={of} />
      </div>
    );
  }
  if (!rating) return null;
  const { after, change } = rating;
  const now = Math.round(after.rating);
  const bar = divisionBar(after);
  // Where the bar stood before, on the same division (the start or the end of it, from another).
  const perPoint = after.next && after.next.at > now ? (1 - bar.fraction) / (after.next.at - now) : 0;
  const before = Math.max(0, Math.min(1, bar.fraction - change * perPoint));
  const gold = Math.min(before, bar.fraction);
  return (
    <div className="cr-panel cr-rating jz-lit" data-story={children ? "" : undefined} data-report-rating={now} data-report-change={change}>
      {children ? <Emb tier={after.tier} size={54} /> : <RankEmblem rank={after} size={36} />}
      <div className="cr-rating-text">
        <FitText as="small">{`Joulz Rating, ${after.label}`}</FitText>
        <b>{ratingText(now)}</b>
      </div>
      <Move value={change} />
      <div className="cr-bar" aria-hidden="true">
        <i style={{ width: `${gold * 100}%` }} />
        {change && before !== bar.fraction ? <i data-moved={change > 0 ? "up" : "down"} style={{ left: `${gold * 100}%`, width: `${Math.abs(bar.fraction - before) * 100}%` }} /> : null}
      </div>
      <div className="cr-rating-foot">
        <span>{bar.next}</span>
        <span>Was {ratingText(now - change)}</span>
      </div>
      {children}
    </div>
  );
}
