import type { CSSProperties } from "react";

import { LiveTag } from "@/design/components";
import type { HighlightClip } from "@/lib/replay/pick";

/** The stored score's hold after the deciding move (ms): the replay ends on the server's number, then the slim bar. */
export const REPLAY_END_HOLD_MS = 1200;

/** Where the instant replay is: the winner's run at 1×, the deciding move at ½×, then their stored score. */
export type ReplayPhase = "play" | "slow" | "end";

export function replayPhaseAt(clip: HighlightClip, tick: number, ended: boolean): ReplayPhase {
  if (ended) return "end";
  return tick >= clip.slowFrom && tick < clip.slowTo ? "slow" : "play";
}

/** The run's progress through the clip (0–1) and the deciding move's share of the bar. */
export function replayBar(clip: HighlightClip, tick: number): { at: number; from: number; to: number } {
  const len = Math.max(1, clip.end - clip.start);
  const share = (t: number) => Math.max(0, Math.min(1, (t - clip.start) / len));
  return { at: share(tick), from: share(clip.slowFrom), to: share(clip.slowTo) };
}

/**
 * The instant replay's broadcast layer over the winner's run (stage 4 PR 4.6; display only, the world itself is the
 * game's own renderer): the REPLAY tag top left, the corner bug top right (the game, then the stored score once the
 * replay ends on it), and along the bottom the caption ("Sam's run", "Deciding move" with ½×) over a thin progress bar
 * that marks the deciding move. Every number on it is the server's stored score; nothing is counted on the phone.
 */
export function ReplayBroadcast({
  phase,
  game,
  name,
  score,
  bar,
  compact = false,
}: {
  phase: ReplayPhase;
  game: string;
  name: string;
  score: number;
  bar: { at: number; from: number; to: number };
  /** A short panel: the tag, the bug and the caption only (no bar). */
  compact?: boolean;
}) {
  const style = {
    "--rb-at": bar.at.toFixed(4),
    "--rb-from": bar.from.toFixed(4),
    "--rb-to": bar.to.toFixed(4),
  } as CSSProperties;
  return (
    <div data-replay-broadcast={phase} className="replay-broadcast" style={style} aria-hidden="true">
      <LiveTag kind="replay" className="replay-broadcast-tag" />
      <span data-replay-bug className="replay-broadcast-bug">
        <span className="replay-broadcast-game">{game}</span>
        {phase === "end" ? <span className="replay-broadcast-score">{score}</span> : null}
      </span>
      {phase === "end" ? (
        <span data-replay-final className="replay-broadcast-final">
          {name}, {score}
        </span>
      ) : (
        <span className="replay-broadcast-foot">
          <span data-replay-line className="replay-broadcast-line">
            {phase === "slow" ? "Deciding move" : `${name}’s run`}
          </span>
          {phase === "slow" ? <span data-replay-slow className="replay-broadcast-slow">½×</span> : null}
        </span>
      )}
      {compact || phase === "end" ? null : (
        <span className="replay-broadcast-bar">
          <span className="replay-broadcast-mark" />
          <span className="replay-broadcast-fill" />
        </span>
      )}
    </div>
  );
}
