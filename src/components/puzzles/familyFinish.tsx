import { useEffect, useId, useRef, useState, type ReactNode } from "react";

import { claimFinishMoment, FINISH_VERDICT_EVENT, holdForFamilyFinish, type FinishVerdictDetail } from "@/lib/fx/finishMoment";
import { SIGNATURE_DELAY_MS, SIGNATURE_MOMENT_MS } from "@/lib/fx/signature";
import { demoHushed } from "@/lib/sound";

import "@/polish-word/family-finish.css";

/**
 * Stage 12's family finishes (F1–F3): a game's own finish drawn on its board, every run (Joe: never only strong ones).
 * The stage turns `active` true at its finish moment (a solve, or the end of a run that runs the clock); the hook claims
 * the round's finish (claimFinishMoment: the shared "Final tally" / "At the buzzer" overlay steps aside, and the reveal
 * waits for this one) and answers true for `ms`, then false. Display only: nothing here touches the answer, the
 * submission, the clock or a score. Intro demos (hushed) play nothing.
 */
export function useFamilyFinish(active: boolean, type: string, ms: number, claim = true, afterMs = 0): boolean {
  const [shown, setShown] = useState(false);
  const played = useRef(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => {
    if (!active || played.current || demoHushed()) return;
    played.current = true;
    // Joe's rule (5 Dec 2026): the game's own moment (and on a solve the signature beat) plays first and in full; the
    // finish shows `afterMs` later. A run's finish claims the round for both (the shared overlay stays away and the
    // reveal waits); every finish notes its end, so a beat's hold (a solve, or a strong run) stretches to it too.
    if (claim && !claimFinishMoment(type, afterMs + ms)) return;
    holdForFamilyFinish(type, Date.now() + afterMs + ms);
    timers.current.push(
      setTimeout(() => setShown(true), afterMs),
      setTimeout(() => setShown(false), afterMs + ms),
    );
  }, [active, type, ms, claim, afterMs]);
  useEffect(() => () => {
    for (const t of timers.current) clearTimeout(t);
  }, []);
  return shown;
}

/** How long a game's own end moment runs (Eagle Eye's take-off, Labyrinth's trace, Brimful's jugs, Flash's Done…). */
export const OWN_MOMENT_MS = 1100;

/** A solve's family finish starts once the signature beat (and a perfect run's moment name) is over: 1.95 s. */
export const BEAT_CLEAR_MS = SIGNATURE_DELAY_MS + SIGNATURE_MOMENT_MS;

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

/** How long a solve's family finish shows, after the beat: with BEAT_CLEAR_MS inside FAMILY_HOLD_MAX_MS (2.8 s). */
export const SOLVE_FINISH_MS = 800;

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

/** One mark in a tally's row: a link, a hit, a shot, a reaction. */
export type FinishMark = "gold" | "hit" | "diamond" | "miss" | "break" | "empty";

/** How long an every-run family finish shows (and holds the reveal): inside FINISH_HOLD_MAX_MS. */
export const RUN_FINISH_MS = 1800;

/** An every-run finish that waits for the beat (a strong run's, or a solve's): ends inside FAMILY_HOLD_MAX_MS (2.8 s). */
export const AFTER_BEAT_FINISH_MS = 850;

/** An every-run finish that follows the game's own moment: the two together stay inside FINISH_HOLD_MAX_MS (2.6 s). */
export const AFTER_FINISH_MS = 1400;

/**
 * The Speed and Attention families' finish (F2): over the board, an optional picture (a spark line, a sky of shots),
 * a row of marks landing in turn, the round's count in big type ("31 links") and, when it was earned, the perfect
 * moment's name stamped on gold. Drawn in the category's colour (`tone`). Every element ends visible; reduced motion
 * fades it in still (family-finish.css).
 */
export function FinishTally({
  tone,
  head,
  sub,
  marks,
  picture,
  moment,
  place = "over",
}: {
  tone: "speed" | "attention";
  /** "over": the whole board under a dark wash; "band": a strip along the board's bottom, the board left in view. */
  place?: "over" | "band";
  head: ReactNode;
  sub?: ReactNode;
  marks?: readonly FinishMark[];
  picture?: ReactNode;
  moment?: string | null | undefined;
}) {
  const n = marks?.length ?? 0;
  const step = n > 0 ? Math.max(12, Math.min(70, Math.round(640 / n))) : 0;
  return (
    <div
      data-finish-tally={tone}
      data-place={place}
      aria-hidden="true"
      style={{ ["--ff-accent" as string]: `var(--category-${tone})`, ["--fm-step" as string]: `${step}ms` }}
    >
      {picture}
      {marks && n > 0 ? (
        <div data-finish-marks="" data-dense={n > 24 ? "" : undefined}>
          {marks.map((m, i) => (
            <i key={i} data-mark={m} style={{ ["--fm-i" as string]: i }} />
          ))}
        </div>
      ) : null}
      <div data-finish-tally-head="">{head}</div>
      {sub ? <div data-finish-tally-sub="">{sub}</div> : null}
      {moment ? <div data-finish-tally-moment="">{moment}</div> : null}
    </div>
  );
}

/**
 * The server's verdict on this round, for a stage whose finish waits for it (Bomb Defusal: the solution is server-only, so
 * the phone can't tell a defuse from an explosion at the press): null until it lands. Display only.
 */
export function useLandedVerdict(type: string): boolean | null {
  const [correct, setCorrect] = useState<boolean | null>(null);
  useEffect(() => {
    const on = (event: Event) => {
      const detail = (event as CustomEvent<FinishVerdictDetail>).detail;
      if (detail?.type === type) setCorrect(detail.isCorrect);
    };
    window.addEventListener(FINISH_VERDICT_EVENT, on);
    return () => window.removeEventListener(FINISH_VERDICT_EVENT, on);
  }, [type]);
  return correct;
}
