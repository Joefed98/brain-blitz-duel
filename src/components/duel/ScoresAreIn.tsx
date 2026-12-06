import { useEffect } from "react";

import { useMomentEnter } from "@/components/fx/useMomentEnter";
import { soundCue } from "@/lib/fx/soundCues";
import { MetaChips } from "@/components/app/MetaChips";
import { NameplateStrip } from "@/design/identity";
import type { PlayerLooks } from "@/lib/duel/playerLook";
import type { Standing } from "@/lib/duel/scoring";
import { playCueSlot } from "@/lib/sound";

import { RoundScoreCell, RoundTierWord } from "@/components/results/RoundScoreCell";
import { LeftTag } from "./LeftTag";
import { RoomFooter } from "./RoomFooter";
import { useRoomNameplate } from "./RoomPlayer";
import { isCompactRoom, youStyle } from "./Standings";

import "@/components/results/results.css";

/**
 * "Scores are in" (stage 4 PR 4.4; Joe's approval of 30 Nov 2026, gallery v7 "The final round"): the final round's
 * results screen, in the room's existing results phase. It keeps the final round's promise to the end: my own score,
 * tier and bolts, and for everyone else only a finished tick, never a score, place or margin. Rows are in seat order
 * with mine first, so nothing hints at the winner. No Continue button: the room's own timer moves it on (stage 8
 * builds its fixed 3.5 s), and the rows rise in (8 px, 40 ms apart, 320 ms each, all still by 1.2 s), then the frame
 * holds with nothing moving, so stage 8's winner reveal starts from it. Display only; its one sound
 * (moment.room.scoresAreIn, lane D, N023) plays as the screen opens.
 */
export function ScoresAreIn({
  roundTitle,
  rows,
  looks,
  mySlot,
}: {
  roundTitle: string | readonly string[];
  rows: readonly Standing[];
  looks?: PlayerLooks;
  mySlot: number;
}) {
  const enter = useMomentEnter("rise");
  useEffect(() => {
    playCueSlot("moment.room.scoresAreIn");
  }, []);
  const plateOf = useRoomNameplate();
  // Lane D, N104 (5 Dec 2026): the screen has one sound as it opens (it showed silent before; no score, place or winner in it).
  useEffect(() => {
    soundCue("room.scoresAreIn");
  }, []);
  const mine = rows.filter((row) => row.slot === mySlot);
  const others = rows.filter((row) => row.slot !== mySlot).sort((a, b) => a.slot - b.slot);
  const ordered = [...mine, ...others];
  const compact = isCompactRoom(ordered.length);
  return (
    <div data-scores-in="" className="flex min-h-0 flex-1 flex-col gap-3 pt-1 text-left animate-phase-in" {...enter}>
      <header className="flex shrink-0 flex-col gap-0.5">
        <div className="rs-head">
          <h1 className="rs-title">Scores are in</h1>
        </div>
        <MetaChips data-round-title facts={typeof roundTitle === "string" ? [roundTitle] : roundTitle} />
        <p className="jz-text-caption jz-em-detail">Everyone’s rounds are revealed with the winner.</p>
      </header>
      <ol className="rs-list rs-scroll min-h-0 shrink" data-compact={compact ? "" : undefined}>
        {ordered.map((row, i) => {
          const isMe = row.slot === mySlot;
          const look = looks?.get(row.slot);
          return (
            <li
              key={row.slot}
              data-scores-in-row={isMe ? "me" : "other"}
              data-you={isMe ? "" : undefined}
              style={{ ...(isMe ? youStyle(look) : {}), ["--row-i" as string]: String(Math.min(i, 22)) }}
              className={`rs-row scores-in-row grid ${compact ? "min-h-[44px] py-1" : "min-h-[52px] py-1.5"} grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 pl-3.5 pr-3`} /* design-lint-ignore: the round results rows' own values */
            >
              <span className="flex min-w-0 flex-col">
                <span className="flex min-w-0 items-center gap-1.5">
                  <span className="room-player">
                    <NameplateStrip player={plateOf(row.slot, row.name, look)} />
                  </span>
                  {isMe ? <span className="rs-you shrink-0 jz-text-caption">(you)</span> : null}
                  {row.status === "inactive" ? <LeftTag /> : null}
                </span>
                {isMe && row.roundScore >= 150 ? (
                  <span data-row-line className="jz-text-caption leading-tight">
                    <RoundTierWord score={row.roundScore} mine />
                  </span>
                ) : null}
              </span>
              {isMe ? (
                <RoundScoreCell score={row.roundScore} mine />
              ) : (
                <span data-finished-tick className="scores-in-tick jz-text-caption">
                  {row.roundCorrect === null ? "No answer" : (
                    <>
                      <b aria-hidden="true">✓</b> Finished
                    </>
                  )}
                </span>
              )}
            </li>
          );
        })}
      </ol>
      <div className="min-h-0 flex-1" />
      <RoomFooter>
        <p data-winner-next className="rs-status h-[52px] whitespace-nowrap"> {/* design-lint-ignore: the room footer's own status row height */}
          The winner is next
        </p>
      </RoomFooter>
    </div>
  );
}
