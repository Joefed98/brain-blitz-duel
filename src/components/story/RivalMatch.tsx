/**
 * Before a match against a rival (30 Dec 2026; docs/rated/story.md): both player cards, yours first, the record between,
 * and who owns which game. It stands where Prepare to Duel does, for exactly as long, on the room's own clock.
 */
import { useEffect, useState } from "react";

import { GameArt } from "@/components/career/CareerParts";
import { FitText } from "@/components/app/FitText";
import { RankEmblem } from "@/components/rated/RatedParts";
import { RatedCard } from "@/components/rated/VsFace";
import { LiveTag } from "@/design/components";
import type { RatedMatch, RatedPlayer } from "@/lib/rated/backend";
import { backendNow, useRatedPlayOpen } from "@/lib/rated/ratedApi";
import { bestOfLabel, pickLabel } from "@/lib/rated/rules";
import { gameName, gapText, type RivalRecord } from "@/lib/rated/story";
import { useMatchStory } from "@/lib/rated/storyApi";

import { LastRow, Score, StoryPage } from "./StoryParts";

function Side({ player, side }: { player: RatedPlayer; side: "me" | "them" }) {
  return (
    <div className="sy-vs-side" data-side={side}>
      <div className="sy-vs-label">
        <b>{side === "me" ? "You" : "Your rival"}</b>
        {player.rank ? (
          <span>
            <RankEmblem rank={player.rank} size={28} />
            {player.rank.label}
          </span>
        ) : null}
      </div>
      <RatedCard player={player} label={side === "me" ? "Your card" : `${player.username}’s card`} />
    </div>
  );
}

export function RivalMatch({ match, record }: { match: RatedMatch; record: RivalRecord }) {
  const mine = record.mine[0];
  const theirs = record.theirs[0];
  const own = (who: string, type: string) => (
    <div>
      <GameArt type={type} size={36} />
      <span>
        {who} own
        <b>
          <FitText>{gameName(type)}</FitText>
        </b>
      </span>
    </div>
  );
  return (
    <StoryPage tier={match.me.rank?.tier ?? null} at="14% 27%" at2="98% 58%" second={match.them.rank?.tier ?? null} name="rival-match" className="sy-vs">
      <div className="sy-vs-top">
        <span>Ranked match</span>
        <LiveTag />
      </div>
      <h1>Rival match</h1>
      <p>{`${pickLabel(match.pick)}, ${bestOfLabel(match.bestOf)}`}</p>
      <Side player={match.me} side="me" />
      <div className="sy-vs-rail">
        <i />
        <Score wins={record.wins} losses={record.losses} />
        <i />
      </div>
      <Side player={match.them} side="them" />
      {match.stakes ? (
        <span className="sy-vs-stakes">
          <span className="jz-show-chip" data-win>+{match.stakes.win} win</span>
          <span className="jz-show-chip" data-loss>−{Math.abs(match.stakes.loss)} loss</span>
        </span>
      ) : null}
      <h2>{gapText(record)}</h2>
      <div className="sy-card jz-lit">
        <LastRow latest={record.latest} />
        {mine || theirs ? (
          <div className="sy-vs-owns">
            {mine ? own("You", mine.type) : null}
            {theirs ? own("They", theirs.type) : null}
          </div>
        ) : null}
      </div>
    </StoryPage>
  );
}

/** What the page needs, asked for as the room opens; null unless this is a live 1v1 against a rival. */
export function useRivalMatch(matchId: string | null): { match: RatedMatch; record: RivalRecord } | null {
  const open = useRatedPlayOpen();
  const story = useMatchStory(open ? matchId : null);
  const [match, setMatch] = useState<RatedMatch | null>(null);
  const record = story?.rival ?? null;
  useEffect(() => {
    if (!record || !matchId) return;
    let live = true;
    void backendNow()
      .then((b) => (b ? b.match(matchId) : null))
      .then((m) => live && setMatch(m && m.source.kind !== "recorded" ? m : null))
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [record, matchId]);
  return record && match ? { match, record } : null;
}
