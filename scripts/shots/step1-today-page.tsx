/**
 * Browser page for scripts/shots/step1-sheets.ts (17 Dec 2026, step 1 of the second half): today's first-half stage of
 * Crowns (id queens) or Common Ground on its own, with the app's CSS, on its category's puzzle background (the games
 * are unregistered, so there is no game frame yet). The deal comes in through `window.__step1` (dealt in Node).
 */
import { createRoot } from "react-dom/client";

import "../../src/styles.css";
import { queensPuzzle } from "@/puzzles/queens";
import { commonGroundPuzzle } from "@/puzzles/commonGround";

const s = (window as unknown as { __step1: { game: "queens" | "commonground"; puzzle: never; locked: boolean; startedAgoMs: number } }).__step1;
const accent = s.game === "queens" ? "var(--category-logic)" : "var(--category-attention)";
const started = Date.now() - s.startedAgoMs;
const Stage = (s.game === "queens" ? queensPuzzle.Stage : commonGroundPuzzle.Stage) as (p: Record<string, unknown>) => JSX.Element;

function Page() {
  return (
    <div
      data-step1-page={s.game}
      style={{
        height: "100dvh",
        boxSizing: "border-box",
        padding: 12,
        overflow: "hidden",
        color: "var(--jz-text)",
        background: `linear-gradient(180deg, color-mix(in srgb, ${accent} 34%, #142454) 0%, color-mix(in srgb, ${accent} 20%, #142454) 45%, color-mix(in srgb, ${accent} 10%, var(--jz-bg)) 100%)`,
      }}
    >
      <Stage puzzle={s.puzzle} phaseStartedAt={started} now={Date.now()} locked={s.locked} onSubmit={() => undefined} />
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<Page />);
