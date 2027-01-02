/**
 * New room: Classic, Party or Mixed, from three pictures (2 Jan 2027, docs/rooms-tv-jan2.md). Shown after "Create a room" to a host the door
 * lets in, and to nobody else. A kind with nothing built to play says so and can't be picked; the server refuses it too.
 */
import { useState, type ReactNode } from "react";

import { PhoneShell } from "@/components/duel/PhoneShell";
import { SubPageHeader } from "@/components/home/SubPageHeader";
import { Button, LoadingMark } from "@/design/components";
import { partyGamesBuilt } from "@/lib/party/games";
import { KIND_WORDS, ROOM_KINDS, type RoomKind } from "@/lib/party/kind";

import { KindArt } from "./KindArt";

export function KindChooser({ busy, problem, onBack, onCreate }: { busy: boolean; problem?: ReactNode; onBack: () => void; onCreate: (kind: RoomKind) => void }) {
  const built = partyGamesBuilt();
  const [kind, setKind] = useState<RoomKind>(built ? "party" : "classic");
  return (
    <PhoneShell skin="play" results>
      <div className="rk-page" data-kind-chooser>
        <SubPageHeader title="New room" onBack={onBack} />
        <div className="rk-cards" role="radiogroup" aria-label="Kind of room">
          {ROOM_KINDS.map((id) => {
            const words = KIND_WORDS[id];
            const ready = id === "classic" || built;
            return (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={kind === id}
                aria-disabled={ready ? undefined : true}
                data-room-kind={id}
                className={ready ? "rk-card press" : "rk-card"}
                onClick={() => ready && !busy && setKind(id)}
              >
                <span className="rk-text">
                  <span className="rk-name">{words.name}</span>
                  <span className="rk-line" data-wrap-ok="">{words.line}</span>
                  <span className="rk-detail" data-wrap-ok="">{ready ? words.detail : "Its games aren’t ready yet."}</span>
                </span>
                <KindArt kind={id} />
              </button>
            );
          })}
        </div>
        {problem}
        <Button variant="gold" size={58} block disabled={busy} onClick={() => onCreate(kind)} data-create-kind={kind}>
          {busy ? <LoadingMark label="Loading" /> : KIND_WORDS[kind].create}
        </Button>
      </div>
    </PhoneShell>
  );
}
