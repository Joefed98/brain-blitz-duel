import { useMemo, useSyncExternalStore } from "react";

import { useLook } from "@/lib/live/look/useLook";
import { readLiveSeats, subscribeLiveSeats } from "@/lib/live/liveSeats";
import { seatsToLookAt, noteFor } from "@/lib/live/look/page";
import type { LiveStandingPlayer } from "@/lib/live/liveStandings";
import type { GameLook } from "@/lib/arcade/skins/look";
import type { PlayerLook } from "@/lib/duel/playerLook";
import type { PuzzleData } from "@/lib/duel/types";
import { WatchView } from "./WatchView";

const NONE = () => null;

/** Watching for a player of the room whose own round is in (the room's live standings stay under it). */
export function RoomWatch({
  roomId,
  round,
  rounds,
  puzzle,
  arcade,
  game,
  startMs,
  endMs,
  players,
  mySlot,
  myScore,
  seat,
  looks,
  gameLooks,
  onSeat,
  onBack,
}: {
  roomId: string;
  round: number;
  rounds: number;
  puzzle: PuzzleData;
  arcade: boolean;
  game: string;
  startMs: number;
  endMs: number;
  players: readonly LiveStandingPlayer[];
  mySlot: number;
  myScore: number | null;
  seat: number;
  looks: ReadonlyMap<number, PlayerLook>;
  gameLooks: Readonly<Record<string, GameLook>> | undefined;
  onSeat: (seat: number) => void;
  onBack: () => void;
}) {
  const live = useSyncExternalStore(subscribeLiveSeats, readLiveSeats, NONE);
  const scores = useMemo(() => new Map((live?.readings ?? []).flatMap((r) => (r.sc === undefined ? [] : [[Number(r.key), r.sc] as const]))), [live]);
  const people = players.filter((p) => p.status !== "left").map((p) => ({ slot: p.player_slot, name: p.display_name?.trim() || "Player", character: p.character_id ?? null, finished: p.submitted_round === round }));
  const input = useMemo(() => ({ roomId, round, puzzle, arcade }), [roomId, round, puzzle, arcade]);
  const feed = useLook(input, seatsToLookAt(people, mySlot, seat), async (seats, fresh) => {
    const { lookOnFn } = await import("@/lib/live/look/look.functions");
    return lookOnFn({ data: { roomId, seats, fresh } });
  });
  return (
    <WatchView
      feed={feed}
      puzzle={puzzle}
      game={game}
      round={round}
      rounds={rounds}
      startMs={startMs}
      endMs={endMs}
      players={people}
      mySlot={mySlot}
      myScore={myScore}
      scores={scores}
      seat={seat}
      looks={looks}
      gameLooks={gameLooks}
      onSeat={onSeat}
      onBack={onBack}
      note={noteFor(feed?.answer ?? "ok")}
    />
  );
}
