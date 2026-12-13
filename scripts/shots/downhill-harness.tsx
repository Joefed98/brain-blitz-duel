/**
 * Browser page for scripts/shots/downhill-shots.ts (a screenshot tool, not a check): mounts Downhill's real Stage (or
 * its Reveal, or its intro still) from src/puzzles/downhill.tsx with the app's CSS, in a phone-sized column. Nothing on
 * the network edge is needed: the stage is self-contained. The tool passes the puzzle and, for the reveal, the answer
 * through `window.__downhill`.
 */
import { createRoot } from "react-dom/client";
import "../../src/styles.css";
import { DownhillIntroExample, DownhillReveal, DownhillStage } from "../../src/puzzles/downhill";
import type { PuzzleData } from "../../src/lib/duel/types";

interface DownhillHarness {
  mode: "stage" | "reveal" | "intro";
  puzzle: unknown;
  answer?: string;
  submitted?: string;
}
const H = (window as unknown as { __downhill: DownhillHarness }).__downhill;
const puzzle = H.puzzle as PuzzleData;

function Page() {
  return (
    <div style={{ height: "100dvh", display: "flex", flexDirection: "column", background: "#07070A", position: "relative" }} data-arcade-play="">
      {H.mode === "stage" ? (
        // The play screen's column sits above the scene canvas the arena slot portals into [data-arcade-play].
        <div data-game-column="" style={{ position: "relative", zIndex: 1, flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
          <DownhillStage puzzle={puzzle} phaseStartedAt={Date.now()} now={Date.now()} locked={false} onSubmit={(answer) => (H.submitted = answer)} />
        </div>
      ) : H.mode === "reveal" ? (
        <div style={{ padding: 16, display: "flex", flex: 1, minHeight: 0 }}>
          <DownhillReveal puzzle={puzzle} myAnswer={H.answer ?? ""} myCorrect={false} myReactionAvgMs={null} timeLimitMs={63_000} />
        </div>
      ) : (
        <div style={{ padding: 16 }}>
          <DownhillIntroExample />
        </div>
      )}
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<Page />);
