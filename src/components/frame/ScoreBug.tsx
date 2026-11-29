import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";

import type { PuzzleType } from "@/lib/duel/types";
import { SCORE_CEILING } from "@/lib/duel/roundMax";
import { contextLine, scoreFace, scoreShare, type ScoreMode } from "@/lib/gameFrame/scoreBug";
import { useReducedMotion } from "@/lib/motion";
import { readLiveScore, wantLiveScore } from "@/lib/rated/liveScore";
import "./score-bug.css";

/**
 * The score bug (stage 2a PR 2, 29 Nov 2026; rules in lib/gameFrame/scoreBug.ts): the compact panel in the game header's
 * right slot, and the Cabinet's score card on a computer. GameLayout provides the round's context (the game and whether it
 * is Practice, a room or the Daily); the arena's panel says it is drawing in the panel. Without a context (a check, the
 * showcase) it draws the figure it is handed under the label it is handed, as FrameScore always did.
 *
 * FrameScore (GameFrame.tsx) is this component: every caller keeps its props, so the routes are unchanged.
 */
export interface ScoreFrame {
  type: PuzzleType | undefined;
  arcade: boolean;
  mode: ScoreMode;
}
export const ScoreFrameContext = createContext<ScoreFrame | null>(null);
/** Where the bug draws: the header (default) or the arena's side panel (larger). */
export type ScorePlace = "header" | "panel";
export const ScorePlaceContext = createContext<ScorePlace>("header");

/** The stage's live run score while `on` (published once a second; null until the first reading). Read only. */
function useLiveRun(on: boolean): number | null {
  const [value, setValue] = useState<number | null>(null);
  useEffect(() => {
    if (!on) return;
    const release = wantLiveScore();
    const read = () => {
      const next = readLiveScore();
      setValue((prev) => (prev === next ? prev : next));
    };
    read();
    const id = setInterval(read, 500);
    return () => {
      clearInterval(id);
      release();
    };
  }, [on]);
  return value;
}

/**
 * The live run score: a large gold number with a very fine gold line under it that fills towards the ceiling (200) at the
 * score's share. The number ticks each time it changes (a small scale settling, transform only); with reduced motion, in the
 * app's setting or the system's, there is no tick and the line steps instead of sliding. The number remounts on each change so
 * the tick runs again; the first reading and the first paint have none.
 */
function LiveScore({ value }: { value: number }) {
  const reduced = useReducedMotion();
  const last = useRef(value);
  const [ticks, setTicks] = useState(0);
  useEffect(() => {
    if (last.current === value) return;
    last.current = value;
    setTicks((n) => n + 1);
  }, [value]);
  return (
    <>
      <span className="game-frame-score-label">Score</span>
      <span key={ticks} data-score-tick={ticks > 0 && !reduced ? "" : undefined} className="game-frame-score-value jz-score-m">
        {value}
      </span>
      <span aria-hidden="true" className="game-frame-score-line">
        <span
          data-score-line-fill
          data-calm={reduced ? "" : undefined}
          className="game-frame-score-line-fill"
          style={{ transform: `scaleX(${scoreShare(value, SCORE_CEILING)})` }}
        />
      </span>
    </>
  );
}

export function ScoreBug({
  label = "Score",
  value,
  note,
  extra,
}: {
  label?: ReactNode;
  value: number | null;
  note?: ReactNode;
  /** Drawn over the block's corner (a room's unread-chat dot); takes no space. */
  extra?: ReactNode;
}) {
  const frame = useContext(ScoreFrameContext);
  const place = useContext(ScorePlaceContext);
  const face = frame ? scoreFace(frame) : null;
  const run = useLiveRun(Boolean(face?.live));
  // The live run score: a gold number and its line.
  if (face?.live) {
    return (
      <div data-frame-score data-score-bug data-score-source="run" data-score-place={place} className="game-frame-score">
        <LiveScore value={run ?? 0} />
        {extra}
      </div>
    );
  }
  // The context, in quiet text: Best n, the room's place, the Daily's. Nothing to show: nothing at all (the block stays in the
  // markup, empty and taking no room, for the header's right slot and its hooks).
  const line = face ? contextLine(face.mode, value, note) : value === null ? null : { source: "legacy", text: note ?? `${label} ${value}` };
  if (!line) {
    return (
      <div data-frame-score data-score-bug data-score-empty data-score-place={place} className="game-frame-score">
        {extra}
      </div>
    );
  }
  return (
    <div data-frame-score data-score-bug data-score-source={line.source} data-score-place={place} className="game-frame-score">
      <span className="game-frame-score-context game-frame-score-note">{line.text as ReactNode}</span>
      {extra}
    </div>
  );
}
