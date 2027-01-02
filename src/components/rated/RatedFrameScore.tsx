/**
 * The live rated header score (wave 3, session W3c; mockups 05 and 06): both scores in the existing game header's
 * score block, "You" over the opponent, each beside their avatar. It takes FrameScore's place in GameLayout's `score`
 * slot and uses the same `.game-frame-score` box, so no game's layout changes (the header stays 60 px; the two rows
 * fit where the label and value sat).
 *
 * The hidden finish: for the final 20 % of each game's time the opponent's score shows "?" (W3b's
 * opponentScoreHidden, exactly at 20 % left; the server's ratedOpponentScoreFn hides it as well), yours stays; the
 * game's result reveals it. `RatedRoomScore` is the room route's wrapper: W3b's opponent score once a second, your
 * score from your stored result or, in an arcade game, the run's own running score.
 */
import { FitText } from "@/components/app/FitText";
import { useEffect, useRef, useState } from "react";

import { AnimatedScore } from "@/components/duel/AnimatedScore";
import type { CardLook } from "@/design/identity";
import { PlayerDisc } from "@/design/identity/card";
import { usePageHidden } from "@/lib/battery";
import { backendNow } from "@/lib/rated/ratedApi";
import { readLiveScore, wantLiveScore } from "@/lib/rated/liveScore";
import { tickerRival } from "@/lib/live/ticker/store";
import type { RatedMatch } from "@/lib/rated/backend";
import { opponentScoreHidden } from "@/lib/rated/rules";


export function RatedFrameScore({
  me,
  them,
  myScore,
  theirScore,
  leftMs,
  limitMs,
  serverHidden = false,
  extra,
}: {
  me: { look: CardLook };
  them: { name: string; look: CardLook };
  myScore: number | null;
  theirScore: number | null;
  /** The game's time left and its whole length (the timer ring's own figures). */
  leftMs: number;
  limitMs: number;
  /** The server already hides it (ratedOpponentScoreFn's `hidden`). */
  serverHidden?: boolean;
  /** Drawn over the block's corner (a room's unread-chat dot); takes no space. */
  extra?: React.ReactNode;
}) {
  const hidden = serverHidden || opponentScoreHidden(Math.max(0, limitMs - leftMs), limitMs);
  return (
    <div data-frame-score data-rated-score={hidden ? "hidden" : "live"} className="game-frame-score rt-frame-score">
      <span className="rt-frame-row" data-score-row="me">
        <PlayerDisc player={{ kind: "card", name: "You", look: me.look }} size={20} />
        <FitText className="rt-frame-who jz-name">You</FitText>
        {myScore === null ? (
          <span className="rt-frame-value rt-frame-mine">–</span>
        ) : (
          <AnimatedScore value={myScore} className="rt-frame-value rt-frame-mine" />
        )}
      </span>
      <span className="rt-frame-row" data-score-row="them">
        <PlayerDisc player={{ kind: "card", name: them.name, look: them.look }} size={20} />
        {/* Never "…" (Joe's rule, 4 Dec 2026): a 16-letter name shrinks to 10 px, then takes two lines. */}
        <FitText className="rt-frame-who jz-name">{them.name}</FitText>
        {hidden ? (
          <span className="rt-frame-value rt-frame-hidden" aria-label={`${them.name}’s score is hidden`} data-hidden-score>
            ?
          </span>
        ) : theirScore === null ? (
          <span className="rt-frame-value">–</span>
        ) : (
          <AnimatedScore value={theirScore} className="rt-frame-value" />
        )}
      </span>
      {extra}
    </div>
  );
}

export interface RoomScoreProps {
  matchId: string;
  round: number;
  /** Your stored score for this game once the server has graded it, else null. */
  storedScore: number | null;
  leftMs: number;
  limitMs: number;
  /** The game is being played (the puzzle phase). */
  active: boolean;
  extra?: React.ReactNode;
}

/** The match last read, so the next game's header opens with its players. */
let known: RatedMatch | null = null;

/** W3b's opponent score and your own, for the room's current game: the header's figures, whichever header draws them. */
export function useRoomScores({ matchId, round, storedScore, leftMs, limitMs, active }: Omit<RoomScoreProps, "extra">) {
  const [match, setMatch] = useState<RatedMatch | null>(known?.id === matchId ? known : null);
  const [theirs, setTheirs] = useState<{ round: number; score: number | null; hidden: boolean } | null>(null);
  const [live, setLive] = useState<number | null>(null);
  const sent = useRef<number | null>(null);
  const hidden = usePageHidden();

  useEffect(() => {
    let on = true;
    void backendNow().then(async (b) => {
      const m = b ? await b.match(matchId).catch(() => null) : null;
      if (m) known = m;
      if (on) setMatch(m);
    });
    return () => {
      on = false;
    };
  }, [matchId]);

  // The arcade run's own running score, published by its stage while this header asks.
  useEffect(() => {
    if (!active) return;
    const release = wantLiveScore();
    const id = setInterval(() => setLive(readLiveScore()), 1000);
    return () => {
      clearInterval(id);
      release();
      setLive(null);
    };
  }, [active, round]);

  // W3b's opponent score about once a second, and our own live score to a live opponent (display only).
  // Not while the app is hidden, as the heartbeat: asking counts as being there, and a hidden app's player isn't.
  useEffect(() => {
    if (hidden) return;
    let on = true;
    const tick = async () => {
      const b = await backendNow();
      if (!b || !on) return;
      const o = await b.opponentScore(matchId).catch(() => null);
      if (on && o) setTheirs({ round: o.round, score: o.score, hidden: o.hidden });
      // A recorded run sends no live packets: the event ticker hears it from this answer, already hidden when the rules hide it.
      if (on && o && match?.source.kind === "recorded") tickerRival(o);
      const mine = readLiveScore();
      if (active && match?.source.kind === "live" && mine !== null && mine !== sent.current) {
        sent.current = mine;
        void b.progress(matchId, round, mine);
      }
    };
    void tick();
    const id = setInterval(() => void tick(), 1000);
    return () => {
      on = false;
      clearInterval(id);
    };
  }, [matchId, round, active, match?.source.kind, hidden]);

  const sameRound = theirs?.round === round;
  const serverHidden = sameRound ? (theirs?.hidden ?? false) : false;
  return {
    match,
    mine: storedScore ?? live,
    theirs: sameRound ? (theirs?.score ?? null) : null,
    serverHidden,
    hidden: serverHidden || opponentScoreHidden(Math.max(0, limitMs - leftMs), limitMs),
  };
}

/** The room route's rated header on a computer; a phone's is the duel score bar (DuelScoreBar.tsx). */
export function RatedRoomScore({ extra, ...room }: RoomScoreProps) {
  const { match, mine, theirs, serverHidden } = useRoomScores(room);
  const { leftMs, limitMs } = room;
  return (
    <RatedFrameScore
      me={{ look: match?.me.look ?? { cardArt: null, frame: null, nameColour: null, avatar: null } }}
      them={{ name: match?.them.username ?? "Opponent", look: match?.them.look ?? { cardArt: null, frame: null, nameColour: null, avatar: null } }}
      myScore={mine}
      theirScore={theirs}
      serverHidden={serverHidden}
      leftMs={leftMs}
      limitMs={limitMs}
      extra={extra}
    />
  );
}
