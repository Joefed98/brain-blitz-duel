/**
 * Browser page for scripts/shots/play-lib.ts (a review tool, not a check): one Sports game's real Stage with the app's
 * CSS, filling a phone-sized page as the play screen does. The tool passes the type and puzzle through `window.__play`.
 */
import { createRoot } from "react-dom/client";
import "../../src/styles.css";
import type { ComponentType } from "react";
import type { PuzzleStageProps } from "../../src/puzzles/types";

const H = (window as unknown as { __play: { type: string; puzzle: never; submitted?: string } }).__play;
const STAGES: Record<string, () => Promise<ComponentType<PuzzleStageProps>>> = {
  bintoss: async () => (await import("../../src/puzzles/binToss")).binTossPuzzle.Stage,
  curling: async () => (await import("../../src/puzzles/curling")).curlingPuzzle.Stage,
  downhill: async () => (await import("../../src/puzzles/downhill")).DownhillStage,
  // The reveal's picture of a run (the puzzle carries the answer as __answer).
  freekick: async () => (await import("../../src/puzzles/freekick")).freekickPuzzle.Stage,
  pool: async () => (await import("../../src/puzzles/pool")).poolPuzzle.Stage,
  homerun: async () => (await import("../../src/puzzles/homerun")).homerunPuzzle.Stage,
  "downhill-reveal": async () => {
    const { DownhillRunPicture } = await import("../../src/puzzles/downhillRunPicture");
    return ({ puzzle }) => <DownhillRunPicture puzzle={puzzle} myAnswer={(puzzle as unknown as { __answer: string }).__answer} />;
  },
  hover: async () => (await import("../../src/puzzles/hover")).hoverPuzzle.Stage,
  breaker: async () => (await import("../../src/puzzles/breaker")).breakerPuzzle.Stage,
  snake: async () => (await import("../../src/puzzles/snake")).snakePuzzle.Stage,
  blockfall: async () => (await import("../../src/puzzles/blockfall")).blockfallPuzzle.Stage,
  goldrush: async () => (await import("../../src/puzzles/goldrush")).goldrushPuzzle.Stage,
  touchdown: async () => (await import("../../src/puzzles/touchdown")).touchdownPuzzle.Stage,
};

void STAGES[H.type]!().then((Stage) =>
  createRoot(document.getElementById("root")!).render(
    <div style={{ height: "100dvh", display: "flex", flexDirection: "column", background: "#07070A", position: "relative" }} data-arcade-play="">
      <div data-game-column="" style={{ position: "relative", zIndex: 1, flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
        <Stage puzzle={H.puzzle} phaseStartedAt={Date.now()} now={Date.now()} locked={false} onSubmit={(answer) => (H.submitted = answer)} />
      </div>
    </div>,
  ),
);
