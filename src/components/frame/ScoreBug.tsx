import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";

import { AnimatedScore } from "@/components/duel/AnimatedScore";
import type { PuzzleType } from "@/lib/duel/types";
import { scoreFace, type ScoreMode } from "@/lib/gameFrame/scoreBug";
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

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/**
 * The header's plate only draws where the block's own content fits it. The plate is the bare block plus 8 px of padding taken
 * out of its margins, so it is exactly 8 px wider than the bare block; if the widest of the label, number and note is wider
 * than the bare block (a three-digit total or "Best 132" on a 360 px phone, with the menu and the avatar slot beside it),
 * `data-score-fit="tight"` draws the block bare, as it always was. Measured before paint and whenever the block, or what is in
 * it, changes size; the attribute is the DOM's alone (React never sets it), as the goal line's data-fit is.
 */
function useFitPlate(ref: { current: HTMLDivElement | null }, on: boolean): void {
  useIsoLayoutEffect(() => {
    const el = ref.current;
    if (!on || !el) return;
    const fit = () => {
      const tight = el.hasAttribute("data-score-fit");
      const bare = el.getBoundingClientRect().width - (tight ? 0 : 8);
      const inner = Math.max(0, ...Array.from(el.children, (c) => (c as HTMLElement).getBoundingClientRect().width));
      if (inner > bare + 0.5) el.setAttribute("data-score-fit", "tight");
      else el.removeAttribute("data-score-fit");
    };
    fit();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(fit);
    observer.observe(el);
    for (const child of Array.from(el.children)) observer.observe(child);
    return () => observer.disconnect();
  });
}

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
  const root = useRef<HTMLDivElement | null>(null);
  useFitPlate(root, place === "header");
  const shownLabel = face ? face.label : label;
  const shownValue = face?.live ? (run ?? 0) : value;
  const shownNote = !face ? note : face.note === "given" ? note : face.note === "best" ? (value !== null ? `Best ${value}` : null) : null;
  return (
    <div ref={root} data-frame-score data-score-bug data-score-source={face?.source ?? "given"} data-score-place={place} className="game-frame-score">
      <span className="game-frame-score-label">{shownLabel}</span>
      {shownValue === null ? (
        <span className="game-frame-score-value">–</span>
      ) : (
        <AnimatedScore value={shownValue} quiet={face?.live ?? false} durationMs={face?.live ? 300 : 450} className="game-frame-score-value" />
      )}
      {shownNote ? <span className="game-frame-score-note">{shownNote}</span> : null}
      {extra}
    </div>
  );
}
