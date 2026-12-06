import { useEffect, useMemo, useState } from "react";

import { ShareResultButton } from "@/components/share/ShareResultButton";
import { Dots } from "@/components/duel/Dots";
import { APP_NAME } from "@/lib/brand";
import { challengeLink, challengeShareLines } from "@/lib/duel/challenge";
import { challengeFromRoom, challengeStatus } from "@/lib/duel/challengeApi";
import { noteMyChallenge } from "@/lib/duel/challengeRecord";
import type { StoredPuzzleType } from "@/lib/duel/types";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { bragLine } from "@/lib/share/brag";
import type { ShareCard } from "@/lib/share/cards";
import { shortLink, type SharePlayer } from "@/lib/share/cards/frame";
import type { RoomShareTop } from "@/lib/share/roomShare";
import type { PuzzleType } from "@/lib/duel/types";
import { APP_URL } from "@/config/appUrl";
import { sendShareEvent, type ShareRecorder } from "@/lib/share/shareRef";
import { Button, Icon } from "@/design/components";


/** Whether friend challenges are available (the migration applied); null until the server answers. */
export function useChallengeStatus(): boolean | null {
  const [available, setAvailable] = useState<boolean | null>(null);
  useEffect(() => {
    let live = true;
    void challengeStatus().then(
      (yes) => live && setAvailable(yes),
      () => live && setAvailable(false),
    );
    return () => {
      live = false;
    };
  }, []);
  return available;
}

/** Whether friend challenges are available; false while unknown. */
export function useChallengesAvailable(): boolean {
  return useChallengeStatus() === true;
}

/**
 * A challenge's share card (stage 8 PR 6): after beating someone on the board, the card after playing a challenge
 * ("Beat Sam by 5 · Your turn, Sam."); else the challenge card ("I scored 612 in a 6-round challenge. Can you beat
 * me?"), one game's tile and score for a challenge of one round.
 */
export function challengeCard(input: {
  link: string;
  kind: "invite" | "result";
  total: number;
  rounds: number;
  place: number | null;
  games: readonly string[];
  top: readonly RoomShareTop[];
  player: SharePlayer | null;
}): ShareCard {
  const short = shortLink(input.link);
  const single = input.rounds === 1 && input.games[0] ? gameDisplayName(input.games[0] as PuzzleType) : null;
  const below = input.kind === "result" && input.place ? input.top.find((t) => t.place > input.place! && t.total < input.total) : undefined;
  if (below)
    return {
      kind: "back",
      brag: bragLine({ beat: { name: below.name, by: input.total - below.total, challenger: true } }),
      player: input.player,
      them: below.name,
      mine: input.total,
      theirs: below.total,
      on: single ? `on ${single}` : `in a ${input.rounds}-round challenge`,
      games: [...input.games],
      foot: `Your turn, ${below.name} · ${short}`,
    };
  return {
    kind: "challenge",
    brag: bragLine({ game: single ? { game: single, score: input.total } : null, fallback: `${input.total} in a ${input.rounds}-round challenge` }),
    player: input.player,
    gameName: single,
    games: [...input.games],
    score: input.total,
    detail: single ? "out of 200" : `${input.rounds} rounds`,
    foot: `Tap to play · ${short}`,
  };
}

/**
 * A challenge's Share (shareResult): the challenge's own link with the result or invite line, and on
 * the final screen the results card. `label` names the button ("Share", "Challenge someone else").
 */
export function ChallengeShareButton({
  code,
  kind,
  total,
  rounds,
  place = null,
  players = 1,
  top = [],
  games = [],
  player = null,
  label = "Share",
  fitLabel = false,
  className,
  record = sendShareEvent,
}: {
  code: string;
  kind: "invite" | "result";
  total: number;
  rounds: number;
  place?: number | null;
  players?: number;
  top?: RoomShareTop[];
  games?: StoredPuzzleType[];
  /** The sharer's player card (null: none drawn). */
  player?: SharePlayer | null;
  label?: string;
  /** ShareResultButton's `fitLabel`: a label with a player's name, shrunk to fit, never "…". */
  fitLabel?: boolean;
  className?: string;
  record?: ShareRecorder;
}) {
  const link = challengeLink(APP_URL, code);
  const card = useMemo(
    () => challengeCard({ link, kind, total, rounds, place, games, top, player }),
    [link, kind, total, rounds, place, games, top, player],
  );
  return (
    <ShareResultButton
      className={className}
      label={label}
      fitLabel={fitLabel}
      input={{
        title: `${APP_NAME} challenge`,
        lines: challengeShareLines({ kind, total, rounds, place, players }),
        link,
      }}
      card={card}
      cardName={code}
      onTap={(method) => {
        noteMyChallenge(code);
        // Beta: every Share tap with its source (share_events; a result share carries its place).
        record({
          event: "share_tap",
          source: "challenge",
          challengeCode: code,
          place: kind === "result" ? place : null,
          players: kind === "result" ? players : null,
          rounds,
          method,
        });
      }}
    />
  );
}

/**
 * A finished room's "Challenge a friend" (the podium and the two-player final screen): the first tap
 * makes (or finds) the challenge for this game, with every player of the room on it, then the button
 * becomes the challenge's Share, so the share sheet opens straight from the second tap (iOS needs a
 * tap for it). Hidden until challenges are available.
 */
export function RoomChallengeButton({
  duelId,
  total,
  rounds,
}: {
  duelId: string;
  total: number;
  rounds: number;
}) {
  const available = useChallengesAvailable();
  const [state, setState] = useState<
    { kind: "idle" | "busy" } | { kind: "ready"; code: string } | { kind: "error"; message: string }
  >({ kind: "idle" });
  if (!available) return null;
  if (state.kind === "ready")
    return (
      <div data-room-challenge="ready" className="flex">
        <ChallengeShareButton
          code={state.code}
          kind="invite"
          total={total}
          rounds={rounds}
          label="Send the challenge"
        />
      </div>
    );
  return (
    <div className="flex flex-col gap-1">
      <Button
        variant="secondary"
        block
        data-room-challenge={state.kind}
        disabled={state.kind === "busy"}
        onClick={() => {
          setState({ kind: "busy" });
          void challengeFromRoom(duelId).then(
            (made) => {
              if (!made.ok) {
                return setState({ kind: "error", message: made.message });
              }
              noteMyChallenge(made.code);
              setState({ kind: "ready", code: made.code });
            },
            () => setState({ kind: "error", message: "Can’t reach us. Try again." }),
          );
        }}
      >
        {state.kind === "busy" ? (
          <Dots className="bg-primary" />
        ) : (
          <>
            <Icon name="challenge" size={18} className="shrink-0" /> Challenge a friend
          </>
        )}
      </Button>
      {state.kind === "error" ? (
        <p role="alert" className="text-center text-xs text-warn">
          {state.message}
        </p>
      ) : null}
    </div>
  );
}
