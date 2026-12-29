import { FitText } from "@/components/app/FitText";
import { createContext, useContext, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";

import type { PuzzleType } from "@/lib/duel/types";
import { SCORE_CEILING } from "@/lib/duel/roundMax";
import { useOvercharge } from "@/lib/feel/useOvercharge";
import { useHeaderClock } from "@/lib/gameFrame/headerClock";
import { contextLine, overchargeLine, scoreFace, scoreShare, type ScoreMode } from "@/lib/gameFrame/scoreBug";
import { useReducedMotion } from "@/lib/motion";
import { isScoreInHeader, readLiveScore, wantLiveScore, watchScoreInHeader } from "@/lib/rated/liveScore";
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
function LiveScore({ value, best }: { value: number; best: number | null }) {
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
      <span aria-hidden="true" className="game-frame-score-track">
        <span className="game-frame-score-line">
          <span
            data-score-line-fill
            data-calm={reduced ? "" : undefined}
            className="game-frame-score-line-fill"
            style={{ transform: `scaleX(${scoreShare(value, SCORE_CEILING)})` }}
          />
        </span>
        {/* Arcade Practice: your best on this game, a small cyan tick on the line (--jz-cyan); none before a first best. */}
        {best !== null ? <span data-score-best className="game-frame-score-tick" style={{ left: `${scoreShare(best, SCORE_CEILING) * 100}%` }} /> : null}
      </span>
      {best !== null ? <span className="sr-only">Best {best}</span> : null}
    </>
  );
}

export function ScoreBug({
  label = "Score",
  value,
  note,
  extra,
  stored = null,
}: {
  label?: ReactNode;
  value: number | null;
  note?: ReactNode;
  /** Drawn over the block's corner (a room's unread-chat dot); takes no space. */
  extra?: ReactNode;
  /**
   * The round's stored score once this player's result is in (a room's arcade round after finishing, stage 3 PR 5): the
   * live figure then shows it instead of the stage's reading, which is 0 when the stage holds no finished run (a reload).
   */
  stored?: number | null;
}) {
  const frame = useContext(ScoreFrameContext);
  const place = useContext(ScorePlaceContext);
  // A listed game whose table stopped drawing its score (lib/rated/liveScore.ts scoreInHeader) shows it here.
  const carried = useSyncExternalStore(watchScoreInHeader, isScoreInHeader, () => false);
  const rule = frame ? scoreFace(frame) : null;
  const face = rule && carried && frame?.arcade ? { ...rule, live: true } : rule;
  const run = useLiveRun(Boolean(face?.live) && stored === null);
  // Overcharge (lane C's 8 s window; the header build, 30 Nov 2026): "Double points · 6s" in the sub-line under the figure, in
  // gold, and the fine line glows (CSS, [data-overcharge]); nothing beside the number and no pill. Read only.
  // Since 4 Dec 2026 (Joe): in the header the text stands on the round line instead (HeaderLine); the panel keeps its sub-line.
  const overcharge = useOvercharge();
  const clock = useHeaderClock();
  const sub = overcharge.active && place === "panel" ? (
    <span data-score-overcharge className="game-frame-score-sub">
      {overchargeLine(overcharge.msLeft)}
    </span>
  ) : null;
  // Hybrid A (Dec 2026): the phone header stays the same through Overcharge (no attribute, no glow); the panel keeps both.
  const ocAttr = overcharge.active && place === "panel" ? "" : undefined;
  // The live run score: a gold number and its line (and, in arcade Practice, your best as a tick on it).
  if (face?.live) {
    return (
      <div data-frame-score data-score-bug data-score-source="run" data-score-place={place} data-overcharge={ocAttr} className="game-frame-score">
        <LiveScore value={stored ?? run ?? 0} best={face.mode === "practice" ? value : null} />
        {sub}
        {extra}
      </div>
    );
  }
  // A live round's own clock (lib/gameFrame/headerClock.ts: Hundred Metres' race time): the header's, and on a computer the side
  // panel's, which stands in for the header there (24 Dec 2026).
  if (clock) {
    return (
      <div data-frame-score data-score-bug data-score-source="clock" data-score-place={place} className="game-frame-score">
        <span data-header-clock className="game-frame-score-value jz-score-m">
          {clock.text}
        </span>
        {extra}
      </div>
    );
  }
  // The context, in quiet text: Practice's best, a room puzzle's place. Nothing to show: nothing at all (the block stays in the
  // markup, empty and taking no room, for the header's right slot and its hooks), except Overcharge's sub-line.
  const line = face ? contextLine(face.mode, value, note, frame?.arcade ?? false) : value === null ? null : { source: "legacy", text: note ?? `${label} ${value}` };
  if (!line) {
    return (
      <div data-frame-score data-score-bug data-score-empty={sub ? undefined : ""} data-score-place={place} data-overcharge={ocAttr} className="game-frame-score">
        {sub}
        {extra}
      </div>
    );
  }
  // Hybrid A's practice best in the header: "Best" small and quiet before the gold number (the signed mockup).
  if (line.source === "best" && place === "header" && value !== null) {
    return (
      <div data-frame-score data-score-bug data-score-source="best" data-score-place={place} className="game-frame-score">
        <span className="game-frame-score-best-label">Best</span>
        <span className="game-frame-score-value jz-score-m">{value}</span>
        {sub}
        {extra}
      </div>
    );
  }
  return (
    <div data-frame-score data-score-bug data-score-source={line.source} data-score-place={place} data-overcharge={ocAttr} className="game-frame-score">
      <FitText className="game-frame-score-context game-frame-score-note">{line.text as ReactNode}</FitText>
      {sub}
      {extra}
    </div>
  );
}
