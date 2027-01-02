import { createContext } from "react";

import { ConfirmDialog } from "./ConfirmDialog";

/** Asks to leave a room's game while its round is being played (the game menu's Leave); null where there is no room to leave. */
export const LeaveRound = createContext<(() => void) | null>(null);

/** What leaving costs, in the words of the moment it is asked in (Joe, 2 Jan 2027: the round counts as unfinished for that player). */
export function leaveRoundLine({ unfinished, match, last }: { /** The round is still theirs to finish. */ unfinished: boolean; /** A ranked or tournament match. */ match: "ranked" | "event" | null; /** Nobody else is left to play on. */ last: boolean }): string {
  const round = unfinished ? "This round counts as unfinished for you. " : "";
  if (match === "ranked") return `${round}Leaving counts as a loss.`;
  if (match === "event") return `${round}You score nothing for the rounds still to come.`;
  return `${round}You can’t rejoin this game${last ? "." : ", and the others play on without you."}`;
}

export function LeaveRoundDialog({ line, busy, onCancel, onConfirm }: { line: string; busy: boolean; onCancel: () => void; onConfirm: () => void }) {
  return <ConfirmDialog title="Leave this game?" body={line} confirmLabel={busy ? "Leaving" : "Leave"} onCancel={onCancel} onConfirm={busy ? () => undefined : onConfirm} />;
}
