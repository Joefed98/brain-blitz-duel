/**
 * A race's 52 px header, in the solo game's own place: the player's place, who is next ahead and behind and by how much, the
 * clock, and the whole course as one line with everybody on it.
 */
import { GameMenu } from "@/components/duel/GameMenu";
import { Icon } from "@/design/components";
import { FitName } from "@/design/identity/NameFit";
import type { PuzzleType } from "@/lib/duel/types";
import { Ring } from "../kit/Header";
import { nth, raceTime, type RaceGapRow, type RaceHud } from "./hud";

const INKS = ["var(--jz-timer-1)", "var(--jz-timer-2)", "var(--jz-timer-3)", "var(--jz-timer-4)"];

function Row({ row, side }: { row: RaceGapRow; side: "ahead" | "behind" }) {
  return (
    <p className="rcl-row" data-side={side}>
      {row.level ? null : <Icon name={side === "ahead" ? "up" : "down"} size={18} />}
      <i style={{ background: row.ink }} />
      <FitName text={row.name} className="rcl-name" />
      <b>{row.level ? "Level" : row.gap === null ? "" : row.gap.toFixed(1)}</b>
      <span className="sr-only">{row.level || row.gap === null ? "" : `seconds ${side}`}</span>
    </p>
  );
}

export function RaceHeader({ type, hud, me, total, onHelp }: { type: PuzzleType; hud: RaceHud; me: number; total: number; onHelp?: (() => void) | undefined }) {
  const { place, level, of, ahead, behind, finish, seconds, mode } = hud;
  const told = finish ? (finish.sure ? finish.place : 0) : place;
  const out = hud.dots.filter((d) => !d.home && d.seat !== me);
  const running = out.filter((d) => !d.gone).length;
  const ink = seconds <= 10 ? "var(--jz-timer-5)" : INKS[Math.min(3, Math.floor((1 - (seconds - 10) / Math.max(1, total - 10)) * 4))]!;
  return (
    <div data-round-heading data-game-topbar className="rcl rcl-head" style={{ flex: "none" }} data-mode={mode}>
      <p className="rcl-place" data-place={told && told <= 3 ? told : undefined} aria-label={told ? `${nth(told)} of ${of}` : `${of} racing`}>
        {told ? (
          <>
            <b>{told}</b>
            <span>
              {nth(told).slice(String(told).length)}
              <small>of {of}</small>
            </span>
          </>
        ) : (
          <span>
            {of}
            <small>racing</small>
          </span>
        )}
      </p>
      <div className="rcl-rows" data-one={!ahead !== !behind && of <= 2 ? "" : undefined}>
        {finish ? (
          <>
            <p className="rcl-row" data-side="home">
              <b>{raceTime(finish.at)}</b>
              <span>seconds</span>
            </p>
            <p className="rcl-row">{/* The word that it ended comes before the last of who got home: the result says that. */ mode === "over" ? "The race is over" : running ? `${running} still racing` : out.length ? `${out.length} away` : "Everybody is home"}</p>
          </>
        ) : ahead || behind ? (
          <>
            {ahead ? <Row row={ahead} side="ahead" /> : of > 2 ? <p className="rcl-row" data-side="lead">{level ? "Level at the front" : "You lead"}</p> : null}
            {behind ? <Row row={behind} side="behind" /> : of > 2 ? <p className="rcl-row">Nobody behind</p> : null}
          </>
        ) : (
          <p className="rcl-row">{mode === "watch" ? "Looking on" : mode === "lost" ? "The race goes on" : "Same course, same moment"}</p>
        )}
      </div>
      <div className="rcl-clock" role="timer" aria-label={`${seconds} seconds left`}>
        <Ring size={36} width={3} share={seconds / total} ink={ink}>
          <b data-last={seconds <= 10 ? "" : undefined}>{seconds}</b>
        </Ring>
      </div>
      <span className="rcl-menu game-frame-right">
        <GameMenu type={type} onHelp={onHelp} />
      </span>
      <Line dots={hud.dots} me={me} last={hud.last} />
    </div>
  );
}

/** The course end to end, and everybody on it: the player's own dot on top, ringed in gold. */
export function Line({ dots, me, last = false }: { dots: RaceHud["dots"]; me: number | null; last?: boolean }) {
  return (
    <div className="rcl-line" data-last={last ? "" : undefined} aria-hidden="true">
      <u />
      {dots.map((d) => (
        <i key={d.seat} data-me={d.seat === me ? "" : undefined} data-gone={d.gone ? "" : undefined} style={{ ["--ink" as string]: d.ink, ["--at" as string]: d.at }} />
      ))}
    </div>
  );
}
