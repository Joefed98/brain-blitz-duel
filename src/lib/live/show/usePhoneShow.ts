import { useEffect } from "react";
import type { DuelPlayerRow, DuelRow } from "@/lib/duel/types";
import { onComboMoment } from "@/lib/feel/combo";
import { leaveShow, showMoment, showMoved } from "./phoneShow";

/** Keeps the room's TV told while this phone is in the room (phoneShow.ts): when the room moves, and this player's combos. */
export function usePhoneShow(duel: DuelRow | null | undefined, players: readonly DuelPlayerRow[], mySlot: number): void {
  const id = duel?.id;
  const at = duel ? `${duel.status}:${duel.phase}` : "";
  // The round as the TV's view numbers it (buildTvView): 0 before the first.
  const r = duel && (duel.status === "in_progress" || duel.status === "finished") ? duel.current_round : 0;
  const f = duel?.status === "in_progress" && players.some((p) => p.player_slot === mySlot && p.submitted_round === duel.current_round);
  const who = players.map((p) => `${p.player_slot}:${p.status}:${p.display_name}:${p.colour ?? ""}:${p.icon ?? ""}`).sort().join("|");
  useEffect(() => {
    if (id) showMoved({ at, r, f, who });
  }, [id, at, r, f, who]);
  useEffect(() => {
    if (!id) return;
    const off = onComboMoment((m) => {
      if (m.kind === "milestone" && m.level >= 3) showMoment(m.level >= 4 ? "m4" : "m3");
    });
    return () => {
      off();
      leaveShow();
    };
  }, [id]);
}
