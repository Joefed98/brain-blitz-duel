/**
 * Browser page for scripts/shots/storm-shots.ts (a screenshot tool, not a check): mounts The Storm's real Stage (or
 * its Reveal, or its intro still) from src/puzzles/storm.tsx with the app's CSS, in a phone-sized column. Nothing on
 * the network edge is needed: the stage is self-contained. The tool passes the puzzle and, for the reveal, the answer
 * through `window.__storm`.
 */
import { createRoot } from "react-dom/client";
import "../../src/styles.css";
import { StormIntroExample, StormReveal, StormStage } from "../../src/puzzles/storm";
import type { PuzzleData } from "../../src/lib/duel/types";

interface StormHarness {
  mode: "stage" | "reveal" | "intro";
  puzzle: unknown;
  answer?: string;
  submitted?: string;
}
const H = (window as unknown as { __storm: StormHarness }).__storm;
const puzzle = H.puzzle as PuzzleData;

function Page() {
  return (
    <div style={{ height: "100dvh", display: "flex", flexDirection: "column", background: "#07070A", position: "relative" }} data-arcade-play="">
      {H.mode === "stage" ? (
        // The play screen's column sits above the scene canvas the arena slot portals into [data-arcade-play]; a 52 px
        // stand-in for the game frame's header sits over it, as on the real play screen.
        <div data-game-column="" style={{ position: "relative", zIndex: 1, flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
          <div style={{ height: 52, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", font: "800 17px Archivo, system-ui", color: "#F5F5F7", letterSpacing: 0.5 }}>THE STORM</div>
          <StormStage puzzle={puzzle} phaseStartedAt={Date.now()} now={Date.now()} locked={false} onSubmit={(answer) => (H.submitted = answer)} />
        </div>
      ) : H.mode === "reveal" ? (
        <div style={{ padding: 16, display: "flex", flex: 1, minHeight: 0 }}>
          <StormReveal puzzle={puzzle} myAnswer={H.answer ?? ""} myCorrect={false} myReactionAvgMs={null} timeLimitMs={93_000} />
        </div>
      ) : (
        <div style={{ padding: 16 }}>
          <StormIntroExample />
        </div>
      )}
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<Page />);
