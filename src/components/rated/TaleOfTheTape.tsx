/**
 * The tale of the tape (signed Dec 2026: wave-1-galleries round 3; docs/rated/tape.md): the two players side by side for the
 * four seconds before a ranked 1v1's first game, in Prepare to Duel's place and on the room's own clock. Yours on the left.
 * Every figure is stored (tape.server.ts); the better of two is bright and the other dimmed; one that isn't there is a dash.
 */
import { useMemo, useState, type CSSProperties, type ReactNode } from "react";

import { FitText } from "@/components/app/FitText";
import { GameArt } from "@/components/career/CareerParts";
import { colourOf } from "@/components/story/StoryParts";
import { useWakeAt } from "@/components/moments/stage/moments";
import { StageBackdrop } from "@/design/components";
import { WideCard } from "@/design/identity/card";
import { puzzleName } from "@/lib/duel/catalogue";
import { serverNow } from "@/lib/duel/clock";
import { TAPE_MS } from "@/lib/duel/momentTimings";
import type { PuzzleType } from "@/lib/duel/types";
import type { RatedMatch, RatedPlayer } from "@/lib/rated/backend";
import { ratedSeat } from "@/lib/rated/momentSeat";
import { better, ratingOf, recordText, winRate, type Tape, type TapeMark } from "@/lib/rated/tape";
import { useTape } from "@/lib/rated/tapeApi";
import { PLACEMENT_MATCHES, ratingText } from "@/lib/rated/tierDisplay";

import { tintOf } from "./MatchFound";

/** Won, lost or drawn: the green tick, the red cross, a dash. */
function Mark({ r }: { r: TapeMark }) {
  return (
    <span className="tt-mark" data-result={r}>
      <svg viewBox="0 0 12 12" aria-hidden="true">
        <path d={r === "win" ? "M2.8 6.3 5 8.5 9.3 3.8" : r === "loss" ? "M3.5 3.5 8.5 8.5M8.5 3.5 3.5 8.5" : "M3 6H9"} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span className="sr-only">{r === "win" ? "Won" : r === "loss" ? "Lost" : "Drew"}</span>
    </span>
  );
}
const Marks = ({ list }: { list: readonly TapeMark[] }) => <span className="tt-marks">{list.map((r, i) => <Mark key={i} r={r} />)}</span>;

interface Line {
  label: string;
  me: ReactNode;
  them: ReactNode;
  wins?: "me" | "them" | null;
  tier?: { me?: string | undefined; them?: string | undefined };
}

const gameName = (type: string) => puzzleName(type as PuzzleType);

function linesOf(match: RatedMatch | null, tape: Tape | null): Line[] {
  const rank = (p: RatedPlayer | undefined) => p?.rank ?? null;
  const [a, b] = [rank(match?.me), rank(match?.them)];
  const rate = [winRate(tape?.me.record ?? null), winRate(tape?.them.record ?? null)] as const;
  const best = (s: Tape["me"] | undefined) => (s?.best ? `${gameName(s.best.type)} ${s.best.score}` : "–");
  const last = (s: Tape["me"] | undefined) => (s?.last.length ? <Marks list={s.last} /> : "–");
  const tier = (p: RatedPlayer | undefined, mine: boolean) => p?.rank?.label ?? (match ? (mine && match.placement ? `Placement ${match.placement} of ${PLACEMENT_MATCHES}` : "Unranked") : "–");
  return [
    { label: "Joulz Rating", me: a ? ratingText(a.rating) : "–", them: b ? ratingText(b.rating) : "–", wins: better(ratingOf(a), ratingOf(b)) },
    { label: "Tier", me: tier(match?.me, true), them: tier(match?.them, false), tier: { me: a?.tier, them: b?.tier } },
    { label: tape && !tape.season ? "Record" : "Season record", me: recordText(tape?.me.record ?? null), them: recordText(tape?.them.record ?? null) },
    { label: "Win rate", me: rate[0] === null ? "–" : `${rate[0]}%`, them: rate[1] === null ? "–" : `${rate[1]}%`, wins: better(rate[0], rate[1]) },
    { label: "Best game", me: best(tape?.me), them: best(tape?.them), wins: better(tape?.me.best?.score ?? null, tape?.them.best?.score ?? null) },
    { label: "Last five", me: last(tape?.me), them: last(tape?.them) },
  ];
}

export interface TapeProps {
  match: RatedMatch | null;
  tape: Tape | null;
  startedAt: number;
  games: number;
  type: PuzzleType | undefined;
  /** A still picture of the count (checks and screenshots). */
  held?: number;
}

export function TaleOfTheTape({ match, tape, startedAt, games, type, held }: TapeProps) {
  const ends = startedAt + TAPE_MS;
  const left = held ?? Math.max(1, Math.min(TAPE_MS / 1000, Math.ceil((ends - serverNow()) / 1000)));
  useWakeAt(held === undefined ? [1, 2, 3].map((s) => ends - s * 1000) : []);
  const lines = useMemo(() => linesOf(match, tape), [match, tape]);
  const seats = useMemo(() => (match ? [ratedSeat(1, match.me), ratedSeat(2, match.them)] : []), [match]);
  const [cardW] = useState(() => (Math.min(typeof window === "undefined" ? 375 : window.innerWidth, 480) - 42) / 2);
  const met = tape?.met ?? null;
  const recorded = match?.source.kind === "recorded" ? match.source.label : null;
  return (
    <div className="tt game-screen" data-rated-screen="tape" data-tape={tape ? "ready" : "waiting"} role="status" aria-label={`Tale of the tape.${match ? ` You and ${match.them.username}.` : ""}`}>
      <StageBackdrop mode="versus" {...(match ? { a: tintOf(match.me), b: tintOf(match.them) } : {})} />
      <div className="tt-stage">
        <p className="tt-head" data-one-line="" role="heading" aria-level={1}>Tale of the tape</p>
        <div className="tt-cards">
          {seats.map((s) => (
            <div key={s.slot} className="tt-card" data-side={s.slot === 1 ? "me" : "them"}>
              <WideCard player={s.card} width={cardW} />
            </div>
          ))}
        </div>
        <dl className="tt-lines">
          {lines.map((l) => (
            <div key={l.label} className="tt-line" data-tape-line={l.label}>
              <dd data-side="me" data-dim={l.wins === "them" ? "" : undefined} data-tier={l.tier?.me}>{typeof l.me === "string" ? <FitText>{l.me}</FitText> : l.me}</dd>
              <dt>{l.label}</dt>
              <dd data-side="them" data-dim={l.wins === "me" ? "" : undefined} data-tier={l.tier?.them}>{typeof l.them === "string" ? <FitText>{l.them}</FitText> : l.them}</dd>
            </div>
          ))}
        </dl>
        <div className="tt-met" data-head-to-head={met ? `${met.wins}-${met.losses}` : ""}>
          {recorded ? (
            <p data-recorded>{recorded}</p>
          ) : met && met.latest.length ? (
            <>
              <Marks list={met.latest} />
              <div>
                <span>Head-to-head</span>
                <strong><b>{met.wins}</b>–{met.losses}</strong>
              </div>
            </>
          ) : met ? (
            <p>Your first meeting</p>
          ) : (
            <p>Head-to-head</p>
          )}
        </div>
        <div className="tt-foot">
          <div className="tt-game">
            {type ? (
              <span className="tt-tile" style={{ "--tt-cat": colourOf(type) } as CSSProperties}>
                <GameArt type={type} size={40} />
              </span>
            ) : null}
            <div>
              <span>{`Game 1 of ${games}`}</span>
              {type ? <b><FitText>{gameName(type)}</FitText></b> : null}
            </div>
          </div>
          <div className="tt-count">
            <span>Starts in</span>
            <strong data-tape-count>{left}</strong>
          </div>
        </div>
      </div>
      <i className="tt-flash" aria-hidden="true" />
    </div>
  );
}

/** In the room: the cards and figures asked for as both players came in (or now, on a page that has only just opened). */
export function RoomTape({ matchId, ...rest }: { matchId: string | null } & Omit<TapeProps, "match" | "tape">) {
  const { match, tape } = useTape(matchId);
  return <TaleOfTheTape match={match} tape={tape} {...rest} />;
}
