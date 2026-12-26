/**
 * The match found page's two sides (the signed face-off, 26 Nov and 24 Dec 2026): their card, VS, yours. VsScreen draws it
 * with both players; the radar search (SearchRadar.tsx) stands on the same page while it waits, with your card in its
 * place, their side empty and its own words in the title, the middle and under your card, so nothing moves on "found".
 */
import type { ReactNode } from "react";

import { LiveTag } from "@/design/components";
import { PlayerCard } from "@/design/identity";
import type { RatedMatch, RatedPlayer } from "@/lib/rated/backend";
import { bestOfLabel, headToHeadLine, pickLabel } from "@/lib/rated/rules";
import { PLACEMENT_MATCHES } from "@/lib/rated/tierDisplay";

import { stakesText } from "./RatedMatchHeader";
import { RankEmblem, UnplacedEmblem } from "./RatedParts";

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

/** The search's own words on the page. */
export interface VsWaiting {
  title: ReactNode;
  hub: ReactNode;
  foot: ReactNode;
}

export function VsFace({ me, match, screen, waiting }: { me: RatedPlayer; match: RatedMatch | null; screen?: "vs"; waiting?: VsWaiting }) {
  // W3b's own label from the run's real time ("Recorded run · 2 h ago", recordedAgeLabel).
  const recorded = match?.source.kind === "recorded" ? match.source.label : null;
  const record = match ? headToHeadLine(match.headToHead, match.them.username) : null;
  return (
    <div
      className="rt-screen rt-vs"
      data-rated-screen={screen}
      data-source={match?.source.kind}
      style={{ ...(match ? vsTint(match.them, "--vs-them") : null), ...vsTint(me, "--vs-me") }}
    >
      <div className="rt-vs-top">
        <span className="rt-vs-kind">Rated match</span>
        {!match ? (
          <span className="rt-vs-tag-space" aria-hidden="true" />
        ) : recorded ? (
          <span className="rt-recorded" data-vs-tag="recorded">
            {recorded}
          </span>
        ) : (
          <span data-vs-tag="live">
            <LiveTag />
          </span>
        )}
        <div className="rt-vs-title">
          {waiting?.title}
          {match ? (
            <div className="rt-vs-found">
              <h1>Match found</h1>
              <p data-match-facts>{[pickLabel(match.pick), bestOfLabel(match.bestOf)].concat(match.placement ? [`Placement ${match.placement} of ${PLACEMENT_MATCHES}`] : []).join(", ")}</p>
            </div>
          ) : null}
        </div>
      </div>
      {match ? <VsSide player={match.them} side="them" /> : <div className="rt-vs-side rt-vs-them" data-vs-empty aria-hidden="true"><div className="rt-vs-label" /><div className="rt-vs-card" /></div>}
      <div className="rt-vs-rail" aria-hidden={waiting ? undefined : true}>
        <span className="rt-vs-line" />
        <span className="rt-vs-mark" data-one-line aria-hidden="true">
          VS
        </span>
        <span className="rt-vs-line" />
        {waiting?.hub}
      </div>
      <VsSide player={me} side="me" foot={waiting?.foot} under={<StakesChips stakes={match?.stakes ?? null} keep={!!waiting} />} />
      <div className="rt-vs-foot">
        {record || waiting ? (
          <p className="rt-vs-record" data-head-to-head={record ? true : undefined} data-one-line>
            {record}
          </p>
        ) : null}
        <p className="rt-vs-next">{match ? "Round 1 is up next" : null}</p>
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
 * the line they replace (the server's stakes; none in placement). `keep` holds their room while there are none.
 */
function StakesChips({ stakes, keep }: { stakes: RatedMatch["stakes"]; keep: boolean }) {
  if (!stakes) return keep ? <span className="rt-vs-stakes" aria-hidden="true"><span className="jz-show-chip rt-vs-chip-space">0</span></span> : null;
  return (
    <span className="rt-vs-stakes" data-stakes-line aria-label={`Ranked. ${stakesText(stakes)}`}>
      <span className="jz-show-chip" data-win>+{stakes.win} win</span>
      <span className="jz-show-chip" data-loss>−{Math.abs(stakes.loss)} loss</span>
    </span>
  );
}

function VsSide({ player, side, under, foot }: { player: RatedPlayer; side: "me" | "them"; under?: ReactNode; foot?: ReactNode }) {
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
        {foot}
      </div>
      {under ? <div className="rt-vs-under">{under}</div> : null}
    </div>
  );
}
