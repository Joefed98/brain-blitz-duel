/** The room round a whole-room table: its faces in a strip, the line under them, the header, and the faces that land on what was taken. The same on a phone, in the replay and on the TV. */
import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { GameMenu } from "@/components/duel/GameMenu";
import { PlayerDisc } from "@/design/identity/card";
import { FitName } from "@/design/identity/NameFit";
import type { PuzzleType } from "@/lib/duel/types";
import type { LivePerson } from "../../match/people";
import { Disc, Ring } from "../kit/Header";
import type { PartyBoard, PartyRow } from "./hud";
import { placeWord, type PartySpot, type Size } from "./spec";
import "./party.css";

export const personAt = (people: readonly LivePerson[], seat: number): LivePerson | undefined => people.find((p) => p.slot === seat + 1);
export const nameAt = (people: readonly LivePerson[], seat: number): string => personAt(people, seat)?.name ?? "Somebody";
const inkOf = (seat: number, me: number): string => (seat === me ? "var(--jz-live-you)" : "var(--jz-live-them)");

/** Every face in the match's order, with its points, lit while it has something of this deal. */
export function PartyStrip({ rows, people, me }: { rows: readonly PartyRow[]; people: readonly LivePerson[]; me: number }) {
  return (
    <ol className="pty-strip" data-rows={rows.length > 8 ? 2 : 1} data-few={rows.length <= 4 ? rows.length : undefined} aria-label="The room, first to last">
      {rows.map((r) => {
        const who = personAt(people, r.seat);
        return (
          <li key={r.seat} data-seat={r.seat} data-me={r.seat === me ? "" : undefined} data-up={r.up ?? undefined} data-out={r.out ? "" : undefined} data-gone={r.gone ? "" : undefined} aria-label={`${placeWord(r.place)}, ${r.seat === me ? "you" : (who?.name ?? "a player")}, ${r.points}`}>
            {who ? <PlayerDisc player={who.player} size={30} /> : null}
            {rows.length <= 4 ? <FitName className="pty-who" text={r.seat === me ? "You" : (who?.name ?? "")} /> : null}
            <b>{r.points}</b>
            {r.up === null ? null : <i>+{r.up}</i>}
          </li>
        );
      })}
    </ol>
  );
}

/** What is left of the deal. */
function DealClock({ board }: { board: PartyBoard | null }) {
  const { seconds = 0, share = 1, between = false } = board ?? {};
  const ink = share > 0.66 ? "var(--jz-timer-1)" : share > 0.45 ? "var(--jz-timer-2)" : share > 0.3 ? "var(--jz-timer-3)" : share > 0.18 ? "var(--jz-timer-4)" : "var(--jz-timer-5)";
  return (
    <div className="rll-clock" role="timer" aria-label={board && !between ? `${seconds} seconds left` : "Between deals"}>
      <Ring size={46} width={4} share={share} ink={ink}>
        {board && !between ? <b data-last={share <= 0.18 ? "" : undefined}>{seconds}</b> : null}
      </Ring>
    </div>
  );
}

/** The header: this player, the deal's clock, and the leader (or whoever is behind them, if they lead). */
export function PartyHeader({ type, board, people, me, onHelp }: { type: PuzzleType; board: PartyBoard | null; people: readonly LivePerson[]; me: number; onHelp?: (() => void) | undefined }) {
  const mine = board?.rows.find((r) => r.seat === me);
  const others = (board?.rows ?? []).filter((r) => r.seat !== me).sort((a, b) => a.place - b.place || a.seat - b.seat);
  const [them] = others;
  const [who, rival] = [personAt(people, me), them && personAt(people, them.seat)];
  return (
    <div data-round-heading data-game-topbar className="rll rll-head pty-head" style={{ flex: "none" }}>
      <div className="rll-side" data-side="me">
        {who ? <Disc who={who} size={34} ink="var(--jz-live-you)" /> : null}
        <span className="rll-who">
          <span className="pty-place">{mine ? `${placeWord(mine.place)} of ${board!.rows.length}` : "You"}</span>
          <b className="rll-score" aria-label={`You ${mine?.points ?? 0}`}>{mine?.points ?? 0}</b>
        </span>
      </div>
      <DealClock board={board} />
      <div className="rll-side" data-side="them">
        {them && rival ? (
          <>
            <span className="rll-who">
              <FitName text={rival.name} className="rll-name" />
              <span className="pty-lead">
                <small>{placeWord(them.place)}</small>
                <b className="rll-score" aria-label={`${rival.name} ${them.points}`}>{them.points}</b>
              </span>
            </span>
            <Disc who={rival} size={34} ink="var(--jz-live-them)" dim={them.gone} />
          </>
        ) : null}
      </div>
      <span className="rll-menu game-frame-right">
        <GameMenu type={type} onHelp={onHelp} />
      </span>
    </div>
  );
}
/** Which deal it is, what it is worth, and where it stands. */
export function PartyLine({ board }: { board: PartyBoard }) {
  return (
    <p className="pty-line" role="status" data-times={board.times > 1 ? board.times : undefined}>
      <span>
        {board.n + 1} of {board.of}
        {board.times > 1 ? <b>×{board.times}</b> : null}
      </span>
      <FitName className="pty-said" text={board.line} />
    </p>
  );
}

/** Faces on the table. `size`: the box the spots were worked out for. */
export function PartyFaces({ spots, people, me }: { spots: readonly PartySpot[]; people: readonly LivePerson[]; me: number }) {
  return (
    <div className="pty-faces" aria-hidden="true">
      {spots.map((s) => {
        // A dead heat of many: the first three faces, this player's among them.
        const seats = [...s.seats].sort((a, b) => Number(b === me) - Number(a === me)).slice(0, 3);
        return (
          <span key={s.key} className="pty-spot" data-news={s.points === null ? undefined : ""} style={{ left: s.x, top: s.y, "--ink": inkOf(seats[0]!, me) } as CSSProperties}>
            <span>
              {seats.map((seat) => {
                const who = personAt(people, seat);
                return who ? (
                  <span key={seat} className="pty-face" style={{ "--ink": inkOf(seat, me) } as CSSProperties}>
                    <PlayerDisc player={who.player} size={s.size} />
                  </span>
                ) : null;
              })}
              {s.points === null ? null : <b>+{s.points}</b>}
            </span>
            {s.points === null ? null : <small>{seats[0] === me ? "You" : nameAt(people, seats[0]!)}{s.seats.length > 1 ? ` and ${s.seats.length - 1} more` : ""}</small>}
          </span>
        );
      })}
    </div>
  );
}
/** Gives its children the size it has. */
export function Sized({ children }: { children(size: Size): ReactNode }) {
  const box = useRef<HTMLDivElement | null>(null);
  const [size, setSize] = useState<Size | null>(null);
  useLayoutEffect(() => {
    const node = box.current!;
    const read = () => setSize({ width: node.clientWidth, height: node.clientHeight });
    read();
    const watch = new ResizeObserver(read);
    watch.observe(node);
    return () => watch.disconnect();
  }, []);
  return (
    <div ref={box} className="pty-faces">
      {size && children(size)}
    </div>
  );
}
