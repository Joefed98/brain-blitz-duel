/**
 * Browser-side helper for scripts/shots/circuit-shots.ts (served by the Vite dev server, imported from Playwright):
 * mounts Circuit Duel's real Stage, Reveal or intro example in a phone-sized play column, with the puzzle screen's
 * attributes, as stage-mount.tsx does for the puzzles. The game isn't registered yet, so it is mounted from its own
 * module. Never imported by the app.
 */
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createRoot, type Root } from "react-dom/client";

import "../../src/styles.css";
import { CircuitIntroExample, CircuitReveal, CircuitStage } from "@/puzzles/circuit";
import type { PuzzleData } from "@/lib/duel/types";

let root: Root | null = null;

export function mountCircuit(what: "stage" | "reveal" | "intro", puzzle: unknown, w: number, h: number, answer = ""): void {
  root?.unmount();
  document.getElementById("stage-host")?.remove();
  const host = document.createElement("div");
  host.id = "stage-host";
  host.style.cssText = `position:fixed;inset:0;width:${w}px;height:${h}px;z-index:99999;background:#07070A;display:flex;flex-direction:column`;
  host.innerHTML = `<div data-puzzle-screen="" data-category="arcade" class="game-screen" style="flex:1;display:flex;flex-direction:column;min-height:0;padding:60px 0 16px"><div class="game-column" style="flex:1;display:flex;flex-direction:column;min-height:0;container-type:size"><div data-game-region="" data-polish="circuit" style="flex:1;display:flex;flex-direction:column;min-height:0"><div data-game-stage="" id="stage-slot" style="flex:1;display:flex;flex-direction:column;min-height:0;position:relative"></div></div></div></div>`;
  document.body.appendChild(host);
  const p = puzzle as PuzzleData;
  root = createRoot(host.querySelector("#stage-slot")!);
  root.render(
    <QueryClientProvider client={new QueryClient()}>
      {what === "stage" ? (
        <CircuitStage puzzle={p} locked={false} onSubmit={() => {}} onDraftAnswer={() => {}} phaseStartedAt={Date.now()} now={Date.now()} />
      ) : what === "reveal" ? (
        <CircuitReveal puzzle={p} myAnswer={answer} myCorrect={false} myReactionAvgMs={null} timeLimitMs={78_000} />
      ) : (
        <CircuitIntroExample />
      )}
    </QueryClientProvider>,
  );
}
