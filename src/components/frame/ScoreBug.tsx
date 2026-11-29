import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";

import { AnimatedScore } from "@/components/duel/AnimatedScore";
import type { PuzzleType } from "@/lib/duel/types";
import { scoreFace, type ScoreMode } from "@/lib/gameFrame/scoreBug";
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
 * The live run score: the number, with a quick subtle tick each time it changes (a small scale settling, transform only; an
 * opacity fade under reduced motion, in the app's setting or the system's). It remounts on each change so the animation runs
 * again; the first reading and the first paint have none.
 */
function LiveNumber({ value }: { value: number }) {
  const reduced = useReducedMotion();
  const last = useRef(value);
  const [ticks, setTicks] = useState(0);
  useEffect(() => {
    if (last.current === value) return;
    last.current = value;
    setTicks((n) => n + 1);
  }, [value]);
  return (
    <span key={ticks} data-score-tick={ticks > 0 ? (reduced ? "calm" : "tick") : undefined} className="game-frame-score-value jz-score-s">
      {value}
    </span>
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
  const shownValue = face?.live ? (run ?? 0) : value;
  // Nothing to show (no best yet): the block draws nothing at all. It stays in the markup (the header's right slot and its
  // hooks), empty and taking no room.
  if (shownValue === null) {
    return (
      <div data-frame-score data-score-bug data-score-empty data-score-place={place} className="game-frame-score">
        {extra}
      </div>
    );
  }
  // The label: the face's own ("Score", "Best"), or in a room or the Daily the place over the total.
  const label_ = !face ? label : face.placeAsLabel && note ? note : face.label;
  const note_ = !face ? note : face.note === "given" ? note : face.note === "best" ? (value !== null ? `Best ${value}` : null) : null;
  return (
    <div data-frame-score data-score-bug data-score-source={face?.source ?? "given"} data-score-place={place} className="game-frame-score">
      <span className="game-frame-score-label">{label_}</span>
      {face?.live ? (
        <LiveNumber value={shownValue} />
      ) : (
        <AnimatedScore value={shownValue} className="game-frame-score-value jz-score-s" />
      )}
      {note_ ? <span className="game-frame-score-note">{note_}</span> : null}
      {extra}
    </div>
  );
}
