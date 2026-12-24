import { useEffect, useState } from "react";

import { ptsLabel } from "@/lib/duel/resultPresentation";
import { soundCue } from "@/lib/fx/soundCues";

import { ConfirmDialog } from "./ConfirmDialog";
import { RoomMenu, type RoomMenuItem } from "./RoomFooter";

/**
 * Shown when everyone else has left or dropped out of a game in progress.
 * The game keeps running on its timers (absent players score 0 a round), and
 * the player still here can end it now as a win.
 */
export function DropoutBanner({
  absentNames,
  myTotal,
  absentTotal,
  placing,
  onFinish,
  graceText,
  finishInSeconds,
}: {
  absentNames: string[];
  myTotal: number;
  /** Shown for a two-player game only. */
  absentTotal: number | null;
  /** Position points rooms: the placing points, shown in the totals' place (the totals sit after them). */
  placing?: { mine: number; absent: number | null } | undefined;
  /** Ends the game now as a win (ordinary rooms). A rated match has none: the server ends it after the grace. */
  onFinish?: (() => Promise<void>) | undefined;
  /**
   * A rated match (W3b's leaving rules, Joe 12 Nov 2026): the grace's countdown line ("Back within 14 s, or the match
   * ends."), in place of the rounds line and Finish now.
   */
  graceText?: string | undefined;
  /**
   * An ordinary room (13 Nov 2026): the seconds until Finish now is offered (a rival away for 45 s); while above 0 the
   * line counts down and the button waits.
   */
  finishInSeconds?: number | undefined;
}) {
  // Lane D, N052 (5 Dec 2026): the banner appearing has its one sound (the slot's gap keeps a flapping connection to one).
  useEffect(() => {
    soundCue("room.dropout");
  }, []);
  const waiting = graceText === undefined && finishInSeconds !== undefined && finishInSeconds > 0;
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const who =
    absentNames.length === 1
      ? absentNames[0]!
      : absentNames.length === 0
        ? "Everyone else"
        : "The other players";
  const finish = async () => {
    setConfirming(false);
    setBusy(true);
    setError(null);
    try {
      await onFinish?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn’t finish yet. Try again.");
      setBusy(false);
    }
  };
  return (
    <div
      role="status"
      data-dropout-banner
      className="mb-2 flex shrink-0 items-center gap-3 rounded-md border border-timer-orange/60 bg-timer-orange/10 px-3 py-2 text-left"
    >
      <div className="min-w-0 flex-1">
        <p className="break-words font-display text-sm font-semibold text-foreground">
          {who} left the game
        </p>
        <p className="text-xs text-foreground/80" data-dropout-line={graceText !== undefined ? "grace" : "rounds"}>
          You {placing ? ptsLabel(placing.mine) : myTotal}
          {placing
            ? `${placing.absent !== null ? `, ${who} ${ptsLabel(placing.absent)}` : ""} (${myTotal}${absentTotal !== null ? `–${absentTotal}` : ""} on score)`
            : absentTotal !== null
              ? `, ${who} ${absentTotal}`
              : ""}
          . {graceText ?? (waiting ? `Rounds carry on; they score 0. Finish now in ${finishInSeconds} s.` : "Rounds carry on; they score 0.")}
        </p>
        {error && <p className="text-xs text-warn">{error}</p>}
      </div>
      {onFinish && graceText === undefined && !waiting ? (
      <button
        type="button"
        disabled={busy}
        onClick={() => setConfirming(true)}
        className="press tap-target shrink-0 rounded-xl bg-primary px-3 text-sm font-bold text-primary-foreground disabled:opacity-50"
      >
        Finish now
      </button>
      ) : null}
      {confirming && (
        <ConfirmDialog
          title="Finish the game now?"
          body="The game ends here and you win. Scores so far are kept."
          confirmLabel="Finish"
          onCancel={() => setConfirming(false)}
          onConfirm={() => void finish()}
        />
      )}
    </div>
  );
}

/** A guest's way out (the "⋯" menu's Leave) of a game in progress, with a confirm. */
export function LeaveGameButton({ onLeave, items = [] }: { onLeave: () => Promise<void>; items?: RoomMenuItem[] }) {
  const [confirming, setConfirming] = useState(false);
  return (
    <>
      {/* In the header's "⋯" menu (Polish batch R), after any other room items (Show on a TV, the rooms audit's F12). */}
      <RoomMenu items={[...items, { label: "Leave", onSelect: () => setConfirming(true), danger: true }]} />
      {confirming && (
        <ConfirmDialog
          title="Leave this game?"
          body="You can’t rejoin this game, and you’ll drop off its scoreboard."
          confirmLabel="Leave"
          onCancel={() => setConfirming(false)}
          onConfirm={() => {
            setConfirming(false);
            void onLeave();
          }}
        />
      )}
    </>
  );
}
