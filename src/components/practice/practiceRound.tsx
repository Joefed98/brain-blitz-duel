import { warmCardsPicture } from "../duel/cardPicture";
import { useEffect, useState, type ComponentProps, type ComponentType } from "react";

import { INTRO_COUNTDOWN_MS, INTRO_MS } from "@/lib/duel/types";
import { loadsFirst, roundLoadsDone } from "@/lib/loadLane";

type Parts = typeof import("./practiceRoundParts");

let parts: Parts | null = null;
let loading: Promise<Parts> | null = null;

/**
 * Loads the practice round's screens (practiceRoundParts.ts, speed fix F1). Asked for beside each deal, so by the time
 * the intro shows they are in memory; a failed load is retried on the next ask.
 */
export function loadPracticeRound(): Promise<Parts> {
  if (parts) return Promise.resolve(parts);
  if (!loading) {
    loading = import("./practiceRoundParts").then(
      (m) => (parts = m),
      (error: unknown) => {
        loading = null;
        throw error;
      },
    );
    // Music waits for it (loadLane.ts).
    void loadsFirst(loading).catch(() => undefined);
  }
  return loading;
}

/** The loaded module, or null before the first deal asked for it (a round on screen always has it). */
export function loadedPracticeRound(): Parts | null {
  return parts;
}

type RevealParts = typeof import("./practiceRevealParts");

let revealParts: RevealParts | null = null;
let revealLoading: Promise<RevealParts> | null = null;

/**
 * Loads what follows the round (practiceRevealParts.ts). Asked for when the round's intro shows, so the round never waits
 * for it and it is in memory by the buzzer; the reveal asks again if that load failed.
 */
export function loadPracticeReveal(): Promise<RevealParts> {
  if (revealParts) return Promise.resolve(revealParts);
  revealLoading ??= import("./practiceRevealParts").then(
    (m) => (revealParts = m),
    (error: unknown) => {
      revealLoading = null;
      throw error;
    },
  );
  return revealLoading;
}

/**
 * One of the round's screens, drawn at once when loaded; otherwise it suspends (the route's Suspense shows the
 * "Making a puzzle" line) until the module arrives. A plain component, never React.lazy, so a loaded module costs no
 * extra frame (lazy() always waits a tick, which would flash the fallback before the intro).
 */
function partOf<M extends object, K extends keyof M & string>(now: () => M | null, load: () => Promise<M>, key: K): M[K] {
  const Part = (props: object) => {
    const loaded = now();
    if (!loaded) throw load();
    const Real = loaded[key] as unknown as ComponentType<object>;
    return <Real {...props} />;
  };
  Part.displayName = `PracticeRound(${key})`;
  return Part as unknown as M[K];
}
const part = <K extends keyof Parts & string>(key: K): Parts[K] => partOf<Parts, K>(() => parts, loadPracticeRound, key);
const revealPart = <K extends keyof RevealParts & string>(key: K): RevealParts[K] => partOf<RevealParts, K>(() => revealParts, loadPracticeReveal, key);

export const AnswerReveal = revealPart("AnswerReveal");
export const NoClockReveal = revealPart("NoClockReveal");
const Intro = part("RoundIntro");
/** How long an instructions screen is up, and a round is being played, before what follows the round starts loading. */
const REVEAL_AFTER_INTRO_MS = 2500;
const REVEAL_AFTER_START_MS = 1500;

/** Loads what follows the round `after` ms from now, unless this screen goes first. Null: not from this screen. */
function useLoadReveal(after: number | null, type: string): void {
  useEffect(() => {
    if (after === null) return;
    let live = true;
    // Never while the game or its first sounds are still on the line (loadLane.ts).
    const timer = window.setTimeout(async () => {
      await roundLoadsDone();
      if (live) {
        warmCardsPicture(type);
        void loadPracticeReveal().catch(() => undefined);
      }
    }, after);
    return () => {
      live = false;
      window.clearTimeout(timer);
    };
  }, [after, type]);
}

/**
 * The round's intro. A player reading it gives the reveal its time to load; a quick start's 3-2-1 and the game coming in
 * after it are left alone (the reveal then loads once the round is under way: PracticeGameStage).
 */
export function RoundIntro(props: ComponentProps<Parts["RoundIntro"]>) {
  const [reading] = useState(() => INTRO_MS - (Date.now() - props.startedAt) > INTRO_COUNTDOWN_MS + 2 * REVEAL_AFTER_INTRO_MS);
  // The final table uses the game's own art. Give it the count as well,
  // including on quick starts where the answer group waits for play.
  useEffect(() => warmCardsPicture(props.type), [props.type]);
  useLoadReveal(reading ? REVEAL_AFTER_INTRO_MS : null, props.type);
  return <Intro {...props} />;
}
export const FrameScore = part("FrameScore");
/** The game's own stage inside SteadyOrPlain (GameStage, the loaded game's Stage), as the route drew it before. */
export function PracticeGameStage(props: Omit<ComponentProps<Parts["SteadyOrPlain"]>, "Stage">) {
  useLoadReveal(REVEAL_AFTER_START_MS, props.puzzle.type);
  if (!parts) throw loadPracticeRound();
  const { SteadyOrPlain, GameStage } = parts;
  return <SteadyOrPlain Stage={GameStage} {...props} />;
}
export const PuzzleHelp = part("PuzzleHelp");
export const TimerBar = part("TimerBar");
export const SaveDemoButton = revealPart("SaveDemoButton");
export const OfflineRunResult = revealPart("OfflineRunResult");
export const ChallengeAFriendButton = revealPart("ChallengeAFriendButton");
