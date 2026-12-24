/**
 * Loaded into the page by scripts/shots/number-looks-shots.ts: sets the round end's live moment (the shared sequence's job
 * in the app) frozen at a share of the finish, and stands a game's registered box over the play area with sample figures.
 * A tool, not app code.
 */
import { createRoot } from "react-dom/client";

import { PerformanceBoxContext, type PerformanceBox } from "@/components/roundEnd/performanceBox";
import { setRoundEndMoment } from "@/lib/roundEnd/moment";
import type { RoundOutcome } from "@/lib/roundEnd/types";
import type { PuzzleDefinition } from "@/puzzles/types";

export interface BoxSample {
  score: number;
  parts: [name: string, value: number, max: number | null][];
  line: string;
  /** No score yet: the app's waiting words ("Scoring…", "Score pending"), with no parts. */
  waiting?: string;
}

const LOADERS: Record<string, () => Promise<PuzzleDefinition>> = {
  balance: async () => (await import("@/puzzles/balance")).balancePuzzle,
  checkout: async () => (await import("@/puzzles/checkout")).checkoutPuzzle,
  kakuro: async () => (await import("@/puzzles/kakuro")).kakuroPuzzle,
  numline: async () => (await import("@/puzzles/numline")).numlinePuzzle,
  numpyramid: async () => (await import("@/puzzles/numberPyramid")).numberPyramidPuzzle,
  target: async () => (await import("@/puzzles/targetNumber")).targetNumberPuzzle,
};

/** A finish frozen at share `p`: a length so long that no time passes. */
const FROZEN = 1e12;

export async function showRoundEnd(type: string, result: "win" | "loss", box: boolean, p: number, sample: BoxSample, boxAt: number | null): Promise<void> {
  // The shared effects layer answers the harness's own submit; the shared sequence decides what plays with a finish.
  document.querySelector<HTMLElement>(".fx-layer")?.style.setProperty("display", "none");
  const outcome: RoundOutcome = result === "win" ? { result } : { result, cause: "clock" };
  setRoundEndMoment({ type, phase: box ? "box" : "finish", outcome, startedAt: performance.now() - p * FROZEN, ms: FROZEN, still: false });
  if (!box) return;
  const Box = (await LOADERS[type]!()).roundEnd?.Box;
  if (!Box) return;
  const region = document.querySelector<HTMLElement>("[data-game-region]")!;
  const host = document.createElement("div");
  host.dataset["boxPreview"] = "";
  Object.assign(host.style, { position: "absolute", inset: "0", display: "grid", placeItems: "center", zIndex: "30" });
  region.append(host);
  // The count's share: with a frozen arrival the figures stand part-way, as they do mid-count.
  const share = boxAt === null ? 1 : Math.max(0, Math.min(1, (boxAt - 500) / 900));
  const value: PerformanceBox = {
    outcome,
    stage: boxAt === null ? "ready" : share > 0 ? "counting" : "arriving",
    score: { shown: Math.round(sample.score * share), value: sample.score, max: 200, text: sample.waiting ?? String(Math.round(sample.score * share)), pending: Boolean(sample.waiting) },
    parts: sample.parts.map(([name, v, max]) => ({ name, value: v, shown: Math.round(v * share), max, text: max === null ? `${v} s of ${v}` : String(Math.round(v * share)) })),
    line: share < 1 ? "" : sample.line,
    button: { label: "Continue", onPress: () => undefined },
    still: false,
  };
  createRoot(host).render(<PerformanceBoxContext.Provider value={value}><Box /></PerformanceBoxContext.Provider>);
  await new Promise((r) => setTimeout(r, 120));
  const animations = document.getAnimations().filter((a) => host.contains((a.effect as KeyframeEffect | null)?.target ?? null));
  for (const a of animations) {
    if (boxAt === null) {
      if (Number.isFinite(a.effect?.getComputedTiming().endTime as number)) a.finish();
    } else {
      a.pause();
      a.currentTime = boxAt;
    }
  }
}
