import { useSyncExternalStore, type ReactNode } from "react";

import { Icon, LiveTag } from "@/design/components";
import { useFlipRows } from "@/components/fx/useFlipRows";
import { RoomPlate, RoomPlayerName, useRoomNameplate } from "@/components/duel/RoomPlayer";
import { youStyle } from "@/components/duel/Standings";
import type { PlayerLook } from "@/lib/duel/playerLook";
import { readLiveSeats, subscribeLiveSeats } from "@/lib/live/liveSeats";
import { closesInText, liveStandingRows, stillPlayingNames, type LiveRow, type LiveStandingPlayer } from "@/lib/live/liveStandings";

const NONE = () => null;

/**
 * The live standings a finished player sees while the others still play (stage 3 PR 5, 4 Dec 2026; rules in
 * src/lib/live/liveStandings.ts). Drawn over the locked, dimmed board in the board's own space (the board keeps its size and
 * its "Locked" stamp; the frame header with its timer and race strip stays above): your stored score and when the round
 * closes, then this round's rows on stage 4's standings row look (the nameplate strip, `rs-row`, the rows sliding with
 * `useFlipRows` as players finish and live scores move; reduced motion: no slide), then a line about chat and the chat
 * button. Live scores come from the race feed (liveSeats.ts), only in an arcade round outside the final round.
 *
 * Rows (Joe, 4 Dec 2026: the card band like every other room row): a left cell, the band in the middle (avatar and name,
 * "You" on my own; compact rooms of 11+, guests and hidden players keep the plain chip, RoomPlate's rule), the score on the
 * right. The left cell holds the finished tick, never a place number: finished rivals' scores stay closed until the
 * results, so this round has no true order yet.
 */
export function LiveStandings({
  players,
  round,
  mySlot,
  myScore,
  msLeft,
  looks,
  chatButton,
  tray,
  floats,
  reactionsLine,
  onFollow,
  covered = false,
}: {
  players: readonly LiveStandingPlayer[];
  round: number;
  mySlot: number;
  myScore: number | null;
  /** Time left on the round's clock (ms), or null where the round has no clock to show. */
  msLeft: number | null;
  looks: ReadonlyMap<number, PlayerLook>;
  chatButton?: ReactNode;
  /** Stage 3 PR 6: the reaction tray, the reactions rising over the rows, and "3 reactions while you played". */
  tray?: ReactNode;
  floats?: ReactNode;
  reactionsLine?: string | null;
  /** Stage 3 PR 8: opens Follow on a player still playing (only where the round can be followed). */
  onFollow?: ((slot: number) => void) | undefined;
  /** Follow is drawn over the standings: they stay mounted, out of reach of touch and screen readers. */
  covered?: boolean;
}) {
  const seats = useSyncExternalStore(subscribeLiveSeats, readLiveSeats, NONE);
  const rows = liveStandingRows({ players, round, mySlot, myScore, seats });
  const flip = useFlipRows(rows, { from: rows, slideMs: 300 });
  const playing = stillPlayingNames(players, round, mySlot);
  const done = rows.filter((row) => row.state !== "playing").length;
  const plateOf = useRoomNameplate();
  return (
    <div data-live-standings data-skin="room" className="live-standings jz-results-bg" aria-hidden={covered || undefined} inert={covered || undefined}>
      {/* The roll call (24 Dec 2026, Joe's pick A): the answer is in, who the room waits for, then everyone with a tick. */}
      <header className="live-standings-head">
        <p className="live-standings-stamp">
          <Icon name="check" size={20} />
          <span className="animate-stamp-in">Locked</span>
          <span>answer received</span>
        </p>
        <h2 className="live-standings-done">You’re done</h2>
        <p className="live-standings-facts">
          <span data-live-finished>{myScore === null ? "You finished" : `You finished on ${myScore}`}</span>
          {msLeft !== null && playing.length > 0 ? <span data-live-closes>{closesInText(msLeft)}</span> : null}
        </p>
        <p data-live-waiting className="live-standings-waiting">
          {playing.length === 0 ? "Everyone’s finished" : playing.length === 1 ? `Waiting for ${playing[0]}` : `Waiting for ${playing.length} players`}
        </p>
      </header>
      {reactionsLine ? (
        <p data-live-reactions-line className="live-standings-note">
          {reactionsLine}
        </p>
      ) : null}
      <section aria-label="Finished" className="live-standings-panel">
      <div className="live-standings-count">
        <h3 className="live-standings-title">Finished</h3>
        <span data-live-count>
          {done} of {rows.length}
        </span>
      </div>
      <div className="rl-strip" aria-hidden="true" style={{ ["--rl-seats" as string]: rows.length }}>
        <span style={{ transform: `scaleX(${rows.length ? done / rows.length : 0})` }} />
      </div>
      <div className="live-standings-rows">
      <ul data-live-rows className="rs-list rs-scroll relative min-h-0 shrink">
        {flip.displayRows.map((row) => (
          <li
            key={row.slot}
            ref={flip.rowRef(row.slot)}
            data-live-row={row.state}
            data-live-slot={row.slot}
            data-you={row.state === "you" ? "" : undefined}
            style={row.state === "you" ? youStyle(looks.get(row.slot)) : undefined}
            className="rs-row room-row"
          >
            <RowStart row={row} />
            {onFollow && row.state === "playing" && !row.hidden ? (
              <button
                type="button"
                data-live-follow={row.slot}
                className="live-standings-follow"
                aria-label={`Watch ${row.name}’s screen`}
                onClick={() => onFollow(row.slot)}
              >
                {/* The whole row follows, so the band is drawn without its own card button (no button inside a button). */}
                <span className="room-player" data-room-plate={row.slot}>
                  <RoomPlate player={plateOf(row.slot, row.name, looks.get(row.slot))} />
                </span>
                <RowEnd row={row} />
              </button>
            ) : (
              <>
                <RoomPlayerName slot={row.slot} name={row.name} look={looks.get(row.slot)} you={row.state === "you"} />
                <RowEnd row={row} />
              </>
            )}
          </li>
        ))}
      </ul>
      {floats}
      </div>
      </section>
      {playing.length > 0 ? <p className="live-standings-note live-standings-next">The reveal starts when everyone finishes or time runs out.</p> : null}
      {playing.length > 0 ? (
        <p data-live-note className="live-standings-note">
          {playing.length === 1 ? "They" : "Players still playing"} won’t see chat until they finish.
        </p>
      ) : null}
      {onFollow && playing.length > 0 && !seats?.hidden ? (
        <p data-live-follow-note className="live-standings-note">
          Tap a player still playing to watch their screen.
        </p>
      ) : null}
      {tray || chatButton ? (
        <footer className="live-standings-foot">
          {chatButton}
          {tray}
        </footer>
      ) : null}
    </div>
  );
}

/** The left cell: the finished tick for you and finished rivals, empty (keeping the column) for players still playing. */
function RowStart({ row }: { row: LiveRow }) {
  if (row.state === "playing") return <span className="live-standings-start" aria-hidden="true" />;
  return (
    <span className="live-standings-start">
      <span data-live-tick aria-label="Finished" className="live-standings-tick">
        ✓
      </span>
    </span>
  );
}

function RowEnd({ row }: { row: LiveRow }) {
  if (row.state === "you") return <span className="live-standings-end">{row.score !== null ? <span className="jz-score rs-total tabular-nums">{row.score}</span> : null}</span>;
  if (row.state === "finished")
    return (
      <span className="live-standings-end">
        {/* The tick says it; the word is for a screen reader. */}
        <span className="sr-only">Finished</span>
      </span>
    );
  if (row.hidden) return <span className="live-standings-end rs-meta">Hidden till the end</span>;
  if (row.live && row.score !== null)
    return (
      <span className="live-standings-end">
        <LiveTag />
        <span data-live-score className="jz-score rs-total tabular-nums">
          {row.score}
        </span>
      </span>
    );
  return <span className="live-standings-end rs-meta">Playing</span>;
}
