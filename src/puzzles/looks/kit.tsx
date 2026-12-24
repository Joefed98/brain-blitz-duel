/**
 * Small shared pieces of the December looks build's four Word games (Lookout, Roundabout, Nucleus, Word Thief): the
 * finish clock, the four-point star and the game button. Display only: nothing here reads or writes an answer or a score.
 * Styles: src/polish-word/looks/kit.css.
 */
import type { ButtonHTMLAttributes, CSSProperties } from "react";

import { WordButton, type PlayTone } from "@/components/frame/Placement";
import type { RoundEndMoment } from "@/lib/roundEnd/moment";
import "@/polish-word/looks/kit.css";

export interface LookFinish {
  kind: "win" | "loss";
  cause: string | null;
  /** The settled last frame: reduced motion, and from the box on. */
  still: boolean;
  /** The performance box is up over the settled board. */
  boxed: boolean;
  /** `--fin`: how long the finish has already run, as a negative delay every keyframe adds its own start to. */
  style: CSSProperties;
}

/** What a finish layer draws from the round's one live moment (null while the round is played). */
export function lookFinish(moment: RoundEndMoment | null): LookFinish | null {
  if (!moment) return null;
  const { outcome } = moment;
  const still = moment.still || moment.phase !== "finish";
  const ran = still ? 0 : Math.max(0, performance.now() - moment.startedAt);
  return { kind: outcome.result, cause: outcome.result === "loss" ? outcome.cause : null, still, boxed: moment.phase === "box", style: { ["--fin" as string]: `${-Math.round(ran)}ms` } };
}

/** A four-point star of light, centred on its box. */
export function Spark({ className = "", style }: { className?: string; style?: CSSProperties }) {
  return (
    <svg aria-hidden="true" viewBox="-50 -50 100 100" className={`wk-spark ${className}`} style={style}>
      <path d="M-50 0Q-7 -3 0 -26Q7 -3 50 0Q7 3 0 26Q-7 3 -50 0Z" fill="currentColor" />
    </svg>
  );
}

export { NoInstructions } from "@/components/frame/Placement";

/** The Word games' shared button (components/frame/Placement.tsx), named by this category's signed tones. */
const LOOK_TONE = { lilac: "lilac", violet: "lilac", peach: "peach", gold: "honey", sky: "sky", teal: "teal" } as const satisfies Record<string, PlayTone>;
export type LookButtonTone = keyof typeof LOOK_TONE;

export function LookButton({ tone, className = "", ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { tone: LookButtonTone }) {
  return <WordButton {...rest} tone={LOOK_TONE[tone]} className={`wk-btn ${className}`} />;
}
