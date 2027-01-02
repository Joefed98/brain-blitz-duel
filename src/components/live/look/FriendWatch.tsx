import { useEffect, useMemo, useRef, useState } from "react";

import { FitText } from "@/components/app/FitText";
import { Icon } from "@/design/components";
import { puzzleName } from "@/lib/duel/catalogue";
import { PLAYER_COLOURS, resolvePlayerLooks } from "@/lib/duel/playerLook";
import { ensureSession } from "@/lib/duel/session";
import { watchedAs } from "@/lib/live/look/boards";
import { noteFor, seatsToLookAt } from "@/lib/live/look/page";
import { useLook } from "@/lib/live/look/useLook";
import { useLiveScores } from "@/lib/live/look/useLiveScores";
import type { LookRoom, LookRoomAnswer } from "@/lib/live/look/view";
import { WatchView } from "./WatchView";

/** How often a friend's page asks how the room stands; the pictures come on their own line. */
const ASK_MS = 2_500;

const ask = async (code: string): Promise<LookRoomAnswer> => {
  const { lookRoomFn } = await import("@/lib/live/look/look.functions");
  await ensureSession();
  return lookRoomFn({ data: { code } });
};

/** A friend's page on a room somebody they know is playing in (/friends?watch=CODE). Between games, and in a game kept hidden, it waits. */
export function FriendWatch({ code, who, onBack }: { code: string; who: string | null; onBack: () => void }) {
  const [room, setRoom] = useState<LookRoom | null>(null);
  const [no, setNo] = useState<string | null>(null);
  const [misses, setMisses] = useState(0);
  useEffect(() => {
    let gone = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const look = async () => {
      try {
        const answer = await ask(code);
        if (gone) return;
        setMisses(0);
        if (answer.ok) {
          setRoom(answer.room);
          setNo(null);
          if (answer.room.status === "finished") return;
        } else if (answer.reason !== "busy") {
          setRoom(null);
          setNo(noteFor(answer.reason) ?? "This room can’t be watched");
          return;
        }
      } catch {
        if (!gone) setMisses((n) => n + 1);
      }
      if (!gone) timer = setTimeout(() => void look(), document.hidden ? ASK_MS * 4 : ASK_MS);
    };
    void look();
    return () => {
      gone = true;
      clearTimeout(timer);
    };
  }, [code]);

  const puzzle = room?.play?.puzzle;
  const shown = watchedAs(puzzle) !== null;
  const open = room?.players.filter((p) => !p.finished) ?? [];
  if (room?.play && shown && open.length) return <Round key={`${room.id}:${room.round}`} room={room} play={room.play} who={who} onBack={onBack} />;

  const say = no
    ? no
    : misses > 2
      ? "Can’t reach the room. Trying again"
      : !room
        ? "Finding the room"
        : room.status === "finished"
          ? "The match is over"
          : room.status === "waiting"
            ? "It hasn’t started yet"
            : room.dark
              ? "The last game is hidden until it ends"
              : puzzle && !shown
                ? `${puzzleName(puzzle.type)} can’t be watched. The next game might be`
                : puzzle
                  ? "Everyone’s finished. The next game is close"
                  : "Between games";
  return (
    <div className="lk" data-look-between="" role="region" aria-label="Watching a match">
      <header className="lk-head" style={{ ["--lk-c" as string]: PLAYER_COLOURS[6]!.hex }}>
        <button type="button" className="lk-back" aria-label="Stop watching" data-look-back="" onClick={onBack}>
          <Icon name="back" size={22} />
        </button>
        <div>
          <FitText className="lk-name">{room ? `${room.host}’s room` : "Watching"}</FitText>
        </div>
        {room?.status === "playing" ? (
          <div>
            <span>{`Game ${Math.max(1, room.round)} of ${room.rounds}`}</span>
          </div>
        ) : null}
      </header>
      <div className="lk-stage">
        <p className="lk-say" role="status">
          {say}
        </p>
      </div>
    </div>
  );
}

function Round({ room, play, who, onBack }: { room: LookRoom; play: NonNullable<LookRoom["play"]>; who: string | null; onBack: () => void }) {
  // The round's puzzle as first told: each ask brings a copy, and the picture must not start again.
  const [puzzle] = useState(play.puzzle);
  const arcade = watchedAs(puzzle) === "arcade";
  const open = room.players.filter((p) => !p.finished);
  const [picked, setSeat] = useState(() => (open.find((p) => who !== null && p.name.toLowerCase() === who.toLowerCase()) ?? open[0])!.slot);
  const seat = room.players.some((p) => p.slot === picked) ? picked : open[0]!.slot;
  const looks = useMemo(
    () => resolvePlayerLooks(room.players.map((p) => ({ player_slot: p.slot, colour: p.colour, icon: p.icon }) as never)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [room.players.map((p) => `${p.slot}:${p.colour}:${p.icon}`).join()],
  );
  const input = useMemo(() => ({ roomId: room.id, round: room.round, puzzle, arcade }), [room.id, room.round, puzzle, arcade]);
  const feed = useLook(input, seatsToLookAt(room.players, null, seat), async (seats, fresh) => {
    const { lookOnFn } = await import("@/lib/live/look/look.functions");
    return lookOnFn({ data: { roomId: room.id, seats, fresh } });
  });
  const scores = useLiveScores(feed !== null && feed.answer === "ok" && feed.letIn && arcade ? { roomId: room.id, round: room.round, type: puzzle.type, seats: room.players.map((p) => p.slot), startMs: play.startMs, endMs: play.endMs } : null);
  const [gameLooks] = useState(room.looks);
  return (
    <WatchView
      feed={feed}
      puzzle={puzzle}
      game={puzzleName(puzzle.type)}
      round={room.round}
      rounds={room.rounds}
      startMs={play.startMs}
      endMs={play.endMs}
      players={room.players}
      mySlot={null}
      myScore={null}
      scores={scores}
      seat={seat}
      looks={looks}
      gameLooks={gameLooks}
      onSeat={setSeat}
      onBack={onBack}
      note={noteFor(feed?.answer ?? "ok")}
    />
  );
}
