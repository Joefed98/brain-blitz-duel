/**
 * The top of a lobby whose host chose its kind (2 Jan 2027; signed on PR 958, round 4): the kind's small picture, its name and one line on
 * where it is played, so every guest knows which room they are in. The ring under it takes the room the old heading had.
 */
import type { ReactNode } from "react";

import { FitText } from "@/components/app/FitText";
import { KIND_WORDS, type RoomKind } from "@/lib/party/kind";

import { KindArt } from "./KindArt";

export function KindLobbyHead({ kind, menu }: { kind: RoomKind; menu: ReactNode }) {
  return (
    <header className="rk-head" data-kind-head={kind}>
      <span className="rk-head-art" data-room-kind={kind}>
        <KindArt kind={kind} />
      </span>
      <span className="rk-head-text">
        <h1>{KIND_WORDS[kind].room}</h1>
        <FitText as="p">{KIND_WORDS[kind].lobby}</FitText>
      </span>
      <span className="rl-head-menu">{menu}</span>
    </header>
  );
}

/** From this many players a lobby with a kind shows its code in a row and no ring, so the whole roster fits on a phone. */
export const KIND_RING_MAX = 8;
