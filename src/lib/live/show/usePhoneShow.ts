import { useEffect } from "react";
import type { DuelPlayerRow, DuelRow } from "@/lib/duel/types";
import { lobbyReady } from "@/lib/duel/roomFlow";
import { onComboMoment } from "@/lib/feel/combo";
import { leaveShow, showAgain, showMoment, showMoved } from "./phoneShow";

/** Keeps the room's TV told while this phone is in the room (phoneShow.ts): when the room moves, and this player's combos. */
export function usePhoneShow(duel: DuelRow | null | undefined, players: readonly DuelPlayerRow[], mySlot: number): void {
  const id = duel?.id;
  const at = duel ? `${duel.status}:${duel.phase}` : "";
  // The round as the TV's view numbers it (buildTvView): 0 before the first.
  const r = duel && (duel.status === "in_progress" || duel.status === "finished") ? duel.current_round : 0;
  const f = duel?.status === "in_progress" && players.some((p) => p.player_slot === mySlot && p.submitted_round === duel.current_round);
  const who = players.map((p) => `${p.player_slot}:${p.status}:${p.display_name}:${p.colour ?? ""}:${p.icon ?? ""}${duel?.status === "waiting" && lobbyReady(p) ? ":ready" : ""}`).sort().join("|");
  useEffect(() => {
    if (id) showMoved({ at, r, f, who });
  }, [id, at, r, f, who]);
  useEffect(() => {
    if (!id) return;
    const off = onComboMoment((m) => {
      if (m.kind === "milestone" && m.level >= 3) showMoment(m.level >= 4 ? "m4" : "m3");
    });
    // Two screens of one player: the one they come back to takes the room's line; the other waits its turn.
    const back = () => document.visibilityState === "visible" && showAgain();
    document.addEventListener("visibilitychange", back);
    window.addEventListener("focus", back);
    return () => {
      off();
      document.removeEventListener("visibilitychange", back);
      window.removeEventListener("focus", back);
      leaveShow();
    };
  }, [id]);
}
