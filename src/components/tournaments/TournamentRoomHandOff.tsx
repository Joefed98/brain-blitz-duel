/**
 * A tournament's duel or match, finished (24 Dec 2026): after the winner reveal the room hands the player back to the
 * event, where their points, their match and the next one are. The room's own last screen is never drawn for one: it
 * goes by points where a duel is won on games, and it offers a rematch the server refuses.
 */
import { useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";

import { PhoneShell } from "@/components/duel/PhoneShell";
import { SkeletonPage } from "@/design/components";

export function TournamentRoomHandOff({ eventId }: { eventId: string }) {
  const navigate = useNavigate();
  useEffect(() => {
    void navigate({ to: "/tournament", search: { id: eventId }, replace: true });
  }, [eventId, navigate]);
  return (
    <PhoneShell skin="room" bare>
      <div data-tournament-hand-off={eventId}>
        <SkeletonPage label="Back to the tournament" />
      </div>
    </PhoneShell>
  );
}
