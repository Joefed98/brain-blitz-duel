/** Connect a TV for the room on this phone (ConnectTv.tsx): the room's people on their blocks, as the TV shows them. */
import { useMemo } from "react";

import { useRoomNameplate } from "@/components/duel/RoomPlayer";
import { cardPlayerFromNameplate } from "@/design/identity/card";
import { PLAYER_COLOURS, type PlayerLooks } from "@/lib/duel/playerLook";
import { hostKey, seatKey } from "@/lib/duel/seatKey";
import type { DuelPlayerRow, DuelRow } from "@/lib/duel/types";
import type { RoomTvStatus } from "@/lib/tv/pair/pair";
import { ConnectTv, TvLostPage, type ConnectRoom } from "./ConnectTv";

interface Props {
  duel: DuelRow;
  players: readonly DuelPlayerRow[];
  looks: PlayerLooks;
}

function useConnectRoom({ duel, players, looks }: Props): ConnectRoom {
  const plateOf = useRoomNameplate();
  return useMemo(() => {
    const host = players.find((p) => seatKey(p) === hostKey(duel)) ?? players[0];
    return {
      id: duel.id,
      code: duel.room_code,
      host: host?.display_name ?? "Joulz",
      people: players.map((p) => ({
        slot: p.player_slot,
        name: p.display_name,
        colour: PLAYER_COLOURS[looks.get(p.player_slot)?.colour ?? 0]!.hex,
        player: cardPlayerFromNameplate(plateOf(p.player_slot, p.display_name, looks.get(p.player_slot))),
      })),
    };
  }, [duel, players, looks, plateOf]);
}

export function RoomConnectTv({ tv, known, onAsk, onClose, ...room }: Props & { tv: RoomTvStatus; known: boolean; onAsk: () => void; onClose: () => void }) {
  return <ConnectTv room={useConnectRoom(room)} tv={tv} known={known} onAsk={onAsk} onClose={onClose} />;
}

export function RoomTvLost({ onScan, onPhones, ...room }: Props & { onScan: () => void; onPhones: () => void }) {
  return <TvLostPage room={useConnectRoom(room)} round={room.duel.current_round} onScan={onScan} onPhones={onPhones} />;
}
