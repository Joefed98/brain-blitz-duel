/**
 * The Ranked roster (2 Jan 2027; Joe's signed "Roster A with the Puzzles | Arcade switch", gallery 2 round 2;
 * docs/rated/README.md "A rating for every game"): the side's rating, then every game the player has played in Ranked,
 * strongest first, each with its own rating, tier and record. Nothing to sort by, no best scores. Everything drawn is
 * the server's answer (src/lib/rated/gameRatings.ts); a tier is the rating's own, as the ladder reads it.
 */
import { useState, type CSSProperties } from "react";

import { FitText } from "@/components/app/FitText";
import { RankEmblem, UnplacedEmblem } from "@/components/rated/RatedParts";
import { MyMiniCard } from "@/components/identity/MyMiniCard";
import { useGuestLook } from "@/components/nav/AvatarButton";
import { colourOf } from "@/components/story/StoryParts";
import { EmptyState, Segmented, SkeletonPage } from "@/design/components";
import { puzzleName } from "@/lib/duel/catalogue";
import type { PuzzleType } from "@/lib/duel/types";
import { rosterSince, type RankedRoster as Roster, type RosterAnswer, type RosterGame } from "@/lib/rated/gameRatings";
import { divisionBar, ratingText, tierColour, type RankView } from "@/lib/rated/tierDisplay";
import { tierFor } from "@/lib/rated/tiers";

import { GameArt } from "./CareerParts";

export interface RankedRosterProps {
  answer: RosterAnswer | null;
  /** The avatar: back to You. */
  onYou: () => void;
  onRetry: () => void;
}

type Pool = "puzzles" | "arcade";
const POOLS: { value: Pool; label: string; data: Record<`data-${string}`, string> }[] = [
  { value: "puzzles", label: "Puzzles", data: { "data-roster-pool": "puzzles" } },
  { value: "arcade", label: "Arcade", data: { "data-roster-pool": "arcade" } },
];

const viewOf = (rating: number): RankView => ({ ...tierFor(rating), rating });

export function RankedRoster({ answer, onYou, onRetry }: RankedRosterProps) {
  const [pool, setPool] = useState<Pool>("puzzles");
  if (!answer) return <SkeletonPage label="Loading your ranked roster" rows={7} />;
  const roster = answer.ok ? answer.roster : null;
  return (
    <div className="rr-page" data-ranked-roster={roster ? (roster.placement ? "placing" : "placed") : "none"}>
      <Head season={roster?.season ?? null} onYou={onYou} />
      {!roster ? (
        <EmptyState
          layout="card"
          tone="alert"
          title="Couldn’t load it"
          body={!answer.ok && answer.reason === "busy" ? "That’s a lot of looks at once. Try again in a minute." : "Your ranked roster didn’t load. Try again."}
          action={{ label: "Try again", onClick: onRetry }}
        />
      ) : (
        <>
          <Segmented options={POOLS} value={pool} onChange={setPool} label="Ranked roster" className="rr-seg" />
          <PoolCard rating={roster[pool].rating} placement={roster.placement} />
          <Games roster={roster} pool={pool} />
        </>
      )}
    </div>
  );
}

function Head({ season, onYou }: { season: string | null; onYou: () => void }) {
  const { look, name } = useGuestLook();
  return (
    <header className="rr-head">
      <button type="button" className="rr-you press" onClick={onYou} aria-label="Back to You" data-roster-you>
        <MyMiniCard guestLook={look} guestName={name || "You"} size={40} />
      </button>
      <FitText as="h1" className="rr-title">Ranked roster</FitText>
      {season ? <span className="rr-season" data-roster-season>{season}</span> : null}
    </header>
  );
}

function Bar({ fraction }: { fraction: number }) {
  return (
    <span className="rr-bar" aria-hidden="true">
      <i style={{ width: `${Math.max(4, Math.round(fraction * 100))}%` }} />
    </span>
  );
}

/** The side's own rating and the way to its next division; sealed in placement, quiet before its first match. */
function PoolCard({ rating, placement }: { rating: number | null; placement: string | null }) {
  if (rating === null)
    return (
      <div className="rr-hero jz-lit" data-roster-hero={placement ? "placing" : "unplayed"}>
        <UnplacedEmblem size={34} />
        <span className="rr-hero-main">
          <span className="rr-hero-word">{placement ?? "Not rated yet"}</span>
          <span className="rr-hero-note">{placement ? "Your ratings show once you’re placed" : "Play one in Ranked to start it"}</span>
        </span>
      </div>
    );
  const rank = viewOf(rating);
  const bar = divisionBar(rank);
  return (
    <div className="rr-hero jz-lit" data-roster-hero="rated" style={{ "--c": tierColour(rank.tier) } as CSSProperties}>
      <RankEmblem rank={rank} size={34} />
      <span className="rr-hero-main">
        <span className="rr-hero-line">
          <span className="rr-hero-rating">{ratingText(rating)}</span>
          <span className="rr-tier rr-hero-tier">{rank.label}</span>
          <FitText className="rr-hero-next">{bar.next}</FitText>
        </span>
        <Bar fraction={bar.fraction} />
      </span>
    </div>
  );
}

function Games({ roster, pool }: { roster: Roster; pool: Pool }) {
  const side = roster[pool];
  return (
    <>
      {side.played.length ? (
        <ol className="rr-list" aria-label={roster.placement ? "Your ranked games" : "Your ranked games, strongest first"} data-roster-games={side.played.length}>
          {side.played.map((g) => (
            <GameRow key={g.type} game={g} />
          ))}
        </ol>
      ) : (
        <div className="rr-empty jz-lit" data-roster-empty>
          <p className="rr-empty-title">{roster.sinceMs === null ? "Every game gets its own rating" : `Every game gets its own rating from ${rosterSince(roster.sinceMs)}`}</p>
          <p className="rr-empty-note">Play a ranked match and its games show here, strongest first. Earlier matches don’t count.</p>
        </div>
      )}
      {side.rest.length ? (
        <section aria-label="Not rated yet" className="rr-rest">
          <h2 className="rr-rest-title">Not rated yet</h2>
          <ul className="rr-list" data-roster-rest={side.rest.length}>
            {side.rest.map((type) => (
              <li key={type} className="rr-row" data-roster-unrated={type}>
                <Tile type={type} />
                <FitText className="rr-name">{puzzleName(type as PuzzleType)}</FitText>
                <span className="rr-rating rr-none" aria-hidden="true">–</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </>
  );
}

const Tile = ({ type }: { type: string }) => (
  <span className="rr-tile" style={{ "--cat": colourOf(type) } as CSSProperties}>
    <GameArt type={type} />
  </span>
);

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

function GameRow({ game }: { game: RosterGame }) {
  const rank = game.rating === null ? null : viewOf(game.rating);
  const record = `${game.wins}–${game.losses}`;
  const spoken = [count(game.wins, "win", "wins"), count(game.losses, "loss", "losses"), ...(game.draws ? [count(game.draws, "draw", "draws")] : [])].join(", ");
  return (
    <li className="rr-row" data-roster-game={game.type} data-rating={game.rating ?? undefined} style={rank ? ({ "--c": tierColour(rank.tier) } as CSSProperties) : undefined}>
      <Tile type={game.type} />
      <span className="rr-mid">
        <FitText className="rr-name">{puzzleName(game.type as PuzzleType)}</FitText>
        <span className="rr-line">
          {rank ? (
            <>
              <RankEmblem rank={rank} size={14} />
              <span className="rr-tier">{rank.label}</span>
            </>
          ) : null}
          <span className="rr-record" role="img" aria-label={spoken}>{rank ? `· ${record}` : record}</span>
        </span>
        {rank ? <Bar fraction={divisionBar(rank).fraction} /> : null}
      </span>
      {game.rating === null ? <span className="rr-rating rr-none" aria-label="Rating hidden until you’re placed" role="img">–</span> : <span className="rr-rating">{ratingText(game.rating)}</span>}
    </li>
  );
}
