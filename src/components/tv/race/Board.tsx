/** A live race on the room's TV: everybody's row, first to last, each with the whole course and how far along it they are. */
import type { CSSProperties } from "react";
import { PlayerDisc, type CardPlayer } from "@/design/identity/card";
import { FitName } from "@/design/identity/NameFit";
import type { BoardRow } from "@/lib/live/games/race/board";
import { GameStage } from "@/components/duel/GameParts";
import { LiveDriveContext } from "@/components/puzzles/liveDrive";
import type { RaceDrive } from "@/lib/live/games/race/drive";
import type { PuzzleData } from "@/lib/duel/types";
import { Suspense, useRef } from "react";
import "./race.css";

/** The board's height on the 1920 × 1080 stage, and the tallest a row is. */
const TALL = 766;
const TOP = 140;
const ROW_MOST = 104;
/** So few that a row is a card. */
const FEW = 4;
const ROW_FEW = 200;

export interface BoardPlace extends BoardRow {
  player: CardPlayer;
  /** This round's points, once they are in. */
  points?: number | undefined;
}

export function Board({ rows, last = false, eye = -1 }: { rows: readonly BoardPlace[]; last?: boolean; eye?: number }) {
  const few = rows.length <= FEW;
  const row = Math.min(few ? ROW_FEW : ROW_MOST, TALL / Math.max(1, rows.length));
  // In seat order in the page, so that a row which changes place slides there.
  const places = new Map(rows.map((r, i) => [r.seat, i]));
  return (
    <div className="tvr-board" data-last={last ? "" : undefined} data-few={few ? "" : undefined} data-many={rows.length > 10 ? "" : undefined} data-points={rows.some((r) => r.points !== undefined) ? "" : undefined} style={{ top: TOP + (TALL - row * rows.length) / 2, height: row * rows.length, "--row": `${row}px` } as CSSProperties}>
      {[0.25, 0.5, 0.75, 1].map((at) => (
        <i key={at} className="tvr-mark" data-line={at === 1 ? "" : undefined} style={{ "--at": at } as CSSProperties} />
      ))}
      <ol>
        {[...rows].sort((a, b) => a.seat - b.seat).map((r) => (
          <li key={r.seat} data-tv-racer={r.seat} data-eye={r.seat === eye ? "" : undefined} data-place={r.place >= 1 && r.place <= 3 ? r.place : undefined} data-away={r.away ? "" : undefined} data-home={r.home ? "" : undefined} style={{ transform: `translateY(${places.get(r.seat)! * row}px)`, "--ink": r.ink, "--at": r.at } as CSSProperties}>
            <b>{r.place || ""}</b>
            <PlayerDisc player={r.player} size={Math.min(few ? 96 : 64, Math.round(row - 10))} />
            <FitName text={r.name} className="tvr-name" />
            <span className="tvr-way">
              <u />
              <i />
            </span>
            <em>{r.tail}</em>
            {r.points === undefined ? null : <strong>{r.points}</strong>}
          </li>
        ))}
      </ol>
    </div>
  );
}

/** One racer's run as the game draws it, everybody near them round them. */
export function Camera({ drive, puzzle, name, ink }: { drive: RaceDrive; puzzle: PuzzleData; name: string; ink: string }) {
  const began = useRef(Date.now()).current;
  return (
    <div className="tvr-camera">
      <LiveDriveContext.Provider value={drive}>
        <Suspense fallback={null}>
          <GameStage puzzle={puzzle} phaseStartedAt={began} now={began} locked onSubmit={nothing} />
        </Suspense>
      </LiveDriveContext.Provider>
      <p style={{ "--ink": ink } as CSSProperties}>
        <i />
        <FitName text={name} />
      </p>
    </div>
  );
}
const nothing = () => {};
