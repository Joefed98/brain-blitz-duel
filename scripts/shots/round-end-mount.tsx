/**
 * Dev-server page module for the looks build's review frames (pattern-a-looks.ts): holds a game's finish at one moment
 * and mounts its registered performance box on example figures. Never part of the app.
 */
import { createRoot, type Root } from "react-dom/client";

import { PerformanceBoxContext, type PerformanceBox } from "@/components/roundEnd/performanceBox";
import { loadGameDef } from "@/lib/duel/gameLoader";
import { setRoundEndMoment } from "@/lib/roundEnd/moment";
import type { RoundOutcome } from "@/lib/roundEnd/types";

import type { BoxExample } from "./pattern-a-box-examples";

const outcomeOf = (kind: string): RoundOutcome => (kind === "win" ? { result: "win" } : { result: "loss", cause: "clock" });

/** The finish held at `at` (0 to 1): a moment so long that it never moves on. */
export function freezeFinish(type: string, kind: string, at: number): void {
  const ms = 1e9;
  setRoundEndMoment({ type, phase: "finish", outcome: outcomeOf(kind), startedAt: performance.now() - at * ms, ms, still: matchMedia("(prefers-reduced-motion: reduce)").matches });
}

let root: Root | null = null;
/** The box over the settled finish, counted `progress` of the way (1 once ready; null while the score is on its way). */
export async function mountBox(type: string, kind: string, example: BoxExample, progress: number | null = 1): Promise<void> {
  const outcome = outcomeOf(kind);
  setRoundEndMoment({ type, phase: "box", outcome, startedAt: performance.now(), ms: Infinity, still: false });
  const Box = (await loadGameDef(type as never))?.roundEnd?.Box;
  if (!Box) throw new Error(`${type}: no roundEnd.Box registered`);
  const region = document.querySelector("[data-game-region]")!.getBoundingClientRect();
  const host = document.createElement("div");
  host.setAttribute("data-round-end-box", "");
  host.style.cssText = `position:fixed;z-index:60;display:grid;place-items:center;left:${region.left}px;top:${region.top}px;width:${region.width}px;height:${region.height}px`;
  document.body.append(host);
  root?.unmount();
  root = createRoot(host);
  const n = (v: number) => (progress === null ? null : v * progress);
  const value: PerformanceBox = {
    outcome,
    score: { shown: n(example.score), value: progress === null ? null : example.score, max: 200, text: progress === null ? "Scoring…" : String(Math.round(example.score * progress)), pending: progress === null },
    parts: example.parts.map((p) => ({ name: p.name, shown: n(p.value), value: progress === null ? null : p.value, max: p.max })),
    line: progress === null ? "" : example.line,
    button: { label: "Continue", onPress: () => undefined },
    still: false,
  };
  root.render(
    <PerformanceBoxContext.Provider value={value}>
      <Box />
    </PerformanceBoxContext.Provider>,
  );
}
