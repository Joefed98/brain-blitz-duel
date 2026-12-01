import { useMemo, type CSSProperties } from "react";

import { CRACKLE_STEPS, crackleStrike } from "@/lib/feel/crackle";

/**
 * LiveWord (stage 4 PR 4.1, 30 Nov 2026; DESIGN.md hard rule 5's one named exception): a word that arrives with a
 * charge. A band of light runs through the letters from left to right (30 ms a letter), then two or three soft gold
 * pulses, then it rests still. Each `strength` a notch stronger: 1 and 2 two pulses (2 a little brighter), 3 three
 * brighter pulses, 4 three bright pulses; `crackle` adds the app's one crackle (lane C's src/lib/feel/crackle.ts, so
 * it follows lane C's tuning) across the word. Under reduced motion the word only fades in (120 ms); Battery saver
 * keeps the light and pulses but drops the crackle.
 *
 * The moving band is a gradient clipped to the text: LiveWord is the only place app chrome may do that. The word
 * itself is plain text (one copy for screen readers); the light, the pulses and the crackle are decorative copies on
 * top, aria-hidden, and every one of them ends invisible, leaving the word in its own colour.
 *
 * Users: stage 4's tier words (Charged, Supercharged, Overload, Lightning; their names live in one file, not here),
 * stage 8's moments, lane C's combo callouts and lane A's Overcharge header.
 */
export type LiveWordProps = {
  text: string;
  /** 1–4: how strong the arrival is (pulses and their brightness). */
  strength?: 1 | 2 | 3 | 4;
  /** The fine crackle across the word (Lightning). */
  crackle?: boolean;
  /** false: the word at rest, with no arrival (a reopened screen, a replay). */
  play?: boolean;
  /** Wait this long before arriving, ms. */
  delayMs?: number;
  /** Unset: gold as text for the theme (--jz-gold-ink). "gold" forces the gold (a dark surface on a light page), "ink" the darker ink. */
  tone?: "gold" | "ink";
  /** A number for the crackle's strike (the same seed draws the same strike). */
  seed?: number;
  className?: string;
};

/** A letter's step in the light's run, and the light's own length after the last letter, ms. */
export const LIVE_WORD_LETTER_MS = 30;
export const LIVE_WORD_LIGHT_MS = 180;
/** One pulse, ms. */
export const LIVE_WORD_PULSE_MS = 480;

/** The arrival's timings for a word: when the pulses start, how many, and when it is still. */
export function liveWordTimings(text: string, strength: 1 | 2 | 3 | 4 = 1): { sweepMs: number; pulses: number; restMs: number } {
  const sweepMs = Math.max(1, [...text].length) * LIVE_WORD_LETTER_MS + LIVE_WORD_LIGHT_MS;
  const pulses = strength >= 3 ? 3 : 2;
  return { sweepMs, pulses, restMs: sweepMs + pulses * LIVE_WORD_PULSE_MS };
}

/** The pulses' peak brightness for each strength. */
const AMP: Record<1 | 2 | 3 | 4, number> = { 1: 0.45, 2: 0.6, 3: 0.85, 4: 1 };

export function LiveWord({ text, strength = 1, crackle = false, play = true, delayMs = 0, tone, seed = 1, className }: LiveWordProps) {
  const { sweepMs, pulses } = liveWordTimings(text, strength);
  // The strike, in a 100 × 24 box stretched over the word: along its bottom edge and up through the letters.
  const strike = useMemo(() => (crackle ? crackleStrike(seed, 100, 24, 2, CRACKLE_STEPS.lightning) : null), [crackle, seed]);
  const style = {
    "--lw-delay": `${delayMs}ms`,
    "--lw-sweep": `${sweepMs}ms`,
    "--lw-pulses": String(pulses),
    "--lw-amp": String(AMP[strength]),
  } as CSSProperties;
  return (
    <span data-jz="live-word" data-play={play ? "" : undefined} data-tone={tone} data-strength={strength} className={`jz-liveword${className ? ` ${className}` : ""}`} style={style}>
      <span className="jz-liveword-text">{text}</span>
      {play ? (
        <>
          <span aria-hidden="true" className="jz-liveword-light">
            {text}
          </span>
          <span aria-hidden="true" className="jz-liveword-pulse">
            {text}
          </span>
          {strike ? (
            <svg aria-hidden="true" className="jz-liveword-crackle" viewBox="0 0 100 24" preserveAspectRatio="none">
              {strike.lines.map((line, i) => (
                <polyline key={i} points={line.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ")} />
              ))}
            </svg>
          ) : null}
        </>
      ) : null}
    </span>
  );
}
