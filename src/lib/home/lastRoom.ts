/**
 * The device's last room while it is still open with this device in it (moved from the Rooms page for Home's hero,
 * stage 10 PR 10.2; the Rooms page's Rejoin card reads it unchanged). `shown` is what to draw now (the last known
 * state from playCards.ts until the server answers), `settled` once it has, `open` whether it is open. A room that is
 * playing also says which round it is on (`round`, the room's own current_round, 1-based once it starts, of
 * `rounds`), for Home's "Your room is playing".
 */
import { useEffect, useLayoutEffect, useState } from "react";

import { fetchDuelByCode, fetchPlayers } from "@/lib/duel/api";
import { readLastRoom } from "@/lib/duel/deviceHistory";
import { currentUserId } from "@/lib/duel/session";
import { isSeat, myKeyAmong, myPublicId } from "@/lib/duel/seatKey";
import { readPlayCards, writePlayCards } from "@/lib/playCards";

export interface OpenRoom {
  code: string;
  players: number;
  lobby: boolean;
  /** The round being played (1-based) and the room's rounds; absent in the lobby and in older records. */
  round?: number;
  rounds?: number;
}

const useBeforePaint = typeof window === "undefined" ? useEffect : useLayoutEffect;

export function useLastOpenRoom(): { shown: OpenRoom | null; settled: boolean; open: boolean } {
  const [state, setState] = useState<{ shown: OpenRoom | null; settled: boolean; open: boolean }>({
    shown: null,
    settled: false,
    open: false,
  });
  useBeforePaint(() => {
    const last = readLastRoom();
    if (!last) return setState({ shown: null, settled: true, open: false });
    const cached = readPlayCards().rejoin;
    const known = cached?.code === last.code ? cached.open : null;
    setState({ shown: known ?? { code: last.code, players: 0, lobby: false }, settled: false, open: false });
    let live = true;
    const done = (room: OpenRoom | null) => {
      writePlayCards({ rejoin: { code: last.code, open: room } });
      if (live) setState((current) => ({ shown: room ?? current.shown, settled: true, open: !!room }));
    };
    void (async () => {
      try {
        const duel = await fetchDuelByCode(last.code);
        if (!duel || duel.disbanded_at || duel.status === "finished") return done(null);
        const [players, uid] = await Promise.all([fetchPlayers(duel.id), currentUserId()]);
        // This device's seat by its public id (Security C1b: phones read no account ids).
        const carries = players.some((p) => !!p.public_id);
        const key = uid ? myKeyAmong(players, { publicId: carries ? await myPublicId(uid) : null, userId: uid }) : null;
        const mine = players.find((p) => isSeat(p, key));
        if (!mine || mine.status === "left") return done(null);
        const lobby = duel.status === "waiting";
        done({
          code: duel.room_code,
          players: players.filter((p) => p.status !== "left").length,
          lobby,
          ...(lobby ? {} : { round: Math.max(1, duel.current_round ?? 1), rounds: duel.round_count }),
        });
      } catch {
        /* no row: nothing to rejoin */
        done(null);
      }
    })();
    return () => {
      live = false;
    };
  }, []);
  return state;
}
