import { useEffect, useRef } from "react";
import type { DuelPlayerRow, DuelRow } from "@/lib/duel/types";
import { lobbyReady } from "@/lib/duel/roomFlow";
import { onComboMoment } from "@/lib/feel/combo";
import { leaveShow, showAgain, showMoment, showMoved, showRun } from "./phoneShow";
import { pictureKind } from "./pictured";

/** How often a phone sends what it has played since the last time. */
const RUN_MS = 1_000;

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
  // A game the TV may show being played sends its run while this phone plays it.
  const puzzle = duel?.status === "in_progress" && duel.phase === "puzzle" && !f ? ((duel.puzzles_public as unknown as { type: string }[] | null)?.[r - 1] ?? null) : null;
  const pictured = pictureKind(puzzle) !== null;
  const puzzleRef = useRef(puzzle);
  puzzleRef.current = puzzle;
  useEffect(() => {
    if (!pictured) return;
    const t = setInterval(() => puzzleRef.current && showRun(puzzleRef.current), RUN_MS);
    return () => clearInterval(t);
  }, [pictured, r]);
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
