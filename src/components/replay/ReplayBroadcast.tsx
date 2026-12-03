import type { CSSProperties } from "react";

import { LiveTag } from "@/design/components";
import type { HighlightClip } from "@/lib/replay/pick";

/** The stored score's hold after the deciding move (ms): the replay ends on the server's number, then the slim bar. */
export const REPLAY_END_HOLD_MS = 1200;
/** The strip's height under the world (px): the world's box gives it up, so the panel keeps its height. */
export const REPLAY_STRIP_PX = 32;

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
 * The instant replay's broadcast strip (stage 4 PR 4.6; display only, the world itself is the game's own renderer),
 * under the world at the panel's full width so it never covers the game or its own HUD: the REPLAY tag, the caption
 * ("Sam's run", "Deciding move" with ½×, then "Final score"), the corner bug on the right (the game, then the stored
 * score once the replay ends on it), and a thin progress bar marking the deciding move. Every number on it is the
 * server's stored score; nothing is counted on the phone.
 */
export function ReplayBroadcast({
  phase,
  game,
  name,
  score,
  bar,
}: {
  phase: ReplayPhase;
  game: string;
  name: string;
  score: number;
  bar: { at: number; from: number; to: number };
}) {
  const style = {
    "--rb-at": (phase === "end" ? 1 : bar.at).toFixed(4),
    "--rb-from": bar.from.toFixed(4),
    "--rb-to": bar.to.toFixed(4),
  } as CSSProperties;
  return (
    <div data-replay-broadcast={phase} className="replay-broadcast" style={style} aria-hidden="true">
      <span className="replay-broadcast-row">
        <LiveTag kind="replay" className="shrink-0" />
        <span data-replay-line className="replay-broadcast-line">
          {phase === "slow" ? "Deciding move" : phase === "end" ? "Final score" : `${name}’s run`}
        </span>
        {phase === "slow" ? <span data-replay-slow className="replay-broadcast-slow">½×</span> : null}
        <span data-replay-bug className="replay-broadcast-bug">
          <span className="replay-broadcast-game">{game}</span>
          {phase === "end" ? <span className="replay-broadcast-score">{score}</span> : null}
        </span>
      </span>
      <span className="replay-broadcast-bar">
        <span className="replay-broadcast-mark" />
        <span className="replay-broadcast-fill" />
      </span>
    </div>
  );
}

/** Over the world for the hold only: the winner and their stored score ("Sam, 197"), the replay's last word. */
export function ReplayFinalCard({ name, score }: { name: string; score: number }) {
  return (
    <span data-replay-final className="replay-final" aria-hidden="true">
      {name}, {score}
    </span>
  );
}
