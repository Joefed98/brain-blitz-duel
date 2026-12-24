/**
 * Browser-side helper for scripts/shots/pattern-b-looks.ts (served by the Vite dev server, imported from Playwright): holds
 * a game's finish at a moment, and stands its performance box over the play area with example figures. Never imported by
 * the app; the figures are pictures' figures, not scores.
 */
import { createRoot, type Root } from "react-dom/client";

import { PerformanceBoxContext, type PerformanceBox } from "@/components/roundEnd/performanceBox";
import { GAME_MODULES } from "@/lib/duel/gameModules";
import type { PuzzleData } from "@/lib/duel/types";
import { setRoundEndMoment } from "@/lib/roundEnd/moment";
import type { RoundOutcome } from "@/lib/roundEnd/types";

/** Starts the finish as if it began `agoMs` ago (`still`: its settled last frame). */
export function holdFinish(type: string, outcome: RoundOutcome, ms: number, agoMs: number, still = false): void {
  setRoundEndMoment({ type, phase: "finish", outcome, startedAt: performance.now() - agoMs, ms, still });
}

export function holdBoxPhase(type: string, outcome: RoundOutcome): void {
  setRoundEndMoment({ type, phase: "box", outcome, startedAt: performance.now(), ms: Infinity, still: false });
}

let root: Root | null = null;
export interface BoxFigures {
  outcome: RoundOutcome;
  score: number | null;
  shown: number | null;
  parts: { name: string; value: number | null; shown: number | null; max: number | null }[];
  line: string;
}

export async function mountBox(type: string, figures: BoxFigures, still = false): Promise<void> {
  const def = await GAME_MODULES[type as keyof typeof GAME_MODULES]();
  const Box = def.roundEnd?.Box;
  if (!Box) throw new Error(`${type}: no roundEnd.Box`);
  root?.unmount();
  document.getElementById("pattern-b-box")?.remove();
  const region = document.querySelector("[data-game-region]") as HTMLElement;
  const host = document.createElement("div");
  host.id = "pattern-b-box";
  host.style.cssText = "position:absolute;inset:0;display:grid;place-items:center;z-index:40";
  region.appendChild(host);
  const value: PerformanceBox = {
    outcome: figures.outcome,
    score: { shown: figures.shown, value: figures.score, max: 200, text: figures.shown === null ? "Scoring…" : String(figures.shown), pending: figures.score === null },
    parts: figures.parts,
    line: figures.line,
    button: { label: "Continue", onPress: () => {} },
    still,
  };
  root = createRoot(host);
  root.render(
    <PerformanceBoxContext.Provider value={value}>
      <Box />
    </PerformanceBoxContext.Provider>,
  );
}

/** The game's own answer-reveal picture on a bare card, on the answer the server keeps (the dev harness returns it with its timeline on). */
export async function mountReveal(type: string, puzzle: PuzzleData, answer: string, correct: boolean, extra: Record<string, unknown> | null): Promise<void> {
  const def = await GAME_MODULES[type as keyof typeof GAME_MODULES]();
  const Reveal = def.Reveal;
  root?.unmount();
  document.getElementById("pattern-b-reveal")?.remove();
  const host = document.createElement("div");
  host.id = "pattern-b-reveal";
  host.style.cssText = "position:fixed;inset:0;z-index:999;overflow:auto;background:#3a2468;padding:24px 16px;color:#fff";
  document.body.appendChild(host);
  root = createRoot(host);
  root.render(<Reveal timeLimitMs={120_000} puzzle={puzzle} myAnswer={answer} myCorrect={correct} myMsRemaining={44_000} myExtra={extra} />);
}

/** The game's intro still at its own size (the round intro and the TV draw it scaled). */
export async function mountIntro(type: string): Promise<void> {
  const Example = (await GAME_MODULES[type as keyof typeof GAME_MODULES]()).IntroExample;
  root?.unmount();
  const host = document.createElement("div");
  host.id = "pattern-b-reveal";
  host.style.cssText = "position:fixed;inset:0;z-index:999;background:#3a2468;padding:24px 16px;color:#fff";
  document.body.appendChild(host);
  root = createRoot(host);
  if (Example) root.render(<Example level={null} />);
}
