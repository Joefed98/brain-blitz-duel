/**
 * Browser page for scripts/shots/divide-shots.ts (a screenshot tool, not a check): mounts The Divide's real Stage (or
 * its Reveal, or its intro still) from src/puzzles/divide.tsx with the app's CSS, in a phone-sized column. Nothing on
 * the network edge is needed: the stage is self-contained. The tool passes the puzzle and, for the reveal, the answer
 * through `window.__divide`.
 */
import { createRoot } from "react-dom/client";
import "../../src/styles.css";
import { DivideIntroExample, DivideReveal, DivideStage } from "../../src/puzzles/divide";
import type { PuzzleData } from "../../src/lib/duel/types";
import { arcadeClockEnded, arcadeMsRemaining } from "../../src/lib/arcade/clock";
import { TICK_MS } from "../../src/lib/arcade/engine";
import { DIVIDE3_RUN_TICKS as DIVIDE_RUN_TICKS } from "../../src/lib/arcade/divide3";

interface DivideHarness {
  mode: "stage" | "reveal" | "intro";
  puzzle: unknown;
  answer?: string;
  submitted?: string;
  score?: number;
  verdict?: string;
}
const H = (window as unknown as { __divide: DivideHarness }).__divide;
const puzzle = H.puzzle as PuzzleData;
// The sim tick the stage has reached (from the run clock it reports every frame), for the tool's frame timing.
(window as unknown as { __divideTick: () => number }).__divideTick = () =>
  arcadeClockEnded() ? -1 : Math.round((DIVIDE_RUN_TICKS * TICK_MS - arcadeMsRemaining(DIVIDE_RUN_TICKS * TICK_MS)) / TICK_MS);

function Page() {
  return (
    <div style={{ height: "100dvh", display: "flex", flexDirection: "column", background: "#07070A", position: "relative" }} data-arcade-play="">
      {H.mode === "stage" ? (
        // The play screen's column sits above the scene canvas the arena slot portals into [data-arcade-play]; a 52 px
        // stand-in for the game frame's header sits over it, as on the real play screen.
        <div data-game-column="" style={{ position: "relative", zIndex: 1, flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
          <div style={{ height: 52, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", font: "800 17px Archivo, system-ui", color: "#F5F5F7", letterSpacing: 0.5 }}>The Divide</div>
          <DivideStage puzzle={puzzle} phaseStartedAt={Date.now()} now={Date.now()} locked={false} onSubmit={(answer) => (H.submitted = answer)} />
        </div>
      ) : H.mode === "reveal" ? (
        // Stand-ins for the app's reveal round the game's own part (ArcadeReveal: its 52 px header, the score band with
        // the arc meter, and the buttons), so the run picture is sized in about the space it has on the real screen.
        <div style={{ padding: "0 14px 14px", display: "flex", flexDirection: "column", flex: 1, minHeight: 0 }}>
          <div style={{ height: 52, flexShrink: 0, display: "flex", alignItems: "center", font: "800 18px Archivo, system-ui", color: "#EEF2FF" }}>The Divide</div>
          <div data-standin="score-band" style={{ height: 112, flexShrink: 0, display: "flex", alignItems: "center", gap: 14, font: "900 21px Archivo, system-ui", color: "#EEF2FF" }}>
            <div style={{ width: 100, height: 100, borderRadius: 50, border: "6px solid rgba(255,255,255,0.12)", display: "grid", placeItems: "center", font: "900 32px Archivo" }}>{H.score ?? ""}</div>
            <div>{H.verdict ?? ""}</div>
          </div>
          <div style={{ display: "flex", flex: 1, minHeight: 0, marginTop: 6 }}>
            <DivideReveal puzzle={puzzle} myAnswer={H.answer ?? ""} myCorrect={false} myReactionAvgMs={null} timeLimitMs={78_000} />
          </div>
          <div data-standin="buttons" style={{ height: 44, marginTop: 10, flexShrink: 0, display: "flex", gap: 10 }}>
            <div style={{ flex: 1, background: "#101A33" }} />
            <div style={{ flex: 1, background: "#E2C07A" }} />
          </div>
        </div>
      ) : (
        <div style={{ padding: 16 }}>
          <DivideIntroExample />
        </div>
      )}
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<Page />);
