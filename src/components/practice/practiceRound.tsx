import type { ComponentProps, ComponentType } from "react";

type Parts = typeof import("./practiceRoundParts");

let parts: Parts | null = null;
let loading: Promise<Parts> | null = null;

/**
 * Loads the practice round's screens (practiceRoundParts.ts, speed fix F1). Asked for beside each deal, so by the time
 * the intro shows they are in memory; a failed load is retried on the next ask.
 */
export function loadPracticeRound(): Promise<Parts> {
  if (parts) return Promise.resolve(parts);
  loading ??= import("./practiceRoundParts").then(
    (m) => (parts = m),
    (error: unknown) => {
      loading = null;
      throw error;
    },
  );
  return loading;
}

/** The loaded module, or null before the first deal asked for it (a round on screen always has it). */
export function loadedPracticeRound(): Parts | null {
  return parts;
}

/**
 * One of the round's screens, drawn at once when loaded; otherwise it suspends (the route's Suspense shows the
 * "Making a puzzle" line) until the module arrives. A plain component, never React.lazy, so a loaded module costs no
 * extra frame (lazy() always waits a tick, which would flash the fallback before the intro).
 */
function part<K extends keyof Parts>(key: K): Parts[K] {
  const Part = (props: object) => {
    if (!parts) throw loadPracticeRound();
    const Real = parts[key] as unknown as ComponentType<object>;
    return <Real {...props} />;
  };
  Part.displayName = `PracticeRound(${String(key)})`;
  return Part as unknown as Parts[K];
}

export const AnswerReveal = part("AnswerReveal");
export const RoundIntro = part("RoundIntro");
export const FrameScore = part("FrameScore");
/** The game's own stage inside SteadyOrPlain (GameStage, the loaded game's Stage), as the route drew it before. */
export function PracticeGameStage(props: Omit<ComponentProps<Parts["SteadyOrPlain"]>, "Stage">) {
  if (!parts) throw loadPracticeRound();
  const { SteadyOrPlain, GameStage } = parts;
  return <SteadyOrPlain Stage={GameStage} {...props} />;
}
export const PuzzleHelp = part("PuzzleHelp");
export const TimerBar = part("TimerBar");
export const FirstGameWin = part("FirstGameWin");
export const SaveDemoButton = part("SaveDemoButton");
export const OfflineRunResult = part("OfflineRunResult");
export const ChallengeAFriendButton = part("ChallengeAFriendButton");
