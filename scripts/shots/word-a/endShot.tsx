/** compare.ts's round end (a tool, never shipped): puts the shared moment on the page and stands the game's box centred. */
import { createRoot } from "react-dom/client";

import { PerformanceBoxContext } from "../../../src/components/roundEnd/performanceBox";
import { setRoundEndMoment } from "../../../src/lib/roundEnd/moment";
import { GAME_MODULES } from "../../../src/lib/duel/gameModules";
import { AnswerReveal } from "../../../src/components/duel/AnswerReveal";
import { PhoneShell } from "../../../src/components/duel/PhoneShell";
import type { PuzzleData } from "../../../src/lib/duel/types";
import type { BoxShot, RevealShot } from "./scenes";

export async function endShot(type: string, win: boolean, cause: string | null, at: number | null, box: BoxShot | null): Promise<void> {
  const outcome = win ? { result: "win" as const } : { result: "loss" as const, cause: cause ?? "clock" };
  setRoundEndMoment({ type, phase: box ? "box" : "finish", outcome, startedAt: performance.now(), ms: box ? Infinity : 3500, still: at === null });
  if (!box) return;
  const definition = await (GAME_MODULES as Record<string, () => Promise<{ roundEnd?: { Box: () => React.ReactNode } }>>)[type]!();
  const Box = definition.roundEnd!.Box;
  const region = document.querySelector("[data-game-region]")!.getBoundingClientRect();
  const host = document.createElement("div");
  host.dataset["boxHost"] = "";
  Object.assign(host.style, { position: "fixed", zIndex: "60", left: "0", right: "0", top: `${region.top}px`, bottom: "0", display: "grid", placeItems: "center" });
  document.querySelector("[data-puzzle-play]")!.append(host);
  createRoot(host).render(
    <PerformanceBoxContext.Provider
      value={{
        outcome,
        score: { shown: box.score, value: box.score, max: 200, text: String(box.score), pending: false },
        parts: box.parts.map(([name, value, max]) => ({ name, shown: value, value, max, text: String(value) })),
        line: box.line,
        button: { label: "Continue", onPress: () => undefined },
        still: false,
      }}
    >
      <Box />
    </PerformanceBoxContext.Provider>,
  );
}

/** The practice answer reveal of the whole puzzle, in place of the play screen. */
export async function revealShot(puzzle: PuzzleData, shot: RevealShot): Promise<void> {
  for (const el of document.querySelectorAll<HTMLElement>("body > *")) el.style.display = "none";
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  // The app mounts the reveal first and its answers land after (the Solution / Yours switch finds its columns then).
  const draw = (ready: boolean) => root.render(
    <PhoneShell constrained gameScreen reveal gameType={puzzle.type}>
      <AnswerReveal
        round={1} practice puzzle={puzzle} answersReady={ready} myAnswer={shot.answer} myCorrect={shot.correct} myReactionAvgMs={null}
        myMsRemaining={20_000} myScore={shot.score} myExtra={(shot.extra ?? null) as never} startedAt={0} now={0} onPlayAgain={() => undefined} onBack={() => undefined}
      />
    </PhoneShell>,
  );
  draw(false);
  await new Promise((done) => setTimeout(done, 150));
  draw(true);
}
