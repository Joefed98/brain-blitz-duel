/**
 * A TV's square opened with the phone's own camera (joulz.uk/tv?pair=): if this phone is in a room, one tap puts it on that TV; if not, what
 * to do with the code. Nothing is connected by opening the link alone.
 */
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";

import { Button, LoadingMark } from "@/design/components";
import { PhoneShell } from "@/components/duel/PhoneShell";
import { SubPageHeader } from "@/components/home/SubPageHeader";
import { useLastOpenRoom } from "@/lib/home/lastRoom";
import { tvCodeShown } from "@/lib/tv/tv";
import { claimTv } from "./ConnectTv";

export function PairHere({ code }: { code: string }) {
  const navigate = useNavigate();
  const { shown, settled, open } = useLastOpenRoom();
  const [asking, setAsking] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const room = settled && open && shown ? shown.code : null;
  const connect = async () => {
    if (!room || asking) return;
    setAsking(true);
    setProblem(null);
    const { fetchDuelByCode } = await import("@/lib/duel/api");
    const duel = await fetchDuelByCode(room).catch(() => null);
    const refused = duel ? await claimTv(duel.id, code) : "That room has closed.";
    setAsking(false);
    if (refused === null) void navigate({ to: "/duel/$code", params: { code: room }, replace: true });
    else setProblem(refused);
  };
  return (
    <PhoneShell skin="room" results>
      <div className="ct-here" data-tv-pair-here={room ? "room" : settled ? "none" : "looking"}>
        <SubPageHeader title="Connect a TV" />
        <p className="ct-here-code">{tvCodeShown(code)}</p>
        {!settled ? (
          <LoadingMark label="Loading" />
        ) : room ? (
          <>
            <p className="ct-words">You’re in room {room}. Put it on this TV?</p>
            {problem ? (
              <p role="alert" className="ct-words">
                <b>{problem}</b>
              </p>
            ) : null}
            <span className="ct-grow" />
            <Button variant="gold" size={58} block disabled={asking} onClick={() => void connect()}>
              {asking ? <LoadingMark label="Loading" /> : "Put it on the TV"}
            </Button>
          </>
        ) : (
          <>
            <p className="ct-words">This phone isn’t in a room yet. Make one or join one, then tap Connect a TV in its menu and type this code.</p>
            <span className="ct-grow" />
            <Button variant="gold" size={58} block onClick={() => void navigate({ to: "/rooms" })}>
              Go to Rooms
            </Button>
          </>
        )}
      </div>
    </PhoneShell>
  );
}
