/** A live game's 52 px header, in Practice's own place: both players with what each has won, and the clock between them. */
import type { ReactNode } from "react";
import { GameMenu } from "@/components/duel/GameMenu";
import { PlayerDisc } from "@/design/identity/card";
import { FitName } from "@/design/identity/NameFit";
import type { PuzzleType } from "@/lib/duel/types";
import type { LivePerson } from "../../match/people";

/** The clock's colours, from the round's start to its last ten seconds (DESIGN.md "The game timer"). */
const INKS = ["var(--jz-timer-1)", "var(--jz-timer-2)", "var(--jz-timer-3)", "var(--jz-timer-4)"];
const RED = "var(--jz-timer-5)";

export function Disc({ who, size, ink, dim = false }: { who: LivePerson; size: number; ink: string; dim?: boolean }) {
  return (
    <span className="rll-disc" data-dim={dim ? "" : undefined} style={{ ["--ink" as string]: ink, ["--ring" as string]: `${Math.max(2, size * 0.045)}px` }}>
      <PlayerDisc player={who.player} size={size} />
    </span>
  );
}

/** A ring that empties, with something in it. */
export function Ring({ size, width, share, ink, children }: { size: number; width: number; share: number; ink: string; children: ReactNode }) {
  const r = (size - width) / 2;
  const round = 2 * Math.PI * r;
  return (
    <span className="rll-ring" style={{ width: size, height: size }}>
      <svg viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} strokeWidth={width} />
        <circle cx={size / 2} cy={size / 2} r={r} strokeWidth={width} strokeLinecap="round" stroke={ink} strokeDasharray={round} strokeDashoffset={round * (1 - Math.max(0, Math.min(1, share)))} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      </svg>
      {children}
    </span>
  );
}

/** A point won is a light under the name. */
export function Lights({ won, of }: { won: number; of: number }) {
  return (
    <span className="rll-lights" aria-hidden="true">
      {Array.from({ length: of }, (_, i) => <i key={i} data-on={i < won ? "" : undefined} />)}
    </span>
  );
}

/** The seconds left in a ring, or the seconds of extra time. */
export function RingClock({ seconds, total, extra }: { seconds: number; total: number; extra: number }) {
  const last = extra > 0 || seconds <= 10;
  const ink = last ? RED : INKS[Math.min(3, Math.floor((1 - (seconds - 10) / (total - 10)) * 4))]!;
  return (
    <div className="rll-clock" role="timer" aria-label={extra > 0 ? `${extra} seconds of extra time` : `${seconds} seconds left`}>
      <Ring size={46} width={4} share={extra > 0 ? 1 : seconds / total} ink={ink}>
        <b data-last={last ? "" : undefined}>{extra > 0 ? `+${extra}` : seconds}</b>
      </Ring>
    </div>
  );
}

export interface LiveHeaderProps {
  type: PuzzleType;
  me: LivePerson;
  rival: LivePerson;
  points: readonly [number, number];
  /** Under each name: lights, balls, stones. A quiet rival's seconds take its place. */
  under: readonly [ReactNode, ReactNode];
  /** Between the two: a `RingClock`, or the game's own. */
  clock: ReactNode;
  /** How wide that is, px (52). */
  middle?: number;
  /** In place of a player's plain face, e.g. with a shot clock round it. */
  faces?: readonly [ReactNode | null, ReactNode | null];
  /** The big number beside each name; false where the game shows none. */
  scores?: boolean;
  /** The rival isn't in yet. */
  waiting: boolean;
  /** Seconds a quiet rival has left, or null. */
  quiet: number | null;
  /** The game's own marks on the outside, for its styles. */
  marks?: Record<`data-${string}`, string | undefined>;
  /** Whose point was just won. */
  flash: "me" | "them" | null;
  onHelp?: (() => void) | undefined;
}

export function LiveHeader({ type, me, rival, points, under, clock, faces = [null, null], scores = true, waiting, quiet, flash, marks, onHelp }: LiveHeaderProps) {
  return (
    <div data-round-heading data-game-topbar className="rll rll-head" data-live-game={type} style={{ flex: "none" }} data-waiting={waiting ? "" : undefined} data-quiet={quiet !== null ? "" : undefined}>
    <div data-round-heading data-game-topbar className="rll rll-head" data-live-game={type} style={{ flex: "none" }} data-waiting={waiting ? "" : undefined} data-quiet={quiet !== null ? "" : undefined} {...marks}>
export function LiveHeader({ type, me, rival, points, under, clock, middle = 52, faces = [null, null], scores = true, waiting, quiet, flash, onHelp }: LiveHeaderProps) {
    <div data-round-heading data-game-topbar className="rll rll-head" style={{ flex: "none", ["--rll-mid" as string]: `${middle}px` }} data-waiting={waiting ? "" : undefined} data-quiet={quiet !== null ? "" : undefined}>
      <div className="rll-side" data-side="me" data-flash={flash === "me" ? "" : undefined}>
        {faces[0] ?? <Disc who={me} size={34} ink="var(--jz-live-you)" />}
        <span className="rll-who">
          <FitName text="You" className="rll-name" />
          {under[0]}
        </span>
        {scores ? <b className="rll-score" aria-label={`You ${points[0]}`}>{points[0]}</b> : null}
      </div>
      {clock}
      <div className="rll-side" data-side="them" data-flash={flash === "them" ? "" : undefined}>
        {scores ? <b className="rll-score" aria-label={`${rival.name} ${points[1]}`}>{points[1]}</b> : null}
        <span className="rll-who">
          <FitName text={rival.name} className="rll-name" />
          {quiet === null ? under[1] : <span className="rll-quiet">Quiet, {quiet} s</span>}
        </span>
        {(quiet === null && !waiting ? faces[1] : null) ?? <Disc who={rival} size={34} ink="var(--jz-live-them)" dim={waiting || quiet !== null} />}
      </div>
      <span className="rll-menu game-frame-right">
        <GameMenu type={type} onHelp={onHelp} />
      </span>
    </div>
  );
}
