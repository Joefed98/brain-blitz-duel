/**
 * Browser page for scripts/shots/looks-word-b.ts (the December looks build, Word part B): the real play screen
 * (PhoneShell, GameLayout, the puzzle frame) round one game's real Stage on a real deal, with stage state, the clock and
 * the round-end moment handed in, so a mid-play board, a frame of a finish and the performance box can be drawn at rest.
 * `window.__look` carries the round; every live check is the real server check, run in Node. Never imported by the app.
 */
import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import "../../src/styles.css";
import { FrameScore } from "@/components/duel/GameFrame";
import { GameLayout, PhoneShell } from "@/components/duel/PhoneShell";
import { TimerBar } from "@/components/duel/TimerBar";
import { PerformanceBoxContext, type PerformanceBox } from "@/components/roundEnd/performanceBox";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { useStageState } from "@/lib/duel/stageState";
import type { PuzzleData, PuzzleType } from "@/lib/duel/types";
import { setRoundEndMoment, setRoundEndRevealed, type RoundEndMoment } from "@/lib/roundEnd/moment";
import { letterWheelPuzzle } from "@/puzzles/letterWheel";
import { wordSearchPuzzle } from "@/puzzles/wordSearch";
import { wordsmithPuzzle } from "@/puzzles/wordsmith";
import { wordThiefPuzzle } from "@/puzzles/wordThief";
import type { PuzzleDefinition } from "@/puzzles/types";

const DEFS: Partial<Record<PuzzleType, PuzzleDefinition>> = { wordsearch: wordSearchPuzzle, letterwheel: letterWheelPuzzle, wordsmith: wordsmithPuzzle, wordthief: wordThiefPuzzle };

export interface LookRound {
  type: PuzzleType;
  /** The finish has the answers, as once Practice or the Daily has graded the round (looks-word-b.ts fills them in). */
  knows?: boolean;
  answers?: PuzzleData;
  view: "play" | "reveal" | "intro";
  puzzle: PuzzleData;
  /** Stage state by name; an array tagged {$set: []} becomes a Set. */
  state: Record<string, unknown>;
  msLeft: number;
  limitMs: number;
  locked?: boolean;
  /** The live move check's answer to an empty list, as if these moves had been sent (Word Thief keeps its own list). */
  played?: string;
  /** A finish or box held at `at` of its run (0 to 1). */
  moment?: { phase: "finish" | "box"; outcome: RoundEndMoment["outcome"]; ms: number; at: number; still?: boolean; live?: boolean };
  /** The box's values, already counted to where the picture has them. */
  box?: Omit<PerformanceBox, "button" | "still"> & { button: boolean };
  reveal?: { answer: string; correct: boolean; msRemaining: number; extra: Record<string, unknown> | null };
}

const w = window as unknown as {
  __look: LookRound;
  __lookWord?: (word: string, found: string[], path: number[]) => Promise<unknown>;
  __lookMoves?: (moves: string) => Promise<unknown>;
  __lookSubmitted?: string;
};
const round = w.__look;
const key = "look";

function Seed({ children }: { children: React.ReactNode }) {
  for (const [name, value] of Object.entries(round.state)) {
    // eslint-disable-next-line react-hooks/rules-of-hooks -- one fixed list per page
    useStageState(key, name, () => (value && typeof value === "object" && "$set" in value ? new Set((value as { $set: unknown[] }).$set) : value));
  }
  return <>{children}</>;
}

function Play() {
  const def = DEFS[round.type]!;
  const Stage = def.Stage;
  const [startedAt] = useState(() => Date.now() - (round.limitMs - round.msLeft));
  const [, tick] = useState(0);
  const box = round.box;
  const Box = def.roundEnd?.Box;
  useEffect(() => {
    const id = window.setInterval(() => tick((n) => n + 1), 250);
    return () => window.clearInterval(id);
  }, []);
  return (
    <PhoneShell constrained gameScreen play gameType={round.type}>
      <GameLayout
        label="Practice"
        level={(round.puzzle as { level?: never }).level}
        title={gameDisplayName(round.type)}
        score={<FrameScore label="Best" value={null} />}
        timer={<TimerBar msRemaining={round.msLeft} totalMs={round.limitMs} active />}
        locked={false}
        overlay={
          box && Box ? (
            <PerformanceBoxContext.Provider value={{ ...box, button: { label: "Continue", onPress: () => undefined }, still: Boolean(round.moment?.still) }}>
              <div data-look-box-host="" style={{ position: "absolute", inset: 0, zIndex: 40, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <Box />
              </div>
            </PerformanceBoxContext.Provider>
          ) : null
        }
      >
        <Seed>
          <Stage
            puzzle={round.puzzle}
            stateKey={key}
            locked={Boolean(round.locked)}
            phaseStartedAt={startedAt}
            now={Date.now()}
            onSubmit={(answer: string) => {
              w.__lookSubmitted = answer;
            }}
            onDraftAnswer={() => undefined}
            checkWord={(async (word: string, found: string[], path?: number[]) => w.__lookWord?.(word, found, path ?? [])) as never}
            checkMoves={(async (moves: string) => w.__lookMoves?.(moves)) as never}
          />
        </Seed>
      </GameLayout>
    </PhoneShell>
  );
}

function RevealPage() {
  const Reveal = DEFS[round.type]!.Reveal;
  return (
    <PhoneShell gameScreen reveal gameType={round.type}>
      <div style={{ padding: "16px 0", display: "flex", flexDirection: "column", alignItems: "center" }}>
        <Reveal puzzle={round.puzzle} myAnswer={round.reveal!.answer} myCorrect={round.reveal!.correct} myMsRemaining={round.reveal!.msRemaining} myReactionAvgMs={null} timeLimitMs={round.limitMs} myExtra={round.reveal!.extra as never} />
      </div>
    </PhoneShell>
  );
}

function IntroPage() {
  const Example = DEFS[round.type]!.IntroExample;
  return (
    <PhoneShell gameScreen gameType={round.type}>
      <div style={{ padding: 24, display: "flex", justifyContent: "center" }}>
        <Example level={null} />
      </div>
    </PhoneShell>
  );
}

if (round.moment) {
  const m = round.moment;
  // Held at one point of its run, unless `live`: `performance.now()` stands still for the finish's own drawing.
  if (!m.live) {
    const at = performance.now();
    performance.now = () => at;
  }
  // A held frame: every animation stands at the finish's own time (its negative delays), never running on.
  if (!m.live) document.head.insertAdjacentHTML("beforeend", "<style>[data-look] *,[data-look] *::before,[data-look] *::after{animation-play-state:paused!important}</style>");
  setRoundEndRevealed(round.answers ?? null);
  setRoundEndMoment({ type: round.type, phase: m.phase, outcome: m.outcome, startedAt: performance.now() - m.at * m.ms, ms: m.ms, still: Boolean(m.still) });
}

createRoot(document.getElementById("root")!).render(
  <QueryClientProvider client={new QueryClient()}>{round.view === "reveal" ? <RevealPage /> : round.view === "intro" ? <IntroPage /> : <Play />}</QueryClientProvider>,
);
