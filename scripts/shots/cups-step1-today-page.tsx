/**
 * Browser page for scripts/shots/cups-step1-sheets.ts (17 Dec 2026, step 1 of the second half): today's first-half Three
 * Cups stage on its own, with the app's CSS, on the Attention puzzle background (the game is unregistered, so there is
 * no game frame yet). The deal comes in through `window.__step1` (dealt in Node by the real generator).
 */
import { createRoot } from "react-dom/client";

import "../../src/styles.css";
import { CupsStage } from "@/puzzles/cups";

const s = (window as unknown as { __step1: { puzzle: never; startedAgoMs: number } }).__step1;
const started = Date.now() - s.startedAgoMs;
const accent = "var(--category-attention)";

function Page() {
  return (
    <div
      data-step1-page="cups"
      style={{
        height: "100dvh",
        boxSizing: "border-box",
        padding: 12,
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
        color: "var(--jz-text)",
        background: `linear-gradient(180deg, color-mix(in srgb, ${accent} 34%, #142454) 0%, color-mix(in srgb, ${accent} 20%, #142454) 45%, color-mix(in srgb, ${accent} 10%, var(--jz-bg)) 100%)`,
      }}
    >
      <CupsStage puzzle={s.puzzle} phaseStartedAt={started} now={Date.now()} locked={false} onSubmit={() => undefined} />
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<Page />);
