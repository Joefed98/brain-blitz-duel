/** The 52 px header of a live match for two: both players, their scores over a line that fills towards the win, and the clock between them (live Rally's: ../rally/Header.tsx). */
import { GameMenu } from "@/components/duel/GameMenu";
import { FitName } from "@/design/identity/NameFit";
import type { PuzzleType } from "@/lib/duel/types";
import type { LivePerson } from "../../match/people";
import { Disc, Ring } from "../rally/Header";

const INKS = ["var(--jz-timer-1)", "var(--jz-timer-2)", "var(--jz-timer-3)", "var(--jz-timer-4)"];

export interface VersusHeaderProps {
  type: PuzzleType;
  me: LivePerson;
  rival: LivePerson;
  points: readonly [number, number];
  say(points: number): string;
  target: number;
  total: number;
  seconds: number;
  extra: number;
  waiting: boolean;
  quiet: number | null;
  flash: "me" | "them" | null;
  onHelp?: (() => void) | undefined;
}

export function VersusHeader({ type, me, rival, points, say, target, total, seconds, extra, waiting, quiet, flash, onHelp }: VersusHeaderProps) {
  const last = extra > 0 || seconds <= 10;
  const ink = last ? "var(--jz-timer-5)" : INKS[Math.min(3, Math.floor((1 - (seconds - 10) / (total - 10)) * 4))]!;
  const width = (won: number) => `${Math.max(0, Math.min(100, (won * 100) / target))}%`;
  const score = (won: number, who: string) => (
    <b className="rll-score vs-score" aria-label={`${who} ${say(won)}`}>
      {say(won)}
    </b>
  );
  return (
    <div data-round-heading data-game-topbar className="rll rll-head vs-head" style={{ flex: "none" }} data-waiting={waiting ? "" : undefined} data-quiet={quiet !== null ? "" : undefined}>
      <div className="rll-side" data-side="me" data-flash={flash === "me" ? "" : undefined}>
        <Disc who={me} size={34} ink="var(--jz-live-you)" />
        <span className="rll-who">
          <FitName text="You" className="rll-name" />
          {score(points[0], "You")}
        </span>
      </div>
      <div className="rll-clock" role="timer" aria-label={extra > 0 ? `${extra} seconds of extra time` : `${seconds} seconds left`}>
        <Ring size={46} width={4} share={extra > 0 ? 1 : seconds / total} ink={ink}>
          <b data-last={last ? "" : undefined}>{extra > 0 ? `+${extra}` : seconds}</b>
        </Ring>
      </div>
      <div className="rll-side" data-side="them" data-flash={flash === "them" ? "" : undefined}>
        <span className="rll-who">
          <FitName text={rival.name} className="rll-name" />
          {quiet === null ? score(points[1], rival.name) : <span className="rll-quiet">Quiet, {quiet} s</span>}
        </span>
        <Disc who={rival} size={34} ink="var(--jz-live-them)" dim={waiting || quiet !== null} />
      </div>
      {/* Each side's own line fills towards the win, from its edge to the clock. */}
      <i className="vs-fill" data-side="me" aria-hidden="true">
        <i style={{ width: width(points[0]) }} />
      </i>
      <i className="vs-fill" data-side="them" aria-hidden="true">
        <i style={{ width: width(points[1]) }} />
      </i>
      <span className="rll-menu game-frame-right">
        <GameMenu type={type} onHelp={onHelp} />
      </span>
    </div>
  );
}
