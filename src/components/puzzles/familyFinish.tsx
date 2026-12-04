import { useEffect, useId, useRef, useState, type ReactNode } from "react";

import { claimFinishMoment } from "@/lib/fx/finishMoment";
import { demoHushed } from "@/lib/sound";

import "@/polish-word/family-finish.css";

/**
 * Stage 12's family finishes (F1–F3): a game's own finish drawn on its board, every run (Joe: never only strong ones).
 * The stage turns `active` true at its finish moment (a solve, or the end of a run that runs the clock); the hook claims
 * the round's finish (claimFinishMoment: the shared "Final tally" / "At the buzzer" overlay steps aside, and the reveal
 * waits for this one) and answers true for `ms`, then false. Display only: nothing here touches the answer, the
 * submission, the clock or a score. Intro demos (hushed) play nothing.
 */
export function useFamilyFinish(active: boolean, type: string, ms: number, claim = true): boolean {
  const [shown, setShown] = useState(false);
  const played = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (!active || played.current || demoHushed()) return;
    played.current = true;
    // A solve already has the signature beat (its own hold and finish slot): a solve-only finish shows without claiming.
    if (claim && !claimFinishMoment(type, ms)) return;
    setShown(true);
    timer.current = setTimeout(() => setShown(false), ms);
  }, [active, type, ms, claim]);
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);
  return shown;
}

/** One word on the wall. */
export interface WallWord {
  word: string;
  /** The word using every tile (Nucleus): stamped with the moment's name. */
  everyTile?: boolean;
}

/** How many words the wall shows before "+N more". */
export const WALL_MAX = 9;

/**
 * The word wall: over the board, the round's count in big type, then the words dropping in longest first, the best one
 * lifted on gold. A word that used every tile is stamped EVERY TILE. Every element ends visible; under reduced motion
 * it fades in still (family-finish.css).
 */
export function FinishWordWall({ count, words, stamp }: { count: ReactNode; words: readonly WallWord[]; stamp?: string }) {
  const sorted = [...words].sort((a, b) => b.word.length - a.word.length || a.word.localeCompare(b.word));
  const shown = sorted.slice(0, WALL_MAX);
  const more = sorted.length - shown.length;
  return (
    <div data-finish-wall="" aria-hidden="true">
      <div data-finish-wall-head="">{count}</div>
      <ul data-finish-wall-words="">
        {shown.map((w, i) => (
          <li key={w.word} data-best={i === 0 ? "" : undefined} style={{ ["--fw-i" as string]: i }}>
            {w.word}
            {w.everyTile && stamp ? <span data-finish-wall-stamp="">{stamp}</span> : null}
          </li>
        ))}
        {more > 0 ? (
          <li data-finish-wall-more="" style={{ ["--fw-i" as string]: shown.length }}>
            +{more} more
          </li>
        ) : null}
      </ul>
    </div>
  );
}

/** A stamp slammed onto the board (Slider's ON PAR, Counterweight's DEAD LEVEL…): gold metal, slightly turned. */
export function FinishStamp({ text, sub }: { text: string; sub?: string }) {
  return (
    <div data-finish-stamp="" aria-hidden="true">
      <span>{text}</span>
      {sub ? <small>{sub}</small> : null}
    </div>
  );
}

/** How long a solve's family finish runs: it ends as the signature beat (1.0 s after the solve) takes over. */
export const SOLVE_FINISH_MS = 1150;

/** One step of a Number finish: a scale, a jug or an equation's result. */
export type FinishStepKind = "scale" | "jug" | "result";

function StepPicture({ kind, label, id }: { kind: FinishStepKind; label?: string | undefined; id: string }) {
  if (kind === "result") return <span data-step-result="">{label}</span>;
  if (kind === "scale")
    return (
      <svg viewBox="0 0 48 40" data-step-scale="" aria-hidden="true">
        <path d="M24 12 L24 36 M14 36 H34" data-step-post="" />
        <g data-step-beam="">
          <path d="M6 12 H42" />
          <path d="M6 12 L2 22 H10 Z M42 12 L38 22 H46 Z" data-step-pan="" />
        </g>
        <path d="M24 12 L24 4" data-step-pointer="" />
      </svg>
    );
  return (
    <svg viewBox="0 0 36 44" data-step-jug="" aria-hidden="true">
      <defs>
        <clipPath id={id}>
          <path d="M8 6 H28 L30 40 H6 Z" />
        </clipPath>
      </defs>
      <rect x="0" y="0" width="36" height="44" data-step-fill="" clipPath={`url(#${id})`} />
      <path d="M8 6 H28 L30 40 H6 Z" data-step-glass="" />
      <path d="M4 16 H32" data-step-mark="" />
    </svg>
  );
}

/**
 * The Number family's finish ("the sum closes"): the round's steps in a row over the board, each landing gold in turn,
 * the last one striking, with the round's line under them ("4 of 4 scales level"). Solve-only; every element ends
 * visible; reduced motion fades it in still.
 */
export function FinishSteps({ kind, count, labels, line }: { kind: FinishStepKind; count: number; labels?: readonly string[]; line: string }) {
  const n = Math.max(1, Math.min(6, count));
  const base = useId().replace(/:/g, "");
  return (
    <div data-finish-steps={kind} aria-hidden="true">
      <div data-finish-steps-row="">
        {Array.from({ length: n }, (_, i) => (
          <span key={i} data-finish-step="" data-last={i === n - 1 ? "" : undefined} style={{ ["--fs-i" as string]: i }}>
            <StepPicture kind={kind} label={labels?.[i]} id={`${base}-jug-${i}`} />
          </span>
        ))}
      </div>
      <div data-finish-steps-line="">{line}</div>
    </div>
  );
}
